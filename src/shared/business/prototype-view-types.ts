import type { Wallet } from 'lucide-react';

// Prototype presentation model only; serializable DTOs belong to DUC-20.
export type HistoryRow = {
  id: string;
  name: string;
  // Stable account ID (source account for transfers), never a display name.
  account: string;
  amount: number;
  date: string;
  Icon: typeof Wallet;
  categoryId?: string;
  note?: string;
  fee?: number;
  feeCategoryId?: string;
  source?: string;
  target?: string;
  kind: string;
};
