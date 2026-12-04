import type { AccountDto, TransactionDto } from '../api/contracts.js';
import { DEFAULT_FEE_CATEGORY_ID } from '../components/categories/category-utils.js';
import { initialCategories } from './category-fixtures.js';
import type { Rule } from '../components/recurring/recurring-utils.js';
const seedAccounts: AccountDto[] = [{
  id: 'cash-1',
  serial: 1,
  note: '',
  label: 'Tiền mặt',
  type: 'cash',
  openingBalance: 1630000,
  icon: "Banknote",
  tone: 'green'
}, {
  id: 'bank-1',
  serial: 2,
  note: '',
  label: 'Ngân hàng',
  type: 'bank',
  openingBalance: 20350000,
  icon: "Landmark",
  tone: 'blue'
}, {
  id: 'wallet-1',
  serial: 3,
  note: '',
  label: 'Ví điện tử',
  type: 'ewallet',
  openingBalance: 2120000,
  icon: "Smartphone",
  tone: 'oat'
}];

const seedRows: TransactionDto[] = [{
  id: 'seed-tx-1',
  name: 'Đồ uống',
  kind: 'expense',
  categoryId: 'e012',
  note: "Cà phê sáng",
  account: 'cash-1',
  amount: -45000,
  date: '2026-12-04',
  icon: "Coffee"
}, {
  id: 'seed-tx-2',
  name: 'Bữa ăn',
  kind: 'expense',
  categoryId: 'e011',
  note: "Ăn trưa",
  account: 'cash-1',
  amount: -85000,
  date: '2026-12-04',
  icon: "Utensils"
}, {
  id: 'seed-tx-3',
  name: 'Thời trang',
  kind: 'expense',
  categoryId: 'e041',
  note: "",
  account: 'bank-1',
  amount: -350000,
  date: '2026-12-03',
  icon: "ShoppingBag"
}, {
  id: 'seed-tx-4',
  name: 'Di chuyển',
  kind: 'expense',
  categoryId: 'e03',
  note: "",
  account: 'wallet-1',
  amount: -120000,
  date: '2026-12-02',
  icon: "Car"
}, {
  id: 'seed-tx-5',
  name: 'Lương',
  kind: 'income',
  categoryId: 'i011',
  note: "Lương tháng 12",
  account: 'bank-1',
  amount: 20000000,
  date: '2026-12-01',
  icon: "Briefcase"
}];

const blankRule = (today: string): Rule => ({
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
  start: today,
  end: '',
  status: 'active',
  next: '',
  generated: []
});

const seedRules = (today: string): Rule[] => [{
  ...blankRule(today),
  id: 'sample-1',
  kind: 'income',
  amount: '20000000',
  account: 'bank-1',
  category: 'i011',
  note: 'Lương hàng tháng',
  start: '2026-12-01',
  next: '2027-01-01',
  generated: [{date:'2026-12-01',transactionId:'seed-tx-5'}]
}, {
  ...blankRule(today),
  id: 'sample-2',
  amount: '4500000',
  account: 'bank-1',
  category: 'e021',
  note: 'Tiền nhà',
  start: '2026-12-05',
  next: '2026-12-05'
}, {
  ...blankRule(today),
  id: 'sample-3',
  kind: 'transfer',
  amount: '1000000',
  account: 'bank-1',
  target: 'wallet-1',
  note: 'Nạp ví',
  start: '2026-12-07',
  next: '2026-12-07',
  status: 'paused'
}];

export function createFixture(today: string) {
  return structuredClone({ accounts: seedAccounts, categories: initialCategories(), transactions: seedRows, rules: seedRules(today), nextAccountSerial: 4 });
}
