import { useCallback, useMemo, useState } from 'react';
import { createMockLedgerStore } from '@/mocks/ledger-store';
import type { LedgerCommand } from '@/api/contracts';
import { presentLedger } from './ledger-presentation';

// One session-owned authority. React keeps a read-only snapshot, not editable copies
// of accounts/categories/transactions/rules. DUC-21 swaps this adapter for HTTP.
export function useLedgerSession() {
  const [store] = useState(() => createMockLedgerStore());
  const [snapshot,setSnapshot] = useState(() => store.read());
  const execute = useCallback((command: LedgerCommand) => {
    const result = store.execute(command);
    if(result.ok) {
      // Preserve prior behavior: account/category changes trigger a recurring refresh.
      const refresh = command.type === 'account.save' || command.type === 'account.action' || command.type === 'category.change';
      const synced = refresh ? store.execute({type:'recurring.sync'}) : result;
      const next = synced.ok ? synced.data : result.data;
      setSnapshot(old => old.revision === next.revision ? old : next);
    }
    return result;
  },[store]);
  const presentation = useMemo(() => presentLedger(snapshot),[snapshot]);
  return {snapshot,execute,...presentation};
}
