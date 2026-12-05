import type { ReactNode } from 'react';

export const routes = {
  'Tổng quan': '/',
  'Giao dịch': '/transactions',
  'Tài khoản': '/accounts',
  'Phân tích': '/insights',
  'Cài đặt': '/settings',
  'Danh mục': '/settings/categories',
} as const;
export type AppView = keyof typeof routes | 'Không tìm thấy trang';
export const recurringPath = '/transactions/recurring';
export const reportsPath = '/insights/reports';
export const normalizePath = (path: string) => path.replace(/\/+$/, '').toLowerCase() || '/';
export function viewForPath(path: string): AppView {
  const normalized = normalizePath(path);
  if (normalized === recurringPath) return 'Giao dịch';
  if (normalized === reportsPath) return 'Phân tích';
  return (Object.keys(routes) as (keyof typeof routes)[]).find(view => routes[view] === normalized) ?? 'Không tìm thấy trang';
}
export function pathForView(view: string): string | undefined {
  return Object.prototype.hasOwnProperty.call(routes, view) ? routes[view as keyof typeof routes] : undefined;
}
export type ScreenKey = 'overview' | 'insights' | 'reports' | 'history' | 'accounts' | 'settings' | 'categories' | 'notFound';
export type Screens = Record<ScreenKey, ReactNode>;

