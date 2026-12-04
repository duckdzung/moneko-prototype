import { createContext, useContext } from 'react';
import type { createHttpLedgerSession } from '@/api/ledger-session';

export type LedgerRuntime = {session:ReturnType<typeof createHttpLedgerSession>;mock:boolean};
export const LedgerRuntimeContext=createContext<LedgerRuntime|null>(null);
export function useLedgerRuntime(){
  const runtime=useContext(LedgerRuntimeContext);
  if(!runtime)throw Error('Ledger runtime not initialized');
  return runtime;
}
