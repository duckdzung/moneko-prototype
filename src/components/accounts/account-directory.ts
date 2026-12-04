import React from 'react';
import type { PrototypeAccount } from '@/components/accounts/AccountForms';
import { getAccountDirectory } from '@/components/accounts/account-utils';

export const AccountDirectory = React.createContext<PrototypeAccount[]>([]);
export function useAccountDirectory() {
  return getAccountDirectory(React.useContext(AccountDirectory));
}
