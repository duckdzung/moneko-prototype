import React from 'react';
import type { PrototypeAccount } from '@/components/accounts/AccountForms';
import { getAccountDirectory } from '@/components/accounts/account-utils';
import type { Locale } from '@/shared/i18n/locale';
import { accountCopy } from './account-copy';

export const AccountDirectory = React.createContext<PrototypeAccount[]>([]);
export function useAccountDirectory(locale: Locale = 'vi') {
  const archivedName = accountCopy[locale].common.archivedName;
  return getAccountDirectory(React.useContext(AccountDirectory), name => archivedName.replace('{name}', () => name));
}
