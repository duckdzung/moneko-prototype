import { createStore } from 'zustand/vanilla';
import type { StoreApi } from 'zustand/vanilla';
// Transport-independent session state, with one authoritative HTTP snapshot.
import { ApiClientError } from './client.js';
import type { createApiClient } from './client.js';
import type { CommandResult, LedgerCommand, LedgerSnapshot } from './contracts.js';

type Transport = Pick<ReturnType<typeof createApiClient>,'read'|'execute'>;
type SessionFailure={ok:false;error:{code:'BUSY'|'TRANSPORT'|'RECONCILIATION_REQUIRED';message:string}};
export type SessionCommandResult=CommandResult|SessionFailure;
type SessionNotice = {kind:'blocked'|'reviewed'|'failed'} | {kind:'transport'|'recurringSync';diagnostic:string};
export type LedgerSessionState={snapshot:LedgerSnapshot;busy:boolean;writeBlocked:boolean;reconciled:boolean;notice:SessionNotice|null};
const blockedMessage='Chưa xác định được kết quả thao tác. Hãy đối chiếu dữ liệu trước khi tiếp tục.';
const busyFailure:SessionFailure={ok:false,error:{code:'BUSY',message:'Đang xử lý thao tác khác. Vui lòng thử lại sau.'}};
const blockedFailure:SessionFailure={ok:false,error:{code:'RECONCILIATION_REQUIRED',message:blockedMessage}};
const transportFailure=(message:string):SessionFailure=>({ok:false,error:{code:'TRANSPORT',message}});
const refreshAfter=(c:LedgerCommand)=>c.type==='account.save'||c.type==='account.action'||c.type==='category.change';

export function createHttpLedgerSession(api:Transport,initial:LedgerSnapshot,options:{refreshRecurring?:boolean}={}){
  const store=createStore<LedgerSessionState>()(()=>({snapshot:initial,busy:false,writeBlocked:false,reconciled:false,notice:null}));
  const update=(patch:Partial<LedgerSessionState>)=>store.setState(patch);
  const readStore:Pick<StoreApi<LedgerSessionState>,'getState'|'getInitialState'|'subscribe'>={
    getState:store.getState,getInitialState:store.getInitialState,subscribe:store.subscribe
  };
  const accept=(snapshot:LedgerSnapshot)=>{
    // A single session serializes requests. Regressing revisions are a protocol error,
    // never replace a newer confirmed snapshot with older data.
    if(snapshot.revision<store.getState().snapshot.revision)throw new ApiClientError('INVALID_RESPONSE','Phiên bản dữ liệu API không hợp lệ.',undefined,true);
    if(snapshot.revision===store.getState().snapshot.revision){
      if(JSON.stringify(snapshot)!==JSON.stringify(store.getState().snapshot))throw new ApiClientError('INVALID_RESPONSE','Dữ liệu cùng phiên bản không nhất quán.',undefined,true);
      return;
    }
    update({snapshot});
  };
  const onFailure=(error:unknown):SessionFailure=>{
    // Unknown transport exceptions after dispatch are conservatively ambiguous.
    const ambiguous=!(error instanceof ApiClientError)||error.ambiguousWrite;
    if(ambiguous){
      update({writeBlocked:true,reconciled:false,notice:{kind:'blocked'}});
      return blockedFailure;
    }
    const message=error instanceof ApiClientError?error.message:'Không thể kết nối API.';
    update({notice:{kind:'transport',diagnostic:message}});
    return transportFailure(message);
  };
  async function execute(command:LedgerCommand):Promise<SessionCommandResult>{
    if(store.getState().writeBlocked)return blockedFailure;
    if(store.getState().busy)return busyFailure;
    update({busy:true,notice:null});
    try{
      const result=await api.execute(command);
      if(!result.ok)return result;
      accept(result.data);
      // Preserve the existing account/category-triggered recurring processing.
      // A failed follow-up must not turn a confirmed successful write into a failed one.
      if(options.refreshRecurring!==false&&refreshAfter(command)){
        try{
          const synced=await api.execute({type:'recurring.sync'});
          if(synced.ok)accept(synced.data);
          else update({notice:{kind:'recurringSync',diagnostic:synced.error.message}});
        }catch(error){onFailure(error);}
      }
      return result;
    }catch(error){return onFailure(error);}
    finally{update({busy:false});}
  }
  async function reconcile():Promise<boolean>{
    if(store.getState().busy||!store.getState().writeBlocked)return false;
    update({busy:true,reconciled:false});
    try{
      accept(await api.read());
      update({reconciled:true,notice:{kind:'reviewed'}});
      return true;
    }catch{
      update({notice:{kind:'failed'}});
      return false;
    }finally{update({busy:false});}
  }
  function resumeAfterReview(){
    // Only call on explicit user acknowledgment after a successful read.
    // Never automatically replay the previous command, even when absent in the snapshot.
    if(store.getState().busy||!store.getState().writeBlocked||!store.getState().reconciled)return false;
    update({writeBlocked:false,reconciled:false,notice:null});
    return true;
  }
  return {
    store:readStore,
    getState:store.getState,
    isBusy:()=>store.getState().busy,
    subscribe:store.subscribe,
    execute,
    syncRecurring:()=>store.getState().busy||store.getState().writeBlocked?Promise.resolve(undefined):execute({type:'recurring.sync'}),
    reconcile,
    resumeAfterReview,
  };
}
