import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createApiClient, ApiClientError } from '../.test-build/api/client.js';
import { isLedgerSnapshot } from '../.test-build/api/validation.js';
import { createMockLedgerStore } from '../.test-build/mocks/ledger-store.js';

const clock=()=>Date.parse('2026-12-04T05:00:00Z');
const valid=()=>createMockLedgerStore(clock).read();
const command={type:'transaction.save',id:'qa-http',draft:{kind:'expense',amount:1000,account:'cash-1',target:'',category:'e011',date:'2026-12-04',fee:0,feeCategory:'',note:'Synthetic'}};
const json=(body,status=200)=>Response.json(body,{status});
const client=(fetchImpl,options={})=>createApiClient({origin:'https://api.example.invalid',fetchImpl,...options});
const expectError=(code,ambiguousWrite=false,status)=>e=>e instanceof ApiClientError&&e.code===code&&e.ambiguousWrite===ambiguousWrite&&(status===undefined||e.status===status);

test('DUC-21 client: strict origin and config; no unconfigured network',()=>{
  for(const origin of ['','https://','http://example.invalid','https://user:pass@example.invalid','https://example.invalid/path','https://example.invalid/?a=1','javascript:alert(1)'])assert.throws(()=>createApiClient({origin}),expectError('CONFIG'));
  assert.throws(()=>client(fetch,{timeoutMs:0}),expectError('CONFIG'));
});
test('DUC-21 client: snapshot schema rejects invalid amounts, dates, missing fields and icons',()=>{
  const snapshot=valid();assert.equal(isLedgerSnapshot(snapshot),true);
  for(const change of [s=>s.version='v2',s=>s.revision=-1,s=>s.businessDay='2026-02-30',s=>s.accounts[0].openingBalance=1.5,s=>s.transactions[0].icon='constructor',s=>s.transactions[0].amount=9007199254740992,s=>s.rules[0].generated=[{date:'bad',transactionId:'tx'}],s=>delete s.totals,s=>s.balances['constructor']=1]){
    const s=structuredClone(snapshot);change(s);assert.equal(isLedgerSnapshot(s),false);
  }
});
test('DUC-21 client: real loopback fetch shares ledger and normalizes domain errors',async()=>{
  const store=createMockLedgerStore(clock);let hits=0;
  const upstream=createServer(async(req,res)=>{
    hits++;res.setHeader('content-type','application/json');
    if(req.url==='/api/v1/ledger'&&req.method==='GET')return res.end(JSON.stringify(store.read()));
    if(req.url==='/api/v1/ledger/commands'&&req.method==='POST'){
      const parts=[];for await(const part of req)parts.push(part);
      const result=store.execute(JSON.parse(Buffer.concat(parts).toString('utf8')));
      res.statusCode=result.ok?200:({INVALID_BODY:400,NOT_FOUND:404,CONFLICT:409,VALIDATION_FAILED:422})[result.error.code];
      return res.end(JSON.stringify(result));
    }
    res.statusCode=404;res.end('{}');
  });
  upstream.listen(0,'127.0.0.1');await once(upstream,'listening');
  try{
    const api=createApiClient({origin:'http://127.0.0.1:'+upstream.address().port});
    const before=await api.read(),result=await api.execute(command);
    assert.equal(result.ok,true);assert.equal(result.data.balances['cash-1'],before.balances['cash-1']-1000);
    assert.deepEqual(await api.read(),result.data);
    const duplicate=await api.execute(command);assert.equal(duplicate.ok,false);assert.equal(duplicate.error.code,'CONFLICT');
    assert.equal(hits,4);
  }finally{await new Promise(resolve=>upstream.close(resolve));}
});
test('DUC-21 client: rejects malformed response and status mismatch',async()=>{
  await assert.rejects(client(async()=>json({})).read(),expectError('INVALID_RESPONSE'));
  await assert.rejects(client(async()=>new Response('<html>bad</html>')).read(),expectError('INVALID_RESPONSE'));
  await assert.rejects(client(async()=>json({ok:false,error:{code:'NOT_FOUND',message:'Missing'}},409)).execute(command),expectError('INVALID_RESPONSE',true,409));
  await assert.rejects(client(async()=>json({},500)).execute(command),expectError('HTTP',true,500));
});
test('DUC-21 client: bounded payloads, invalid command never sent',async()=>{
  let hits=0;const api=client(async()=>{hits++;return json(valid());},{maxRequestBytes:128});
  await assert.rejects(api.execute({type:'unknown'}),expectError('INVALID_REQUEST'));
  await assert.rejects(api.execute(command),expectError('BODY_LIMIT'));assert.equal(hits,0);
  await assert.rejects(client(async()=>json(valid()),{maxResponseBytes:16}).read(),expectError('BODY_LIMIT'));
  await assert.rejects(client(async()=>new Response('x',{headers:{'content-type':'application/json','content-length':'999'}}),{maxResponseBytes:16}).read(),expectError('BODY_LIMIT'));
});
test('DUC-21 client: abort, timeout and network after write are not retried',async()=>{
  let calls=0;
  const slow=async(_url,{signal})=>{calls++;return new Promise((_resolve,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}));};
  const api=client(slow,{timeoutMs:20});
  const aborted=new AbortController();aborted.abort();
  await assert.rejects(api.execute(command,aborted.signal),expectError('ABORTED'));
  assert.equal(calls,0);
  await assert.rejects(api.execute(command),expectError('TIMEOUT',true));assert.equal(calls,1);
  const controller=new AbortController();const pending=api.read(controller.signal);controller.abort();
  await assert.rejects(pending,expectError('ABORTED'));assert.equal(calls,2);
  await assert.rejects(client(async()=>{calls++;throw new TypeError('network');}).execute(command),expectError('NETWORK',true));assert.equal(calls,3);
});
test('DUC-21 client: timeout covers streaming response; credentials omitted, redirects rejected',async()=>{
  let init;
  const api=client(async(_url,options)=>{
    init=options;
    return new Response(new ReadableStream({start(c){options.signal.addEventListener('abort',()=>c.error(options.signal.reason),{once:true});}}),{headers:{'content-type':'application/json'}});
  },{timeoutMs:20});
  await assert.rejects(api.read(),expectError('TIMEOUT'));
  assert.equal(init.credentials,'omit');assert.equal(init.redirect,'error');assert.equal(init.cache,'no-store');
});

test('DUC-21 client: deadline rejects even when interceptor ignores AbortSignal',async()=>{
  let release,calls=0,passedSignal;
  const api=client(async(_url,options)=>{calls++;passedSignal=options.signal;return new Promise(resolve=>{release=resolve;});},{timeoutMs:20});
  await assert.rejects(api.execute(command),expectError('TIMEOUT',true));
  assert.equal(passedSignal.aborted,true);assert.equal(calls,1);
  // Late response cannot turn the timed-out write into a reported success.
  const response=json({ok:true,data:valid()});release(response);
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(response.bodyUsed,true);assert.equal(calls,1);
});
