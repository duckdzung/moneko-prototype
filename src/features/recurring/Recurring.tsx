import { NekoMascot } from '@/shared/brand/Brand';
import React, { useState, useRef, useEffect } from 'react';
import { Button, Input, Textarea, Checkbox, Alert } from '@/shared/ui/Controls';
import { DialogSurface } from '@/shared/ui/DialogSurface';
import { trapDialogTab } from '@/shared/ui/modal-focus';
import { Plus, ChevronRight, X, Info, Calendar, Pencil, Trash2 } from 'lucide-react';
import { canUseCategory, resolveFeeCategory } from '@/components/categories/category-utils';
import { CategoryDirectory } from '@/components/categories/category-directory';
import { AccountSelector, CategorySelector } from '@/shared/business/Selectors';
import { AmountInput } from '@/shared/business/AmountInput';
import { DateInput } from '@/shared/business/DateInput';
import { TransactionTypeSelector } from '@/shared/business/TransactionTypeSelector';
import { money, prettyDate } from '@/shared/business/money';
import { allowDiscard } from '@/shared/business/discard';
import { useDraftNavigation } from '@/shared/business/draft-navigation';
import { businessDate as localDate } from '@/components/transactions/transaction-utils';
import { validateRule, planCreation } from '@/components/recurring/recurring-utils';
import type { Rule, RecurringAction } from '@/components/recurring/recurring-utils';
import { AccountDirectory, useAccountDirectory } from '@/components/accounts/account-directory';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import { units, blankRule, ruleName, ruleFrequency, ruleStatus } from './rule-presentation';

