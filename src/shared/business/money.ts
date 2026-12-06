// Display and input normalization only; business validation stays in domain helpers.
export const money = (n: number) => n.toLocaleString('vi-VN') + ' ₫';
export const englishMoney = (n: number) => n.toLocaleString('en-US') + ' VND';
export const formatDigits = (v: string, groupSeparator = '.') => v.replace(/\B(?=(\d{3})+(?!\d))/g, groupSeparator);
export function amountDigits(value: string, limit?: number): string {
  const digits = value.replace(/\D/g, '');
  return limit === undefined ? digits : digits.slice(0, limit);
}
export const signedMoney = (value: number) => (value > 0 ? '+' : value < 0 ? '−' : '') + money(Math.abs(value));
export const prettyDate = (d: string) => d ? d.split('-').reverse().join('/') : '—';
