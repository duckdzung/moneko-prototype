import React, { useState, useRef, useEffect, useId } from 'react';
import { LayoutDashboard, ArrowLeftRight, Wallet, ChartNoAxesCombined, Settings, Plus, ArrowUpRight, ArrowDownLeft, ChevronRight, Utensils, ShoppingBag, Coffee, Briefcase, Car, X, Info, ChevronDown, Check, Banknote, Landmark, Smartphone, CircleHelp, Gift, Search, Cookie, Fuel, ParkingSquare, Shirt, Package, Laptop, House, Zap, Wifi, HeartPulse, Dumbbell, BookOpen, GraduationCap, Gamepad2, Plane, Calendar, User, Users, PawPrint, CreditCard, TrendingUp, Coins, SlidersHorizontal, Pencil, Copy, Trash2, Ellipsis, Archive, ArchiveRestore } from 'lucide-react';
import './OverviewResponsive.css';
const money = (n: number) => n.toLocaleString('vi-VN') + ' ₫';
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
  kind?: string;
}[] = [{
  name: 'Đồ uống',
  categoryId: 'e012',
  note: "Cà phê sáng",
  account: 'cash-1',
  amount: -45000,
  date: '04/12/2026',
  Icon: Coffee
}, {
  name: 'Bữa ăn',
  categoryId: 'e011',
  note: "Ăn trưa",
  account: 'cash-1',
  amount: -85000,
  date: '04/12/2026',
  Icon: Utensils
}, {
  name: 'Thời trang',
  categoryId: 'e041',
  note: "",
  account: 'bank-1',
  amount: -350000,
  date: '03/12/2026',
  Icon: ShoppingBag
}, {
  name: 'Di chuyển',
  categoryId: 'e03',
  note: "",
  account: 'wallet-1',
  amount: -120000,
  date: '02/12/2026',
  Icon: Car
}, {
  name: 'Lương',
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
type AccountType = 'cash' | 'bank' | 'ewallet';
type PrototypeAccount = { value: string; serial: number; label: string; type: AccountType; openingBalance: number; Icon: typeof Wallet; tone: string; note: string; archived?: boolean };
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
const normalizedAccountName = (name: string) => name.trim().normalize('NFC').toLocaleLowerCase('vi-VN');
function getAccountDirectory(accounts: PrototypeAccount[]) {
  const accountLabel = (id?: string) => {
    const a = accounts.find(item => item.value === id);
    if (!a) return '—';
    const duplicate = accounts.some(item => item.value !== a.value && normalizedAccountName(item.label) === normalizedAccountName(a.label));
    return duplicate ? a.label + ' · #' + a.serial : a.label;
  };
  const allOptions = accounts.map(a => ({ ...a, label: accountLabel(a.value) + (a.archived ? ' · Đã lưu trữ' : '') }));
  return { accountLabel: (id?: string) => { const a = accounts.find(item => item.value === id); return accountLabel(id) + (a?.archived ? ' · Đã lưu trữ' : ''); }, accountOptions: allOptions.filter(a => !a.archived), allAccountOptions: allOptions };
}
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
type CategoryItem = SelectOption & {
  id: string;
  archived?: boolean;
};
type CategoryNode = CategoryItem & {
  children?: CategoryItem[];
};
const child = (id: string, value: string, Icon: typeof Wallet, tone: string): CategoryItem => ({
  id,
  value,
  Icon,
  tone
});
const group = (id: string, value: string, Icon: typeof Wallet, tone: string, children: CategoryItem[]): CategoryNode => ({
  id,
  value,
  Icon,
  tone,
  children
});
const expenses: CategoryNode[] = [group('e01', 'Ăn uống', Utensils, 'amber', [child('e011', 'Bữa ăn', Utensils, 'amber'), child('e012', 'Đồ uống', Coffee, 'amber'), child('e013', 'Ăn vặt', Cookie, 'amber')]), group('e02', 'Sinh hoạt', House, 'oat', [child('e021', 'Nhà ở', House, 'oat'), child('e022', 'Điện nước', Zap, 'oat'), child('e023', 'Internet', Wifi, 'oat')]), group('e03', 'Di chuyển', Car, 'blue', [child('e031', 'Xăng xe', Fuel, 'blue'), child('e032', 'Gửi xe', ParkingSquare, 'blue'), child('e033', 'Phương tiện', Car, 'blue')]), group('e04', 'Mua sắm', ShoppingBag, 'pink', [child('e041', 'Thời trang', Shirt, 'pink'), child('e042', 'Đồ dùng', Package, 'pink'), child('e043', 'Công nghệ', Laptop, 'pink')]), group('e05', 'Sức khỏe', HeartPulse, 'green', [child('e051', 'Y tế', HeartPulse, 'green'), child('e052', 'Thể thao', Dumbbell, 'green')]), group('e06', 'Giáo dục', BookOpen, 'blue', [child('e061', 'Sách', BookOpen, 'blue'), child('e062', 'Khóa học', GraduationCap, 'blue')]), group('e07', 'Giải trí', Gamepad2, 'amber', [child('e071', 'Sở thích', Gamepad2, 'amber'), child('e072', 'Du lịch', Plane, 'amber'), child('e073', 'Dịch vụ đăng ký', Calendar, 'amber')]), group('e08', 'Cá nhân', User, 'pink', [child('e081', 'Chăm sóc bản thân', User, 'pink'), child('e082', 'Gia đình', Users, 'pink'), child('e083', 'Quà tặng', Gift, 'pink')]), group('e09', 'Thú cưng', PawPrint, 'oat', [child('e091', 'Thức ăn', Utensils, 'oat'), child('e092', 'Chăm sóc', PawPrint, 'oat')]), group('e10', 'Chi tiêu khác', Wallet, 'blue', [child('e101', 'Phí tài chính', CreditCard, 'blue'), child('e102', 'Khác', Wallet, 'blue')])];
const incomes: CategoryNode[] = [group('i01', 'Công việc', Briefcase, 'green', [child('i011', 'Lương', Briefcase, 'green'), child('i012', 'Thưởng', Gift, 'green')]), group('i02', 'Thu nhập thêm', Wallet, 'blue', [child('i021', 'Làm thêm', Briefcase, 'blue'), child('i022', 'Kinh doanh', ShoppingBag, 'blue')]), group('i03', 'Đầu tư', TrendingUp, 'green', [child('i031', 'Tiền lãi', Coins, 'green'), child('i032', 'Lợi nhuận', TrendingUp, 'green')]), group('i04', 'Thu nhập khác', Gift, 'oat', [child('i041', 'Quà tặng', Gift, 'oat'), child('i042', 'Hỗ trợ', Banknote, 'oat')])];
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
  groups
}: {
  value: string;
  onChange: (v: string) => void;
  groups: CategoryNode[];
}) {
  const id = useId(),
    root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(''),
    [expanded, setExpanded] = useState<string[]>([]);
  const selected = flattenCategories(groups).find(o => o.id === value);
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
  const filtered = groups.filter(g => !g.archived).map(g => ({
    ...g,
    children: (g.children ?? []).filter(c => !c.archived && (!q || normalize(g.value).includes(q) || normalize(c.value).includes(q)))
  })).filter(g => !q || normalize(g.value).includes(q) || g.children.length);
  const row = (o: CategoryItem, path: string) => <button type="button" aria-pressed={value === o.id} className={'mk-category-choice ' + (value === o.id ? 'chosen' : '')} onClick={() => choose(o.id)}><span className={'mk-select-icon ' + o.tone}><o.Icon size={18} /></span><span className="mk-select-copy">{o.value}</span>{value === o.id && <Check size={18} className="mk-select-check" />}</button>;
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
 <span id={id + '-label'} className="mk-select-label">Danh mục</span>
 <button ref={trigger} type="button" aria-labelledby={id + '-label ' + id + '-value'} aria-expanded={open} aria-controls={id + '-panel'} className={'mk-select-trigger ' + (open ? 'is-open' : '')} onClick={() => open ? setOpen(false) : show()}>{selected ? <><span className={'mk-select-icon ' + selected.tone}><selected.Icon size={18} /></span><span id={id + '-value'} className="mk-select-copy">{selected.path}</span></> : <><span className="mk-select-icon oat"><CircleHelp size={18} /></span><span id={id + '-value'} className="mk-select-placeholder">Chọn danh mục</span></>}<ChevronDown size={18} className={'mk-select-chevron ' + (open ? 'flipped' : '')} /></button>
 {open && <div id={id + '-panel'} className="mk-category-panel"><div className="mk-category-search"><Search size={18} /><input ref={search} aria-label="Tìm danh mục" placeholder="Tìm danh mục..." value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => {
          if (e.key === 'Enter') e.preventDefault();
        }} />{query && <button type="button" aria-label="Xóa tìm kiếm" onClick={() => {
          setQuery('');
          search.current?.focus();
        }}><X size={16} /></button>}</div><div className="mk-category-scroll">{filtered.length === 0 ? <p className="mk-category-empty">{q ? 'Không tìm thấy danh mục.' : 'Chưa có danh mục đang hoạt động.'}</p> : filtered.map(g => {
          const isOpen = !!q || expanded.includes(g.id);
          return <div key={g.id}><div className="mk-category-parent">{row(g, g.value)}{g.children.length > 0 && !q && <button type="button" aria-label={(isOpen ? 'Thu gọn ' : 'Mở rộng ') + g.value} aria-expanded={isOpen} className="mk-category-toggle" onClick={() => {
                if (!q) setExpanded(old => old.includes(g.id) ? old.filter(v => v !== g.id) : [...old, g.id]);
              }}><ChevronDown size={18} className={'mk-select-chevron ' + (isOpen ? 'flipped' : '')} /></button>}</div>{isOpen && g.children.length > 0 && <div className="mk-category-children">{g.children.map(c => <React.Fragment key={c.id}>{row(c, g.value + ' / ' + c.value)}</React.Fragment>)}</div>}</div>;
        })}</div></div>}
 </div>;
}
const localDate = (offset = 0) => {
  const now = new Date(Date.now() + offset * 86400000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(now);
};
const formatDigits = (v: string) => v.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
type HistoryRow = typeof initial[number];
const isoDate = (d: string) => d.split('/').reverse().join('-');
const rowKind = (r: HistoryRow) => r.kind ?? (r.Icon === ArrowLeftRight ? 'transfer' : r.amount < 0 ? 'expense' : 'income');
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
  const k = rowKind(r),
    cat = flattenCategories(k === 'income' ? incomes : expenses).find(c => c.id === r.categoryId);
  const contextualTransfer = !!accountId && k === 'transfer';
  const displayAmount = contextualTransfer ? rowAccountEffect(r, accountId!) : r.amount;
  const tone = contextualTransfer ? displayAmount < 0 ? 'red' : 'green' : k === 'income' ? 'green' : k === 'expense' ? 'red' : 'oat';
  return <button type="button" className="mk-row mk-history-row mk-selectable-row" onClick={() => onSelect?.(r)} aria-label={"Xem chi tiết " + r.name + " " + money(Math.abs(displayAmount))}><span className={'mk-icon ' + (cat?.tone ?? 'oat')}><r.Icon size={20} /></span><div className="mk-row-copy"><b>{r.name}</b><small>{rowAccountLabel(r, accountLabel)}{r.note ? ' · ' + r.note : ''}{showDate ? ' · ' + r.date.slice(0, 5) : ''}</small></div><div className="mk-row-money"><b className={tone === 'oat' ? '' : tone + 'Text'}>{contextualTransfer ? displayAmount < 0 ? '−' : '+' : k === 'expense' ? '−' : k === 'income' ? '+' : k === 'adjustment' ? r.amount < 0 ? '−' : '+' : ''}{money(Math.abs(displayAmount))}</b>{k === 'transfer' && <small>Chuyển khoản</small>}{k === 'adjustment' && <small>Điều chỉnh</small>}</div></button>;
}
function rowAccountLabel(r: HistoryRow, accountLabel: (id?: string) => string) {
  return rowKind(r) === 'transfer'
    ? accountLabel(r.source) + ' → ' + accountLabel(r.target) + (r.fee ? ' · Phí ' + money(r.fee) : '')
    : accountLabel(r.account);
}
function rowAccountEffect(r: HistoryRow, a: string) {
  if (rowKind(r) === 'transfer') return (r.source === a ? -Math.abs(r.amount) - (r.fee ?? 0) : 0) + (r.target === a ? Math.abs(r.amount) : 0);
  return r.account === a ? r.amount : 0;
}
function calculateBalances(rows: HistoryRow[], accountOptions: PrototypeAccount[]): Record<string, number> {
  return Object.fromEntries(accountOptions.map(a => [a.value, rows.reduce((sum, row) => sum + rowAccountEffect(row, a.value), a.openingBalance)]));
}
// Conservative absolute exposure bound: all balances, subtotals and filtered
// sums remain exact integer VND, including after removing any transaction.
const precisionError = 'Tổng giá trị dữ liệu vượt giới hạn số nguyên VND an toàn của prototype. Hãy giảm số tiền.';
function safeLedger(rows: HistoryRow[], accounts: Pick<PrototypeAccount, 'openingBalance'>[]): boolean {
  let remaining = Number.MAX_SAFE_INTEGER;
  const consume = (value: number) => {
    const n = Math.abs(value);
    if (!Number.isSafeInteger(n) || n > remaining) return false;
    remaining -= n;
    return true;
  };
  return accounts.every(a => consume(a.openingBalance)) && rows.every(r =>
    consume(r.amount) && (rowKind(r) !== 'transfer' || consume(r.amount) && consume(r.fee ?? 0)));
}
function summarizeRows(rows: HistoryRow[], includeFee: (r: HistoryRow) => boolean = () => true) {
  return rows.reduce((sum, r) => {
    const kind = rowKind(r);
    if (kind === 'income') sum.income += r.amount;
    else if (kind === 'expense') sum.expense += Math.abs(r.amount);
    else if (kind === 'transfer' && includeFee(r)) sum.expense += r.fee ?? 0;
    return sum;
  }, { income: 0, expense: 0 });
}
type HistoryFilter = {
  type: string;
  accounts: string[];
  category: string;
  range: boolean;
  from: string;
  to: string;
};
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
const allHistoryCats = [...expenses, ...incomes].flatMap(g => [{
  ...g,
  path: g.value,
  parentId: g.id
}, ...(g.children ?? []).map(c => ({
  ...c,
  path: g.value + ' / ' + c.value,
  parentId: g.id
}))]);
const compatibleCategory = (id: string, type: string) => !id || type === 'all' || type === 'expense' && id.startsWith('e') || type === 'income' && id.startsWith('i');
const catMatches = (id: string | undefined, selected: string) => !selected || !!id && (id === selected || allHistoryCats.find(c => c.id === id)?.parentId === selected);
const feeMatches = (r: HistoryRow, f: HistoryFilter) => !!r.fee && (!f.accounts.length || f.accounts.includes(r.source ?? r.account)) && catMatches(r.feeCategoryId, f.category) && (f.type === 'all' || f.type === 'expense' || f.type === 'transfer');
function matchesHistory(r: HistoryRow, f: HistoryFilter) {
  const k = rowKind(r);
  if (k === 'transfer') {
    if (f.type === 'expense' || f.category) return (f.type === 'all' || f.type === 'expense') && feeMatches(r, f);
    return (f.type === 'all' || f.type === 'transfer') && (!f.accounts.length || f.accounts.includes(r.source ?? '') || f.accounts.includes(r.target ?? ''));
  }
  return (f.type === 'all' || f.type === k) && (!f.accounts.length || f.accounts.includes(r.account)) && catMatches(r.categoryId, f.category);
}
type Rule = {
  id: string;
  kind: string;
  amount: string;
  account: string;
  target: string;
  category: string;
  fee: string;
  feeCategory: string;
  note: string;
  interval: string;
  unit: string;
  start: string;
  end: string;
  status: 'active' | 'paused' | 'ended';
  next: string;
  generated: string[];
};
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
const occurrence = (r: Rule, i: number) => {
  const [y, m, d] = r.start.split('-').map(Number),
    n = Number(r.interval) * i;
  if (r.unit === 'day' || r.unit === 'week') return new Date(Date.UTC(y, m - 1, d + n * (r.unit === 'week' ? 7 : 1))).toISOString().slice(0, 10);
  const base = new Date(Date.UTC(y + (r.unit === 'year' ? n : 0), m - 1 + (r.unit === 'month' ? n : 0), 1));
  const day = Math.min(d, new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0)).getUTCDate());
  base.setUTCDate(day);
  return base.toISOString().slice(0, 10);
};
function schedule(r: Rule, today = localDate()) {
  const past: string[] = [];
  let next = '';
  for (let i = 0; i < 5000; i++) {
    const d = occurrence(r, i);
    if (r.end && d > r.end) break;
    if (d >= today) {
      next = d;
      break;
    }
    past.push(d);
  }
  return {
    past,
    next
  };
}
const blankRule = (): Rule => ({
  id: '',
  kind: 'expense',
  amount: '',
  account: 'cash-1',
  target: 'bank-1',
  category: '',
  fee: '',
  feeCategory: 'e101',
  note: '',
  interval: '1',
  unit: 'month',
  start: localDate(),
  end: '',
  status: 'active',
  next: '',
  generated: []
});
const ruleName = (r: Rule) => r.kind === 'transfer' ? 'Chuyển khoản' : allHistoryCats.find(c => c.id === r.category)?.value ?? 'Giao dịch';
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
  generated: ['2026-12-01']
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
  rules,
  onChange,
  onGenerate
}: {
  rules: Rule[];
  onChange: React.Dispatch<React.SetStateAction<Rule[]>>;
  onGenerate: (r: Rule, dates: string[]) => string | undefined;
}) {
  const { accountOptions, accountLabel } = useAccountDirectory();
  const ruleAccountsActive = (r: Rule) => accountOptions.some(a => a.value === r.account) && (r.kind !== 'transfer' || accountOptions.some(a => a.value === r.target) && r.account !== r.target);
  const [form, setForm] = useState<Rule | null>(null),
    [detail, setDetail] = useState<Rule | null>(null),
    [status, setStatus] = useState('all'),
    [error, setError] = useState(''),
    [backfill, setBackfill] = useState<string[] | null>(null),
    [selected, setSelected] = useState<string[]>([]),
    [del, setDel] = useState(false);
  const baseline = useRef('');
  const update = (patch: Partial<Rule>) => setForm(old => old ? {
    ...old,
    ...patch
  } : old);
  const startForm = (r?: Rule) => {
    if (!accountOptions.length) return;
    const v = r ? {
      ...r
    } : { ...blankRule(), account: accountOptions[0]?.value ?? '', target: accountOptions[1]?.value ?? '' };
    baseline.current = JSON.stringify(v);
    setForm(v);
    setDetail(null);
    setError('');
    setBackfill(null);
  };
  const close = () => {
    if (form && JSON.stringify(form) !== baseline.current && !window.confirm('Bỏ thay đổi chưa lưu?')) return;
    setForm(null);
    setBackfill(null);
  };
  const commit = (r: Rule, dates: string[]) => {
    if (!ruleAccountsActive(r)) { setError('Khôi phục hoặc chọn tài khoản đang hoạt động trước khi lưu.'); setBackfill(null); return; }
    const today = localDate(),
      generated = [...new Set([...r.generated, ...dates])];
    let next = schedule(r, today).next;
    if (next === today && (generated.includes(today) || r.id)) next = schedule(r, localDate(1)).next;
    const v: Rule = {
      ...r,
      id: r.id || 'rule-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      generated,
      next,
      status: next ? r.status : 'ended'
    };
    if (dates.length) { const failure = onGenerate(r, dates); if (failure) { setError(failure); setBackfill(null); return; } }
    onChange(old => [...old.filter(x => x.id !== v.id), v]);
    setForm(null);
    setBackfill(null);
    setDetail(null);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const r = form,
      n = Number(r.amount),
      i = Number(r.interval),
      fee = Number(r.fee || 0);
    if (!Number.isSafeInteger(n) || n <= 0 || !Number.isSafeInteger(i) || i <= 0 || i > 10000 || !r.start || r.end && r.end < r.start || !accountOptions.some(a => a.value === r.account) || (r.kind === 'transfer' ? !accountOptions.some(a => a.value === r.target) || r.account === r.target || !Number.isSafeInteger(fee) || fee < 0 || !Number.isSafeInteger(n + fee) || fee > 0 && !flattenCategories(expenses).some(c => c.id === r.feeCategory) : !flattenCategories(r.kind === 'income' ? incomes : expenses).some(c => c.id === r.category))) {
      setError('Kiểm tra số tiền, tài khoản, danh mục, chu kỳ và ngày.');
      return;
    }
    const plan = schedule(r);
    if (!r.id && plan.past.length) {
      setBackfill(plan.past);
      setSelected([]);
      return;
    }
    commit(r, !r.id && plan.next === localDate() ? [plan.next] : []);
  };
  const changeStatus = (r: Rule) => {
    if (r.status === 'paused' && !ruleAccountsActive(r)) return;
    const next = r.status === 'paused' ? schedule(r, localDate(1)).next : r.next;
    const v: Rule = {
      ...r,
      next,
      status: r.status === 'active' ? 'paused' : next ? 'active' : 'ended'
    };
    onChange(old => old.map(x => x.id === r.id ? v : x));
    setDetail(v);
  };
  const visible = rules.filter(r => status === 'all' || r.status === status).sort((a, b) => (a.status === 'active' ? 0 : a.status === 'paused' ? 1 : 2) - (b.status === 'active' ? 0 : b.status === 'paused' ? 1 : 2) || (a.next || '9999').localeCompare(b.next || '9999'));
  return <div className="mk-recurring"><div className="mk-recurring-top"><div><h2>Giao dịch định kỳ</h2><small>Tự động ghi nhận khi đến kỳ</small></div><button className="mk-primary" disabled={!accountOptions.length} onClick={() => startForm()}><Plus size={18} />Thêm</button></div>{!accountOptions.length && <p className="mk-warning"><Info size={18} />Thêm hoặc khôi phục tài khoản trong mục Tài khoản trước khi tạo định kỳ.</p>}<div className="mk-recurring-tabs">{[['all', 'Tất cả'], ['active', 'Hoạt động'], ['paused', 'Tạm dừng'], ['ended', 'Kết thúc']].map(([v, l]) => <button key={v} className={status === v ? 'chosen' : ''} onClick={() => setStatus(v)}>{l}</button>)}</div><div className="mk-recurring-scroll" tabIndex={0} aria-label="Danh sách định kỳ">{visible.length ? visible.map(r => <button className="mk-card mk-rule-card" key={r.id} onClick={() => {
        setDetail(r);
        setDel(false);
      }}><div className="mk-rule-top"><span className={'mk-icon ' + (allHistoryCats.find(c => c.id === r.category)?.tone ?? 'oat')}><Calendar size={20} /></span><div><b>{ruleName(r)}</b><small>{r.kind === 'transfer' ? accountLabel(r.account) + ' → ' + accountLabel(r.target) : accountLabel(r.account)} · {ruleFrequency(r)}</small></div><strong className={r.kind === 'expense' ? 'redText' : r.kind === 'income' ? 'greenText' : ''}>{r.kind === 'expense' ? '−' : r.kind === 'income' ? '+' : ''}{money(Number(r.amount))}</strong></div><div className="mk-rule-bottom"><span className={'mk-rule-status ' + r.status}>{ruleStatus(r)}</span><small>{r.status === 'active' ? 'Kỳ tiếp theo: ' + prettyDate(r.next) : r.status === 'paused' ? 'Không tự động ghi nhận' : 'Đã hoàn tất'}</small><ChevronRight size={16} /></div></button>) : <div className="mk-card mk-history-empty"><NekoMascot mood="curious" className="mk-neko-empty" /><h2>Chưa có quy tắc</h2><p>Thêm giao dịch định kỳ để giảm thao tác nhập liệu.</p><button className="mk-primary" disabled={!accountOptions.length} onClick={() => startForm()}>Thêm định kỳ</button></div>}</div>
 {detail && <div className="mk-overlay mk-detail-overlay" onClick={() => setDetail(null)}><section className="mk-detail-panel" role="dialog" aria-modal="true" aria-label="Chi tiết định kỳ" onClick={e => e.stopPropagation()}><div className="mk-section"><h2>Chi tiết định kỳ</h2><button aria-label="Đóng" onClick={() => setDetail(null)}><X /></button></div><div className="mk-detail-hero"><Calendar size={28} /><span>{ruleName(detail)}</span><strong>{money(Number(detail.amount))}</strong><span className={'mk-rule-status ' + detail.status}>{ruleStatus(detail)}</span></div><dl className="mk-detail-fields"><dt>Tần suất</dt><dd>{ruleFrequency(detail)}</dd><dt>Tài khoản</dt><dd>{accountLabel(detail.account)}</dd>{detail.kind === 'transfer' ? <><dt>Tài khoản đích</dt><dd>{accountLabel(detail.target)}</dd><dt>Phí</dt><dd>{money(Number(detail.fee || 0))}</dd></> : <><dt>Danh mục</dt><dd>{allHistoryCats.find(c => c.id === detail.category)?.path}</dd></>}<dt>Bắt đầu</dt><dd>{prettyDate(detail.start)}</dd><dt>Kết thúc</dt><dd>{detail.end ? prettyDate(detail.end) : 'Không giới hạn'}</dd><dt>Kỳ tiếp theo</dt><dd>{detail.status === 'active' ? prettyDate(detail.next) : '—'}</dd><dt>Ghi chú</dt><dd>{detail.note || '—'}</dd></dl><div><h3>Lịch sử đã tạo</h3>{detail.generated.length ? detail.generated.map(d => <p key={d}>{prettyDate(d)} · Đã ghi nhận</p>) : <p>Chưa có giao dịch được tạo.</p>}</div>{del ? <div className="mk-delete-confirm"><h3>Xóa quy tắc?</h3><p>Các giao dịch đã tạo vẫn được giữ nguyên.</p><div className="mk-detail-actions"><button onClick={() => setDel(false)}>Hủy</button><button className="mk-delete-button" onClick={() => {
              onChange(old => old.filter(r => r.id !== detail.id));
              setDetail(null);
            }}>Xác nhận xóa</button></div></div> : <div className="mk-detail-actions">{detail.status !== 'ended' && <><button className="mk-primary" disabled={!accountOptions.length} onClick={() => startForm(detail)}><Pencil size={18} /> Chỉnh sửa</button><button disabled={detail.status === 'paused' && !ruleAccountsActive(detail)} onClick={() => changeStatus(detail)}>{detail.status === 'active' ? 'Tạm dừng' : 'Tiếp tục'}</button>{detail.status === 'paused' && !ruleAccountsActive(detail) && <p className="mk-warning">Khôi phục hoặc đổi tài khoản đã lưu trữ trước khi tiếp tục.</p>}</>}<button className="mk-detail-delete" onClick={() => setDel(true)}><Trash2 size={18} /> Xóa quy tắc</button></div>}</section></div>}
 {form && <div className="mk-overlay" onClick={close}><form className="mk-dialog mk-recurring-form" role="dialog" aria-modal="true" aria-label="Quy tắc định kỳ" onClick={e => e.stopPropagation()} onSubmit={submit}><div className="mk-section"><h2>{form.id ? 'Chỉnh sửa định kỳ' : 'Thêm định kỳ'}</h2><button type="button" aria-label="Đóng" onClick={close}><X /></button></div>{backfill ? <><h3>Các kỳ đã qua</h3><p>Chọn các kỳ cần ghi nhận. Bỏ qua những kỳ đã nhập thủ công.</p><div className="mk-backfill"><button type="button" onClick={() => setSelected(selected.length === backfill.length ? [] : backfill)}>{selected.length === backfill.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</button>{backfill.map(d => <label key={d}><input type="checkbox" checked={selected.includes(d)} onChange={e => setSelected(old => e.target.checked ? [...old, d] : old.filter(v => v !== d))} />{prettyDate(d)} · {money(Number(form.amount))}</label>)}</div><button type="button" className="mk-primary" onClick={() => commit(form, [...selected, ...(schedule(form).next === localDate() ? [localDate()] : [])])}>Xác nhận ({selected.length} kỳ quá khứ)</button><button type="button" onClick={() => setBackfill(null)}>Quay lại</button></> : <><div className="mk-types">{[['expense', 'Chi tiêu'], ['income', 'Thu nhập'], ['transfer', 'Chuyển khoản']].map(([v, l]) => <button type="button" key={v} disabled={v === 'transfer' && accountOptions.length < 2} className={form.kind === v ? 'active' : ''} onClick={() => update({
              kind: v,
              category: ''
            })}>{l}</button>)}</div>{accountOptions.length < 2 && <small>Chuyển khoản cần ít nhất 2 tài khoản hoạt động.</small>}<label className="mk-amount-box">Số tiền<div className="mk-amount-field"><input inputMode="numeric" aria-label="Số tiền" value={formatDigits(form.amount)} placeholder="0" onChange={e => update({
                amount: e.target.value.replace(/\D/g, '')
              })} /><span>₫</span></div></label><MonekoSelect label={form.kind === 'transfer' ? 'Tài khoản nguồn' : 'Tài khoản'} value={form.account} options={accountOptions} onChange={v => update({
            account: v,
            target: v === form.target ? (accountOptions.find(a => a.value !== v)?.value ?? '') : form.target
          })} />{form.kind === 'transfer' ? <><MonekoSelect label="Tài khoản đích" value={form.target} options={accountOptions.filter(a => a.value !== form.account)} onChange={v => update({
              target: v
            })} /><label>Phí chuyển tiền<input inputMode="numeric" value={formatDigits(form.fee)} onChange={e => update({
                fee: e.target.value.replace(/\D/g, '')
              })} /></label>{Number(form.fee) > 0 && <small>Danh mục phí: {allHistoryCats.find(c => c.id === form.feeCategory)?.path}</small>}</> : <CategorySelect key={form.kind} value={form.category} groups={form.kind === 'income' ? incomes : expenses} onChange={v => update({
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
              })} /></label><small>Tự động ghi nhận khi đến kỳ. {form.id ? 'Thay đổi chỉ áp dụng cho kỳ chưa phát sinh.' : 'Nếu bắt đầu hôm nay, tạo giao dịch ngay.'}</small></div>{error && <p role="alert" className="redText">{error}</p>}<button className="mk-primary" type="submit">Lưu quy tắc</button></>}</form></div>}</div>;
}
function History({
  rows,
  onAdd,
  onSelect,
  rules,
  onRulesChange,
  onGenerate
}: {
  rows: HistoryRow[];
  onAdd: () => void;
  onSelect: (r: HistoryRow) => void;
  rules: Rule[];
  onRulesChange: React.Dispatch<React.SetStateAction<Rule[]>>;
  onGenerate: (r: Rule, dates: string[]) => string | undefined;
}) {
  const { allAccountOptions: accountOptions, accountLabel } = useAccountDirectory();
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
  const validDraft = !draft.range || !!draft.from && !!draft.to && draft.from <= draft.to;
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
  const valid = !custom || !!from && !!to && from <= to;
  const within = rows.filter(r => valid && (custom ? isoDate(r.date) >= from && isoDate(r.date) <= to : isoDate(r.date).startsWith(month)));
  const visible = within.filter(r => normalize(r.note ?? '').includes(normalize(query.trim())) && matchesHistory(r, filter)).sort((a, b) => isoDate(b.date).localeCompare(isoDate(a.date)));
  const { income, expense } = summarizeRows(visible, r => feeMatches(r, filter));
  const days = [...new Set(visible.map(r => r.date))];
  return <div className="mk-history"><div className="mk-history-tabs"><button className={tab === 'history' ? 'active' : ''} onClick={() => setTab('history')}>Lịch sử</button><button className={tab === 'recurring' ? 'active' : ''} onClick={() => setTab('recurring')}>Định kỳ</button></div>{tab === 'recurring' ? <Recurring rules={rules} onChange={onRulesChange} onGenerate={onGenerate} /> : <>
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
                    category: compatibleCategory(old.category, t.id) ? old.category : ''
                  }))}><t.Icon size={16} />{t.label}</button>)}</div>
 <div className="mk-filter-label">Tài khoản</div><div className="mk-filter-accounts"><button type="button" aria-pressed={!draft.accounts.length} onClick={() => setDraft(old => ({
                    ...old,
                    accounts: []
                  }))}><span className={'mk-filter-checkbox ' + (!draft.accounts.length ? 'checked' : '')}>{!draft.accounts.length && <Check size={14} />}</span><span>Tất cả tài khoản</span></button>{accountOptions.map(o => <button type="button" key={o.value} aria-pressed={draft.accounts.includes(o.value)} onClick={() => setDraft(old => ({
                    ...old,
                    accounts: old.accounts.includes(o.value) ? old.accounts.filter(a => a !== o.value) : [...old.accounts, o.value]
                  }))}><span className={'mk-filter-checkbox ' + (draft.accounts.includes(o.value) ? 'checked' : '')}>{draft.accounts.includes(o.value) && <Check size={14} />}</span><span className={'mk-select-icon ' + o.tone}><o.Icon size={18} /></span><span>{o.label}</span></button>)}</div>
 {draft.type !== 'transfer' && draft.type !== 'adjustment' && <div className="mk-filter-category"><div className="mk-filter-label">Danh mục</div>{draft.type === 'all' && <small>Chi tiêu hoặc thu nhập</small>}<CategorySelect key={draft.type} value={draft.category} groups={draft.type === 'income' ? incomes : draft.type === 'expense' ? expenses : [...expenses, ...incomes]} onChange={v => setDraft(old => ({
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
        }))}>{allHistoryCats.find(c => c.id === filter.category)?.path ?? 'Danh mục'}<X size={14} /></button>}<button className="mk-filter-clear" onClick={() => setFilter(emptyFilter())}>Xóa bộ lọc</button></div>}
 <div className="mk-history-count">{visible.length} giao dịch</div>
 <div ref={scrollRef} className="mk-history-scroll" role="region" aria-label="Danh sách giao dịch" tabIndex={0}>{days.length ? days.map(day => <section className="mk-history-day" key={day}><h2>{isoDate(day) === localDate() ? 'Hôm nay, ' : isoDate(day) === localDate(-1) ? 'Hôm qua, ' : ''}{day}</h2><div className="mk-card mk-history-list">{visible.filter(r => r.date === day).map((r, i) => <TransactionRow key={i} r={r} onSelect={onSelect} />)}</div></section>) : <section className="mk-card mk-history-empty"><NekoMascot mood="curious" className="mk-neko-empty" /><h2>{query || count ? 'Không tìm thấy giao dịch' : 'Chưa có giao dịch trong kỳ'}</h2><p>{query || count ? 'Thử thay đổi điều kiện tìm kiếm hoặc bộ lọc.' : 'Thêm giao dịch hoặc chọn khoảng thời gian khác.'}</p><button className="mk-primary" onClick={query || count ? () => {
            setQuery('');
            setFilter(emptyFilter());
          } : onAdd}>{query || count ? 'Xóa bộ lọc và tìm kiếm' : 'Thêm giao dịch'}</button></section>}</div></>}</div>;
}

