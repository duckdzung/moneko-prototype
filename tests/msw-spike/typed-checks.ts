// Shared actual-client checks run in Node and Chromium, using the same HTTP handlers.
import { createApiClient, ApiClientError } from '../../src/api/client.js';
import type { LedgerCommand } from '../../src/api/contracts.js';

function check(condition: unknown, label: string): asserts condition {
  if (!condition) throw Error('Typed spike: '+label);
}

export async function runTypedChecks(origin: string) {
  const api=createApiClient({origin});
  const initial=await api.read();
  const draft={kind:'expense' as const,amount:1000,account:'cash-1',target:'',category:'e011',date:'2026-12-04',fee:0,feeCategory:'',note:'Synthetic'};
  const command: LedgerCommand={type:'transaction.save',id:'spike-typed-write',draft};
  const result=await api.execute(command);
  check(result.ok,'successful typed write');
  check(result.data.balances['cash-1']===initial.balances['cash-1']-1000,'balance delta');
  check(JSON.stringify(await api.read())===JSON.stringify(result.data),'read after write');
  const duplicate=await api.execute(command);
  check(!duplicate.ok&&duplicate.error.code==='CONFLICT','normalized 409');
  const missing=await api.execute({type:'transaction.delete',id:'spike-missing'});
  check(!missing.ok&&missing.error.code==='NOT_FOUND','normalized 404');
  const invalid=await api.execute({...command,id:'spike-invalid-typed',draft:{...draft,category:'i011'}});
  check(!invalid.ok&&invalid.error.code==='VALIDATION_FAILED','normalized 422');
  check(JSON.stringify(await api.read())===JSON.stringify(result.data),'failed commands atomic');
  const short=createApiClient({origin,timeoutMs:150});
  try {
    await short.execute({...command,id:'spike-delayed-write'});
    throw Error('expected timeout');
  }catch(error) {
    check(error instanceof ApiClientError&&error.code==='TIMEOUT'&&error.ambiguousWrite,'ambiguous timeout after dispatch');
  }
  const reconciled=await api.read();
  check(reconciled.transactions.filter(t=>t.id==='spike-delayed-write').length===1,'committed write discovered by reconciliation; no replay');
  const abort=new AbortController();abort.abort();
  try { await api.execute({...command,id:'spike-pre-abort'},abort.signal);throw Error('expected abort'); }
  catch(error){check(error instanceof ApiClientError&&error.code==='ABORTED'&&!error.ambiguousWrite,'pre-dispatch abort');}
  check(!(await api.read()).transactions.some(t=>t.id==='spike-pre-abort'),'aborted request not committed');
  const recurring=await api.execute({type:'rule.action',action:{type:'create',rule:{id:'spike-typed-rule',kind:'expense',amount:1000,account:'cash-1',target:'',category:'e011',fee:0,feeCategory:'',note:'Synthetic',interval:1,unit:'day',start:'2026-12-04',end:''},selected:[]}});
  check(recurring.ok,'recurring create');
  const sync1=await api.execute({type:'recurring.sync'}),sync2=await api.execute({type:'recurring.sync'});
  check(sync1.ok&&sync2.ok&&JSON.stringify(sync1.data)===JSON.stringify(sync2.data),'idempotent recurring sync');
  check(sync2.data.transactions.filter(t=>t.id==='recurring:spike-typed-rule:2026-12-04').length===1,'single occurrence');
  return 'Typed HTTP passed';
}
