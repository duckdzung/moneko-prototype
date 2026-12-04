const types = [['expense', 'Chi tiêu'], ['income', 'Thu nhập'], ['transfer', 'Chuyển khoản']] as const;
export type TransactionType = typeof types[number][0];

export function TransactionTypeSelector({ value, onChange, transferDisabled, allowed }: {
  value: string;
  onChange: (value: TransactionType) => void;
  transferDisabled: boolean;
  allowed?: readonly TransactionType[];
}) {
  return <div className="mk-types">{types.filter(([v]) => !allowed || allowed.includes(v)).map(([v, label]) =>
    <button type="button" key={v} disabled={v === 'transfer' && transferDisabled} className={value === v ? 'active' : ''} onClick={() => { if (v !== value) onChange(v); }}>{label}</button>
  )}</div>;
}