const accountGroups = [
  { type: 'cash', label: 'Tiền mặt' },
  { type: 'bank', label: 'Tài khoản ngân hàng' },
  { type: 'ewallet', label: 'Ví điện tử' }
];
const accountTypeLabel = (type: string) => accountGroups.find(g => g.type === type)?.label ?? type;
const belongsToAccount = (r: HistoryRow, id: string) =>
  rowKind(r) === 'transfer' ? r.source === id || r.target === id : r.account === id;
const ruleUsesAccount = (r: Rule, id: string) => r.account === id || r.kind === 'transfer' && r.target === id;
type AccountAction = 'archive' | 'restore' | 'delete';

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
          {history.filter(r => r.date === day).map((r, i) => <TransactionRow key={i} r={r} accountId={account.value} onSelect={onSelectTransaction} />)}
        </div>) : <div className="mk-history-empty"><NekoMascot mood="curious" className="mk-neko-empty" /><h3>Chưa có giao dịch</h3><p>Giao dịch của tài khoản này sẽ xuất hiện tại đây.</p></div>}
      </section>
    </section>
  </div>;
}


const accountIconChoices = [
  { Icon: Banknote, label: 'Tiền mặt' }, { Icon: Landmark, label: 'Ngân hàng' },
  { Icon: Smartphone, label: 'Ví điện tử' }, { Icon: Wallet, label: 'Ví tiền' },
  { Icon: CreditCard, label: 'Thẻ' }, { Icon: Coins, label: 'Tiết kiệm' },
  { Icon: Briefcase, label: 'Công việc' }, { Icon: Gift, label: 'Quà tặng' },
  { Icon: TrendingUp, label: 'Đầu tư' }, { Icon: House, label: 'Gia đình' }
];
const accountColorChoices = [
  { tone: 'green', label: 'Xanh lá' }, { tone: 'blue', label: 'Xanh dương' },
  { tone: 'oat', label: 'Nâu kem' }, { tone: 'amber', label: 'Vàng' },
  { tone: 'pink', label: 'Hồng' }
];
const accountDefaults: Record<AccountType, { iconIndex: number; tone: string }> = {
  cash: { iconIndex: 0, tone: 'green' }, bank: { iconIndex: 1, tone: 'blue' }, ewallet: { iconIndex: 2, tone: 'oat' }
};
type AccountInput = Pick<PrototypeAccount, 'label' | 'type' | 'openingBalance' | 'Icon' | 'tone' | 'note'>;

