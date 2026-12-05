import { Wallet } from 'lucide-react';
import type { BudgetPeriodView } from '@/domain/budget-lifecycle';
import { money } from './money';

const budgetStatusLabel = (status: BudgetPeriodView['status']) => ({
  within:'Trong hạn mức',near:'Sắp đạt hạn mức',reached:'Đạt hạn mức',exceeded:'Vượt hạn mức',
}[status]);
export function BudgetProgress({period}:{period:BudgetPeriodView}){
  const tone=period.status==='exceeded'?'red':period.status==='within'?'green':'amber';
  const percent=Math.round(period.percent*10)/10;
  const percentLabel=period.status==='exceeded'&&percent<=100?'>100%':period.status==='near'&&percent>=100?'<100%':period.status==='within'&&percent>=80?'<80%':percent.toLocaleString('vi-VN')+'%';
  return <div className="mk-budget">
    <div className="mk-budgetTop"><span className={'mk-icon '+tone}><Wallet size={20} aria-hidden="true"/></span><div><b>{period.name}</b><small>{budgetStatusLabel(period.status)}</small></div><b className={tone+'Text'}>{percentLabel}</b></div>
    <div className="mk-track" role="progressbar" aria-label={period.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100,percent)} aria-valuetext={budgetStatusLabel(period.status)+' · '+percentLabel}><span className={tone} style={{width:Math.min(100,period.percent)+'%'}}/></div>
    <div className="mk-budgetBottom"><span>{money(period.spent)} / {money(period.limit)}</span><span>{period.exceeded?'Vượt '+money(period.exceeded):'Còn '+money(period.remaining)}</span></div>
  </div>;
}
