import { setupWorker } from 'msw/browser';
import { createApiClient } from '../../src/api/client.js';
import { runTypedChecks } from './typed-checks.js';
import { makeHandlers } from './handlers.js';
import { createMockLedgerStore } from '../../src/mocks/ledger-store.js';

const status=document.getElementById('status')!;
async function boot(){
  // Explicit fixture-only opt-in. Never activate from the real product.
  if(new URLSearchParams(location.search).get('mock')!=='1'){status.textContent='Mock disabled';return;}
  const store=createMockLedgerStore(()=>Date.parse('2026-12-04T05:00:00Z'));
  const worker=setupWorker(...makeHandlers(location.origin,store));
  await worker.start({onUnhandledRequest:'error',serviceWorker:{url:'/mockServiceWorker.js'}});
  const initial=await createApiClient({origin:location.origin}).read();
  if(initial.version!=='v1')throw Error('First typed request failed');
  status.textContent='Mock ready';
  document.getElementById('typed')!.addEventListener('click',async()=>{
    const output=document.getElementById('typed-result')!;
    try {output.textContent=await runTypedChecks(location.origin);}
    catch(error){output.textContent='Typed HTTP failed: '+String(error);throw error;}
  },{once:true});
  document.getElementById('stop')!.addEventListener('click',async()=>{
    await worker.stop();status.textContent='Mock stopped';
  },{once:true});
}
void boot().catch(error=>{status.textContent='Mock failed: '+String(error);throw error;});
