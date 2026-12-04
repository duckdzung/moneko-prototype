import type { ComponentType } from 'react';
import { money } from './money';

type TransactionRowViewProps = {
  id: string;
  name: string;
  icon: ComponentType<{ size?: number }>;
  iconTone: string;
  description: string;
  displayAmount: number;
  sign: string;
  tone: string;
  kind: string;
  onSelect?: () => void;
};

export function TransactionRowView({ id, name, icon: Icon, iconTone, description, displayAmount, sign, tone, kind, onSelect }: TransactionRowViewProps) {
  return <button type="button" data-transaction-id={id} className="mk-row mk-history-row mk-selectable-row" onClick={onSelect} aria-label={["Xem chi tiết",name,description,sign+money(Math.abs(displayAmount)),kind==='transfer'?'Chuyển khoản':kind==='adjustment'?'Điều chỉnh':''].filter(Boolean).join(' ')}><span className={'mk-icon ' + iconTone}><Icon size={20} /></span><div className="mk-row-copy"><b>{name}</b><small>{description}</small></div><div className="mk-row-money"><b className={tone === 'oat' ? '' : tone + 'Text'}>{sign}{money(Math.abs(displayAmount))}</b>{kind === 'transfer' && <small>Chuyển khoản</small>}{kind === 'adjustment' && <small>Điều chỉnh</small>}</div></button>;
}
