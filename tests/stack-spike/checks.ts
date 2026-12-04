import axios from 'axios';
import { createStore } from 'zustand/vanilla';
import { z } from 'zod';
import { createApiClient, ApiClientError } from '../../src/api/client.js';
import { createHttpLedgerSession } from '../../src/api/ledger-session.js';
import type { LedgerCommand, LedgerSnapshot } from '../../src/api/contracts.js';
import { validDate } from '../../src/components/transactions/transaction-utils.js';

function check(condition: unknown, label: string): asserts condition {
  if (!condition) throw Error('DUC-22 stack spike: '+label);
}
const id=z.string().min(1).max(200).regex(/^[A-Za-z0-9][A-Za-z0-9:._-]*$/).refine(x=>!['constructor','prototype','__proto__'].includes(x));
const ref=z.union([z.literal(''),id]);
const draftSchema=z.strictObject({
  kind:z.enum(['expense','income','transfer']),amount:z.number().int().positive(),account:id,target:ref,category:ref,
  date:z.string().refine(validDate),fee:z.number().int().nonnegative(),feeCategory:ref,note:z.string(),
});
const commandSchema=z.strictObject({type:z.literal('transaction.save'),id,originalId:id.optional(),draft:draftSchema});
export async function runStackChecks(origin:string){
  const command:LedgerCommand={type:'transaction.save',id:'spike-stack-write',draft:{kind:'expense',amount:1000,account:'cash-1',target:'',category:'e011',date:'2026-12-04',fee:0,feeCategory:'',note:'Synthetic'}};
  check(commandSchema.safeParse(command).success,'Zod accepts typed command');
  for(const invalid of [{...command,extra:true},{...command,id:'constructor'},{...command,draft:{...command.draft,amount:'1000'}},{...command,draft:{...command.draft,amount:Number.MAX_SAFE_INTEGER+1}},{...command,draft:{...command.draft,date:'2026-02-30'}},{...command,draft:{...command.draft,serverOwned:true}}]){
    check(!commandSchema.safeParse(invalid).success,'Zod rejects invalid command');
  }
  let requests=0;
  const observedFetch:typeof fetch=async(input,init)=>{
    const request=new Request(input,init);
    check(request.credentials==='omit'&&request.redirect==='error'&&request.cache==='no-store','actual Fetch policy');
    check(!request.headers.has('authorization')&&!request.headers.has('x-xsrf-token'),'no ambient auth headers');
    requests++;
    return globalThis.fetch(input,init);
  };
  const http=axios.create({adapter:'fetch',withCredentials:false,withXSRFToken:false,timeout:0,
    fetchOptions:{credentials:'omit',redirect:'error',cache:'no-store'},env:{fetch:observedFetch},validateStatus:()=>true});
  // Experimental bridge only: retain the existing bounded stream parser and deadline race.
  const fetchImpl:typeof fetch=async(input,init)=>{
    const request=new Request(input,init);
    const response=await http.request<ReadableStream<Uint8Array>>({
      url:request.url,method:request.method,headers:Object.fromEntries(request.headers.entries()),
      data:init?.body,signal:request.signal,responseType:'stream',transformResponse:[data=>data],
    });
    const headers=new Headers();
    for(const name of ['content-type','content-length']){
      const value=response.headers[name];
      if(typeof value==='string')headers.set(name,value);
    }
    return new Response([204,205,304].includes(response.status)?null:response.data,{status:response.status,headers});
  };
  const api=createApiClient({origin,fetchImpl}),initial=await api.read();
  const state=createStore<{snapshot:LedgerSnapshot;busy:boolean}>()(()=>({snapshot:initial,busy:false}));
  const other=createStore<{snapshot:LedgerSnapshot;busy:boolean}>()(()=>({snapshot:initial,busy:false}));
  let notifications=0;const unsubscribe=state.subscribe(()=>notifications++);
  const session=createHttpLedgerSession(api,initial);
  const stop=session.subscribe(()=>state.setState({snapshot:session.getState().snapshot,busy:session.getState().busy}));
  const result=await session.execute(command);
  check(result.ok,'Axios actual HTTP write');
  check(state.getState().snapshot.balances['cash-1']===initial.balances['cash-1']-1000,'Zustand confirmed snapshot');
  check(other.getState().snapshot===initial&&notifications>0,'isolated vanilla stores');
  const duplicate=await session.execute(command);
  check(!duplicate.ok&&duplicate.error.code==='CONFLICT','normalized conflict');
  const missing=await session.execute({type:'transaction.delete',id:'spike-stack-missing'});
  check(!missing.ok&&missing.error.code==='NOT_FOUND','normalized missing');
  const short=createApiClient({origin,fetchImpl,timeoutMs:150});
  const recovering=createHttpLedgerSession(short,await api.read());
  const delayed=await recovering.execute({...command,id:'spike-delayed-write'});
  check(!delayed.ok&&delayed.error.code==='RECONCILIATION_REQUIRED','timeout after dispatch blocks writes');
  const count=requests;
  check(!(await recovering.execute({...command,id:'spike-stack-blocked'})).ok&&requests===count,'no blind replay');
  const fresh=await api.read();
  check(fresh.transactions.filter(t=>t.id==='spike-delayed-write').length===1,'committed write discovered');
  check(await recovering.reconcile()&&recovering.resumeAfterReview(),'explicit reconciliation and review');
  const abort=new AbortController();abort.abort();
  try {await api.execute({...command,id:'spike-stack-aborted'},abort.signal);throw Error('expected abort');}
  catch(error){check(error instanceof ApiClientError&&error.code==='ABORTED'&&!error.ambiguousWrite,'pre-dispatch abort');}
  check(!(await api.read()).transactions.some(t=>t.id==='spike-stack-aborted'||t.id==='spike-stack-blocked'),'blocked writes not committed');
  const bounded=createApiClient({origin,fetchImpl,maxResponseBytes:16});
  try {await bounded.read();throw Error('expected body limit');}
  catch(error){check(error instanceof ApiClientError&&error.code==='BODY_LIMIT','bounded stream');}
  stop();unsubscribe();
  return 'Stack checks passed';
}
