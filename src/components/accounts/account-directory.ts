import React from 'react';
import { Banknote, Landmark, Smartphone } from 'lucide-react';
import type { PrototypeAccount } from '@/components/accounts/AccountForms';
import { getAccountDirectory } from '@/components/accounts/account-utils';

export const initialAccounts: PrototypeAccount[] = [{
  value: 'cash-1',
  serial: 1,
  note: '',
  label: 'Tiền mặt',
  type: 'cash',
  openingBalance: 1630000,
  Icon: Banknote,
  tone: 'green'
}, {
  value: 'bank-1',
  serial: 2,
  note: '',
  label: 'Ngân hàng',
  type: 'bank',
  openingBalance: 20350000,
  Icon: Landmark,
  tone: 'blue'
}, {
  value: 'wallet-1',
  serial: 3,
  note: '',
  label: 'Ví điện tử',
  type: 'ewallet',
  openingBalance: 2120000,
  Icon: Smartphone,
  tone: 'oat'
}];
// Opening balances reconcile the original mock balances with the seeded history.
export const AccountDirectory = React.createContext<PrototypeAccount[]>(initialAccounts);
export function useAccountDirectory() {
  return getAccountDirectory(React.useContext(AccountDirectory));
}
