// Synthetic error/latency scenarios stay outside reusable mock handlers.
import { http, HttpResponse, delay } from 'msw';
import { ledgerHandlers } from '../../src/mocks/http-handlers.js';
import type { createMockLedgerStore } from '../../src/mocks/ledger-store.js';

export function makeHandlers(origin: string, store: ReturnType<typeof createMockLedgerStore>) {
  return [
    ...ledgerHandlers(origin,{
      read:store.read,
      async execute(body){
        const result=store.execute(body);
        // Committed write with late response; no delay in normal mock mode.
        if(body&&typeof body==='object'&&'id' in body&&body.id==='spike-delayed-write')await delay(600);
        return result;
      }
    }),
    http.get(origin+'/spike/slow',async()=>{await delay(250);return HttpResponse.json({ok:true});}),
    http.get(origin+'/spike/network',()=>HttpResponse.error()),
    http.get(origin+'/spike/server-error',()=>HttpResponse.json({error:'Synthetic error'},{status:500})),
  ];
}