function AccountForm({ existing, openingLocked, onClose, onSave }: {
  existing?: PrototypeAccount;
  openingLocked: boolean;
  onClose: () => void;
  onSave: (input: AccountInput) => string | undefined;
}) {
  const titleId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState(() => ({
    label: existing?.label ?? '', type: existing?.type ?? 'cash' as AccountType,
    amount: String(Math.abs(existing?.openingBalance ?? 0)),
    negative: (existing?.openingBalance ?? 0) < 0,
    iconIndex: existing ? Math.max(0, accountIconChoices.findIndex(c => c.Icon === existing.Icon)) : 0,
    tone: existing?.tone ?? 'green', note: existing?.note ?? ''
  }));
  const original = useRef(JSON.stringify(draft));
  const [error, setError] = useState('');
  const patch = (change: Partial<typeof draft>) => { setDraft(old => ({ ...old, ...change })); setError(''); };
  const close = () => {
    if (JSON.stringify(draft) !== original.current && !window.confirm('Bỏ thay đổi chưa lưu?')) return;
    onClose();
  };
  useEffect(() => {
    const previous = document.activeElement;
    closeRef.current?.focus();
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus(); };
  }, []);
  const amount = Number(draft.amount || '0');
  const balance = amount === 0 ? 0 : (draft.negative ? -amount : amount);
  const selectedIcon = accountIconChoices[draft.iconIndex].Icon;
  const PreviewIcon = selectedIcon;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.label.trim() || !Number.isSafeInteger(balance) || (openingLocked && balance !== existing?.openingBalance)) {
      setError('Nhập tên tài khoản và số dư VND hợp lệ.');
      return;
    }
    const failure = onSave({ label: draft.label.trim(), type: draft.type, openingBalance: openingLocked ? existing!.openingBalance : balance, Icon: selectedIcon, tone: draft.tone, note: draft.note.trim() });
    if (failure) setError(failure);
  };
  return <div className="mk-overlay" onClick={close}>
    <form ref={formRef} className="mk-dialog mk-account-form" role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={e => e.stopPropagation()} onSubmit={submit} onKeyDown={e => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') {
        const focusable = Array.from(formRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled])') ?? []);
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first && last) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last && first) { e.preventDefault(); first.focus(); }
      }
    }}>
      <div className="mk-section"><h2 id={titleId}>{existing ? 'Chỉnh sửa tài khoản' : 'Thêm tài khoản'}</h2><button type="button" ref={closeRef} aria-label="Đóng" onClick={close}><X size={24} /></button></div>
      <div className="mk-account-form-preview"><span className={'mk-icon ' + draft.tone}><PreviewIcon size={24} /></span><div><b>{draft.label.trim() || 'Tên tài khoản'}</b><small>{accountTypeLabel(draft.type)} · VND</small></div></div>
      <label>Tên tài khoản<input value={draft.label} onChange={e => patch({ label: e.target.value })} placeholder="Ví dụ: Tiền mặt, ngân hàng..." maxLength={80} required /></label>
      <fieldset className="mk-account-picker"><legend>Loại tài khoản</legend><div className="mk-account-type-choices">{accountGroups.map(group => <button key={group.type} type="button" aria-pressed={draft.type === group.type} className={draft.type === group.type ? 'chosen' : ''} onClick={() => {
        const type = group.type as AccountType;
        patch(existing ? { type } : { type, ...accountDefaults[type] });
      }}>{group.label}</button>)}</div></fieldset>
      <label>Số dư ban đầu<div className="mk-account-opening"><input aria-label="Số dư ban đầu" inputMode="numeric" value={formatDigits(draft.amount)} disabled={openingLocked} onChange={e => patch({ amount: e.target.value.replace(/\D/g, '').slice(0, 16) })} placeholder="0" /><span>₫</span></div></label>
      <label className="mk-account-negative"><input type="checkbox" checked={draft.negative} disabled={openingLocked} onChange={e => patch({ negative: e.target.checked })} />Số dư âm</label>
      {openingLocked && <p className="mk-account-lock"><Info size={16} />Tài khoản đã có giao dịch. Dùng Điều chỉnh số dư nếu cần sửa số dư thực tế.</p>}
      <fieldset className="mk-account-picker"><legend>Biểu tượng</legend><div className="mk-account-icon-choices">{accountIconChoices.map((choice, index) => <button type="button" key={choice.label} title={choice.label} aria-label={choice.label} aria-pressed={draft.iconIndex === index} className={draft.iconIndex === index ? 'chosen' : ''} onClick={() => patch({ iconIndex: index })}><choice.Icon size={22} /></button>)}</div><small>{accountIconChoices[draft.iconIndex].label}</small></fieldset>
      <fieldset className="mk-account-picker"><legend>Màu sắc</legend><div className="mk-account-color-choices">{accountColorChoices.map(choice => <button type="button" key={choice.tone} title={choice.label} aria-label={choice.label} aria-pressed={draft.tone === choice.tone} className={draft.tone === choice.tone ? 'chosen' : ''} onClick={() => patch({ tone: choice.tone })}><span className={'mk-icon ' + choice.tone}>{draft.tone === choice.tone ? <Check size={20} /> : <span className="mk-account-color-dot" />}</span></button>)}</div><small>{accountColorChoices.find(c => c.tone === draft.tone)?.label}</small></fieldset>
      <label>Ghi chú (không bắt buộc)<textarea rows={2} value={draft.note} onChange={e => patch({ note: e.target.value })} maxLength={500} placeholder="Ghi chú về tài khoản" /></label>
      {error && <p role="alert" className="redText">{error}</p>}
      <button className="mk-primary" type="submit">{existing ? 'Lưu thay đổi' : 'Tạo tài khoản'}</button>
    </form>
  </div>;
}


