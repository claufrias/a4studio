const test = require('node:test');
const assert = require('node:assert/strict');
const origin='https://claufrias.github.io';
async function request(path, from=origin, method='GET'){
  const {default:worker}=await import('../image-backend/worker.mjs');
  return worker.fetch(new Request('https://example.org'+path,{method,headers:{Origin:from}}));
}
test('Fotos: rechaza otros orígenes, escrituras, códigos inválidos y URL externas',async()=>{
  assert.equal((await request('/foto/1234','https://example.org')).status,403);
  assert.equal((await request('/foto/1234',origin,'POST')).status,405);
  for(const path of ['/foto/123','/foto/123456789012345','/foto/1234?url=https://example.org','/registrar'])
    assert.equal((await request(path)).status,400);
});
test('Fotos: sólo consulta el código solicitado, sin datos de tienda',async t=>{
  await import('../image-backend/worker.mjs');
  const lookup=t.mock.method(globalThis.A4CarrefourImages,'lookup',async ean=>({ean}));
  const r=await request('/foto/001234');
  assert.deepEqual(lookup.mock.calls[0].arguments,['001234']);
  assert.deepEqual(await r.json(),{ean:'001234'});
  assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);
});
test('Fotos: no filtra detalles del proveedor ante un error',async t=>{
  await import('../image-backend/worker.mjs');
  t.mock.method(globalThis.A4CarrefourImages,'lookup',async()=>{throw Error('internal')});
  const r=await request('/foto/1234');
  assert.equal(r.status,502);
  assert.deepEqual(await r.json(),{code:'IMAGE_UNAVAILABLE'});
});
