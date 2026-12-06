import type { ReactNode } from 'react';

export const routes = {
  overview: '/',
  transactions: '/transactions',
  accounts: '/accounts',
  insights: '/insights',
  settings: '/settings',
  categories: '/settings/categories',
} as const;
export type RouteId = keyof typeof routes;
export type AppView = RouteId | 'notFound';
export const recurringPath = `${routes.transactions}/recurring`;
export const reportsPath = `${routes.insights}/reports`;
export const normalizePath = (path: string) => path.replace(/\/+$/, '').toLowerCase() || '/';
export function viewForPath(path: string): AppView {
  const normalized = normalizePath(path);
  if (normalized === recurringPath) return 'transactions';
  if (normalized === reportsPath) return 'insights';
  return (Object.keys(routes) as RouteId[]).find(view => routes[view] === normalized) ?? 'notFound';
}
export type ScreenKey = 'overview' | 'insights' | 'reports' | 'history' | 'accounts' | 'settings' | 'categories' | 'notFound';
export type Screens = Record<ScreenKey, ReactNode>;
