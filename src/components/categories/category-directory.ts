import React from 'react';
import { Utensils, Coffee, Cookie, House, Zap, Wifi, Car, Fuel, ParkingSquare, ShoppingBag, Shirt, Package, Laptop, HeartPulse, Dumbbell, BookOpen, GraduationCap, Gamepad2, Plane, Calendar, User, Users, Gift, PawPrint, Wallet, CreditCard, Briefcase, TrendingUp, Coins, Banknote } from 'lucide-react';
import { initialCategories, siblings, isCategoryActive } from './category-utils';
import type { CategoryRecord, CategoryType } from './category-utils';

export type CategoryItem = { id: string; value: string; Icon: typeof Wallet; tone: string; archived?: boolean; type: CategoryType };
export type CategoryNode = CategoryItem & { children?: CategoryItem[] };
export const categoryIcons: Record<string, typeof Wallet> = { Utensils, Coffee, Cookie, House, Zap, Wifi, Car, Fuel, ParkingSquare, ShoppingBag, Shirt, Package, Laptop, HeartPulse, Dumbbell, BookOpen, GraduationCap, Gamepad2, Plane, Calendar, User, Users, Gift, PawPrint, Wallet, CreditCard, Briefcase, TrendingUp, Coins, Banknote };

export function getCategoryDirectory(categories: CategoryRecord[]) {
  const item = (c: CategoryRecord): CategoryItem => ({
    id: c.id, value: c.value, Icon: categoryIcons[c.icon] ?? Wallet, tone: c.tone, type: c.type,
    archived: !isCategoryActive(categories, c.id)
  });
  const tree = (type: CategoryType): CategoryNode[] => siblings(categories, type, null).map(parent => ({
    ...item(parent), children: siblings(categories, type, parent.id).map(item)
  }));
  const expenses = tree('expense'), incomes = tree('income');
  const allHistoryCats = [...expenses, ...incomes].flatMap(g => [
    { ...g, path: g.value, parentId: g.id },
    ...(g.children ?? []).map(c => ({ ...c, path: g.value + ' / ' + c.value, parentId: g.id }))
  ]);
  return { categories, expenses, incomes, allHistoryCats };
}
export const CategoryDirectory = React.createContext(getCategoryDirectory(initialCategories()));
