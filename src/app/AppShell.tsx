import type { ReactNode } from 'react';
import { LayoutDashboard, ArrowLeftRight, Wallet, ChartNoAxesCombined, Settings, Plus } from 'lucide-react';
import { Logo } from '../shared/ui/Brand';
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

type Navigation = { view: string; show: (view: string) => void };
type QuickAdd = { open: () => void };
export function Sidebar({ view, show }: Navigation) {
  return <aside className="mk-side"><Logo /><p className="mk-tag">Money made simple.</p><nav>{nav.map(({
          label,
          Icon
        }) => <button key={label} className={view === label ? 'active' : ''} onClick={() => show(label)}><Icon size={20} />{label}</button>)}</nav><button className={"mk-settings" + (view === "Cài đặt" || view === "Danh mục" ? " active" : "")} onClick={() => show('Cài đặt')}><Settings size={20} />Cài đặt</button></aside>;
}
export function MainFrame({ view, show, open, currentMonthNumber, currentYear, children }: Navigation & QuickAdd & { currentMonthNumber: string; currentYear: string; children: ReactNode }) {
  return <main className={"mk-main " + (view === "Giao dịch" ? "mk-history-main" : view === "Tài khoản" ? "mk-accounts-main" : "mk-overview-main")}><header><div><div className="mk-mobile"><Logo /><button aria-label="Cài đặt" onClick={() => show('Cài đặt')}><Settings size={24} /></button></div><h1>{['Giao dịch', 'Tài khoản', 'Cài đặt', 'Danh mục'].includes(view) ? view : 'Tổng quan'}</h1><p>{view === 'Giao dịch' ? 'Theo dõi và tra cứu các khoản thu chi của bạn.' : view === 'Tài khoản' ? 'Quản lý tiền và số dư theo từng tài khoản.' : view === 'Cài đặt' ? 'Quản lý tùy chọn của bạn.' : view === 'Danh mục' ? 'Tùy chỉnh danh mục thu nhập và chi tiêu.' : 'Tháng ' + Number(currentMonthNumber) + ', ' + currentYear + ' · Một chút mỗi ngày, tài chính nhẹ nhàng hơn.'}</p></div><button className="mk-primary mk-desktop" onClick={open}><Plus size={20} />Thêm giao dịch</button></header>{children}<footer>moneko · Dữ liệu minh họa</footer></main>;
}
export function BottomNav({ view, show, open }: Navigation & QuickAdd) {
  return <nav className="mk-bottom">{nav.slice(0, 2).map(({
        label,
        Icon
      }) => <button key={label} className={view === label ? 'active' : ''} onClick={() => show(label)}><Icon size={24} /><span>{label}</span></button>)}<button className="mk-add" aria-label="Thêm giao dịch" onClick={open}><Plus size={26} /></button>{nav.slice(2).map(({
        label,
        Icon
      }) => <button key={label} className={view === label ? 'active' : ''} onClick={() => show(label)}><Icon size={24} /><span>{label}</span></button>)}</nav>;
}