export function Recurring({
  rules, rows, onAction, onSelect, feePreference, onFeePreference
}: {
  feePreference:string; onFeePreference:(id:string)=>void;
  rules:Rule[]; rows:HistoryRow[];
  onAction:(action:RecurringAction)=>Promise<string>;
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
  const submitting=useRef(false),[pending,setPending]=useState(false);
  useDraftNavigation(() => ({ dirty: !!form && JSON.stringify(form) !== baseline.current, busy: submitting.current }));
  const closeRef=useRef<HTMLButtonElement>(null);
  const detailCloseRef=useRef<HTMLButtonElement>(null);
  const returnFocus=useRef<HTMLElement|null>(null);
  const openForm=!!form,openDetail=!!detail;
  useEffect(()=>{
    if(openForm)closeRef.current?.focus();
    else if(openDetail)detailCloseRef.current?.focus();
    else if(returnFocus.current){const el=returnFocus.current;returnFocus.current=null;if(el.isConnected)el.focus({preventScroll:true});}
  },[openForm,openDetail]);
  const closeDetail=()=>{if(submitting.current)return;setDetailId(null);setError('');setDel(false);};
  const [feeReplacement, setFeeReplacement] = useState(false);
  const update = (patch: Partial<Rule>) => setForm(old => old ? {
    ...old,
    ...patch
  } : old);
  const startForm = (r?: Rule) => {
    if (submitting.current||!accountOptions.length) return;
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
    if(submitting.current)return;
    if (form && !allowDiscard(JSON.stringify(form), baseline.current)) return;
    setForm(null);
    setBackfill(null);
    setError('');
  };
  const commit=async(r:Rule,selectedDates:string[])=>{
    if(submitting.current)return;
    const today=localDate();
    if(!r.id&&backfill&&previewDay.current!==today){
      const plan=planCreation(r,today);
      if(plan.error){setBackfill(null);setError(plan.error);return;}
      previewDay.current=today;setBackfill(plan.past);setSelected(old=>old.filter(d=>plan.past.includes(d)));
      setError('Ngày đã thay đổi. Kiểm tra lại các kỳ trước khi xác nhận.');return;
    }
    const action:RecurringAction=r.id?{type:'edit',rule:r}:{type:'create',rule:{...r,id:'rule-'+crypto.randomUUID()},selected:selectedDates};
    submitting.current=true;setPending(true);
    const failure=await onAction(action);
    submitting.current=false;setPending(false);
    if(failure){setError(failure);return;}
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
  const changeStatus=async(r:Rule)=>{
    if(submitting.current)return;
    if(r.status==='paused'&&(!ruleAccountsActive(r)||!ruleCategoriesActive(r)))return;
    submitting.current=true;setPending(true);
    const failure=await onAction({type:r.status==='active'?'pause':'resume',id:r.id});
    submitting.current=false;setPending(false);
    setError(failure);
  };
  const visible = rules.filter(r => status === 'all' || r.status === status).sort((a, b) => (a.status === 'active' ? 0 : a.status === 'paused' ? 1 : 2) - (b.status === 'active' ? 0 : b.status === 'paused' ? 1 : 2) || (a.next || '9999').localeCompare(b.next || '9999'));
  return <div className="mk-recurring"><div className="mk-recurring-top"><div><h2>Giao dịch định kỳ</h2><small>Tự động ghi nhận khi đến kỳ</small></div><Button variant="primary" disabled={!accountOptions.length} onClick={() => startForm()}><Plus size={18} />Thêm</Button></div>{!accountOptions.length && <p className="mk-warning"><Info size={18} />Thêm hoặc khôi phục tài khoản trong mục Tài khoản trước khi tạo định kỳ.</p>}<div className="mk-recurring-tabs">{[['all', 'Tất cả'], ['active', 'Hoạt động'], ['paused', 'Tạm dừng'], ['ended', 'Kết thúc']].map(([v, l]) => <button key={v} className={status === v ? 'chosen' : ''} onClick={() => setStatus(v)}>{l}</button>)}</div><div className="mk-recurring-scroll" role="region" tabIndex={0} aria-label="Danh sách định kỳ">{visible.length ? visible.map(r => <button className="mk-card mk-rule-card" key={r.id} onClick={() => {
        returnFocus.current=document.activeElement as HTMLElement;
        setDetailId(r.id);
        setError('');setDel(false);
      }}><div className="mk-rule-top"><span className={'mk-icon ' + (allHistoryCats.find(c => c.id === r.category)?.tone ?? 'oat')}><Calendar size={20} /></span><div><b>{ruleName(r, allHistoryCats)}</b><small>{allHistoryCats.find(c => c.id === (r.kind === 'transfer' ? Number(r.fee)>0 ? r.feeCategory : '' : r.category))?.archived ? 'Danh mục đã lưu trữ · ' : ''}{r.kind === 'transfer' ? accountLabel(r.account) + ' → ' + accountLabel(r.target) : accountLabel(r.account)} · {ruleFrequency(r)}</small></div><strong className={r.kind === 'expense' ? 'redText' : r.kind === 'income' ? 'greenText' : ''}>{r.kind === 'expense' ? '−' : r.kind === 'income' ? '+' : ''}{money(Number(r.amount))}</strong></div><div className="mk-rule-bottom"><span className={'mk-rule-status ' + r.status}>{ruleStatus(r)}</span><small>{r.status === 'active' ? 'Kỳ tiếp theo: ' + prettyDate(r.next) : r.status === 'paused' ? 'Không tự động ghi nhận' : 'Đã hoàn tất'}</small><ChevronRight size={16} /></div></button>) : <div className="mk-card mk-history-empty"><NekoMascot mood="curious" className="mk-neko-empty" /><h2>Chưa có quy tắc</h2><p>Thêm giao dịch định kỳ để giảm thao tác nhập liệu.</p><Button variant="primary" disabled={!accountOptions.length} onClick={() => startForm()}>Thêm định kỳ</Button></div>}</div>
 {detail && <div className="mk-overlay mk-detail-overlay" onClick={closeDetail}><section className="mk-detail-panel" role="dialog" aria-modal="true" aria-label="Chi tiết định kỳ" onClick={e=>e.stopPropagation()} onKeyDown={e=>{trapDialogTab(e);if(e.key==='Escape'){if(del)setDel(false);else closeDetail();}}}><div className="mk-section"><h2>Chi tiết định kỳ</h2><button ref={detailCloseRef} aria-label="Đóng" onClick={closeDetail}><X /></button></div><div className="mk-detail-hero"><Calendar size={28} /><span>{ruleName(detail, allHistoryCats)}</span><strong>{money(Number(detail.amount))}</strong><span className={'mk-rule-status ' + detail.status}>{ruleStatus(detail)}</span></div><dl className="mk-detail-fields"><dt>Tần suất</dt><dd>{ruleFrequency(detail)}</dd><dt>Tài khoản</dt><dd>{accountLabel(detail.account)}</dd>{detail.kind === 'transfer' ? <><dt>Tài khoản đích</dt><dd>{accountLabel(detail.target)}</dd><dt>Phí</dt><dd>{money(Number(detail.fee || 0))}</dd>{Number(detail.fee)>0 && <><dt>Danh mục phí</dt><dd>{allHistoryCats.find(c=>c.id===detail.feeCategory)?.path ?? '—'}{allHistoryCats.find(c=>c.id===detail.feeCategory)?.archived ? ' · Đã lưu trữ' : ''}</dd></>}</> : <><dt>Danh mục</dt><dd>{allHistoryCats.find(c => c.id === detail.category)?.path}{allHistoryCats.find(c => c.id === detail.category)?.archived ? ' · Đã lưu trữ' : ''}</dd></>}<dt>Bắt đầu</dt><dd>{prettyDate(detail.start)}</dd><dt>Kết thúc</dt><dd>{detail.end ? prettyDate(detail.end) : 'Không giới hạn'}</dd><dt>Kỳ tiếp theo</dt><dd>{detail.status === 'active' ? prettyDate(detail.next) : '—'}</dd><dt>Ghi chú</dt><dd>{detail.note || '—'}</dd></dl><div className="mk-occurrence-history"><h3>Lịch sử đã tạo</h3>{detail.generated.length?detail.generated.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(item=>{
    const row=rows.find(r=>r.id===item.transactionId);
    return row?<button type="button" key={item.date} className="mk-occurrence-link" onClick={()=>{const trigger=returnFocus.current;closeDetail();returnFocus.current=null;trigger?.focus({preventScroll:true});onSelect(row);}}><span>{prettyDate(item.date)} · Đã ghi nhận</span><ChevronRight size={18}/></button>:<p key={item.date}>{prettyDate(item.date)} · Giao dịch đã xóa</p>;
  }):<p>Chưa có giao dịch được tạo.</p>}</div>{error&&<p role="alert" className="redText">{error}</p>}{del ? <div className="mk-delete-confirm"><h3>Xóa quy tắc?</h3><p>Các giao dịch đã tạo vẫn được giữ nguyên.</p><div className="mk-detail-actions"><button onClick={() => setDel(false)}>Hủy</button><Button variant="danger" loading={pending} onClick={async () => {
              if(submitting.current)return;submitting.current=true;setPending(true);
              const failure=await onAction({type:'delete',id:detail.id});
              submitting.current=false;setPending(false);
              if(failure)setError(failure);else closeDetail();
            }}>Xác nhận xóa</Button></div></div> : <div className="mk-detail-actions">{detail.status !== 'ended' && <><Button variant="primary" disabled={!accountOptions.length} onClick={() => startForm(detail)}><Pencil size={18} /> Chỉnh sửa</Button><button disabled={pending||detail.status === 'paused' && (!ruleAccountsActive(detail) || !ruleCategoriesActive(detail))} onClick={() => changeStatus(detail)}>{detail.status === 'active' ? 'Tạm dừng' : 'Tiếp tục'}</button>{detail.status === 'paused' && !ruleAccountsActive(detail) && <p className="mk-warning">Khôi phục hoặc đổi tài khoản đã lưu trữ trước khi tiếp tục.</p>}{detail.status === 'paused' && !ruleCategoriesActive(detail) && <p className="mk-warning">Khôi phục hoặc đổi danh mục đã lưu trữ trước khi tiếp tục.</p>}</>}<button className="mk-detail-delete" onClick={() => setDel(true)}><Trash2 size={18} /> Xóa quy tắc</button></div>}</section></div>}
 {form && <DialogSurface kind="form" className="mk-recurring-form" aria-label="Quy tắc định kỳ" onDismiss={close} onSubmit={submit} manageFocus={false} busy={pending}><div className="mk-section"><h2>{form.id ? 'Chỉnh sửa định kỳ' : 'Thêm định kỳ'}</h2><button ref={closeRef} type="button" aria-label="Đóng" onClick={close}><X /></button></div>{backfill ? <><h3>Các kỳ đã qua</h3><p>Chọn các kỳ cần ghi nhận. Bỏ qua những kỳ đã nhập thủ công.</p><div className="mk-backfill"><button type="button" onClick={() => setSelected(selected.length === backfill.length ? [] : backfill)}>{selected.length === backfill.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</button>{backfill.map(d => <label key={d}><Checkbox  checked={selected.includes(d)} onChange={e => setSelected(old => e.target.checked ? [...old, d] : old.filter(v => v !== d))} />{prettyDate(d)} · {money(Number(form.amount))}</label>)}</div><Button type="button" variant="primary" loading={pending} onClick={()=>commit(form,selected)}>Xác nhận ({selected.length} kỳ quá khứ)</Button><button type="button" onClick={()=>{setBackfill(null);setError('');}}>Quay lại</button>{error&&<Alert>{error}</Alert>}</> : <><TransactionTypeSelector value={form.kind} transferDisabled={accountOptions.length < 2} onChange={kind => update({kind,category:''})} />{accountOptions.length < 2 && <small>Chuyển khoản cần ít nhất 2 tài khoản hoạt động.</small>}<label className="mk-amount-box">Số tiền<div className="mk-amount-field"><AmountInput aria-label="Số tiền" digits={form.amount} placeholder="0" onDigitsChange={amount => update({ amount })} /><span>₫</span></div></label><AccountSelector label={form.kind === 'transfer' ? 'Tài khoản nguồn' : 'Tài khoản'} value={form.account} options={accountOptions} onChange={v => update({
            account: v,
            target: v === form.target ? (accountOptions.find(a => a.value !== v)?.value ?? '') : form.target
          })} />{form.kind === 'transfer' ? <><AccountSelector label="Tài khoản đích" value={form.target} options={accountOptions.filter(a => a.value !== form.account)} onChange={v => update({
              target: v
            })} /><label>Phí chuyển tiền<AmountInput digits={form.fee} onDigitsChange={fee => update({ fee })} /></label>{Number(form.fee) > 0 && (!feeReplacement && resolveFeeCategory(categories,form.feeCategory) ? <small>Danh mục phí: {allHistoryCats.find(c => c.id === form.feeCategory)?.path}</small> : <CategorySelector label="Danh mục phí" value={form.feeCategory} groups={expenses} onChange={v=>update({feeCategory:v})}/>)}</> : <CategorySelector key={form.kind} value={form.category} groups={form.kind === 'income' ? incomes : expenses} onChange={v => update({
            category: v
          })} />}<label>Ghi chú (không bắt buộc)<Textarea rows={2} value={form.note} onChange={e => update({
              note: e.target.value
            })} /></label><div className="mk-recurring-schedule"><h3><Calendar size={18} /> Lịch định kỳ</h3><div className="mk-cycle"><label>Lặp mỗi<Input inputMode="numeric" value={form.interval} onChange={e => update({
                  interval: e.target.value.replace(/\D/g, '')
                })} /></label><span className="mk-cycle-text">{ruleFrequency(form)}</span></div><div className="mk-cycle-units">{units.map(u => <button type="button" key={u.value} className={form.unit === u.value ? 'chosen' : ''} onClick={() => update({
                unit: u.value
              })}>{u.label}</button>)}</div><label>Ngày bắt đầu<DateInput value={form.start} onChange={e => update({
                start: e.target.value
              })} /></label><label>Ngày kết thúc (không bắt buộc)<DateInput min={form.start} value={form.end} onChange={e => update({
                end: e.target.value
              })} /></label><small>Tự động ghi nhận khi đến kỳ trong phiên prototype. {form.id ? 'Kỳ đến hạn hôm nay dùng cấu hình cũ; thay đổi áp dụng từ kỳ sau hôm nay.' : 'Nếu hôm nay là kỳ đến hạn, tạo giao dịch ngay.'}</small></div>{error && <Alert>{error}</Alert>}<Button variant="primary" type="submit" loading={pending}>Lưu quy tắc</Button></>}</DialogSurface>}</div>;
}