type AdjustmentDraft = { accountId: string; original?: HistoryRow };
const signedMoney = (value: number) => (value > 0 ? '+' : value < 0 ? '−' : '') + money(Math.abs(value));

function AdjustmentForm({ account, balance, original, onClose, onSave }: {
  account: PrototypeAccount;
  balance: number;
  original?: HistoryRow;
  onClose: () => void;
  onSave: (amount: number, note: string) => string | undefined;
}) {
  const { accountLabel } = useAccountDirectory();
  const titleId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const initialValue = original?.amount ?? balance;
  const [digits, setDigits] = useState(String(Math.abs(initialValue)));
  const [negative, setNegative] = useState(initialValue < 0);
  const [note, setNote] = useState(original?.note ?? '');
  const [error, setError] = useState('');
  const saving = useRef(false);
  const initial = useRef(JSON.stringify([digits, negative, note]));
  const inputValue = digits ? Number(digits) * (negative ? -1 : 1) : NaN;
  // Create targets the actual balance; editing changes only the original signed delta.
  const delta = original ? inputValue : inputValue - balance;
  const resultingBalance = balance - (original?.amount ?? 0) + delta;
  const valid = Number.isSafeInteger(inputValue) && Number.isSafeInteger(delta) && Number.isSafeInteger(resultingBalance);
  const changed = original ? delta !== original.amount || note.trim() !== (original.note ?? '') : delta !== 0;
  const canSave = valid && delta !== 0 && changed;
  const close = () => {
    if (saving.current) return;
    if (JSON.stringify([digits, negative, note]) !== initial.current && !window.confirm('Bỏ thay đổi chưa lưu?')) return;
    onClose();
  };
  useEffect(() => {
    const previous = document.activeElement;
    closeRef.current?.focus();
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus(); };
  }, []);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (saving.current) return;
    if (!canSave) { setError('Nhập số tiền VND hợp lệ và khác 0 hoặc thay đổi ghi chú.'); return; }
    saving.current = true;
    const failure = onSave(delta, note.trim());
    if (failure) { saving.current = false; setError(failure); }
  };
  return <div className="mk-overlay" onClick={close}>
    <form ref={formRef} className="mk-dialog mk-adjustment-form" role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={e => e.stopPropagation()} onSubmit={submit} onKeyDown={e => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') {
        const focusable = Array.from(formRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled])') ?? []);
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first && last) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last && first) { e.preventDefault(); first.focus(); }
      }
    }}>
      <div className="mk-section"><h2 id={titleId}>{original ? 'Chỉnh sửa điều chỉnh' : 'Điều chỉnh số dư'}</h2><button type="button" ref={closeRef} aria-label="Đóng" onClick={close}><X size={24} /></button></div>
      <div className="mk-adjustment-account"><span className={'mk-icon ' + account.tone}><account.Icon size={22} /></span><div><b>{accountLabel(account.value)}</b><small>Số dư hiện tại</small><strong>{money(balance)}</strong></div></div>
      <div className="mk-warning"><Info size={18} /><span>{original ? 'Thay đổi khoản điều chỉnh cũ sẽ tính lại số dư hiện tại, không sửa các giao dịch khác.' : 'Hãy kiểm tra giao dịch bị thiếu hoặc nhập trùng trước khi điều chỉnh số dư.'}</span></div>
      <label>{original ? 'Khoản điều chỉnh' : 'Số dư thực tế'}<div className="mk-account-opening"><input aria-label={original ? 'Khoản điều chỉnh' : 'Số dư thực tế'} inputMode="numeric" value={formatDigits(digits)} onChange={e => { setDigits(e.target.value.replace(/\D/g, '').slice(0, 16)); setError(''); }} placeholder="0" /><span>₫</span></div></label>
      <label className="mk-account-negative"><input type="checkbox" checked={negative} onChange={e => { setNegative(e.target.checked); setError(''); }} />{original ? 'Khoản điều chỉnh âm' : 'Số dư âm'}</label>
      <div className="mk-adjustment-preview" aria-live="polite">
        {original && <div><span>Điều chỉnh cũ</span><b>{signedMoney(original.amount)}</b></div>}
        <div><span>{original ? 'Điều chỉnh mới' : 'Chênh lệch'}</span><b>{valid ? signedMoney(delta) : '—'}</b></div>
        <div className="mk-adjustment-result"><span>Số dư sau điều chỉnh</span><strong>{valid ? money(resultingBalance) : '—'}</strong></div>
        {valid && delta === 0 && <small>{original ? 'Muốn bỏ khoản điều chỉnh, hãy xóa giao dịch điều chỉnh.' : 'Số dư đã khớp, không cần tạo giao dịch.'}</small>}
        {!valid && digits && <small className="redText">Số tiền vượt giới hạn số nguyên an toàn.</small>}
      </div>
      <small>Không tính khoản điều chỉnh vào thu nhập, chi tiêu hoặc ngân sách.</small>
      <label>Lý do (không bắt buộc)<textarea rows={2} value={note} onChange={e => { setNote(e.target.value); setError(''); }} maxLength={500} placeholder="Ví dụ: Đối chiếu số dư cuối ngày" /></label>
      {error && <p role="alert" className="redText">{error}</p>}
      <button type="submit" className="mk-primary" disabled={!canSave}>{original ? 'Lưu thay đổi' : 'Xác nhận điều chỉnh'}</button>
    </form>
  </div>;
}


