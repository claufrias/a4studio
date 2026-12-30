const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const api = require('../store-registration.js');
const {normalizeStore, readRecord, saveRecord, register, STORAGE_KEY} = api;
const origin = 'https://claufrias.github.io';
const endpoint = 'https://registry.example/registrar';
const response = data => new Response(JSON.stringify(data), {status:200});
function storage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, val) => values.set(key,val) };
}
test('valida y normaliza solo números de tienda', () => {
  for (const v of ['', '0','-1','100000','abc','12.3','123e2','6 042','<script>']) assert.equal(normalizeStore(v),null);
  assert.equal(normalizeStore(' 06042 '), '6042');
  assert.equal(normalizeStore('447'), '447');
});
test('la persistencia distingue pendiente y enviado, e ignora datos malformados', () => {
  const s=storage();
  assert.equal(readRecord(s),null);
  assert.equal(saveRecord(s,{store:'6042',synced:false}),true);
  assert.deepEqual(readRecord(s),{store:'6042',synced:false});
  saveRecord(s,{store:'6042',synced:true});
  assert.deepEqual(readRecord(s),{store:'6042',synced:true});
  s.setItem(STORAGE_KEY,'bad JSON');
  assert.equal(readRecord(s),null);
  assert.equal(saveRecord({setItem(){throw Error()}},{store:'6042'}),false);
});
test('envía únicamente el número y requiere una respuesta exitosa real', async()=>{
  let payload;
  assert.equal(await register(endpoint,'6042',async (url, options)=>{
    assert.equal(url,endpoint); assert.equal(options.method,'POST'); assert.equal(options.credentials,'omit');
    payload=JSON.parse(options.body); return response({ok:true});
  }),true);
  assert.deepEqual(payload,{store:'6042'});
  assert.equal(await register(endpoint,'6042',async()=>response({ok:false})),false);
  assert.equal(await register(endpoint,'6042',async()=>{throw Error('offline')}),false);
  assert.equal(await register(endpoint,'bad',async()=>{throw Error('unexpected fetch')}),false);
});
test('visitante ya registrado entra sin mostrar diálogo; reintenta solo si quedó pendiente',async()=>{
  for (const synced of [true,false]) {
    const s=storage(); saveRecord(s,{store:'6042',synced}); let calls=0, ready=0;
    api.start({endpoint, targetWindow:{document:{createElement(){throw Error('no debe mostrar diálogo')}},localStorage:s,fetch:async()=>{calls++;return response({ok:true})}},onReady(){ready++}});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(ready,1); assert.equal(calls,synced?0:1); assert.equal(readRecord(s).synced,true);
  }
});
test('la configuración local sin endpoint no bloquea el editor',()=>{
  let ready=0;
  api.start({endpoint:'',targetWindow:{document:{createElement(){throw Error('no debe mostrar diálogo')}},localStorage:storage()},onReady(){ready++}});
  assert.equal(ready,1);
});
test('la integración espera el registro antes del selector de promociones',()=>{
  const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
  assert.match(html, /<script src="store-registration\.js\?v=1"><\/script>/);
  assert.match(html, /A4StoreRegistration\.start\(\{\s*endpoint: window\.A4_STORE_REGISTRY_ENDPOINT,\s*onReady: \(\) => \{\s*if \(!fondoActual\) abrirModalFondo/);
});
test('Worker acepta solo POST autorizado por origen, deduplica y no expone lectura', async()=>{
  const worker=(await import('../stores-backend/worker.mjs')).default;
  const rows=new Set();
  const env={DB:{prepare(sql){assert.match(sql,/INSERT INTO stores.*ON CONFLICT/);return {bind(store){return {run(){rows.add(store);}}}}}}};
  const req=(method, body, from=origin)=>new Request(endpoint,{method,headers:{Origin:from,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
  let r=await worker.fetch(req('OPTIONS'),env);
  assert.equal(r.status,204); assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);
  for(let i=0;i<2;i++) {r=await worker.fetch(req('POST',{store:'6042'}),env); assert.equal(r.status,200);assert.equal((await r.json()).ok,true);}
  assert.deepEqual([...rows],['6042']);
  assert.equal((await worker.fetch(req('GET'),env)).status,405);
  assert.equal((await worker.fetch(req('POST',{store:'6041'},'https://evil.example'),env)).status,403);
  assert.equal((await worker.fetch(req('POST',{store:'bad'}),env)).status,400);
  assert.equal((await worker.fetch(req('POST',{store:'6041',name:'Alice'}),env)).status,400);
  assert.equal((await worker.fetch(req('POST',{store:'6'.repeat(400)}),env)).status,413);
  assert.deepEqual([...rows],['6042']);
});
