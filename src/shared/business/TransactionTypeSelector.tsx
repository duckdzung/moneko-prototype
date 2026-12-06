const types = ['expense', 'income', 'transfer'] as const;
export type TransactionType = typeof types[number];
const defaultLabels = { expense: 'Chi tiêu', income: 'Thu nhập', transfer: 'Chuyển khoản' };

export function TransactionTypeSelector({ value, onChange, transferDisabled, allowed, labels = defaultLabels, label, describedBy }: {
  value: string;
  onChange: (value: TransactionType) => void;
  transferDisabled: boolean;
  allowed?: readonly TransactionType[];
  labels?: Record<TransactionType, string>;
  label?: string;
  describedBy?: string;
}) {
  return <div className="mk-types" role={label ? 'group' : undefined} aria-label={label} aria-describedby={describedBy}>{types.filter(v => !allowed || allowed.includes(v)).map(v =>
    <button type="button" key={v} disabled={v === 'transfer' && transferDisabled} aria-pressed={value === v} className={value === v ? 'active' : ''} onClick={() => { if (v !== value) onChange(v); }}>{labels[v]}</button>
  )}</div>;
}
