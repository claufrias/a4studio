const test=require('node:test'),assert=require('node:assert/strict');
test('Panel privado: falla cerrado, sin CORS y lectura autenticada',async()=>{
 const worker=(await import('../stores-backend/worker.mjs')).default;
 const url='https://example.org',key=crypto.randomUUID();
 let reads=0;
 const env={PANEL_KEY_SHA256:require('node:crypto').createHash('sha256').update(key).digest('hex'),DB:{prepare(sql){assert.match(sql,/^SELECT /);return sql},async batch(){reads++;return [{results:[]},{results:[]}]}}};
 const run=(k,origin=url,method='POST',config=env)=>worker.fetch(new Request(url+'/panel/data',{method,headers:{Origin:origin,Authorization:'Bearer '+k}}),config);
 assert.equal((await run(key,url,'GET')).status,405);
 assert.equal((await run(key,url,'POST',{})).status,503);
 assert.equal((await run(key,'https://claufrias.github.io')).status,403);
 assert.equal((await run('')).status,401);
 assert.equal((await run(crypto.randomUUID())).status,401);
 assert.equal(reads,0);
 const r=await run(key);assert.equal(r.status,200);assert.equal(reads,1);assert.match(r.headers.get('cache-control'),/no-store/);assert.equal(r.headers.get('access-control-allow-origin'),null);
});
