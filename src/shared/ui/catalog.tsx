import { useId, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { X, Wallet, Coffee, Utensils } from 'lucide-react';
import { AmountInput } from '../business/AmountInput';
import { AccountSelector, CategorySelector } from '../business/Selectors';
import { DateInput } from '../business/DateInput';
import { TransactionTypeSelector } from '../business/TransactionTypeSelector';
import { TransactionRowView } from '../business/TransactionRowView';
import { money } from '../business/money';
import '../../components/generated/OverviewResponsive.css';
import { Alert, Button, Checkbox, IconButton, Input, Textarea } from './Controls';
import { DialogSurface } from './DialogSurface';
import '../../index.css';
import styles from './Catalog.module.css';

// Development/test entry only; never imported by the product entry or added to the production build.
function Catalog() {
  const [value, setValue] = useState(''), [note, setNote] = useState('');
  const [checked, setChecked] = useState(false), [dialog, setDialog] = useState(false);
  const [submits, setSubmits] = useState(0);
  const [digits,setDigits] = useState(''), [account,setAccount] = useState(''), [category,setCategory] = useState('');
  const [kind,setKind] = useState('expense'), [date,setDate] = useState('2026-12-04');
  const nameId = useId(), errorId = useId(), dialogId = useId();
  const close = useRef<HTMLButtonElement>(null);
  return <main className={styles.catalog}>
    <h1>Moneko — UI catalog</h1>
    <p>Development/test only · Oat & Cocoa · synthetic examples</p>
    <form className={styles.group} onSubmit={event => { event.preventDefault(); setSubmits(n => n + 1); }}>
      <h2>Actions & fields</h2>
      <Button variant="primary">Nút chính</Button>
      <Button variant="primary" loading>Đang lưu…</Button>
      <Button variant="danger" disabled>Xóa không khả dụng</Button>
      <IconButton aria-label="Nút biểu tượng"><X aria-hidden="true" /></IconButton>
      <label htmlFor={nameId}>Tên thử nghiệm</label>
      <Input id={nameId} value={value} onChange={event => setValue(event.target.value)} aria-invalid={!value.trim()} aria-describedby={!value.trim() ? errorId : undefined} />
      {!value.trim() && <Alert id={errorId}>Nhập tên thử nghiệm.</Alert>}
      <label>Ghi chú<Textarea value={note} onChange={event => setNote(event.target.value)} rows={2} /></label>
      <label className={styles.checkboxLabel}><Checkbox checked={checked} onChange={event => setChecked(event.target.checked)} />Số dư âm</label>
      <Button variant="primary" type="submit">Lưu mẫu</Button>
      <output aria-label="Số lần submit">{submits}</output>
    </form>
    <section className={styles.group + ' mk'}>
      <div style={{display:'grid',gap:'var(--mk-space-12)',width:'100%'}}>
        <h2>Financial controls</h2>
        <label>Số tiền mẫu<AmountInput digits={digits} onDigitsChange={setDigits} /></label>
        <output aria-label="Số tiền đã nhập">{digits || '—'}</output>
        {digits && !Number.isSafeInteger(Number(digits)) && <Alert>Vượt giới hạn số nguyên an toàn.</Alert>}
        <AccountSelector label="Tài khoản mẫu" value={account} onChange={setAccount} options={[{value:'cash',label:'Tiền mặt',Icon:Wallet,tone:'green'}]} />
        <CategorySelector label="Danh mục mẫu" value={category} onChange={setCategory} groups={[{id:'food',value:'Ăn uống',Icon:Utensils,tone:'oat',type:'expense',children:[{id:'coffee',value:'Đồ uống',Icon:Coffee,tone:'oat',type:'expense'},{id:'archived',value:'Đã lưu trữ mẫu',Icon:Coffee,tone:'oat',type:'expense',archived:true}]}]} />
        <TransactionTypeSelector value={kind} transferDisabled={true} onChange={setKind} />
        <label>Ngày mẫu<DateInput value={date} onChange={e=>setDate(e.target.value)} /></label>
        <TransactionRowView id="demo" name="Đồ uống" icon={Coffee} iconTone="oat" description="Tiền mặt · Mẫu" displayAmount={45000} sign="−" tone="red" kind="expense" />
        <output aria-label="Số tiền hiển thị">{money(45000)}</output>
      </div>
    </section>
    <Button variant="primary" onClick={() => setDialog(true)}>Mở dialog mẫu</Button>
    {dialog && <DialogSurface aria-labelledby={dialogId} onDismiss={() => setDialog(false)} initialFocusRef={close}>
      <h2 id={dialogId}>Dialog mẫu</h2>
      <IconButton ref={close} aria-label="Đóng" onClick={() => setDialog(false)}><X aria-hidden="true" /></IconButton>
      <p>Desktop dialog / mobile sheet, một focus trap.</p>
      <Button onClick={() => setDialog(false)}>Hủy</Button>
    </DialogSurface>}
  </main>;
}
const root = document.getElementById('catalog');
if (!root) throw new Error('Missing catalog root');
createRoot(root).render(<Catalog />);
