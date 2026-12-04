import React, { useState, useRef, useEffect, useId, useCallback } from 'react';
import { LayoutDashboard, ArrowLeftRight, Wallet, ChartNoAxesCombined, Settings, Plus, ArrowUpRight, ArrowDownLeft, ChevronRight, Utensils, ShoppingBag, Coffee, Briefcase, Car, X, Info, ChevronDown, Check, Banknote, Landmark, Smartphone, CircleHelp, Search, Calendar, SlidersHorizontal, Pencil, Copy, Trash2, Ellipsis, Archive, ArchiveRestore } from 'lucide-react';
import './OverviewResponsive.css';
import { SettingsEntry, CategoryManagement } from '../categories/CategoryManagement';
import { AccountForm, AdjustmentForm, AccountActionDialog } from '../accounts/AccountForms';
import type { PrototypeAccount, AccountInput } from '../accounts/AccountForms';
import { money, formatDigits, accountGroups, accountTypeLabel, getAccountDirectory, rowKind, rowAccountEffect, calculateBalances, precisionError, safeLedger, summarizeRows, belongsToAccount, hasAccountTransactions, isActiveAccount as accountIsActive, rowAccountsActive as transactionAccountsActive, accountActionReason } from '../accounts/account-utils';
import type { AccountAction } from '../accounts/account-utils';
import { initialCategories, compatibleCategory as categoryTypeMatches, DEFAULT_FEE_CATEGORY_ID, applyCategoryChange, categoryReferences, canUseCategory, resolveFeeCategory } from '../categories/category-utils';
import type { CategoryChange } from '../categories/category-utils';
import { CategoryDirectory, getCategoryDirectory } from '../categories/category-directory';
import type { CategoryItem, CategoryNode } from '../categories/category-directory';
import { businessDate as localDate, isoDate, validDate, validateTransaction, validateLedgerUpdate, deleteTransaction, duplicateSelection, defaultAccount, recentCategoryIds, availableBeforeEdit, filterTransactions, feeMatches } from '../transactions/transaction-utils';
import type { TransactionFilter as HistoryFilter } from '../transactions/transaction-utils';
import { applyRecurringAction, processRecurring, validateRule, planCreation } from '../recurring/recurring-utils';
import type { Rule, RecurringAction, RecurringLedger, RecurringContext } from '../recurring/recurring-utils';
const nav = [{
  label: 'Tổng quan',
  Icon: LayoutDashboard
}, {
  label: 'Giao dịch',
  Icon: ArrowLeftRight
}, {
  label: 'Tài khoản',
  Icon: Wallet
}, {
  label: 'Phân tích',
  Icon: ChartNoAxesCombined
}];
const initial: {
  id: string;
  name: string;
  // Stable account ID (source account for transfers), never a display name.
  account: string;
  amount: number;
  date: string;
  Icon: typeof Wallet;
  categoryId?: string;
  note?: string;
  fee?: number;
  feeCategoryId?: string;
  source?: string;
  target?: string;
  kind: string;
}[] = [{
  id: 'seed-tx-1',
  name: 'Đồ uống',
  kind: 'expense',
  categoryId: 'e012',
  note: "Cà phê sáng",
  account: 'cash-1',
  amount: -45000,
  date: '04/12/2026',
  Icon: Coffee
}, {
  id: 'seed-tx-2',
  name: 'Bữa ăn',
  kind: 'expense',
  categoryId: 'e011',
  note: "Ăn trưa",
  account: 'cash-1',
  amount: -85000,
  date: '04/12/2026',
  Icon: Utensils
}, {
  id: 'seed-tx-3',
  name: 'Thời trang',
  kind: 'expense',
  categoryId: 'e041',
  note: "",
  account: 'bank-1',
  amount: -350000,
  date: '03/12/2026',
  Icon: ShoppingBag
}, {
  id: 'seed-tx-4',
  name: 'Di chuyển',
  kind: 'expense',
  categoryId: 'e03',
  note: "",
  account: 'wallet-1',
  amount: -120000,
  date: '02/12/2026',
  Icon: Car
}, {
  id: 'seed-tx-5',
  name: 'Lương',
  kind: 'income',
  categoryId: 'i011',
  note: "Lương tháng 12",
  account: 'bank-1',
  amount: 20000000,
  date: '01/12/2026',
  Icon: Briefcase
}];
function NekoMascot({
  mood = 'calm',
  className = ''
}: {
  mood?: 'calm' | 'happy' | 'curious';
  className?: string;
}) {
  const happy = mood === 'happy',
    curious = mood === 'curious';
  return <svg className={'mk-neko ' + className} viewBox="0 0 150 120" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
 <ellipse cx="73" cy="111" rx="48" ry="5" fill="#80604B" opacity=".10" />
 <path d="M103 94 Q139 108 133 77 Q131 69 125 72" stroke="#B68E70" strokeWidth="11" strokeLinecap="round" fill="none" />
 <ellipse cx="73" cy="89" rx="33" ry="25" fill="#D8C1AA" />
 <ellipse cx="73" cy="96" rx="21" ry="17" fill="#F8F4ED" />
 <path d="M34 49 L30 16 Q29 10 36 13 L57 29 Q73 24 89 29 L111 13 Q117 10 116 18 L113 50" fill="#D8C1AA" stroke="#80604B" strokeWidth="1.8" strokeLinejoin="round" />
 <path d="M36 21 L39 39 L51 31 M109 21 L106 39 L95 31" fill="#D9A99B" />
 <ellipse cx="73" cy="58" rx="42" ry="32" fill="#D8C1AA" stroke="#80604B" strokeWidth="1.8" />
 <path d="M63 28 Q66 40 73 44 Q81 38 83 28" fill="#B68E70" opacity=".55" />
 <ellipse cx="73" cy="72" rx="27" ry="15" fill="#F8F4ED" />
 {happy ? <g stroke="#423329" strokeWidth="2.5" fill="none" strokeLinecap="round"><path d="M51 57 Q57 49 63 57" /><path d="M83 57 Q89 49 95 57" /></g> : <g fill="#423329"><ellipse cx="57" cy="55" rx="3.4" ry={curious ? 5.7 : 4.5} /><ellipse cx="89" cy="55" rx="3.4" ry={curious ? 5.7 : 4.5} /></g>}
 <path d="M69 65 Q73 62 77 65 L73 69 Z" fill="#80604B" />
 <path d={happy ? 'M66 72 Q73 82 80 72 Z' : 'M73 69 Q69 75 64 71 M73 69 Q77 75 82 71'} stroke="#80604B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill={happy ? '#80604B' : 'none'} />
 <ellipse cx="48" cy="67" rx="6" ry="3" fill="#D9A99B" /><ellipse cx="98" cy="67" rx="6" ry="3" fill="#D9A99B" />
 <path d="M36 62 L24 58 M36 69 L23 70 M110 62 L122 58 M110 69 L123 70" stroke="#80604B" strokeWidth="1.2" strokeLinecap="round" />
 <circle cx="73" cy="96" r="16" fill="#D9A05B" stroke="#80604B" strokeWidth="1.8" /><circle cx="73" cy="96" r="12" fill="none" stroke="#80604B" strokeDasharray="2 2" />
 <path d="M67 103 V89 L73 96 L79 89 V103" stroke="#694C39" strokeWidth="2.3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
 <ellipse cx="52" cy="99" rx="10" ry="7" fill="#EDE1D3" /><ellipse cx="94" cy="99" rx="10" ry="7" fill="#EDE1D3" />
 {happy && <path d="M117 26 v12 M111 32 h12 M23 37 v8 M19 41 h8" stroke="#D9A05B" strokeWidth="2.5" strokeLinecap="round" />}
 </svg>;
}
function Logo() {
  return <div className="mk-logo"><svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true"><path d="M10 18 8 4 20 12 Q24 10 28 12 L40 4 38 18 A19 19 0 1 1 10 18" fill="#D9A05B" /><circle cx="24" cy="28" r="14" fill="none" stroke="#80604B" strokeWidth="1.5" strokeDasharray="2 2" /><path d="M17 35V22l7 7 7-7v13" stroke="#694C39" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg><strong>moneko</strong></div>;
}
const initialAccounts: PrototypeAccount[] = [{
  value: 'cash-1',
  serial: 1,
  note: '',
  label: 'Tiền mặt',
  type: 'cash',
  openingBalance: 1630000,
  Icon: Banknote,
  tone: 'green'
}, {
  value: 'bank-1',
  serial: 2,
  note: '',
  label: 'Ngân hàng',
  type: 'bank',
  openingBalance: 20350000,
  Icon: Landmark,
  tone: 'blue'
}, {
  value: 'wallet-1',
  serial: 3,
  note: '',
  label: 'Ví điện tử',
  type: 'ewallet',
  openingBalance: 2120000,
  Icon: Smartphone,
  tone: 'oat'
}];
// Opening balances reconcile the original mock balances with the seeded history.
const AccountDirectory = React.createContext<PrototypeAccount[]>(initialAccounts);
function useAccountDirectory() {
  return getAccountDirectory(React.useContext(AccountDirectory));
}
type SelectOption = {
  value: string;
  label?: string;
  Icon: typeof Wallet;
  tone: string;
  group?: string;
};
function MonekoSelect({
  label,
  value,
  onChange,
  options,
  placeholder = 'Chọn tài khoản'
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  placeholder?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = options.find(o => o.value === value);
  const choose = (v: string) => {
    onChange(v);
    setOpen(false);
    trigger.current?.focus();
  };
  const show = () => {
    if (!options.length) return;
    setActive(Math.max(0, options.findIndex(o => o.value === value)));
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  useEffect(() => {
    if (open) document.getElementById(id + '-' + active)?.scrollIntoView({
      block: 'nearest'
    });
  }, [open, active, id]);
  return <div ref={root} className="mk-select-field" onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
  }}>
 <span id={id + '-label'} className="mk-select-label">{label}</span>
 <button ref={trigger} type="button" disabled={!options.length} role="combobox" aria-labelledby={id + '-label'} aria-expanded={open && options.length > 0} aria-controls={open && options.length ? id + '-list' : undefined} aria-haspopup="listbox" aria-activedescendant={open && options.length ? id + '-' + Math.min(active, options.length - 1) : undefined} className={'mk-select-trigger ' + (open ? 'is-open' : '')} onClick={() => open ? setOpen(false) : show()} onKeyDown={e => {
      if (e.key === 'Escape' && open) {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!open) show();else if (options.length) setActive(i => (i + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
      } else if (open && (e.key === 'Home' || e.key === 'End')) {
        e.preventDefault();
        setActive(e.key === 'Home' ? 0 : options.length - 1);
      } else if (open && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        if (options[active]) choose(options[active].value);
      } else if (e.key === 'Tab') setOpen(false);
    }}>
 {selected ? <><span className={'mk-select-icon ' + selected.tone}><selected.Icon size={18} /></span><span className="mk-select-copy">{selected.group && <small>{selected.group}</small>}{selected.label ?? selected.value}</span></> : <><span className="mk-select-icon oat"><CircleHelp size={18} /></span><span className="mk-select-placeholder">{options.length ? placeholder : 'Không có tài khoản phù hợp'}</span></>}<ChevronDown size={18} className={'mk-select-chevron ' + (open ? 'flipped' : '')} /></button>
 {open && options.length > 0 && <div id={id + '-list'} role="listbox" aria-labelledby={id + '-label'} className="mk-select-menu">{options.map((o, i) => <div key={o.value} id={id + '-' + i} role="option" aria-selected={o.value === value} className={'mk-select-option ' + (active === i ? 'highlight ' : '') + (o.value === value ? 'chosen' : '')} onMouseEnter={() => setActive(i)} onMouseDown={e => e.preventDefault()} onClick={() => choose(o.value)}><span className={'mk-select-icon ' + o.tone}><o.Icon size={18} /></span><span className="mk-select-copy">{o.group && <small>{o.group}</small>}{o.label ?? o.value}</span>{o.value === value && <Check size={18} className="mk-select-check" />}</div>)}</div>}
 </div>;
}
const flattenCategories = (groups: CategoryNode[]) => groups.filter(g => !g.archived).flatMap(g => [{
  ...g,
  path: g.value,
  parentId: g.id
}, ...(g.children ?? []).filter(c => !c.archived).map(c => ({
  ...c,
  path: g.value + ' / ' + c.value,
  parentId: g.id
}))]);
const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
function CategorySelect({
  value,
  onChange,
  groups,
  includeArchived = false,
  retainedId,
  label = 'Danh mục'
}: {
  value: string;
  onChange: (v: string) => void;
  groups: CategoryNode[];
  includeArchived?: boolean;
  retainedId?: string;
  label?: string;
}) {
  const id = useId(),
    root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(''),
    [expanded, setExpanded] = useState<string[]>([]);
  const allowed = (o: CategoryItem) => !o.archived || includeArchived || o.id === retainedId;
  const selected = groups.flatMap(g => [{ ...g, path:g.value,parentId:g.id }, ...(g.children ?? []).map(c => ({ ...c,path:g.value+' / '+c.value,parentId:g.id }))]).find(o => o.id === value && allowed(o));
  const choose = (categoryId: string) => {
    onChange(categoryId);
    setOpen(false);
    trigger.current?.focus();
  };
  const show = () => {
    setQuery('');
    setExpanded(selected ? [selected.parentId] : []);
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  const q = normalize(query.trim());
  const filtered = groups.map(g => ({
    ...g,
    children: (g.children ?? []).filter(c => allowed(c) && (!q || normalize(g.value).includes(q) || normalize(c.value).includes(q)))
  })).filter(g => allowed(g) && (!q || normalize(g.value).includes(q)) || g.children.length);
  const row = (o: CategoryItem, path: string) => <button type="button" disabled={!allowed(o)} aria-pressed={value === o.id} className={'mk-category-choice ' + (value === o.id ? 'chosen' : '')} onClick={() => choose(o.id)}><span className={'mk-select-icon ' + o.tone}><o.Icon size={18} /></span><span className="mk-select-copy">{o.value}{o.archived && <small>Đã lưu trữ</small>}</span>{value === o.id && <Check size={18} className="mk-select-check" />}</button>;
  return <div className="mk-select-field" ref={root} onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
  }} onKeyDown={e => {
    if (open && e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    }
  }}>
 <span id={id + '-label'} className="mk-select-label">{label}</span>
 <button ref={trigger} type="button" aria-labelledby={id + '-label ' + id + '-value'} aria-expanded={open} aria-controls={id + '-panel'} className={'mk-select-trigger ' + (open ? 'is-open' : '')} onClick={() => open ? setOpen(false) : show()}>{selected ? <><span className={'mk-select-icon ' + selected.tone}><selected.Icon size={18} /></span><span id={id + '-value'} className="mk-select-copy">{selected.path}{selected.archived && <small>Đã lưu trữ</small>}</span></> : <><span className="mk-select-icon oat"><CircleHelp size={18} /></span><span id={id + '-value'} className="mk-select-placeholder">Chọn danh mục</span></>}<ChevronDown size={18} className={'mk-select-chevron ' + (open ? 'flipped' : '')} /></button>
 {open && <div id={id + '-panel'} className="mk-category-panel"><div className="mk-category-search"><Search size={18} /><input ref={search} aria-label="Tìm danh mục" placeholder="Tìm danh mục..." value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => {
          if (e.key === 'Enter') e.preventDefault();
        }} />{query && <button type="button" aria-label="Xóa tìm kiếm" onClick={() => {
          setQuery('');
          search.current?.focus();
        }}><X size={16} /></button>}</div><div className="mk-category-scroll">{filtered.length === 0 ? <p className="mk-category-empty">{q ? 'Không tìm thấy danh mục.' : 'Chưa có danh mục đang hoạt động.'}</p> : filtered.map((g, index) => {
          const isOpen = !!q || expanded.includes(g.id);
          return <div key={g.id}>{new Set(groups.map(item=>item.type)).size > 1 && (index === 0 || filtered[index-1].type !== g.type) && <small className="mk-category-kind-heading">{g.type === 'expense' ? 'Chi tiêu' : 'Thu nhập'}</small>}<div className="mk-category-parent">{row(g, g.value)}{g.children.length > 0 && !q && <button type="button" aria-label={(isOpen ? 'Thu gọn ' : 'Mở rộng ') + g.value} aria-expanded={isOpen} className="mk-category-toggle" onClick={() => {
                if (!q) setExpanded(old => old.includes(g.id) ? old.filter(v => v !== g.id) : [...old, g.id]);
              }}><ChevronDown size={18} className={'mk-select-chevron ' + (isOpen ? 'flipped' : '')} /></button>}</div>{isOpen && g.children.length > 0 && <div className="mk-category-children">{g.children.map(c => <React.Fragment key={c.id}>{row(c, g.value + ' / ' + c.value)}</React.Fragment>)}</div>}</div>;
        })}</div></div>}
 </div>;
}
type HistoryRow = typeof initial[number];
const newTransactionId = () => 'tx-'+crypto.randomUUID();
function trapDialogTab(e:React.KeyboardEvent<HTMLElement>){
  if(e.key!=='Tab')return;
  const nodes=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex="0"]')).filter(n=>n.tabIndex>=0&&n.getClientRects().length>0);
  if(!nodes.length){e.preventDefault();return;}
  const first=nodes[0],last=nodes[nodes.length-1];
  if(e.shiftKey&&(document.activeElement===first||!e.currentTarget.contains(document.activeElement))){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&(document.activeElement===last||!e.currentTarget.contains(document.activeElement))){e.preventDefault();first.focus();}
}
function TransactionRow({
  r,
  showDate = false,
  accountId,
  onSelect
}: {
  r: HistoryRow;
  showDate?: boolean;
  accountId?: string;
  onSelect?: (r: HistoryRow) => void;
}) {
  const { accountLabel } = useAccountDirectory();
  const { allHistoryCats } = React.useContext(CategoryDirectory);
  const k = rowKind(r),
    cat = allHistoryCats.find(c => c.id === r.categoryId);
  const displayName = cat?.value ?? r.name;
  const DisplayIcon = cat?.Icon ?? r.Icon;
  const contextualTransfer = !!accountId && k === 'transfer';
  const displayAmount = contextualTransfer ? rowAccountEffect(r, accountId!) : r.amount;
  const tone = contextualTransfer ? displayAmount < 0 ? 'red' : 'green' : k === 'income' ? 'green' : k === 'expense' ? 'red' : 'oat';
  return <button type="button" data-transaction-id={r.id} className="mk-row mk-history-row mk-selectable-row" onClick={() => onSelect?.(r)} aria-label={"Xem chi tiết " + displayName + " " + money(Math.abs(displayAmount))}><span className={'mk-icon ' + (cat?.tone ?? 'oat')}><DisplayIcon size={20} /></span><div className="mk-row-copy"><b>{displayName}</b><small>{cat?.archived ? 'Danh mục đã lưu trữ · ' : ''}{rowAccountLabel(r, accountLabel)}{r.note ? ' · ' + r.note : ''}{showDate ? ' · ' + r.date.slice(0, 5) : ''}</small></div><div className="mk-row-money"><b className={tone === 'oat' ? '' : tone + 'Text'}>{contextualTransfer ? displayAmount < 0 ? '−' : '+' : k === 'expense' ? '−' : k === 'income' ? '+' : k === 'adjustment' ? r.amount < 0 ? '−' : '+' : ''}{money(Math.abs(displayAmount))}</b>{k === 'transfer' && <small>Chuyển khoản</small>}{k === 'adjustment' && <small>Điều chỉnh</small>}</div></button>;
}
function rowAccountLabel(r: HistoryRow, accountLabel: (id?: string) => string) {
  return rowKind(r) === 'transfer'
    ? accountLabel(r.source) + ' → ' + accountLabel(r.target) + (r.fee ? ' · Phí ' + money(r.fee) : '')
    : accountLabel(r.account);
}
const emptyFilter = (): HistoryFilter => ({
  type: 'all',
  accounts: [],
  category: '',
  range: false,
  from: localDate(),
  to: localDate()
});
const historyTypes = [{
  id: 'all',
  label: 'Tất cả',
  Icon: LayoutDashboard
}, {
  id: 'expense',
  label: 'Chi tiêu',
  Icon: ArrowUpRight
}, {
  id: 'income',
  label: 'Thu nhập',
  Icon: ArrowDownLeft
}, {
  id: 'transfer',
  label: 'Chuyển khoản',
  Icon: ArrowLeftRight
}, {
  id: 'adjustment',
  label: 'Điều chỉnh',
  Icon: Wallet
}];
const units = [{
  value: 'day',
  label: 'ngày'
}, {
  value: 'week',
  label: 'tuần'
}, {
  value: 'month',
  label: 'tháng'
}, {
  value: 'year',
  label: 'năm'
}];
const prettyDate = (d: string) => d ? d.split('-').reverse().join('/') : '—';
const blankRule = (): Rule => ({
  id: '',
  kind: 'expense',
  amount: '',
  account: 'cash-1',
  target: 'bank-1',
  category: '',
  fee: '',
  feeCategory: DEFAULT_FEE_CATEGORY_ID,
  note: '',
  interval: '1',
  unit: 'month',
  start: localDate(),
  end: '',
  status: 'active',
  next: '',
  generated: []
});
const ruleName = (r: Rule, allHistoryCats: ReturnType<typeof getCategoryDirectory>['allHistoryCats']) => r.kind === 'transfer' ? 'Chuyển khoản' : allHistoryCats.find(c => c.id === r.category)?.value ?? 'Giao dịch';
const ruleFrequency = (r: Rule) => 'Mỗi ' + r.interval + ' ' + (units.find(u => u.value === r.unit)?.label ?? 'tháng');
const ruleStatus = (r: Rule) => ({
  active: 'Đang hoạt động',
  paused: 'Tạm dừng',
  ended: 'Đã kết thúc'
})[r.status];
const mockRules = (): Rule[] => [{
  ...blankRule(),
  id: 'sample-1',
  kind: 'income',
  amount: '20000000',
  account: 'bank-1',
  category: 'i011',
  note: 'Lương hàng tháng',
  start: '2026-12-01',
  next: '2027-01-01',
  generated: [{date:'2026-12-01',transactionId:'seed-tx-5'}]
}, {
  ...blankRule(),
  id: 'sample-2',
  amount: '4500000',
  account: 'bank-1',
  category: 'e021',
  note: 'Tiền nhà',
  start: '2026-12-05',
  next: '2026-12-05'
}, {
  ...blankRule(),
  id: 'sample-3',
  kind: 'transfer',
  amount: '1000000',
  account: 'bank-1',
  target: 'wallet-1',
  note: 'Nạp ví',
  start: '2026-12-07',
  next: '2026-12-07',
  status: 'paused'
}];
function Recurring({
  rules, rows, onAction, onSelect, feePreference, onFeePreference
}: {
  feePreference:string; onFeePreference:(id:string)=>void;
  rules:Rule[]; rows:HistoryRow[];
  onAction:(action:RecurringAction)=>string;
  onSelect:(row:HistoryRow)=>void;
}) {
  const { accountOptions, accountLabel } = useAccountDirectory();
  const allAccounts=React.useContext(AccountDirectory);
  const { categories, expenses, incomes, allHistoryCats } = React.useContext(CategoryDirectory);
  const ruleCategoriesActive = (r: Rule) => r.kind === 'transfer' ? Number(r.fee) <= 0 || !!resolveFeeCategory(categories,r.feeCategory) : canUseCategory(categories,r.category,r.kind === 'income' ? 'income' : 'expense');
  const ruleAccountsActive = (r: Rule) => accountOptions.some(a => a.value === r.account) && (r.kind !== 'transfer' || accountOptions.some(a => a.value === r.target) && r.account !== r.target);
  const [form, setForm] = useState<Rule | null>(null),
    [detailId, setDetailId] = useState<string | null>(null),
    [status, setStatus] = useState('all'),
    [error, setError] = useState(''),
    [backfill, setBackfill] = useState<string[] | null>(null),
    [selected, setSelected] = useState<string[]>([]),
    [del, setDel] = useState(false);
  const detail=rules.find(r=>r.id===detailId)??null;
  const baseline = useRef('');
  const previewDay=useRef('');
  const submitting=useRef(false);
  const closeRef=useRef<HTMLButtonElement>(null);
  const detailCloseRef=useRef<HTMLButtonElement>(null);
  const returnFocus=useRef<HTMLElement|null>(null);
  const openForm=!!form,openDetail=!!detail;
  useEffect(()=>{
    if(openForm)closeRef.current?.focus();
    else if(openDetail)detailCloseRef.current?.focus();
    else if(returnFocus.current){const el=returnFocus.current;returnFocus.current=null;if(el.isConnected)el.focus({preventScroll:true});}
  },[openForm,openDetail]);
  const closeDetail=()=>{setDetailId(null);setError('');setDel(false);};
  const [feeReplacement, setFeeReplacement] = useState(false);
  const update = (patch: Partial<Rule>) => setForm(old => old ? {
    ...old,
    ...patch
  } : old);
  const startForm = (r?: Rule) => {
    if (!accountOptions.length) return;
    const v = r ? {
      ...r
    } : { ...blankRule(), feeCategory: resolveFeeCategory(categories,feePreference) ?? '', account: accountOptions[0]?.value ?? '', target: accountOptions[1]?.value ?? '' };
    baseline.current = JSON.stringify(v);
    submitting.current=false;
    if(!returnFocus.current)returnFocus.current=document.activeElement as HTMLElement;
    setFeeReplacement(!resolveFeeCategory(categories,v.feeCategory));
    setForm(v);
    setDetailId(null);
    setError('');
    setBackfill(null);
  };
  const close = () => {
    if (form && JSON.stringify(form) !== baseline.current && !window.confirm('Bỏ thay đổi chưa lưu?')) return;
    setForm(null);
    setBackfill(null);
    setError('');
  };
  const commit=(r:Rule,selectedDates:string[])=>{
    if(submitting.current)return;
    const today=localDate();
    if(!r.id&&backfill&&previewDay.current!==today){
      const plan=planCreation(r,today);
      if(plan.error){setBackfill(null);setError(plan.error);return;}
      previewDay.current=today;setBackfill(plan.past);setSelected(old=>old.filter(d=>plan.past.includes(d)));
      setError('Ngày đã thay đổi. Kiểm tra lại các kỳ trước khi xác nhận.');return;
    }
    const action:RecurringAction=r.id?{type:'edit',rule:r}:{type:'create',rule:{...r,id:'rule-'+crypto.randomUUID()},selected:selectedDates};
    submitting.current=true;
    const failure=onAction(action);
    if(failure){submitting.current=false;setError(failure);return;}
    if(r.kind==='transfer'&&Number(r.fee)>0&&feeReplacement)onFeePreference(r.feeCategory);
    setForm(null);setBackfill(null);setDetailId(null);setError('');
  };
  const submit=(e:React.FormEvent)=>{
    e.preventDefault();
    if(!form||submitting.current)return;
    const reason=validateRule(form,allAccounts,categories);
    if(reason){setError(reason);return;}
    if(!form.id){
      const today=localDate(),plan=planCreation(form,today);
      if(plan.error){setError(plan.error);return;}
      if(plan.past.length){previewDay.current=today;setBackfill(plan.past);setSelected([]);setError('');return;}
    }
    commit(form,[]);
  };
  const changeStatus=(r:Rule)=>{
    if(r.status==='paused'&&(!ruleAccountsActive(r)||!ruleCategoriesActive(r)))return;
    const failure=onAction({type:r.status==='active'?'pause':'resume',id:r.id});
    setError(failure);
  };
  const visible = rules.filter(r => status === 'all' || r.status === status).sort((a, b) => (a.status === 'active' ? 0 : a.status === 'paused' ? 1 : 2) - (b.status === 'active' ? 0 : b.status === 'paused' ? 1 : 2) || (a.next || '9999').localeCompare(b.next || '9999'));
  return <div className="mk-recurring"><div className="mk-recurring-top"><div><h2>Giao dịch định kỳ</h2><small>Tự động ghi nhận khi đến kỳ</small></div><button className="mk-primary" disabled={!accountOptions.length} onClick={() => startForm()}><Plus size={18} />Thêm</button></div>{!accountOptions.length && <p className="mk-warning"><Info size={18} />Thêm hoặc khôi phục tài khoản trong mục Tài khoản trước khi tạo định kỳ.</p>}<div className="mk-recurring-tabs">{[['all', 'Tất cả'], ['active', 'Hoạt động'], ['paused', 'Tạm dừng'], ['ended', 'Kết thúc']].map(([v, l]) => <button key={v} className={status === v ? 'chosen' : ''} onClick={() => setStatus(v)}>{l}</button>)}</div><div className="mk-recurring-scroll" tabIndex={0} aria-label="Danh sách định kỳ">{visible.length ? visible.map(r => <button className="mk-card mk-rule-card" key={r.id} onClick={() => {
        returnFocus.current=document.activeElement as HTMLElement;
        setDetailId(r.id);
        setError('');setDel(false);
      }}><div className="mk-rule-top"><span className={'mk-icon ' + (allHistoryCats.find(c => c.id === r.category)?.tone ?? 'oat')}><Calendar size={20} /></span><div><b>{ruleName(r, allHistoryCats)}</b><small>{allHistoryCats.find(c => c.id === (r.kind === 'transfer' ? Number(r.fee)>0 ? r.feeCategory : '' : r.category))?.archived ? 'Danh mục đã lưu trữ · ' : ''}{r.kind === 'transfer' ? accountLabel(r.account) + ' → ' + accountLabel(r.target) : accountLabel(r.account)} · {ruleFrequency(r)}</small></div><strong className={r.kind === 'expense' ? 'redText' : r.kind === 'income' ? 'greenText' : ''}>{r.kind === 'expense' ? '−' : r.kind === 'income' ? '+' : ''}{money(Number(r.amount))}</strong></div><div className="mk-rule-bottom"><span className={'mk-rule-status ' + r.status}>{ruleStatus(r)}</span><small>{r.status === 'active' ? 'Kỳ tiếp theo: ' + prettyDate(r.next) : r.status === 'paused' ? 'Không tự động ghi nhận' : 'Đã hoàn tất'}</small><ChevronRight size={16} /></div></button>) : <div className="mk-card mk-history-empty"><NekoMascot mood="curious" className="mk-neko-empty" /><h2>Chưa có quy tắc</h2><p>Thêm giao dịch định kỳ để giảm thao tác nhập liệu.</p><button className="mk-primary" disabled={!accountOptions.length} onClick={() => startForm()}>Thêm định kỳ</button></div>}</div>
 {detail && <div className="mk-overlay mk-detail-overlay" onClick={closeDetail}><section className="mk-detail-panel" role="dialog" aria-modal="true" aria-label="Chi tiết định kỳ" onClick={e=>e.stopPropagation()} onKeyDown={e=>{trapDialogTab(e);if(e.key==='Escape'){if(del)setDel(false);else closeDetail();}}}><div className="mk-section"><h2>Chi tiết định kỳ</h2><button ref={detailCloseRef} aria-label="Đóng" onClick={closeDetail}><X /></button></div><div className="mk-detail-hero"><Calendar size={28} /><span>{ruleName(detail, allHistoryCats)}</span><strong>{money(Number(detail.amount))}</strong><span className={'mk-rule-status ' + detail.status}>{ruleStatus(detail)}</span></div><dl className="mk-detail-fields"><dt>Tần suất</dt><dd>{ruleFrequency(detail)}</dd><dt>Tài khoản</dt><dd>{accountLabel(detail.account)}</dd>{detail.kind === 'transfer' ? <><dt>Tài khoản đích</dt><dd>{accountLabel(detail.target)}</dd><dt>Phí</dt><dd>{money(Number(detail.fee || 0))}</dd>{Number(detail.fee)>0 && <><dt>Danh mục phí</dt><dd>{allHistoryCats.find(c=>c.id===detail.feeCategory)?.path ?? '—'}{allHistoryCats.find(c=>c.id===detail.feeCategory)?.archived ? ' · Đã lưu trữ' : ''}</dd></>}</> : <><dt>Danh mục</dt><dd>{allHistoryCats.find(c => c.id === detail.category)?.path}{allHistoryCats.find(c => c.id === detail.category)?.archived ? ' · Đã lưu trữ' : ''}</dd></>}<dt>Bắt đầu</dt><dd>{prettyDate(detail.start)}</dd><dt>Kết thúc</dt><dd>{detail.end ? prettyDate(detail.end) : 'Không giới hạn'}</dd><dt>Kỳ tiếp theo</dt><dd>{detail.status === 'active' ? prettyDate(detail.next) : '—'}</dd><dt>Ghi chú</dt><dd>{detail.note || '—'}</dd></dl><div className="mk-occurrence-history"><h3>Lịch sử đã tạo</h3>{detail.generated.length?detail.generated.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(item=>{
    const row=rows.find(r=>r.id===item.transactionId);
    return row?<button type="button" key={item.date} className="mk-occurrence-link" onClick={()=>{const trigger=returnFocus.current;closeDetail();returnFocus.current=null;trigger?.focus({preventScroll:true});onSelect(row);}}><span>{prettyDate(item.date)} · Đã ghi nhận</span><ChevronRight size={18}/></button>:<p key={item.date}>{prettyDate(item.date)} · Giao dịch đã xóa</p>;
  }):<p>Chưa có giao dịch được tạo.</p>}</div>{error&&<p role="alert" className="redText">{error}</p>}{del ? <div className="mk-delete-confirm"><h3>Xóa quy tắc?</h3><p>Các giao dịch đã tạo vẫn được giữ nguyên.</p><div className="mk-detail-actions"><button onClick={() => setDel(false)}>Hủy</button><button className="mk-delete-button" onClick={() => {
              const failure=onAction({type:'delete',id:detail.id});
              if(failure)setError(failure);else closeDetail();
            }}>Xác nhận xóa</button></div></div> : <div className="mk-detail-actions">{detail.status !== 'ended' && <><button className="mk-primary" disabled={!accountOptions.length} onClick={() => startForm(detail)}><Pencil size={18} /> Chỉnh sửa</button><button disabled={detail.status === 'paused' && (!ruleAccountsActive(detail) || !ruleCategoriesActive(detail))} onClick={() => changeStatus(detail)}>{detail.status === 'active' ? 'Tạm dừng' : 'Tiếp tục'}</button>{detail.status === 'paused' && !ruleAccountsActive(detail) && <p className="mk-warning">Khôi phục hoặc đổi tài khoản đã lưu trữ trước khi tiếp tục.</p>}{detail.status === 'paused' && !ruleCategoriesActive(detail) && <p className="mk-warning">Khôi phục hoặc đổi danh mục đã lưu trữ trước khi tiếp tục.</p>}</>}<button className="mk-detail-delete" onClick={() => setDel(true)}><Trash2 size={18} /> Xóa quy tắc</button></div>}</section></div>}
 {form && <div className="mk-overlay" onClick={close}><form className="mk-dialog mk-recurring-form" role="dialog" aria-modal="true" aria-label="Quy tắc định kỳ" onClick={e=>e.stopPropagation()} onSubmit={submit} onKeyDown={e=>{trapDialogTab(e);if(e.key==='Escape')close();}}><div className="mk-section"><h2>{form.id ? 'Chỉnh sửa định kỳ' : 'Thêm định kỳ'}</h2><button ref={closeRef} type="button" aria-label="Đóng" onClick={close}><X /></button></div>{backfill ? <><h3>Các kỳ đã qua</h3><p>Chọn các kỳ cần ghi nhận. Bỏ qua những kỳ đã nhập thủ công.</p><div className="mk-backfill"><button type="button" onClick={() => setSelected(selected.length === backfill.length ? [] : backfill)}>{selected.length === backfill.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</button>{backfill.map(d => <label key={d}><input type="checkbox" checked={selected.includes(d)} onChange={e => setSelected(old => e.target.checked ? [...old, d] : old.filter(v => v !== d))} />{prettyDate(d)} · {money(Number(form.amount))}</label>)}</div><button type="button" className="mk-primary" onClick={()=>commit(form,selected)}>Xác nhận ({selected.length} kỳ quá khứ)</button><button type="button" onClick={()=>{setBackfill(null);setError('');}}>Quay lại</button>{error&&<p role="alert" className="redText">{error}</p>}</> : <><div className="mk-types">{[['expense', 'Chi tiêu'], ['income', 'Thu nhập'], ['transfer', 'Chuyển khoản']].map(([v, l]) => <button type="button" key={v} disabled={v === 'transfer' && accountOptions.length < 2} className={form.kind === v ? 'active' : ''} onClick={()=>{if(v!==form.kind)update({kind:v,category:''});}}>{l}</button>)}</div>{accountOptions.length < 2 && <small>Chuyển khoản cần ít nhất 2 tài khoản hoạt động.</small>}<label className="mk-amount-box">Số tiền<div className="mk-amount-field"><input inputMode="numeric" aria-label="Số tiền" value={formatDigits(form.amount)} placeholder="0" onChange={e => update({
                amount: e.target.value.replace(/\D/g, '')
              })} /><span>₫</span></div></label><MonekoSelect label={form.kind === 'transfer' ? 'Tài khoản nguồn' : 'Tài khoản'} value={form.account} options={accountOptions} onChange={v => update({
            account: v,
            target: v === form.target ? (accountOptions.find(a => a.value !== v)?.value ?? '') : form.target
          })} />{form.kind === 'transfer' ? <><MonekoSelect label="Tài khoản đích" value={form.target} options={accountOptions.filter(a => a.value !== form.account)} onChange={v => update({
              target: v
            })} /><label>Phí chuyển tiền<input inputMode="numeric" value={formatDigits(form.fee)} onChange={e => update({
                fee: e.target.value.replace(/\D/g, '')
              })} /></label>{Number(form.fee) > 0 && (!feeReplacement && resolveFeeCategory(categories,form.feeCategory) ? <small>Danh mục phí: {allHistoryCats.find(c => c.id === form.feeCategory)?.path}</small> : <CategorySelect label="Danh mục phí" value={form.feeCategory} groups={expenses} onChange={v=>update({feeCategory:v})}/>)}</> : <CategorySelect key={form.kind} value={form.category} groups={form.kind === 'income' ? incomes : expenses} onChange={v => update({
            category: v
          })} />}<label>Ghi chú (không bắt buộc)<textarea rows={2} value={form.note} onChange={e => update({
              note: e.target.value
            })} /></label><div className="mk-recurring-schedule"><h3><Calendar size={18} /> Lịch định kỳ</h3><div className="mk-cycle"><label>Lặp mỗi<input inputMode="numeric" value={form.interval} onChange={e => update({
                  interval: e.target.value.replace(/\D/g, '')
                })} /></label><span className="mk-cycle-text">{ruleFrequency(form)}</span></div><div className="mk-cycle-units">{units.map(u => <button type="button" key={u.value} className={form.unit === u.value ? 'chosen' : ''} onClick={() => update({
                unit: u.value
              })}>{u.label}</button>)}</div><label>Ngày bắt đầu<input type="date" value={form.start} onChange={e => update({
                start: e.target.value
              })} /></label><label>Ngày kết thúc (không bắt buộc)<input type="date" min={form.start} value={form.end} onChange={e => update({
                end: e.target.value
              })} /></label><small>Tự động ghi nhận khi đến kỳ trong phiên prototype. {form.id ? 'Kỳ đến hạn hôm nay dùng cấu hình cũ; thay đổi áp dụng từ kỳ sau hôm nay.' : 'Nếu hôm nay là kỳ đến hạn, tạo giao dịch ngay.'}</small></div>{error && <p role="alert" className="redText">{error}</p>}<button className="mk-primary" type="submit">Lưu quy tắc</button></>}</form></div>}</div>;
}
function History({
  rows,
  onAdd,
  onSelect,
  rules,
  onRuleAction,
  feePreference,
  onFeePreference
}: {
  feePreference: string;
  onFeePreference: (id:string) => void;
  rows: HistoryRow[];
  onAdd: () => void;
  onSelect: (r: HistoryRow) => void;
  rules: Rule[];
  onRuleAction:(action:RecurringAction)=>string;
}) {
  const { allAccountOptions: accountOptions, accountLabel } = useAccountDirectory();
  const { categories, expenses, incomes, allHistoryCats } = React.useContext(CategoryDirectory);
  const [month, setMonth] = useState(localDate().slice(0, 7)),
    [query, setQuery] = useState(''),
    [tab, setTab] = useState('history');
  const [filter, setFilter] = useState<HistoryFilter>(emptyFilter);
  const [draft, setDraft] = useState<HistoryFilter>(emptyFilter);
  const [filterOpen, setFilterOpen] = useState(false);
  const [monthOpen, setMonthOpen] = useState(false),
    [pickerYear, setPickerYear] = useState(Number(month.slice(0, 4)));
  const monthRoot = useRef<HTMLDivElement>(null),
    monthButton = useRef<HTMLButtonElement>(null);
  const custom = filter.range,
    from = filter.from,
    to = filter.to;
  const validDraft = !draft.range || validDate(draft.from) && validDate(draft.to) && draft.from <= draft.to;
  const closeMonth = () => {
    setMonthOpen(false);
    monthButton.current?.focus();
  };
  useEffect(() => {
    if (!monthOpen) return;
    const outside = (e: PointerEvent) => {
      if (!monthRoot.current?.contains(e.target as Node)) setMonthOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [monthOpen]);
  const selectMonth = (m: string) => {
    setMonth(m);
    setFilter(old => ({
      ...old,
      range: false
    }));
    closeMonth();
  };
  const periodLabel = custom ? from.split('-').reverse().join('/') + ' – ' + to.split('-').reverse().join('/') : 'Tháng ' + Number(month.slice(5)) + ', ' + month.slice(0, 4);
  const filterRoot = useRef<HTMLDivElement>(null),
    filterTrigger = useRef<HTMLButtonElement>(null),
    filterPanel = useRef<HTMLDivElement>(null),
    scrollRef = useRef<HTMLDivElement>(null);
  const count = Number(filter.type !== 'all') + Number(filter.accounts.length > 0) + Number(!!filter.category) + Number(custom);
  const closeFilter = () => {
    setFilterOpen(false);
    filterTrigger.current?.focus();
  };
  const openFilter = () => {
    setDraft({
      ...filter,
      accounts: [...filter.accounts]
    });
    setFilterOpen(true);
  };
  useEffect(() => {
    if (!filterOpen) return;
    filterPanel.current?.focus();
    const outside = (e: PointerEvent) => {
      if (!filterRoot.current?.contains(e.target as Node)) setFilterOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [filterOpen]);
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: 0
    });
  }, [month, custom, from, to, query, filter]);
  const shift = (n: number) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    setMonth(d.toISOString().slice(0, 7));
    setFilter(old => ({
      ...old,
      range: false
    }));
  };
  const visible = filterTransactions(rows,month,query,filter,categories);
  const { income, expense } = summarizeRows(visible, r => feeMatches(r, filter, categories));
  const days = [...new Set(visible.map(r => r.date))];
  return <div className="mk-history"><div className="mk-history-tabs"><button className={tab === 'history' ? 'active' : ''} onClick={() => setTab('history')}>Lịch sử</button><button className={tab === 'recurring' ? 'active' : ''} onClick={() => setTab('recurring')}>Định kỳ</button></div>{tab === 'recurring' ? <Recurring rules={rules} rows={rows} onAction={onRuleAction} onSelect={onSelect} feePreference={feePreference} onFeePreference={onFeePreference} /> : <>
 <section className="mk-card mk-history-period"><div className="mk-period-bar mk-period-compact"><button type="button" aria-label="Tháng trước" disabled={custom} onClick={() => shift(-1)}><ChevronRight size={20} style={{
              transform: 'rotate(180deg)'
            }} /></button><div className="mk-month-root" ref={monthRoot}><button ref={monthButton} className="mk-month-button" aria-label="Chọn tháng và năm" aria-expanded={monthOpen} onClick={() => {
              setPickerYear(Number(month.slice(0, 4)));
              setMonthOpen(v => !v);
            }}><Calendar size={18} /><span>{periodLabel}</span><ChevronDown size={16} /></button>{monthOpen && <><div className="mk-month-scrim" onClick={closeMonth} /><div className="mk-month-popover" role="dialog" aria-label="Chọn tháng và năm" onKeyDown={e => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  closeMonth();
                }
              }}><div className="mk-month-year"><button aria-label="Năm trước" onClick={() => setPickerYear(y => y - 1)}><ChevronRight size={18} style={{
                      transform: 'rotate(180deg)'
                    }} /></button><strong>{pickerYear}</strong><button aria-label="Năm sau" onClick={() => setPickerYear(y => y + 1)}><ChevronRight size={18} /></button></div><div className="mk-month-grid">{Array.from({
                    length: 12
                  }, (_, i) => i + 1).map(m => {
                    const v = String(pickerYear) + '-' + String(m).padStart(2, '0');
                    return <button key={m} aria-pressed={!custom && month === v} className={!custom && month === v ? 'chosen' : ''} onClick={() => selectMonth(v)}>Tháng {m}</button>;
                  })}</div><button className="mk-month-now" onClick={() => selectMonth(localDate().slice(0, 7))}>Tháng hiện tại</button></div></>}</div><button type="button" aria-label="Tháng sau" disabled={custom} onClick={() => shift(1)}><ChevronRight size={20} /></button></div><div className="mk-history-totals"><div><small>Thu nhập</small><strong className="greenText">{money(income)}</strong></div><div><small>Chi tiêu</small><strong className="redText">{money(expense)}</strong></div></div></section>
 <div className="mk-history-toolbar"><div className="mk-history-search"><Search size={18} /><input aria-label="Tìm ghi chú" placeholder="Tìm ghi chú..." value={query} onChange={e => setQuery(e.target.value)} />{query && <button aria-label="Xóa tìm kiếm" onClick={() => setQuery('')}><X size={18} /></button>}</div>
 <div ref={filterRoot} className="mk-filter-anchor"><button ref={filterTrigger} className={'mk-filter-trigger ' + (count ? 'chosen' : '')} aria-label={'Bộ lọc' + (count ? ', ' + count + ' điều kiện' : '')} aria-expanded={filterOpen} aria-controls="mk-filter-panel" onClick={() => filterOpen ? closeFilter() : openFilter()}><SlidersHorizontal size={20} /><span>Bộ lọc</span>{count > 0 && <b className="mk-filter-count">{count}</b>}</button>
 {filterOpen && <><div className="mk-filter-scrim" onClick={closeFilter} /><div id="mk-filter-panel" ref={filterPanel} tabIndex={-1} role="dialog" aria-label="Bộ lọc giao dịch" className="mk-filter-panel" onKeyDown={e => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                closeFilter();
              }
            }}><div className="mk-filter-heading"><h2>Bộ lọc</h2><button aria-label="Đóng bộ lọc" onClick={closeFilter}><X size={20} /></button></div>
 <div className="mk-filter-body"><div className="mk-filter-label">Thời gian</div><div className="mk-filter-types"><button aria-pressed={!draft.range} className={!draft.range ? 'chosen' : ''} onClick={() => setDraft(old => ({
                    ...old,
                    range: false
                  }))}>Theo tháng đang xem</button><button aria-pressed={draft.range} className={draft.range ? 'chosen' : ''} onClick={() => setDraft(old => ({
                    ...old,
                    range: true
                  }))}>Khoảng ngày tùy chỉnh</button></div>{draft.range && <div className="mk-period-range mk-filter-range"><label>Từ ngày<input type="date" value={draft.from} onChange={e => setDraft(old => ({
                      ...old,
                      from: e.target.value
                    }))} /></label><label>Đến ngày<input type="date" value={draft.to} onChange={e => setDraft(old => ({
                      ...old,
                      to: e.target.value
                    }))} /></label>{!validDraft && <p role="alert" className="redText">Chọn khoảng ngày hợp lệ.</p>}</div>}<div className="mk-filter-label">Loại giao dịch</div><div className="mk-filter-types">{historyTypes.map(t => <button key={t.id} type="button" aria-pressed={draft.type === t.id} className={draft.type === t.id ? 'chosen' : ''} onClick={() => setDraft(old => ({
                    ...old,
                    type: t.id,
                    category: categoryTypeMatches(categories, old.category, t.id) ? old.category : ''
                  }))}><t.Icon size={16} />{t.label}</button>)}</div>
 <div className="mk-filter-label">Tài khoản</div><div className="mk-filter-accounts"><button type="button" aria-pressed={!draft.accounts.length} onClick={() => setDraft(old => ({
                    ...old,
                    accounts: []
                  }))}><span className={'mk-filter-checkbox ' + (!draft.accounts.length ? 'checked' : '')}>{!draft.accounts.length && <Check size={14} />}</span><span>Tất cả tài khoản</span></button>{accountOptions.map(o => <button type="button" key={o.value} aria-pressed={draft.accounts.includes(o.value)} onClick={() => setDraft(old => ({
                    ...old,
                    accounts: old.accounts.includes(o.value) ? old.accounts.filter(a => a !== o.value) : [...old.accounts, o.value]
                  }))}><span className={'mk-filter-checkbox ' + (draft.accounts.includes(o.value) ? 'checked' : '')}>{draft.accounts.includes(o.value) && <Check size={14} />}</span><span className={'mk-select-icon ' + o.tone}><o.Icon size={18} /></span><span>{o.label}</span></button>)}</div>
 {draft.type !== 'transfer' && draft.type !== 'adjustment' && <div className="mk-filter-category"><div className="mk-filter-label">Danh mục</div>{draft.type === 'all' && <small>Chi tiêu hoặc thu nhập</small>}<CategorySelect includeArchived key={draft.type} value={draft.category} groups={draft.type === 'income' ? incomes : draft.type === 'expense' ? expenses : [...expenses, ...incomes]} onChange={v => setDraft(old => ({
                    ...old,
                    category: v
                  }))} />{draft.category && <button className="mk-filter-clear-category" onClick={() => setDraft(old => ({
                    ...old,
                    category: ''
                  }))}>Tất cả danh mục <X size={14} /></button>}<small>Chọn danh mục cha bao gồm các danh mục con.</small></div>}</div>
 <div className="mk-filter-actions"><button className="mk-filter-reset" onClick={() => setDraft(emptyFilter())}>Đặt lại</button><button className="mk-primary" disabled={!validDraft} onClick={() => {
                  setFilter({
                    ...draft,
                    accounts: draft.accounts.length === accountOptions.length ? [] : draft.accounts
                  });
                  closeFilter();
                }}>Áp dụng</button></div></div></>}</div></div>
 {count > 0 && <div className="mk-filter-chips">{custom && <button onClick={() => setFilter(old => ({
          ...old,
          range: false
        }))}>Khoảng tùy chỉnh<X size={14} /></button>}{filter.type !== 'all' && <button onClick={() => setFilter(old => ({
          ...old,
          type: 'all'
        }))}>{historyTypes.find(t => t.id === filter.type)?.label}<X size={14} /></button>}{filter.accounts.map(a => <button key={a} onClick={() => setFilter(old => ({
          ...old,
          accounts: old.accounts.filter(v => v !== a)
        }))}>{accountLabel(a)}<X size={14} /></button>)}{filter.category && <button onClick={() => setFilter(old => ({
          ...old,
          category: ''
        }))}>{allHistoryCats.find(c => c.id === filter.category)?.path ?? 'Danh mục'}{allHistoryCats.find(c => c.id === filter.category)?.archived ? ' · Đã lưu trữ' : ''}<X size={14} /></button>}<button className="mk-filter-clear" onClick={() => setFilter(emptyFilter())}>Xóa bộ lọc</button></div>}
 <div className="mk-history-count">{visible.length} giao dịch</div>
 <div ref={scrollRef} className="mk-history-scroll" role="region" aria-label="Danh sách giao dịch" tabIndex={0}>{days.length ? days.map(day => <section className="mk-history-day" key={day}><h2>{isoDate(day) === localDate() ? 'Hôm nay, ' : isoDate(day) === localDate(-1) ? 'Hôm qua, ' : ''}{day}</h2><div className="mk-card mk-history-list">{visible.filter(r => r.date === day).map(r => <TransactionRow key={r.id} r={r} onSelect={onSelect} />)}</div></section>) : <section className="mk-card mk-history-empty"><NekoMascot mood="curious" className="mk-neko-empty" /><h2>{query || count ? 'Không tìm thấy giao dịch' : 'Chưa có giao dịch trong kỳ'}</h2><p>{query || count ? 'Thử thay đổi điều kiện tìm kiếm hoặc bộ lọc.' : 'Thêm giao dịch hoặc chọn khoảng thời gian khác.'}</p><button className="mk-primary" onClick={query || count ? () => {
            setQuery('');
            setFilter(emptyFilter());
          } : onAdd}>{query || count ? 'Xóa bộ lọc và tìm kiếm' : 'Thêm giao dịch'}</button></section>}</div></>}</div>;
}

