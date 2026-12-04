import { DEFAULT_FEE_CATEGORY_ID } from '@/components/categories/category-utils';
import { getCategoryDirectory } from '@/components/categories/category-directory';
import { businessDate as localDate } from '@/components/transactions/transaction-utils';
import type { Rule } from '@/components/recurring/recurring-utils';

export const units = [{
  value: 'day',
  label: 'ngày'
}, {
  value: 'week',
  label: 'tuần'
}, {
  value: 'month',
  label: 'tháng'
}, {
  value: 'year',
  label: 'năm'
}];
export const blankRule = (): Rule => ({
  id: '',
  kind: 'expense',
  amount: '',
  account: 'cash-1',
  target: 'bank-1',
  category: '',
  fee: '',
  feeCategory: DEFAULT_FEE_CATEGORY_ID,
  note: '',
  interval: '1',
  unit: 'month',
  start: localDate(),
  end: '',
  status: 'active',
  next: '',
  generated: []
});
export const ruleName = (r: Rule, allHistoryCats: ReturnType<typeof getCategoryDirectory>['allHistoryCats']) => r.kind === 'transfer' ? 'Chuyển khoản' : allHistoryCats.find(c => c.id === r.category)?.value ?? 'Giao dịch';
export const ruleFrequency = (r: Rule) => 'Mỗi ' + r.interval + ' ' + (units.find(u => u.value === r.unit)?.label ?? 'tháng');
export const ruleStatus = (r: Rule) => ({
  active: 'Đang hoạt động',
  paused: 'Tạm dừng',
  ended: 'Đã kết thúc'
})[r.status];
