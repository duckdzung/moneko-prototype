import { http, HttpResponse } from 'msw';
import { API_PATHS } from '../api/contracts.js';
import type { ApiError, CommandResult, LedgerSnapshot } from '../api/contracts.js';

export type LedgerHttpStore = {
  read: () => LedgerSnapshot;
  execute: (body: unknown) => CommandResult | Promise<CommandResult>;
};
const statusByCode: Record<ApiError['code'],number> = {INVALID_BODY:400,VALIDATION_FAILED:422,NOT_FOUND:404,CONFLICT:409};
const maxBytes=256*1024;

// Do not trust Content-Length alone. Stop consuming once the bounded JSON body exceeds the limit.
async function decodeBody(request:Request):Promise<unknown>{
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')??''))return null;
  const length=request.headers.get('content-length');
  if(length!==null&&Number(length)>maxBytes){void request.body?.cancel().catch(()=>{});return null;}
  const reader=request.body?.getReader();
  if(!reader)return null;
  let size=0, text='';
  const decoder=new TextDecoder('utf-8',{fatal:true});
  try{
    for(;;){
      request.signal.throwIfAborted();
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>maxBytes){void reader.cancel().catch(()=>{});return null;}
      text+=decoder.decode(value,{stream:true});
    }
    return JSON.parse(text+decoder.decode()) as unknown;
  }catch{return null;}
  finally{reader.releaseLock();}
}
export function ledgerHandlers(origin:string,store:LedgerHttpStore){
  const url=new URL(origin);
  if(url.origin!==origin||!['http:','https:'].includes(url.protocol))throw Error('Invalid mock origin');
  return [
    http.get(origin+API_PATHS.snapshot,()=>HttpResponse.json(store.read(),{headers:{'cache-control':'no-store'}})),
    http.post(origin+API_PATHS.commands,async({request})=>{
      const body=await decodeBody(request);
      request.signal.throwIfAborted();
      const result=await store.execute(body);
      return HttpResponse.json(result,{status:result.ok?200:statusByCode[result.error.code],headers:{'cache-control':'no-store'}});
    }),
  ];
}