function AccountsList({ balances, total, onSelect, onAdd }: {
  balances: Record<string, number>;
  total: number;
  onSelect: (id: string) => void;
  onAdd: () => void;
}) {
  const { accountOptions, allAccountOptions } = useAccountDirectory();
  const [showArchived, setShowArchived] = useState(false);
  const archived = allAccountOptions.filter(a => a.archived);
  return <div className="mk-accounts">
    <section className="mk-accounts-total" aria-label="Tổng số dư tài khoản">
      <div className="mk-balance-data">
        <span className="mk-eyebrow"><Wallet size={20} />Tổng số dư</span>
        <strong>{money(total)}</strong>
        <small>{accountOptions.length} tài khoản · Số dư hiện tại</small>
      </div>
      <NekoMascot mood="calm" className="mk-neko-balance" />
    </section>
    <div className="mk-account-list-actions"><button type="button" className="mk-primary" onClick={onAdd}><Plus size={18} />Thêm tài khoản</button></div>
    {!accountOptions.length && <div className="mk-card mk-history-empty"><NekoMascot mood="curious" className="mk-neko-empty" /><h2>Chưa có tài khoản hoạt động</h2><p>Thêm tài khoản hoặc khôi phục tài khoản đã lưu trữ.</p></div>}
    <div className="mk-account-groups">
      {accountGroups.map(group => {
        const accounts = accountOptions.filter(a => a.type === group.type);
        if (!accounts.length) return null;
        const subtotal = accounts.reduce((sum, a) => sum + (balances[a.value] ?? 0), 0);
        return <section key={group.type} className="mk-card mk-account-group" aria-label={group.label}>
          <div className="mk-account-group-heading">
            <div><h2>{group.label}</h2><small>{accounts.length} tài khoản</small></div>
            <strong className={subtotal < 0 ? 'redText' : ''}>{money(subtotal)}</strong>
          </div>
          {accounts.map(a => <button type="button" className="mk-account-row" key={a.value} onClick={() => onSelect(a.value)} aria-label={'Xem tài khoản ' + a.label + ', số dư ' + money(balances[a.value] ?? 0)}>
            <span className={'mk-icon ' + a.tone}><a.Icon size={22} /></span>
            <span className="mk-account-row-name"><b>{a.label}</b><small>Số dư hiện tại</small></span>
            <strong className={(balances[a.value] ?? 0) < 0 ? 'redText' : ''}>{money(balances[a.value] ?? 0)}</strong>
            <ChevronRight size={18} className="mk-account-chevron" />
          </button>)}
        </section>;
      })}
    </div>
    {archived.length > 0 && <section className="mk-card mk-account-archived">
      <button type="button" className="mk-archived-trigger" aria-expanded={showArchived} onClick={() => setShowArchived(v => !v)}><Archive size={20} /><span>Tài khoản đã lưu trữ ({archived.length})</span><ChevronDown size={18} /></button>
      {showArchived && archived.map(a => <button type="button" key={a.value} className="mk-account-row" onClick={() => onSelect(a.value)}><span className={'mk-icon ' + a.tone}><a.Icon size={22} /></span><span className="mk-account-row-name"><b>{a.label}</b><small>{accountTypeLabel(a.type)}</small></span><strong>{money(balances[a.value] ?? 0)}</strong><ChevronRight size={18} className="mk-account-chevron" /></button>)}
    </section>}
  </div>;
}

