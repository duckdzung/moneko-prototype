import type { ReactNode } from 'react';
import { LayoutDashboard, ArrowLeftRight, Wallet, ChartNoAxesCombined, Settings, Plus } from 'lucide-react';
import { Logo } from '@/shared/brand/Brand';
import { IconButton } from '@/shared/ui/Controls';
import { productSurfaceClass } from '@/styles/product-surface';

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
export function AppShell({ view, show, open, currentMonthNumber, currentYear, children, overlays }: {view:string; show:(view:string)=>void; open:()=>void; currentMonthNumber:string; currentYear:string; children:ReactNode; overlays:ReactNode}) {
  return <div className={productSurfaceClass}><aside className="mk-side"><Logo /><p className="mk-tag">Money made simple.</p><nav>{nav.map(({
          label,
          Icon
        }) => <button key={label} className={view === label ? 'active' : ''} aria-current={view === label ? 'page' : undefined} onClick={() => show(label)}><Icon size={20} />{label}</button>)}</nav><button className={"mk-settings" + (view === "Cài đặt" || view === "Danh mục" ? " active" : "")} aria-current={view === 'Cài đặt' || view === 'Danh mục' ? 'page' : undefined} onClick={() => show('Cài đặt')}><Settings size={20} />Cài đặt</button></aside><main className={"mk-main " + (view === "Giao dịch" ? "mk-history-main" : view === "Tài khoản" ? "mk-accounts-main" : "mk-overview-main")}><header><div><div className="mk-mobile"><Logo /><IconButton aria-label="Cài đặt" onClick={() => show('Cài đặt')}><Settings size={24} /></IconButton></div><h1>{['Giao dịch', 'Tài khoản', 'Cài đặt', 'Danh mục', 'Phân tích', 'Không tìm thấy trang'].includes(view) ? view : 'Tổng quan'}</h1><p>{view === 'Giao dịch' ? 'Theo dõi và tra cứu các khoản thu chi của bạn.' : view === 'Tài khoản' ? 'Quản lý tiền và số dư theo từng tài khoản.' : view === 'Cài đặt' ? 'Quản lý tùy chọn của bạn.' : view === 'Danh mục' ? 'Tùy chỉnh danh mục thu nhập và chi tiêu.' : view === 'Phân tích' ? 'Theo dõi ngân sách và chi tiêu của bạn.' : view === 'Không tìm thấy trang' ? 'Đường dẫn không hợp lệ.' : 'Tháng ' + Number(currentMonthNumber) + ', ' + currentYear + ' · Một chút mỗi ngày, tài chính nhẹ nhàng hơn.'}</p></div><button className="mk-primary mk-desktop" onClick={open}><Plus size={20} />Thêm giao dịch</button></header>{children}<footer>moneko · Dữ liệu minh họa</footer></main><nav className="mk-bottom">{nav.slice(0, 2).map(({
        label,
        Icon
      }) => <button key={label} className={view === label ? 'active' : ''} aria-current={view === label ? 'page' : undefined} onClick={() => show(label)}><Icon size={24} /><span>{label}</span></button>)}<button className="mk-add" aria-label="Thêm giao dịch" onClick={open}><Plus size={26} /></button>{nav.slice(2).map(({
        label,
        Icon
      }) => <button key={label} className={view === label ? 'active' : ''} aria-current={view === label ? 'page' : undefined} onClick={() => show(label)}><Icon size={24} /><span>{label}</span></button>)}</nav>{overlays}</div>;
}