function AccountActionDialog({ action, account, reason, balance, total, onClose, onConfirm }: {
  action: AccountAction; account: PrototypeAccount; reason: string; balance: number; total: number; onClose: () => void; onConfirm: () => void;
}) {
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const label = action === 'archive' ? 'Lưu trữ' : action === 'restore' ? 'Khôi phục' : 'Xóa';
  useEffect(() => { cancelRef.current?.focus(); }, []);
  return <div className="mk-overlay" onClick={onClose}>
    <section className="mk-dialog mk-account-confirm" role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={e => e.stopPropagation()} onKeyDown={e => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
      if (e.key === 'Tab') { e.preventDefault(); if (!reason && document.activeElement === cancelRef.current) confirmRef.current?.focus(); else cancelRef.current?.focus(); }
    }}>
      <h2 id={titleId}>{label} tài khoản</h2>
      <b>{account.label}</b>
      {reason ? <p className="mk-warning" role="alert"><Info size={18} />{reason}</p> : <p>{action === 'archive' ? 'Tài khoản sẽ được ẩn khỏi danh sách hoạt động. Lịch sử giao dịch được giữ nguyên và có thể khôi phục bất cứ lúc nào.' : action === 'restore' ? 'Tài khoản sẽ trở lại danh sách hoạt động và có thể dùng cho giao dịch mới.' : 'Tài khoản sẽ bị xóa vĩnh viễn. Thao tác này không thể hoàn tác.'}</p>}
      {action === 'delete' && !reason && balance !== 0 && <div className="mk-adjustment-preview"><div><span>Số dư tài khoản</span><b>{money(balance)}</b></div><div><span>Tổng số dư hiện tại</span><b>{money(total)}</b></div><div className="mk-adjustment-result"><span>Tổng số dư sau khi xóa</span><strong>{money(total - balance)}</strong></div></div>}
      <div className="mk-account-confirm-actions"><button type="button" ref={cancelRef} onClick={onClose}>{reason ? 'Đã hiểu' : 'Hủy'}</button>{!reason && <button type="button" ref={confirmRef} className={action === 'delete' ? 'mk-delete-button' : 'mk-primary'} onClick={onConfirm}>{label}</button>}</div>
    </section>
  </div>;
}