function AccountDetail({ account, balance, rows, message, onClose, onSelectTransaction, onTransfer, onEdit, onAdjust, onAction }: {
  account: PrototypeAccount;
  balance: number;
  rows: HistoryRow[];
  message: string;
  onClose: () => void;
  onSelectTransaction: (r: HistoryRow) => void;
  onTransfer: (id: string) => void;
  onEdit: () => void;
  onAdjust: (id: string) => void;
  onAction: (action: AccountAction) => void;
}) {
  const { accountLabel, accountOptions } = useAccountDirectory();
  const [optionsOpen, setOptionsOpen] = useState(false);
  const titleId = useId();
  const menuId = useId();
  const triggerId = useId();
  const panel = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const optionsRoot = useRef<HTMLDivElement>(null);
  const optionsTrigger = useRef<HTMLButtonElement>(null);
  const editAction = useRef<HTMLButtonElement>(null);
  const menuItems = () => Array.from(optionsRoot.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);
  const closeOptions = (restoreFocus = false) => {
    setOptionsOpen(false);
    if (restoreFocus) optionsTrigger.current?.focus();
  };
  useEffect(() => {
    if (!optionsOpen) return;
    menuItems()[0]?.focus();
    const outside = (event: PointerEvent) => {
      // Backdrop clicks are handled by the overlay so one click dismisses only one layer.
      if (panel.current?.contains(event.target as Node) && !optionsRoot.current?.contains(event.target as Node)) setOptionsOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [optionsOpen]);
  useEffect(() => {
    const previous = document.activeElement;
    closeButton.current?.focus();
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus(); };
  }, []);
  const history = rows.filter(r => belongsToAccount(r, account.value)).sort((a, b) => isoDate(b.date).localeCompare(isoDate(a.date)));
  const days = [...new Set(history.map(r => r.date))];
  return <div className="mk-overlay mk-detail-overlay" onClick={() => optionsOpen ? closeOptions(true) : onClose()}>
    <section ref={panel} className="mk-detail-panel mk-account-detail" role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={e => e.stopPropagation()} onKeyDown={e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (optionsOpen) { closeOptions(true); return; }
        onClose();
      }
      if (e.key === 'Tab') {
        const focusable = Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex="0"]') ?? []);
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first && last) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last && first) { e.preventDefault(); first.focus(); }
      }
    }}>
      <div className="mk-section mk-account-detail-header">
        <h2 id={titleId}>Chi tiết tài khoản</h2>
        <div className="mk-account-header-actions">
          <div className="mk-account-overflow" ref={optionsRoot} onBlur={e => {
            if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOptionsOpen(false);
          }}>
            <button type="button" ref={optionsTrigger} id={triggerId} className="mk-account-overflow-trigger" aria-label="Tùy chọn tài khoản" aria-haspopup="menu" aria-expanded={optionsOpen} aria-controls={optionsOpen ? menuId : undefined} onClick={() => optionsOpen ? closeOptions(true) : setOptionsOpen(true)} onKeyDown={e => {
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOptionsOpen(true); }
            }}><Ellipsis size={24} aria-hidden="true" /></button>
            {optionsOpen && <div id={menuId} role="menu" aria-labelledby={triggerId} className="mk-account-overflow-menu" onKeyDown={e => {
              if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeOptions(true); }
              else if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
                e.preventDefault();
                const items = menuItems();
                const index = items.findIndex(item => item === document.activeElement);
                const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (index + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
                items[next]?.focus();
              }
              else if (e.key === 'Tab') {
                e.preventDefault();
                e.stopPropagation();
                setOptionsOpen(false);
                if (e.shiftKey) optionsTrigger.current?.focus();
                else closeButton.current?.focus();
              }
            }}>
              {!account.archived && <><button type="button" role="menuitem" tabIndex={-1} ref={editAction} className="mk-account-overflow-item" onClick={() => { closeOptions(); onEdit(); }}><Pencil size={18} aria-hidden="true" />Chỉnh sửa tài khoản</button>
              <button type="button" role="menuitem" tabIndex={-1} className="mk-account-overflow-item" onClick={() => { closeOptions(); onAction('archive'); }}><Archive size={18} />Lưu trữ tài khoản</button></>}
              {account.archived && <button type="button" role="menuitem" tabIndex={-1} className="mk-account-overflow-item" onClick={() => { closeOptions(); onAction('restore'); }}><ArchiveRestore size={18} />Khôi phục tài khoản</button>}
              <button type="button" role="menuitem" tabIndex={-1} className="mk-account-overflow-item mk-account-destructive" onClick={() => { closeOptions(); onAction('delete'); }}><Trash2 size={18} />Xóa tài khoản</button>
            </div>}
          </div>
          <button type="button" ref={closeButton} className="mk-account-detail-close" aria-label="Đóng chi tiết tài khoản" onClick={onClose}><X size={24} /></button>
        </div>
      </div>
      {message.startsWith('Đã ') && <div role="status" className="mk-message mk-neko-success"><NekoMascot mood="happy" className="mk-neko-toast" />{message}</div>}
      <div className="mk-detail-hero mk-account-hero">
        <span className={'mk-icon ' + account.tone}><account.Icon size={28} /></span>
        <h3>{accountLabel(account.value)}</h3>
        <small>Số dư hiện tại</small>
        <strong className={balance < 0 ? 'redText' : ''}>{money(balance)}</strong>
      </div>
      <dl className="mk-detail-fields"><dt>Loại tài khoản</dt><dd>{accountTypeLabel(account.type)}</dd><dt>Tiền tệ</dt><dd>VND</dd><dt>Số dư ban đầu</dt><dd>{money(account.openingBalance)}</dd>{account.note && <><dt>Ghi chú</dt><dd>{account.note}</dd></>}</dl>
      {account.archived ? <><p className="mk-warning"><Archive size={18} />Tài khoản đã lưu trữ. Khôi phục trước khi ghi nhận hoặc chỉnh sửa giao dịch.</p><button type="button" className="mk-primary" onClick={() => onAction('restore')}><ArchiveRestore size={18} />Khôi phục tài khoản</button></> : <div className="mk-account-primary-actions"><button type="button" className="mk-primary" disabled={accountOptions.length < 2} onClick={() => onTransfer(account.value)}><ArrowLeftRight size={18} />Chuyển tiền</button>{accountOptions.length < 2 && <small>Chuyển tiền cần ít nhất 2 tài khoản hoạt động.</small>}<button type="button" className="mk-account-adjust-action" onClick={() => onAdjust(account.value)}><SlidersHorizontal size={18} />Điều chỉnh số dư</button></div>}
      <section className="mk-account-history">
        <div className="mk-section"><h2>Lịch sử giao dịch</h2><small>{history.length} giao dịch</small></div>
        {days.length ? days.map(day => <div className="mk-account-history-day" key={day}>
          <h3>{day}</h3>
          {history.filter(r => r.date === day).map(r => <TransactionRow key={r.id} r={r} accountId={account.value} onSelect={onSelectTransaction} />)}
        </div>) : <div className="mk-history-empty"><NekoMascot mood="curious" className="mk-neko-empty" /><h3>Chưa có giao dịch</h3><p>Giao dịch của tài khoản này sẽ xuất hiện tại đây.</p></div>}
      </section>
    </section>
  </div>;
}


