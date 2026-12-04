import { Wallet, ChevronRight, ArrowDownLeft, ArrowUpRight, ShoppingBag, Utensils, Car } from 'lucide-react';
import { NekoMascot } from '@/shared/brand/Brand';
import { money } from '@/shared/business/money';
import { TransactionRow } from '@/features/transactions/TransactionRow';
import type { HistoryRow } from '@/shared/business/prototype-view-types';

export function OverviewPage({totalBalance, accountCount, monthlySummary, rows, show, selectTransaction}: {totalBalance:number; accountCount:number; monthlySummary:{income:number;expense:number}; rows:HistoryRow[]; show:(view:string)=>void; selectTransaction:(r:HistoryRow)=>void}) {
 return <><section className="mk-summary"><button className="mk-balance" onClick={() => show('Tài khoản')}><div className="mk-eyebrow"><Wallet size={20} />Tổng số dư<ChevronRight size={20} /></div><div className="mk-balance-brand"><div className="mk-balance-data"><strong>{money(totalBalance)}</strong><span>{accountCount} tài khoản · Số dư hiện tại</span></div><NekoMascot mood="calm" className="mk-neko-balance" /></div></button><button className="mk-metric" onClick={() => show('Phân tích')}><div className="mk-eyebrow"><span className="mk-icon green"><ArrowDownLeft size={20} /></span>Thu nhập</div><strong className="greenText">{money(monthlySummary.income)}</strong><span>Tháng này</span></button><button className="mk-metric" onClick={() => show('Phân tích')}><div className="mk-eyebrow"><span className="mk-icon red"><ArrowUpRight size={20} /></span>Chi tiêu</div><strong className="redText">{money(monthlySummary.expense)}</strong><span>Tháng này</span></button></section><div className="mk-details"><section className="mk-card"><div className="mk-section"><h2>Ngân sách</h2><button onClick={() => show('Phân tích')}>Xem tất cả <ChevronRight size={16} /></button></div><p className="mk-sub">Dữ liệu ngân sách minh họa · Chưa đồng bộ giao dịch</p>{[{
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
            })}</section><section className="mk-card mk-recent-card"><div className="mk-section"><h2>Giao dịch gần đây</h2><button onClick={() => show('Giao dịch')}>Xem tất cả <ChevronRight size={16} /></button></div><p className="mk-sub">5 giao dịch mới nhất</p><div className="mk-overview-scroll" role="region" aria-label="Giao dịch gần đây" tabIndex={0}>{rows.slice(0, 5).map(r => <TransactionRow key={r.id} r={r} showDate onSelect={selectTransaction} />)}</div></section></div></>;
}
