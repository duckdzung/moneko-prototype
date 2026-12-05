import { Wallet } from 'lucide-react';
import type { BudgetPeriodView } from '@/domain/budget-lifecycle';
import { money } from './money';

export const budgetStatusLabel = (status: BudgetPeriodView['status']) => ({
  within:'Trong hạn mức',near:'Sắp đạt hạn mức',reached:'Đạt hạn mức',exceeded:'Vượt hạn mức',
}[status]);
export function BudgetProgress({period}:{period:BudgetPeriodView}){
  const tone=period.status==='exceeded'?'red':period.status==='within'?'green':'amber';
  const percent=period.status==='exceeded'?Math.max(100.1,Math.round(period.percent*10)/10):period.status==='reached'?100:Math.min(99.9,Math.floor(period.percent*10)/10);
  return <div className="mk-budget">
    <div className="mk-budgetTop"><span className={'mk-icon '+tone}><Wallet size={20} aria-hidden="true"/></span><div><b>{period.name}</b><small>{budgetStatusLabel(period.status)}</small></div><b className={tone+'Text'}>{percent.toLocaleString('vi-VN')}%</b></div>
    <div className="mk-track" role="progressbar" aria-label={period.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100,percent)} aria-valuetext={budgetStatusLabel(period.status)+' · '+percent.toLocaleString('vi-VN')+'%'}><span className={tone} style={{width:Math.min(100,period.percent)+'%'}}/></div>
    <div className="mk-budgetBottom"><span>{money(period.spent)} / {money(period.limit)}</span><span>{period.exceeded?'Vượt '+money(period.exceeded):'Còn '+money(period.remaining)}</span></div>
  </div>;
}