type AdjustmentDraft = { accountId: string; original?: HistoryRow };

export const OverviewResponsive = () => {
  const [categories, setCategories] = useState(initialCategories);
  const categoryDirectory = getCategoryDirectory(categories);
  const { expenses, incomes, allHistoryCats } = categoryDirectory;
  const [accounts, setAccounts] = useState<PrototypeAccount[]>(initialAccounts);
  const { accountOptions, accountLabel } = getAccountDirectory(accounts);
  const nextAccountSerial = useRef(4);
  const [recent, setRecent] = useState<Record<string, string[]>>({
    expense: ['e012', 'e011', 'e041', 'e03'],
    income: ['i011']
  });
  const [fee, setFee] = useState('');
  const [feePreference, setFeePreference] = useState(DEFAULT_FEE_CATEGORY_ID);
  const [feeCategory, setFeeCategory] = useState(DEFAULT_FEE_CATEGORY_ID);
  const [feeReplacement, setFeeReplacement] = useState(false);
  const [saving, setSaving] = useState(false);
  const amountRef = useRef<HTMLInputElement>(null);
  const savingRef = useRef(false);
  const [dialog, setDialog] = useState(false);
  const [detail, setDetail] = useState<HistoryRow | null>(null),
    [editing, setEditing] = useState<HistoryRow | null>(null),
    [formMode, setFormMode] = useState<'create' | 'edit' | 'duplicate'>('create'),
    [confirmDelete, setConfirmDelete] = useState(false);
  const formBaseline = useRef('');
  const detailClose = useRef<HTMLButtonElement>(null);
  const transactionClose = useRef<HTMLButtonElement>(null);
  const transactionReturnFocus = useRef<HTMLElement|null>(null);
  const selectTransaction = (r:HistoryRow) => { transactionReturnFocus.current=document.activeElement as HTMLElement;setConfirmDelete(false);setDetail(r); };
  useEffect(() => {
    if (detail) detailClose.current?.focus();
  }, [detail]);
  const [kind, setKind] = useState('expense');
  const [amount, setAmount] = useState('');
  const [account, setAccount] = useState('cash-1');
  const lastManualAccount = useRef('');
  const [category, setCategory] = useState('');
  const [target, setTarget] = useState('bank-1');
  const [date, setDate] = useState(localDate());
  const [note, setNote] = useState('');
  const [ledger,setLedger]=useState<RecurringLedger<HistoryRow>>(()=>({rows:initial,rules:mockRules()}));
  const ledgerRef=useRef(ledger);
  const commitLedger=useCallback((next:RecurringLedger<HistoryRow>)=>{
    if(next===ledgerRef.current)return;
    ledgerRef.current=next;setLedger(next);
  },[]);
  const {rows,rules}=ledger;
  const setRows=(next:HistoryRow[]|((old:HistoryRow[])=>HistoryRow[]))=>{
    const current=ledgerRef.current;
    commitLedger({...current,rows:typeof next==='function'?next(current.rows):next});
  };
  const [businessDay,setBusinessDay]=useState(localDate);
  const [recurringErrors,setRecurringErrors]=useState<{id:string;message:string}[]>([]);
  const balances = calculateBalances(rows, accounts);
  const totalBalance = Object.values(balances).reduce((sum, value) => sum + value, 0);
  const categoryRefs = categoryReferences(rows, rules);
  const changeCategory = (change: CategoryChange) => {
    const result = applyCategoryChange(categories, change, categoryRefs);
    if (!result.error) setCategories(result.categories);
    return result.error;
  };
  const currentMonth = businessDay.slice(0, 7);
  const monthlySummary = summarizeRows(rows.filter(r => isoDate(r.date).startsWith(currentMonth)));
  const [currentYear, currentMonthNumber] = currentMonth.split('-');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [view, setView] = useState('Tổng quan');
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const selectedAccount = accounts.find(a => a.value === selectedAccountId);
  const [accountForm, setAccountForm] = useState<'create' | 'edit' | null>(null);
  const [adjustment, setAdjustment] = useState<AdjustmentDraft | null>(null);
  const adjustmentAccount = accounts.find(a => a.value === adjustment?.accountId);
  const [accountAction, setAccountAction] = useState<AccountAction | null>(null);
  const isActiveAccount = (id?: string) => accountIsActive(accounts, id);
  const rowAccountsActive = (r: HistoryRow) => transactionAccountsActive(r, accounts);
  const actionReason = (action: AccountAction, a: PrototypeAccount) => accountActionReason(action, a.value, balances[a.value] ?? 0, rows, rules);
  const confirmAccountAction = () => {
    if (!accountAction || !selectedAccount || actionReason(accountAction, selectedAccount)) return;
    const id = selectedAccount.value;
    if (accountAction === 'delete') {
      setAccounts(old => old.filter(a => a.value !== id));
      setSelectedAccountId(null);
      setMessage('Đã xóa tài khoản mẫu');
    } else {
      setAccounts(old => old.map(a => a.value === id ? { ...a, archived: accountAction === 'archive' } : a));
      if (accountAction === 'archive') setSelectedAccountId(null);
      setMessage(accountAction === 'archive' ? 'Đã lưu trữ tài khoản' : 'Đã khôi phục tài khoản');
    }
    setAccountAction(null);
  };
  const accountDetailVisible = view === 'Tài khoản' && !!selectedAccount && !detail && !dialog && !accountForm && !adjustment && !accountAction;
  const openAdjustment = (id: string, original?: HistoryRow) => {
    if (!isActiveAccount(id)) return;
    setMessage('');
    setConfirmDelete(false);
    setDetail(null);
    setAdjustment({ accountId: id, original });
  };
  const saveAdjustment = (delta: number, reason: string) => {
    if (!adjustment || !adjustmentAccount || adjustmentAccount.archived || !Number.isSafeInteger(delta) || delta === 0) return 'Khoản điều chỉnh hoặc tài khoản không hợp lệ.';
    const original = adjustment.original;
    const next: HistoryRow = {
      id:original?.id??newTransactionId(),
      name: 'Điều chỉnh số dư', kind: 'adjustment', account: adjustmentAccount.value,
      amount: delta, date: original?.date ?? localDate().split('-').reverse().join('/'),
      note: reason, Icon: SlidersHorizontal
    };
    const result=validateLedgerUpdate(ledgerRef.current.rows,next,accounts,original?.id);
    if(!result.rows)return result.error;
    setRows(result.rows);
    setAdjustment(null);
    setMessage(original ? 'Đã cập nhật điều chỉnh số dư' : 'Đã điều chỉnh số dư');
  };
  const openAddAccount = () => { setSelectedAccountId(null); setMessage(''); setAccountForm('create'); };
  const saveAccount = (input: AccountInput) => {
    if (accountForm === 'edit' && selectedAccount && !selectedAccount.archived) {
      const id = selectedAccount.value;
      const openingBalance = hasAccountTransactions(rows, id) ? selectedAccount.openingBalance : input.openingBalance;
      const updated = accounts.map(a => a.value === id ? { ...a, ...input, openingBalance } : a);
      if (!safeLedger(rows, updated)) return precisionError;
      setAccounts(updated);
      setMessage('Đã cập nhật tài khoản mẫu');
    } else if (accountForm === 'create') {
      const serial = nextAccountSerial.current;
      const id = 'account-' + serial;
      const updated = [...accounts, { ...input, value: id, serial }];
      if (!safeLedger(rows, updated)) return precisionError;
      nextAccountSerial.current++;
      setAccounts(updated);
      setSelectedAccountId(id);
      setMessage('Đã tạo tài khoản mẫu');
    }
    setAccountForm(null);
  };
  const show = (v: string) => {
    setSelectedAccountId(null);
    setAccountForm(null);
    setAdjustment(null);
    setAccountAction(null);
    setView(v);
    setMessage(['Tổng quan', 'Giao dịch', 'Tài khoản', 'Cài đặt', 'Danh mục'].includes(v) ? '' : 'Bản xem trước Overview · ' + v + ' sẽ được thiết kế tiếp.');
  };
  const activeCategories = flattenCategories(kind === 'income' ? incomes : expenses);
  const suggestions = (recent[kind] ?? []).map(id => activeCategories.find(o => o.id === id)).filter((o): o is NonNullable<typeof o> => !!o).slice(0, 3);
  const feeItem = allHistoryCats.find(o => o.id === feeCategory && canUseCategory(categories, feeCategory, 'expense', formMode === 'edit' ? editing?.feeCategoryId : undefined));
  const outgoing = kind === 'income' ? 0 : Number(amount || 0) + (kind === 'transfer' ? Number(fee || 0) : 0);
  const available = availableBeforeEdit(balances[account] ?? 0,account,editing);
  const insufficient = outgoing > 0 && outgoing > available;
  const fingerprint = () => JSON.stringify([kind, amount, account, category, target, date, note, fee, feeCategory]);
  const populate = (r: HistoryRow, mode: 'edit' | 'duplicate') => {
    if(mode==='edit'&&!rowAccountsActive(r)||rowKind(r)==='adjustment')return;
    const k=rowKind(r),copy=duplicateSelection(r,accounts,categories);
    const a=mode==='duplicate'?copy.account:r.source??r.account;
    const t=k==='transfer'?(mode==='duplicate'?copy.target:r.target??''):(accountOptions.find(o=>o.value!==a)?.value??'');
    const cat=mode==='duplicate'?copy.category:r.categoryId??'';
    const d=mode==='duplicate'?localDate():isoDate(r.date);
    const n=String(Math.abs(r.amount)),charge=String(r.fee||'');
    const fc=mode==='edit'?r.feeCategoryId??resolveFeeCategory(categories,feePreference)??'':k==='transfer'&&Number(charge)>0?copy.feeCategory:resolveFeeCategory(categories,feePreference)??'';
    setEditing(mode === 'edit' ? r : null);
    setFormMode(mode);
    setKind(k);
    setAmount(n);
    setAccount(a);
    setTarget(t);
    setCategory(cat);
    setDate(d);
    setNote(r.note ?? '');
    setFee(charge);
    setFeeCategory(fc);
    setFeeReplacement(!fc || mode === 'edit' && !!r.feeCategoryId && !resolveFeeCategory(categories,r.feeCategoryId));
    setConfirmDelete(false);
    setError('');
    formBaseline.current = JSON.stringify([k, n, a, cat, t, d, r.note ?? '', charge, fc]);
    setDetail(null);
    setDialog(true);
  };
  const recurringContext=useCallback((today:string):RecurringContext<HistoryRow>=>{
    const {allHistoryCats:cats}=getCategoryDirectory(categories);
    return {today,accounts,categories,makeRow:(r,d,id)=>{
      const cat=cats.find(c=>c.id===r.category),n=Number(r.amount),fee=r.kind==='transfer'?Number(r.fee||0):0;
      return {id,name:ruleName(r,cats),kind:r.kind,account:r.account,source:r.account,target:r.kind==='transfer'?r.target:undefined,
        amount:r.kind==='expense'?-n:n,categoryId:r.kind==='transfer'?undefined:r.category,fee,feeCategoryId:fee?r.feeCategory:undefined,
        note:r.note,date:prettyDate(d),Icon:r.kind==='transfer'?ArrowLeftRight:cat?.Icon??Wallet};
    }};
  },[accounts,categories]);
  const syncRecurring=useCallback(()=>{
    const today=localDate();setBusinessDay(today);
    const result=processRecurring(ledgerRef.current,recurringContext(today));
    commitLedger(result.ledger);
    setRecurringErrors(old=>JSON.stringify(old)===JSON.stringify(result.errors)?old:result.errors);
  },[commitLedger,recurringContext]);
  useEffect(()=>{
    syncRecurring();
    const timer=window.setInterval(syncRecurring,30000);
    const foreground=()=>{if(document.visibilityState==='visible')syncRecurring();};
    window.addEventListener('focus',syncRecurring);document.addEventListener('visibilitychange',foreground);
    return ()=>{window.clearInterval(timer);window.removeEventListener('focus',syncRecurring);document.removeEventListener('visibilitychange',foreground);};
  },[syncRecurring]);
  const ruleAction=(action:RecurringAction)=>{
    const today=localDate(),result=applyRecurringAction(ledgerRef.current,action,recurringContext(today));
    if(result.error)return result.error;
    commitLedger(result.ledger);setBusinessDay(today);
    const id=action.type==='create'||action.type==='edit'?action.rule.id:action.id;
    setRecurringErrors(old=>old.filter(e=>e.id!==id));
    return '';
  };
  const removeDetail = () => {
    if (!detail || !rowAccountsActive(detail)) return;
    setRows(old => deleteTransaction(old,detail.id));
    setConfirmDelete(false);
    setDetail(null);
    setMessage(rowKind(detail) === 'adjustment' ? 'Đã xóa điều chỉnh số dư' : 'Đã xóa giao dịch mẫu');
  };
  useEffect(() => {
    if (!message.startsWith('Đã ')) return;
    const timer = setTimeout(() => setMessage(''), 3000);
    return () => clearTimeout(timer);
  }, [message]);
  useEffect(() => {
    if(dialog){if(window.matchMedia('(min-width:1024px)').matches)amountRef.current?.focus();else transactionClose.current?.focus();}
  }, [dialog]);
  useEffect(()=>{
    if(dialog||detail||adjustment||!transactionReturnFocus.current)return;
    const trigger=transactionReturnFocus.current;transactionReturnFocus.current=null;
    if(trigger.isConnected)trigger.focus({preventScroll:true});
    else document.querySelector<HTMLElement>('.mk-history-scroll')?.focus({preventScroll:true});
  },[dialog,detail,adjustment]);
  const openTransaction = (initialKind = 'expense', sourceId = defaultAccount(accounts,lastManualAccount.current)) => {
    if (!accountOptions.length) { show('Tài khoản'); setMessage('Thêm hoặc khôi phục tài khoản trước khi tạo giao dịch.'); return; }
    if (initialKind === 'transfer' && accountOptions.length < 2) { setMessage('Chuyển tiền cần ít nhất 2 tài khoản hoạt động.'); return; }
    transactionReturnFocus.current=document.activeElement as HTMLElement;
    sourceId = isActiveAccount(sourceId) ? sourceId : defaultAccount(accounts,lastManualAccount.current);
    const nextTarget = target === sourceId || !isActiveAccount(target) ? accountOptions.find(a => a.value !== sourceId)?.value ?? '' : target;
    const today = localDate();
    setEditing(null);
    setFormMode('create');
    setDetail(null);
    setConfirmDelete(false);
    const nextFee = resolveFeeCategory(categories, feePreference) ?? '';
    setFeeCategory(nextFee);
    setFeeReplacement(!nextFee);
    formBaseline.current = JSON.stringify([initialKind, '', sourceId, '', nextTarget, today, '', '', nextFee]);
    setKind(initialKind);
    setAccount(sourceId);
    setTarget(nextTarget);
    setAmount('');
    setCategory('');
    setError('');
    setNote('');
    setDate(today);
    setFee('');
    setDialog(true);
  };
  const open = () => openTransaction();
  const openAccountTransfer = (id: string) => openTransaction('transfer', id);
  const close = () => {
    if (savingRef.current) return;
    if (fingerprint() !== formBaseline.current && !window.confirm('Bỏ thay đổi chưa lưu?')) return;
    setDialog(false);
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (savingRef.current) return;
    const reason=validateTransaction({kind,amount,account,target,category,date,fee,feeCategory},accounts,categories,editing??undefined);
    if(reason){setError(reason);return;}
    const n=Number(amount),charge=kind==='transfer'?Number(fee||0):0;
    const selectedCategory=allHistoryCats.find(o=>o.id===category);
    const a = kind === 'expense' ? -n : kind === 'income' ? n : -charge;
    const newRow: HistoryRow = {
      id:editing?.id??newTransactionId(),
      name: kind === 'transfer' ? 'Chuyển khoản' : selectedCategory!.value,
      categoryId: kind === 'transfer' ? undefined : selectedCategory!.id,
      note,
      kind,
      fee: charge,
      feeCategoryId: charge ? feeCategory : undefined,
      source: account,
      target: kind === 'transfer' ? target : undefined,
      account,
      amount: kind === 'transfer' ? n : a,
      date: date.split('-').reverse().join('/'),
      Icon: kind === 'transfer' ? ArrowLeftRight : selectedCategory!.Icon
    };
    const result=validateLedgerUpdate(ledgerRef.current.rows,newRow,accounts,editing?.id);
    if(!result.rows){setError(result.error);return;}
    savingRef.current = true;
    setSaving(true);
    if (kind === 'transfer' && charge > 0 && resolveFeeCategory(categories,feeCategory) && feeReplacement) setFeePreference(feeCategory);
    lastManualAccount.current=account;
    if(kind!=='transfer'&&formMode!=='edit')setRecent(old=>({...old,[kind]:recentCategoryIds(old[kind]??[],category)}));
    setRows(result.rows);
    setTimeout(() => {
      savingRef.current = false;
      setSaving(false);
      setDialog(false);
      setMessage(formMode === 'edit' ? 'Đã cập nhật giao dịch mẫu' : 'Đã lưu giao dịch mẫu');
      setEditing(null);
    }, 250);
  };
  const DetailIcon = allHistoryCats.find(c => c.id === detail?.categoryId)?.Icon ?? detail?.Icon ?? Wallet;
  return <CategoryDirectory.Provider value={categoryDirectory}><AccountDirectory.Provider value={accounts}><div className="mk"><aside className="mk-side"><Logo /><p className="mk-tag">Money made simple.</p><nav>{nav.map(({
          label,
          Icon
        }) => <button key={label} className={view === label ? 'active' : ''} onClick={() => show(label)}><Icon size={20} />{label}</button>)}</nav><button className={"mk-settings" + (view === "Cài đặt" || view === "Danh mục" ? " active" : "")} onClick={() => show('Cài đặt')}><Settings size={20} />Cài đặt</button></aside><main className={"mk-main " + (view === "Giao dịch" ? "mk-history-main" : view === "Tài khoản" ? "mk-accounts-main" : "mk-overview-main")}><header><div><div className="mk-mobile"><Logo /><button aria-label="Cài đặt" onClick={() => show('Cài đặt')}><Settings size={24} /></button></div><h1>{['Giao dịch', 'Tài khoản', 'Cài đặt', 'Danh mục'].includes(view) ? view : 'Tổng quan'}</h1><p>{view === 'Giao dịch' ? 'Theo dõi và tra cứu các khoản thu chi của bạn.' : view === 'Tài khoản' ? 'Quản lý tiền và số dư theo từng tài khoản.' : view === 'Cài đặt' ? 'Quản lý tùy chọn của bạn.' : view === 'Danh mục' ? 'Tùy chỉnh danh mục thu nhập và chi tiêu.' : 'Tháng ' + Number(currentMonthNumber) + ', ' + currentYear + ' · Một chút mỗi ngày, tài chính nhẹ nhàng hơn.'}</p></div><button className="mk-primary mk-desktop" onClick={open}><Plus size={20} />Thêm giao dịch</button></header>{recurringErrors.length>0&&<div className="mk-message mk-recurring-error" role="alert"><div><b>Chưa xử lý được kỳ định kỳ</b>{recurringErrors.map(e=><small key={e.id}>{ruleName(rules.find(r=>r.id===e.id)!,allHistoryCats)}: {e.message}</small>)}</div><button type="button" onClick={syncRecurring}>Thử lại</button></div>}{message && !accountDetailVisible && <div role="status" className={"mk-message " + (message.startsWith("Đã ") ? "mk-neko-success" : "")}>{message.startsWith("Đã ") ? <NekoMascot mood="happy" className="mk-neko-toast" /> : <Info size={18} />}{message}<button aria-label="Đóng thông báo" onClick={() => setMessage('')}><X size={18} /></button></div>}{view === 'Giao dịch' ? <History rows={rows} onAdd={open} onSelect={selectTransaction} rules={rules} onRuleAction={ruleAction} feePreference={feePreference} onFeePreference={setFeePreference} /> : view === 'Tài khoản' ? <AccountsList balances={balances} total={totalBalance} onSelect={setSelectedAccountId} onAdd={openAddAccount} /> : view === 'Cài đặt' ? <SettingsEntry onCategories={() => show('Danh mục')} /> : view === 'Danh mục' ? <CategoryManagement onBack={() => show('Cài đặt')} refs={categoryRefs} onChange={changeCategory} /> : <><section className="mk-summary"><button className="mk-balance" onClick={() => show('Tài khoản')}><div className="mk-eyebrow"><Wallet size={20} />Tổng số dư<ChevronRight size={20} /></div><div className="mk-balance-brand"><div className="mk-balance-data"><strong>{money(totalBalance)}</strong><span>{accountOptions.length} tài khoản · Số dư hiện tại</span></div><NekoMascot mood="calm" className="mk-neko-balance" /></div></button><button className="mk-metric" onClick={() => show('Phân tích')}><div className="mk-eyebrow"><span className="mk-icon green"><ArrowDownLeft size={20} /></span>Thu nhập</div><strong className="greenText">{money(monthlySummary.income)}</strong><span>Tháng này</span></button><button className="mk-metric" onClick={() => show('Phân tích')}><div className="mk-eyebrow"><span className="mk-icon red"><ArrowUpRight size={20} /></span>Chi tiêu</div><strong className="redText">{money(monthlySummary.expense)}</strong><span>Tháng này</span></button></section><div className="mk-details"><section className="mk-card"><div className="mk-section"><h2>Ngân sách</h2><button onClick={() => show('Phân tích')}>Xem tất cả <ChevronRight size={16} /></button></div><p className="mk-sub">Dữ liệu ngân sách minh họa · Chưa đồng bộ giao dịch</p>{[{
              name: 'Mua sắm',
              used: 1800000,
              max: 1500000,
              Icon: ShoppingBag
            }, {
              name: 'Ăn uống',
              used: 2550000,
              max: 3000000,
              Icon: Utensils
            }, {
              name: 'Di chuyển',
              used: 600000,
              max: 1000000,
              Icon: Car
            }].map(({
              name,
              used,
              max,
              Icon
            }) => {
              const p = Math.round(used / max * 100),
                tone = p > 100 ? 'red' : p >= 80 ? 'amber' : 'green';
              return <div className="mk-budget" key={name}><div className="mk-budgetTop"><span className={'mk-icon ' + tone}><Icon size={20} /></span><div><b>{name}</b><small>{p > 100 ? 'Vượt hạn mức' : p === 100 ? 'Đạt hạn mức' : p >= 80 ? 'Sắp đạt hạn mức' : 'Trong hạn mức'}</small></div><b className={tone + 'Text'}>{p}%</b></div><div className="mk-track" role="progressbar" aria-label={name} aria-valuenow={Math.min(p, 100)} aria-valuemax={100} aria-valuemin={0}><span className={tone} style={{
                    width: Math.min(p, 100) + '%'
                  }} /></div><div className="mk-budgetBottom"><span>{money(used)} / {money(max)}</span><span>{p > 100 ? 'Vượt' : 'Còn'} {money(Math.abs(max - used))}</span></div></div>;
            })}</section><section className="mk-card mk-recent-card"><div className="mk-section"><h2>Giao dịch gần đây</h2><button onClick={() => show('Giao dịch')}>Xem tất cả <ChevronRight size={16} /></button></div><p className="mk-sub">5 giao dịch mới nhất</p><div className="mk-overview-scroll" role="region" aria-label="Giao dịch gần đây" tabIndex={0}>{rows.slice(0, 5).map(r => <TransactionRow key={r.id} r={r} showDate onSelect={selectTransaction} />)}</div></section></div></>}<footer>moneko · Dữ liệu minh họa</footer></main><nav className="mk-bottom">{nav.slice(0, 2).map(({
        label,
        Icon
      }) => <button key={label} className={view === label ? 'active' : ''} onClick={() => show(label)}><Icon size={24} /><span>{label}</span></button>)}<button className="mk-add" aria-label="Thêm giao dịch" onClick={open}><Plus size={26} /></button>{nav.slice(2).map(({
        label,
        Icon
      }) => <button key={label} className={view === label ? 'active' : ''} onClick={() => show(label)}><Icon size={24} /><span>{label}</span></button>)}</nav>{accountDetailVisible && selectedAccount && <AccountDetail account={selectedAccount} balance={balances[selectedAccount.value] ?? 0} rows={rows} message={message} onClose={() => setSelectedAccountId(null)} onSelectTransaction={selectTransaction} onTransfer={openAccountTransfer} onAdjust={openAdjustment} onAction={setAccountAction} onEdit={() => { setMessage(''); setAccountForm('edit'); }} />}{accountForm && <AccountForm existing={accountForm === 'edit' ? selectedAccount : undefined} openingLocked={accountForm === 'edit' && !!selectedAccount && hasAccountTransactions(rows, selectedAccount.value)} onClose={() => setAccountForm(null)} onSave={saveAccount} />}{accountAction && selectedAccount && <AccountActionDialog action={accountAction} account={selectedAccount} reason={actionReason(accountAction, selectedAccount)} balance={balances[selectedAccount.value] ?? 0} total={totalBalance} onClose={() => setAccountAction(null)} onConfirm={confirmAccountAction} />}{adjustment && adjustmentAccount && <AdjustmentForm accountLabel={accountLabel} account={adjustmentAccount} balance={balances[adjustmentAccount.value] ?? 0} original={adjustment.original} onClose={() => { setAdjustment(null); if (adjustment.original) setDetail(adjustment.original); }} onSave={saveAdjustment} />}{detail && <div className="mk-overlay mk-detail-overlay" onClick={() => {
      setConfirmDelete(false);
      setDetail(null);
    }}><section className="mk-detail-panel" role="dialog" aria-modal="true" aria-label="Chi tiết giao dịch" onClick={e => e.stopPropagation()} onKeyDown={e => {
        trapDialogTab(e);
        if (e.key === 'Escape') {
          if (confirmDelete) setConfirmDelete(false);else setDetail(null);
        }
      }}><div className="mk-section"><h2>Chi tiết giao dịch</h2><button ref={detailClose} aria-label="Đóng chi tiết" onClick={() => {
            setConfirmDelete(false);
            setDetail(null);
          }}><X size={24} /></button></div><div className="mk-detail-hero"><span className={'mk-icon ' + (allHistoryCats.find(c => c.id === detail.categoryId)?.tone ?? 'oat')}><DetailIcon size={28} /></span><span>{historyTypes.find(t => t.id === rowKind(detail))?.label}</span><strong className={rowKind(detail) === 'expense' ? 'redText' : rowKind(detail) === 'income' ? 'greenText' : ''}>{rowKind(detail) === 'expense' ? '−' : rowKind(detail) === 'income' ? '+' : rowKind(detail) === 'adjustment' ? detail.amount < 0 ? '−' : '+' : ''}{money(Math.abs(detail.amount))}</strong></div><dl className="mk-detail-fields">{rowKind(detail) === 'transfer' ? <><dt>Tài khoản nguồn</dt><dd>{accountLabel(detail.source)}</dd><dt>Tài khoản đích</dt><dd>{accountLabel(detail.target)}</dd><dt>Phí chuyển tiền</dt><dd>{money(detail.fee ?? 0)}</dd>{!!detail.fee && <><dt>Danh mục phí</dt><dd>{allHistoryCats.find(c => c.id === detail.feeCategoryId)?.path ?? '—'}{allHistoryCats.find(c => c.id === detail.feeCategoryId)?.archived ? ' · Đã lưu trữ' : ''}</dd></>}</> : <><dt>Tài khoản</dt><dd>{accountLabel(detail.account)}</dd>{rowKind(detail) !== 'adjustment' && <><dt>Danh mục</dt><dd>{allHistoryCats.find(c => c.id === detail.categoryId)?.path ?? detail.name}{allHistoryCats.find(c => c.id === detail.categoryId)?.archived ? ' · Đã lưu trữ' : ''}</dd></>}</>}<dt>Ngày giao dịch</dt><dd>{detail.date}</dd><dt>Ghi chú</dt><dd>{detail.note || '—'}</dd></dl>{!rowAccountsActive(detail) ? <><p className="mk-warning"><Archive size={18} />Giao dịch chỉ đọc. Khôi phục tất cả tài khoản liên quan trước khi chỉnh sửa hoặc xóa.</p>{rowKind(detail)!=='adjustment'&&<div className="mk-detail-actions"><button disabled={!accountOptions.length||rowKind(detail)==='transfer'&&accountOptions.length<2} onClick={()=>populate(detail,'duplicate')}><Copy size={18}/>Sao chép</button><small>Chọn lại tài khoản đang hoạt động trong bản sao.</small></div>}</> : confirmDelete ? <div className="mk-delete-confirm" role="alert"><h3>Xóa giao dịch này?</h3><p>{rowKind(detail) === 'adjustment' ? 'Khoản chênh lệch sẽ được hoàn tác khỏi số dư. Không ảnh hưởng thu chi hoặc ngân sách. Không thể hoàn tác thao tác xóa.' : 'Số dư và tổng thu chi sẽ được tính lại. Không thể hoàn tác.'}</p><div className="mk-detail-actions"><button onClick={() => setConfirmDelete(false)}>Hủy</button><button className="mk-delete-button" onClick={removeDetail}>Xác nhận xóa</button></div></div> : <div className="mk-detail-actions"><button className="mk-primary" onClick={() => rowKind(detail) === 'adjustment' ? openAdjustment(detail.account, detail) : populate(detail, 'edit')}><Pencil size={18} /> Chỉnh sửa</button>{rowKind(detail) !== 'adjustment' && <button onClick={() => populate(detail, 'duplicate')}><Copy size={18} /> Sao chép</button>}<button className="mk-detail-delete" onClick={() => setConfirmDelete(true)}><Trash2 size={18} /> Xóa giao dịch</button></div>}</section></div>}{dialog && <div className="mk-overlay" onClick={close}><form className="mk-dialog" role="dialog" aria-modal="true" aria-labelledby="mk-title" onClick={e => e.stopPropagation()} onSubmit={save} onKeyDown={e => {
        trapDialogTab(e);
        if (e.key === 'Escape') close();
      }}><div className="mk-section"><h2 id="mk-title">{formMode === "edit" ? "Chỉnh sửa giao dịch" : formMode === "duplicate" ? "Sao chép giao dịch" : "Thêm giao dịch"}</h2><button ref={transactionClose} type="button" aria-label="Đóng" onClick={close}><X /></button></div><div className="mk-types">{[['expense', 'Chi tiêu'], ['income', 'Thu nhập'], ['transfer', 'Chuyển khoản']].filter(([v]) => formMode !== 'edit' || (rowKind(editing!) === 'transfer' ? v === 'transfer' : v !== 'transfer')).map(([v, l]) => <button type="button" className={kind === v ? 'active' : ''} disabled={v === 'transfer' && accountOptions.length < 2} onClick={() => {
            if(v!==kind){setKind(v);setCategory('');setError('');}
          }} key={v}>{l}</button>)}</div>{accountOptions.length < 2 && <small>Chuyển khoản cần ít nhất 2 tài khoản hoạt động.</small>}<label className="mk-amount-box">Số tiền<div className={'mk-amount-field ' + (kind === 'expense' ? 'redText' : kind === 'income' ? 'greenText' : '')}><input ref={amountRef} aria-label="Số tiền" value={formatDigits(amount)} onChange={e => {
              setAmount(e.target.value.replace(/\D/g, ''));
              setError('');
            }} onFocus={e => e.target.select()} inputMode="numeric" placeholder="0" maxLength={21} /><span>₫</span></div>{error && (!Number.isSafeInteger(Number(amount)) || Number(amount) <= 0) && <small className="redText">Nhập số tiền nguyên lớn hơn 0.</small>}</label><MonekoSelect label={kind === 'transfer' ? 'Tài khoản nguồn' : 'Tài khoản'} value={account} options={accountOptions} onChange={v => {
          setAccount(v);
          if (v === target) setTarget(formMode==='duplicate'?'':(accountOptions.find(o=>o.value!==v)?.value??''));
        }} />{kind === 'transfer' ? <><MonekoSelect label="Tài khoản đích" value={target} options={accountOptions.filter(o => o.value !== account)} onChange={setTarget} /><label>Phí chuyển tiền (không bắt buộc)<input inputMode="numeric" placeholder="0 ₫" value={formatDigits(fee)} onChange={e => setFee(e.target.value.replace(/\D/g, ''))} /></label>{Number(fee) > 0 && <div className="mk-fee-info">{feeItem && !feeReplacement ? <span>Danh mục phí: {feeItem.path}{feeItem.archived ? ' · Đã lưu trữ' : ''}</span> : <CategorySelect label="Danh mục phí" retainedId={formMode === 'edit' ? editing?.feeCategoryId : undefined} value={feeCategory} groups={expenses} onChange={setFeeCategory} />}<b>Tổng tiền trừ nguồn: {money(Number(amount || 0) + Number(fee))}</b></div>}</> : <><CategorySelect retainedId={formMode === 'edit' && editing && rowKind(editing) === kind ? editing.categoryId : undefined} key={kind} value={category} groups={kind === 'income' ? incomes : expenses} onChange={setCategory} />{formMode==='create'&&suggestions.length > 0 && <div className="mk-recent"><div className="mk-recent-label">Sử dụng gần đây</div><div className="mk-recent-grid">{suggestions.map(o => <button key={o.id} type="button" aria-pressed={category === o.id} className={'mk-recent-item ' + (category === o.id ? 'chosen' : '')} onClick={() => setCategory(o.id)}><span className={'mk-select-icon ' + o.tone}><o.Icon size={18} /></span><b>{o.value}</b>{o.path !== o.value && <small>{o.path.split(' / ')[0]}</small>}{category === o.id && <Check size={14} className="mk-recent-check" />}</button>)}</div></div>}</>}{insufficient && <div className="mk-warning" role="status"><Info size={18} /><span>Số dư hiện tại {money(available)}. Giao dịch có thể làm số dư âm, bạn vẫn có thể lưu.</span></div>}<label>Ngày giao dịch<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label><div className="mk-quick-date">{[[0, 'Hôm nay'], [-1, 'Hôm qua']].map(([d, l]) => <button type="button" key={l} className={date === localDate(Number(d)) ? 'chosen' : ''} onClick={() => setDate(localDate(Number(d)))}>{l}</button>)}</div><label>Ghi chú (không bắt buộc)<textarea value={note} onChange={e => setNote(e.target.value)} rows={2} /></label>{error && <p role="alert" className="redText">{error}</p>}<button className="mk-primary" type="submit" disabled={saving}>{saving ? "Đang lưu…" : "Lưu giao dịch"}</button></form></div>}</div></AccountDirectory.Provider></CategoryDirectory.Provider>;
};