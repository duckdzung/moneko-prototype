import { setupWorker } from 'msw/browser';
import { createMockLedgerStore } from './ledger-store';
import { ledgerHandlers } from './http-handlers';

export async function startMockWorker(){
  const store=createMockLedgerStore();
  const worker=setupWorker(...ledgerHandlers(location.origin,store));
  await worker.start({serviceWorker:{url:'/mockServiceWorker.js'},onUnhandledRequest(request,print){
    const url=new URL(request.url);
    // Permit application assets/fonts; never send unexpected API requests upstream.
    if(url.pathname.startsWith('/api/') || request.method!=='GET')print.error();
  }});
  return ()=>worker.stop();
}
