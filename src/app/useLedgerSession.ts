import { useMemo, useSyncExternalStore } from 'react';
import { useLedgerRuntime } from './ledger-runtime';
import { presentLedger } from './ledger-presentation';

export function useLedgerSession(){
  const {session,mock}=useLedgerRuntime();
  const state=useSyncExternalStore(session.subscribe,session.getState,session.getState);
  const presentation=useMemo(()=>presentLedger(state.snapshot),[state.snapshot]);
  return {...state,...presentation,execute:session.execute,syncRecurring:session.syncRecurring,
    reconcile:session.reconcile,resumeAfterReview:session.resumeAfterReview,isBusy:()=>session.getState().busy,mock};
}
