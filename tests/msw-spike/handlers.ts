// Disposable compatibility fixture. Not imported by the product.
import { http, HttpResponse, delay } from 'msw';
import { API_PATHS } from '../../src/api/contracts.js';
import type { createMockLedgerStore } from '../../src/mocks/ledger-store.js';

export function makeHandlers(origin: string, store: ReturnType<typeof createMockLedgerStore>) {
  const status = { INVALID_BODY:400, VALIDATION_FAILED:422, NOT_FOUND:404, CONFLICT:409 };
  return [
    http.get(origin+API_PATHS.snapshot,()=>HttpResponse.json(store.read())),
    http.post(origin+API_PATHS.commands, async ({request})=>{
      let body: unknown;
      try {body=await request.json();} catch {body=null;}
      const result=store.execute(body);
      // Synthetic scenario: a committed write whose reply arrives after the client deadline.
      if (body && typeof body === 'object' && 'id' in body && body.id === 'spike-delayed-write') await delay(600);
      return HttpResponse.json(result,{status:result.ok?200:status[result.error.code]});
    }),
    http.get(origin+'/spike/slow',async()=>{await delay(250);return HttpResponse.json({ok:true});}),
    http.get(origin+'/spike/network',()=>HttpResponse.error()),
    http.get(origin+'/spike/server-error',()=>HttpResponse.json({error:'Synthetic error'},{status:500})),
  ];
}
