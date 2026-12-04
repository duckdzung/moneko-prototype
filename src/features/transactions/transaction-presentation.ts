import { LayoutDashboard, ArrowUpRight, ArrowDownLeft, ArrowLeftRight, Wallet } from 'lucide-react';

export const historyTypes = [{
  id: 'all',
  label: 'Tất cả',
  Icon: LayoutDashboard
}, {
  id: 'expense',
  label: 'Chi tiêu',
  Icon: ArrowUpRight
}, {
  id: 'income',
  label: 'Thu nhập',
  Icon: ArrowDownLeft
}, {
  id: 'transfer',
  label: 'Chuyển khoản',
  Icon: ArrowLeftRight
}, {
  id: 'adjustment',
  label: 'Điều chỉnh',
  Icon: Wallet
}];