export const OverviewResponsive = () => {
  const [accounts, setAccounts] = useState<PrototypeAccount[]>(initialAccounts);
  const { accountOptions, accountLabel } = getAccountDirectory(accounts);
  const nextAccountSerial = useRef(4);
  const [recent, setRecent] = useState<Record<string, string[]>>({
    expense: ['e012', 'e011', 'e043'],
    income: ['i011']
  });
  const [fee, setFee] = useState('');
  const [feeCategory, setFeeCategory] = useState('e101');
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
  useEffect(() => {
    if (detail) detailClose.current?.focus();
  }, [detail]);
  const [kind, setKind] = useState('expense');
  const [amount, setAmount] = useState('');
  const [account, setAccount] = useState('cash-1');
  const [category, setCategory] = useState('');
  const [target, setTarget] = useState('bank-1');
  const [date, setDate] = useState(localDate());
  const [note, setNote] = useState('');
  const [rows, setRows] = useState(initial);
  const balances = calculateBalances(rows, accounts);
  const totalBalance = Object.values(balances).reduce((sum, value) => sum + value, 0);
  const [rules, setRules] = useState<Rule[]>(mockRules);
  const currentMonth = localDate().slice(0, 7);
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
  const isActiveAccount = (id?: string) => !!id && accountOptions.some(a => a.value === id);
  const rowAccountsActive = (r: HistoryRow) => rowKind(r) === 'transfer' ? isActiveAccount(r.source) && isActiveAccount(r.target) : isActiveAccount(r.account);
  const actionReason = (action: AccountAction, a: PrototypeAccount) => {
    if (action === 'archive') {
      if ((balances[a.value] ?? 0) !== 0) return 'Chỉ có thể lưu trữ khi số dư bằng 0. Chuyển tiền hoặc điều chỉnh số dư trước.';
      if (rules.some(r => r.status === 'active' && ruleUsesAccount(r, a.value))) return 'Tài khoản còn giao dịch định kỳ hoạt động. Tạm dừng hoặc đổi tài khoản của quy tắc trước.';
    }
    if (action === 'delete') {
      if (rows.some(r => belongsToAccount(r, a.value))) return 'Tài khoản đã có giao dịch, không thể xóa. Hãy sử dụng Lưu trữ để giữ lịch sử.';
      if (rules.some(r => ruleUsesAccount(r, a.value))) return 'Tài khoản còn được tham chiếu bởi quy tắc định kỳ. Xóa hoặc đổi tài khoản của quy tắc trước.';
    }
    return '';
  };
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
      name: 'Điều chỉnh số dư', kind: 'adjustment', account: adjustmentAccount.value,
      amount: delta, date: original?.date ?? localDate().split('-').reverse().join('/'),
      note: reason, Icon: SlidersHorizontal
    };
    if (original && !rows.includes(original)) return 'Giao dịch gốc không còn tồn tại.';
    const updated = original ? rows.map(r => r === original ? next : r) : [next, ...rows];
    if (!safeLedger(updated, accounts)) return precisionError;
    setRows(updated.sort((a, b) => isoDate(b.date).localeCompare(isoDate(a.date))));
    setAdjustment(null);
    setMessage(original ? 'Đã cập nhật điều chỉnh số dư' : 'Đã điều chỉnh số dư');
  };
  const openAddAccount = () => { setSelectedAccountId(null); setMessage(''); setAccountForm('create'); };
  const saveAccount = (input: AccountInput) => {
    if (accountForm === 'edit' && selectedAccount && !selectedAccount.archived) {
      const id = selectedAccount.value;
      const openingBalance = rows.some(r => belongsToAccount(r, id)) ? selectedAccount.openingBalance : input.openingBalance;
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
    setMessage(v === 'Tổng quan' || v === 'Giao dịch' || v === 'Tài khoản' ? '' : 'Bản xem trước Overview · ' + v + ' sẽ được thiết kế tiếp.');
  };
  const activeCategories = flattenCategories(kind === 'income' ? incomes : expenses);
  const suggestions = (recent[kind] ?? []).map(id => activeCategories.find(o => o.id === id)).filter((o): o is NonNullable<typeof o> => !!o).slice(0, 3);
  const feeItem = flattenCategories(expenses).find(o => o.id === feeCategory);
  const outgoing = kind === 'income' ? 0 : Number(amount || 0) + (kind === 'transfer' ? Number(fee || 0) : 0);
  const available = (balances[account] ?? 0) - (editing ? rowAccountEffect(editing, account) : 0);
  const insufficient = outgoing > 0 && outgoing > available;
  const fingerprint = () => JSON.stringify([kind, amount, account, category, target, date, note, fee, feeCategory]);
  const populate = (r: HistoryRow, mode: 'edit' | 'duplicate') => {
    if (!rowAccountsActive(r)) return;
    const k = rowKind(r),
      a = r.source ?? r.account,
      t = r.target ?? (accountOptions.find(o => o.value !== a)?.value ?? ''),
      cat = r.categoryId ?? '',
      d = mode === 'duplicate' ? localDate() : isoDate(r.date),
      n = String(Math.abs(r.amount)),
      charge = String(r.fee || ''),
      fc = r.feeCategoryId ?? feeCategory;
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
    setError('');
    formBaseline.current = JSON.stringify([k, n, a, cat, t, d, r.note ?? '', charge, fc]);
    setDetail(null);
    setDialog(true);
  };
  const generateRecurring = (r: Rule, dates: string[]) => {
    if (!isActiveAccount(r.account) || r.kind === 'transfer' && (!isActiveAccount(r.target) || r.target === r.account)) return 'Khôi phục hoặc chọn tài khoản đang hoạt động.';
    const cat = allHistoryCats.find(c => c.id === r.category),
      n = Number(r.amount),
      fee = r.kind === 'transfer' ? Number(r.fee || 0) : 0;
    const generated: HistoryRow[] = dates.map(d => ({
      name: ruleName(r),
      kind: r.kind,
      account: r.account,
      source: r.account,
      target: r.kind === 'transfer' ? r.target : undefined,
      amount: r.kind === 'expense' ? -n : n,
      categoryId: r.kind === 'transfer' ? undefined : r.category,
      fee,
      feeCategoryId: fee ? r.feeCategory : undefined,
      note: r.note,
      date: prettyDate(d),
      Icon: r.kind === 'transfer' ? ArrowLeftRight : cat?.Icon ?? Wallet
    }));
    if (!safeLedger([...generated, ...rows], accounts)) return precisionError;
    setRows(old => [...generated, ...old].sort((a, b) => isoDate(b.date).localeCompare(isoDate(a.date))));
  };
  const removeDetail = () => {
    if (!detail || !rowAccountsActive(detail)) return;
    setRows(old => old.filter(r => r !== detail));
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
    if (dialog && window.matchMedia('(min-width:1024px)').matches) amountRef.current?.focus();
  }, [dialog]);
  const openTransaction = (initialKind = 'expense', sourceId = account) => {
    if (!accountOptions.length) { show('Tài khoản'); setMessage('Thêm hoặc khôi phục tài khoản trước khi tạo giao dịch.'); return; }
    if (initialKind === 'transfer' && accountOptions.length < 2) { setMessage('Chuyển tiền cần ít nhất 2 tài khoản hoạt động.'); return; }
    sourceId = isActiveAccount(sourceId) ? sourceId : accountOptions[0].value;
    const nextTarget = target === sourceId || !isActiveAccount(target) ? accountOptions.find(a => a.value !== sourceId)?.value ?? '' : target;
    const today = localDate();
    setEditing(null);
    setFormMode('create');
    setDetail(null);
    setConfirmDelete(false);
    formBaseline.current = JSON.stringify([initialKind, '', sourceId, '', nextTarget, today, '', '', feeCategory]);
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
    if (editing && !rowAccountsActive(editing)) { setError('Khôi phục tài khoản liên quan trước khi chỉnh sửa.'); return; }
    const n = Number(amount);
    const charge = kind === 'transfer' ? Number(fee || 0) : 0;
    const selectedCategory = flattenCategories(kind === 'income' ? incomes : expenses).find(o => o.id === category);
    if (!Number.isSafeInteger(n) || n <= 0 || !date || !accountOptions.some(a => a.value === account) || kind !== 'transfer' && !selectedCategory || kind === 'transfer' && (!accountOptions.some(a => a.value === target) || account === target || !Number.isSafeInteger(charge) || charge < 0 || !Number.isSafeInteger(n + charge) || charge > 0 && !feeItem)) {
      setError('Kiểm tra số tiền, ngày và danh mục hoặc tài khoản đích.');
      return;
    }
    const a = kind === 'expense' ? -n : kind === 'income' ? n : -charge;
    const newRow: HistoryRow = {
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
    const nextRows = [newRow, ...rows.filter(r => r !== editing)];
    if (!safeLedger(nextRows, accounts)) { setError(precisionError); return; }
    savingRef.current = true;
    setSaving(true);
    if (kind !== 'transfer') setRecent(old => ({ ...old, [kind]: [category, ...(old[kind] ?? []).filter(id => id !== category)] }));
    setRows(nextRows.sort((x, y) => isoDate(y.date).localeCompare(isoDate(x.date))));
    setTimeout(() => {
      savingRef.current = false;
      setSaving(false);
      setDialog(false);
      setMessage(formMode === 'edit' ? 'Đã cập nhật giao dịch mẫu' : 'Đã lưu giao dịch mẫu');
      setEditing(null);
    }, 250);
  };
  return <AccountDirectory.Provider value={accounts}><div className="mk"><aside className="mk-side"><Logo /><p className="mk-tag">Money made simple.</p><nav>{nav.map(({
          label,
          Icon
        }) => <button key={label} className={view === label ? 'active' : ''} onClick={() => show(label)}><Icon size={20} />{label}</button>)}</nav><button className="mk-settings" onClick={() => show('Cài đặt')}><Settings size={20} />Cài đặt</button></aside><main className={"mk-main " + (view === "Giao dịch" ? "mk-history-main" : view === "Tài khoản" ? "mk-accounts-main" : "mk-overview-main")}><header><div><div className="mk-mobile"><Logo /><button aria-label="Cài đặt" onClick={() => show('Cài đặt')}><Settings size={24} /></button></div><h1>{view === 'Giao dịch' || view === 'Tài khoản' ? view : 'Tổng quan'}</h1><p>{view === 'Giao dịch' ? 'Theo dõi và tra cứu các khoản thu chi của bạn.' : view === 'Tài khoản' ? 'Quản lý tiền và số dư theo từng tài khoản.' : 'Tháng ' + Number(currentMonthNumber) + ', ' + currentYear + ' · Một chút mỗi ngày, tài chính nhẹ nhàng hơn.'}</p></div><button className="mk-primary mk-desktop" onClick={open}><Plus size={20} />Thêm giao dịch</button></header>{message && !accountDetailVisible && <div role="status" className={"mk-message " + (message.startsWith("Đã ") ? "mk-neko-success" : "")}>{message.startsWith("Đã ") ? <NekoMascot mood="happy" className="mk-neko-toast" /> : <Info size={18} />}{message}<button aria-label="Đóng thông báo" onClick={() => setMessage('')}><X size={18} /></button></div>}{view === 'Giao dịch' ? <History rows={rows} onAdd={open} onSelect={setDetail} rules={rules} onRulesChange={setRules} onGenerate={generateRecurring} /> : view === 'Tài khoản' ? <AccountsList balances={balances} total={totalBalance} onSelect={setSelectedAccountId} onAdd={openAddAccount} /> : <><section className="mk-summary"><button className="mk-balance" onClick={() => show('Tài khoản')}><div className="mk-eyebrow"><Wallet size={20} />Tổng số dư<ChevronRight size={20} /></div><div className="mk-balance-brand"><div className="mk-balance-data"><strong>{money(totalBalance)}</strong><span>{accountOptions.length} tài khoản · Số dư hiện tại</span></div><NekoMascot mood="calm" className="mk-neko-balance" /></div></button><button className="mk-metric" onClick={() => show('Phân tích')}><div className="mk-eyebrow"><span className="mk-icon green"><ArrowDownLeft size={20} /></span>Thu nhập</div><strong className="greenText">{money(monthlySummary.income)}</strong><span>Tháng này</span></button><button className="mk-metric" onClick={() => show('Phân tích')}><div className="mk-eyebrow"><span className="mk-icon red"><ArrowUpRight size={20} /></span>Chi tiêu</div><strong className="redText">{money(monthlySummary.expense)}</strong><span>Tháng này</span></button></section><div className="mk-details"><section className="mk-card"><div className="mk-section"><h2>Ngân sách</h2><button onClick={() => show('Phân tích')}>Xem tất cả <ChevronRight size={16} /></button></div><p className="mk-sub">Dữ liệu ngân sách minh họa · Chưa đồng bộ giao dịch</p>{[{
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
            })}</section><section className="mk-card mk-recent-card"><div className="mk-section"><h2>Giao dịch gần đây</h2><button onClick={() => show('Giao dịch')}>Xem tất cả <ChevronRight size={16} /></button></div><p className="mk-sub">5 giao dịch mới nhất</p><div className="mk-overview-scroll" role="region" aria-label="Giao dịch gần đây" tabIndex={0}>{rows.slice(0, 5).map((r, i) => <TransactionRow key={i} r={r} showDate onSelect={setDetail} />)}</div></section></div></>}<footer>moneko · Dữ liệu minh họa</footer></main><nav className="mk-bottom">{nav.slice(0, 2).map(({
        label,
        Icon
      }) => <button key={label} className={view === label ? 'active' : ''} onClick={() => show(label)}><Icon size={24} /><span>{label}</span></button>)}<button className="mk-add" aria-label="Thêm giao dịch" onClick={open}><Plus size={26} /></button>{nav.slice(2).map(({
        label,
        Icon
      }) => <button key={label} className={view === label ? 'active' : ''} onClick={() => show(label)}><Icon size={24} /><span>{label}</span></button>)}</nav>{accountDetailVisible && selectedAccount && <AccountDetail account={selectedAccount} balance={balances[selectedAccount.value] ?? 0} rows={rows} message={message} onClose={() => setSelectedAccountId(null)} onSelectTransaction={r => { setConfirmDelete(false); setDetail(r); }} onTransfer={openAccountTransfer} onAdjust={openAdjustment} onAction={setAccountAction} onEdit={() => { setMessage(''); setAccountForm('edit'); }} />}{accountForm && <AccountForm existing={accountForm === 'edit' ? selectedAccount : undefined} openingLocked={accountForm === 'edit' && !!selectedAccount && rows.some(r => belongsToAccount(r, selectedAccount.value))} onClose={() => setAccountForm(null)} onSave={saveAccount} />}{accountAction && selectedAccount && <AccountActionDialog action={accountAction} account={selectedAccount} reason={actionReason(accountAction, selectedAccount)} balance={balances[selectedAccount.value] ?? 0} total={totalBalance} onClose={() => setAccountAction(null)} onConfirm={confirmAccountAction} />}{adjustment && adjustmentAccount && <AdjustmentForm account={adjustmentAccount} balance={balances[adjustmentAccount.value] ?? 0} original={adjustment.original} onClose={() => { setAdjustment(null); if (adjustment.original) setDetail(adjustment.original); }} onSave={saveAdjustment} />}{detail && <div className="mk-overlay mk-detail-overlay" onClick={() => {
      setConfirmDelete(false);
      setDetail(null);
    }}><section className="mk-detail-panel" role="dialog" aria-modal="true" aria-label="Chi tiết giao dịch" onClick={e => e.stopPropagation()} onKeyDown={e => {
        if (e.key === 'Escape') {
          if (confirmDelete) setConfirmDelete(false);else setDetail(null);
        }
      }}><div className="mk-section"><h2>Chi tiết giao dịch</h2><button ref={detailClose} aria-label="Đóng chi tiết" onClick={() => {
            setConfirmDelete(false);
            setDetail(null);
          }}><X size={24} /></button></div><div className="mk-detail-hero"><span className={'mk-icon ' + (allHistoryCats.find(c => c.id === detail.categoryId)?.tone ?? 'oat')}><detail.Icon size={28} /></span><span>{historyTypes.find(t => t.id === rowKind(detail))?.label}</span><strong className={rowKind(detail) === 'expense' ? 'redText' : rowKind(detail) === 'income' ? 'greenText' : ''}>{rowKind(detail) === 'expense' ? '−' : rowKind(detail) === 'income' ? '+' : rowKind(detail) === 'adjustment' ? detail.amount < 0 ? '−' : '+' : ''}{money(Math.abs(detail.amount))}</strong></div><dl className="mk-detail-fields">{rowKind(detail) === 'transfer' ? <><dt>Tài khoản nguồn</dt><dd>{accountLabel(detail.source)}</dd><dt>Tài khoản đích</dt><dd>{accountLabel(detail.target)}</dd><dt>Phí chuyển tiền</dt><dd>{money(detail.fee ?? 0)}</dd>{!!detail.fee && <><dt>Danh mục phí</dt><dd>{allHistoryCats.find(c => c.id === detail.feeCategoryId)?.path ?? '—'}</dd></>}</> : <><dt>Tài khoản</dt><dd>{accountLabel(detail.account)}</dd>{rowKind(detail) !== 'adjustment' && <><dt>Danh mục</dt><dd>{allHistoryCats.find(c => c.id === detail.categoryId)?.path ?? detail.name}</dd></>}</>}<dt>Ngày giao dịch</dt><dd>{detail.date}</dd><dt>Ghi chú</dt><dd>{detail.note || '—'}</dd></dl>{!rowAccountsActive(detail) ? <p className="mk-warning"><Archive size={18} />Giao dịch chỉ đọc. Khôi phục tất cả tài khoản liên quan trước khi chỉnh sửa, sao chép hoặc xóa.</p> : confirmDelete ? <div className="mk-delete-confirm" role="alert"><h3>Xóa giao dịch này?</h3><p>{rowKind(detail) === 'adjustment' ? 'Khoản chênh lệch sẽ được hoàn tác khỏi số dư. Không ảnh hưởng thu chi hoặc ngân sách. Không thể hoàn tác thao tác xóa.' : 'Số dư và tổng thu chi sẽ được tính lại. Không thể hoàn tác.'}</p><div className="mk-detail-actions"><button onClick={() => setConfirmDelete(false)}>Hủy</button><button className="mk-delete-button" onClick={removeDetail}>Xác nhận xóa</button></div></div> : <div className="mk-detail-actions"><button className="mk-primary" onClick={() => rowKind(detail) === 'adjustment' ? openAdjustment(detail.account, detail) : populate(detail, 'edit')}><Pencil size={18} /> Chỉnh sửa</button>{rowKind(detail) !== 'adjustment' && <button onClick={() => populate(detail, 'duplicate')}><Copy size={18} /> Sao chép</button>}<button className="mk-detail-delete" onClick={() => setConfirmDelete(true)}><Trash2 size={18} /> Xóa giao dịch</button></div>}</section></div>}{dialog && <div className="mk-overlay" onClick={close}><form className="mk-dialog" role="dialog" aria-modal="true" aria-labelledby="mk-title" onClick={e => e.stopPropagation()} onSubmit={save} onKeyDown={e => {
        if (e.key === 'Escape') close();
      }}><div className="mk-section"><h2 id="mk-title">{formMode === "edit" ? "Chỉnh sửa giao dịch" : formMode === "duplicate" ? "Sao chép giao dịch" : "Thêm giao dịch"}</h2><button type="button" aria-label="Đóng" onClick={close}><X /></button></div><div className="mk-types">{[['expense', 'Chi tiêu'], ['income', 'Thu nhập'], ['transfer', 'Chuyển khoản']].filter(([v]) => formMode !== 'edit' || (rowKind(editing!) === 'transfer' ? v === 'transfer' : v !== 'transfer')).map(([v, l]) => <button type="button" className={kind === v ? 'active' : ''} disabled={v === 'transfer' && accountOptions.length < 2} onClick={() => {
            setKind(v);
            setCategory('');
          }} key={v}>{l}</button>)}</div>{accountOptions.length < 2 && <small>Chuyển khoản cần ít nhất 2 tài khoản hoạt động.</small>}<label className="mk-amount-box">Số tiền<div className={'mk-amount-field ' + (kind === 'expense' ? 'redText' : kind === 'income' ? 'greenText' : '')}><input ref={amountRef} aria-label="Số tiền" value={formatDigits(amount)} onChange={e => {
              setAmount(e.target.value.replace(/\D/g, ''));
              setError('');
            }} onFocus={e => e.target.select()} inputMode="numeric" placeholder="0" maxLength={21} /><span>₫</span></div>{error && (!Number.isSafeInteger(Number(amount)) || Number(amount) <= 0) && <small className="redText">Nhập số tiền nguyên lớn hơn 0.</small>}</label><MonekoSelect label={kind === 'transfer' ? 'Tài khoản nguồn' : 'Tài khoản'} value={account} options={accountOptions} onChange={v => {
          setAccount(v);
          if (v === target) setTarget((accountOptions.find(o => o.value !== v)?.value ?? ''));
        }} />{kind === 'transfer' ? <><MonekoSelect label="Tài khoản đích" value={target} options={accountOptions.filter(o => o.value !== account)} onChange={setTarget} /><label>Phí chuyển tiền (không bắt buộc)<input inputMode="numeric" placeholder="0 ₫" value={formatDigits(fee)} onChange={e => setFee(e.target.value.replace(/\D/g, ''))} /></label>{Number(fee) > 0 && <div className="mk-fee-info">{feeItem ? <span>Danh mục phí: {feeItem.path}</span> : <CategorySelect value={feeCategory} groups={expenses} onChange={setFeeCategory} />}<b>Tổng tiền trừ nguồn: {money(Number(amount || 0) + Number(fee))}</b></div>}</> : <><CategorySelect key={kind} value={category} groups={kind === 'income' ? incomes : expenses} onChange={setCategory} />{suggestions.length > 0 && <div className="mk-recent"><div className="mk-recent-label">Sử dụng gần đây</div><div className="mk-recent-grid">{suggestions.map(o => <button key={o.id} type="button" aria-pressed={category === o.id} className={'mk-recent-item ' + (category === o.id ? 'chosen' : '')} onClick={() => setCategory(o.id)}><span className={'mk-select-icon ' + o.tone}><o.Icon size={18} /></span><b>{o.value}</b>{o.path !== o.value && <small>{o.path.split(' / ')[0]}</small>}{category === o.id && <Check size={14} className="mk-recent-check" />}</button>)}</div></div>}</>}{insufficient && <div className="mk-warning" role="status"><Info size={18} /><span>Số dư hiện tại {money(available)}. Giao dịch có thể làm số dư âm, bạn vẫn có thể lưu.</span></div>}<label>Ngày giao dịch<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label><div className="mk-quick-date">{[[0, 'Hôm nay'], [-1, 'Hôm qua']].map(([d, l]) => <button type="button" key={l} className={date === localDate(Number(d)) ? 'chosen' : ''} onClick={() => setDate(localDate(Number(d)))}>{l}</button>)}</div><label>Ghi chú (không bắt buộc)<textarea value={note} onChange={e => setNote(e.target.value)} rows={2} /></label>{error && <p role="alert" className="redText">{error}</p>}<button className="mk-primary" type="submit" disabled={saving}>{saving ? "Đang lưu…" : "Lưu giao dịch"}</button></form></div>}</div></AccountDirectory.Provider>;
};