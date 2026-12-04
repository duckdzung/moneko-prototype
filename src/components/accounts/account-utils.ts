// Pure account/ledger helpers. No React, browser, or icon dependencies.
export type AccountType = 'cash' | 'bank' | 'ewallet';
export type AccountRecord = { value: string; serial: number; label: string; type: AccountType; openingBalance: number; archived?: boolean };
export type LedgerRow = { kind: string; account: string; amount: number; source?: string; target?: string; fee?: number };
export type AccountAction = 'archive' | 'restore' | 'delete';
type RuleReference = { kind: string; account: string; target?: string; status: string };

export const money = (n: number) => n.toLocaleString('vi-VN') + ' ₫';
export const formatDigits = (v: string) => v.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const accountGroups = [
  { type: 'cash', label: 'Tiền mặt' },
  { type: 'bank', label: 'Tài khoản ngân hàng' },
  { type: 'ewallet', label: 'Ví điện tử' }
];
export const accountTypeLabel = (type: string) => accountGroups.find(g => g.type === type)?.label ?? type;

const normalizedAccountName = (name: string) => name.trim().normalize('NFC').toLocaleLowerCase('vi-VN');
export function getAccountDirectory<T extends AccountRecord>(accounts: T[]) {
  const accountLabel = (id?: string) => {
    const a = accounts.find(item => item.value === id);
    if (!a) return '—';
    const duplicate = accounts.some(item => item.value !== a.value && normalizedAccountName(item.label) === normalizedAccountName(a.label));
    return duplicate ? a.label + ' · #' + a.serial : a.label;
  };
  const allOptions = accounts.map(a => ({ ...a, label: accountLabel(a.value) + (a.archived ? ' · Đã lưu trữ' : '') }));
  return { accountLabel: (id?: string) => { const a = accounts.find(item => item.value === id); return accountLabel(id) + (a?.archived ? ' · Đã lưu trữ' : ''); }, accountOptions: allOptions.filter(a => !a.archived), allAccountOptions: allOptions };
}
export const rowKind = (r: LedgerRow) => r.kind;
export function rowAccountEffect(r: LedgerRow, a: string) {
  if (rowKind(r) === 'transfer') return (r.source === a ? -Math.abs(r.amount) - (r.fee ?? 0) : 0) + (r.target === a ? Math.abs(r.amount) : 0);
  return r.account === a ? r.amount : 0;
}
export function calculateBalances(rows: LedgerRow[], accounts: Pick<AccountRecord, 'value' | 'openingBalance'>[]): Record<string, number> {
  return Object.fromEntries(accounts.map(a => [a.value, rows.reduce((sum, row) => sum + rowAccountEffect(row, a.value), a.openingBalance)]));
}
// Conservative absolute exposure bound: all balances, subtotals and filtered
// sums remain exact integer VND, including after removing any transaction.
export const precisionError = 'Tổng giá trị dữ liệu vượt giới hạn số nguyên VND an toàn của prototype. Hãy giảm số tiền.';
export function safeLedger(rows: LedgerRow[], accounts: Pick<AccountRecord, 'openingBalance'>[]): boolean {
  let remaining = Number.MAX_SAFE_INTEGER;
  const consume = (value: number) => {
    const n = Math.abs(value);
    if (!Number.isSafeInteger(n) || n > remaining) return false;
    remaining -= n;
    return true;
  };
  return accounts.every(a => consume(a.openingBalance)) && rows.every(r =>
    consume(r.amount) && (rowKind(r) !== 'transfer' || consume(r.amount) && consume(r.fee ?? 0)));
}
export function summarizeRows<T extends LedgerRow>(rows: T[], includeFee: (r: T) => boolean = () => true) {
  return rows.reduce((sum, r) => {
    const kind = rowKind(r);
    if (kind === 'income') sum.income += r.amount;
    else if (kind === 'expense') sum.expense += Math.abs(r.amount);
    else if (kind === 'transfer' && includeFee(r)) sum.expense += r.fee ?? 0;
    return sum;
  }, { income: 0, expense: 0 });
}
export const belongsToAccount = (r: LedgerRow, id: string) =>
  rowKind(r) === 'transfer' ? r.source === id || r.target === id : r.account === id;
export const ruleUsesAccount = (r: RuleReference, id: string) => r.account === id || r.kind === 'transfer' && r.target === id;
export const hasAccountTransactions = (rows: LedgerRow[], id: string) => rows.some(r => belongsToAccount(r, id));
export const isActiveAccount = (accounts: Pick<AccountRecord, 'value' | 'archived'>[], id?: string) =>
  !!id && accounts.some(a => a.value === id && !a.archived);
export const rowAccountsActive = (r: LedgerRow, accounts: Pick<AccountRecord, 'value' | 'archived'>[]) =>
  rowKind(r) === 'transfer' ? isActiveAccount(accounts, r.source) && isActiveAccount(accounts, r.target) : isActiveAccount(accounts, r.account);

export function accountActionReason(action: AccountAction, id: string, balance: number, rows: LedgerRow[], rules: RuleReference[]) {
  if (action === 'archive') {
    if (balance !== 0) return 'Chỉ có thể lưu trữ khi số dư bằng 0. Chuyển tiền hoặc điều chỉnh số dư trước.';
    if (rules.some(r => r.status === 'active' && ruleUsesAccount(r, id))) return 'Tài khoản còn giao dịch định kỳ hoạt động. Tạm dừng hoặc đổi tài khoản của quy tắc trước.';
  }
  if (action === 'delete') {
    if (hasAccountTransactions(rows, id)) return 'Tài khoản đã có giao dịch, không thể xóa. Hãy sử dụng Lưu trữ để giữ lịch sử.';
    if (rules.some(r => ruleUsesAccount(r, id))) return 'Tài khoản còn được tham chiếu bởi quy tắc định kỳ. Xóa hoặc đổi tài khoản của quy tắc trước.';
  }
  return '';
}

export function adjustmentPreview(balance: number, inputValue: number, originalAmount?: number) {
  const delta = originalAmount !== undefined ? inputValue : inputValue - balance;
  const resultingBalance = balance - (originalAmount ?? 0) + delta;
  const valid = Number.isSafeInteger(inputValue) && Number.isSafeInteger(delta) && Number.isSafeInteger(resultingBalance);
  return { delta, resultingBalance, valid };
}
