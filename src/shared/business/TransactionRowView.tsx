import type { ComponentType } from 'react';
import { money } from './money';

export type TransactionRowDisplay = {
  formatAmount: (amount: number) => string;
  viewDetails: string;
  transfer: string;
  adjustment: string;
};

const defaultDisplay: TransactionRowDisplay = {
  formatAmount: money, viewDetails: 'Xem chi tiết', transfer: 'Chuyển khoản', adjustment: 'Điều chỉnh',
};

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
  display?: TransactionRowDisplay;
  onSelect?: () => void;
};

export function TransactionRowView({ id, name, icon: Icon, iconTone, description, displayAmount, sign, tone, kind, display = defaultDisplay, onSelect }: TransactionRowViewProps) {
  return <button type="button" data-transaction-id={id} className="mk-row mk-history-row mk-selectable-row" onClick={onSelect}><span className="sr-only">{display.viewDetails} </span><span className={'mk-icon ' + iconTone}><Icon size={20} /></span><div className="mk-row-copy"><b>{name}</b><small>{description}</small></div><div className="mk-row-money"><b className={tone === 'oat' ? '' : tone + 'Text'}>{sign}{display.formatAmount(Math.abs(displayAmount))}</b>{kind === 'transfer' && <small>{display.transfer}</small>}{kind === 'adjustment' && <small>{display.adjustment}</small>}</div></button>;
}
