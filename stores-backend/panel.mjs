const headers = {'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Cross-Origin-Resource-Policy':'same-origin'};
export async function panel(req,env,path){
  const fail=status=>new Response(null,{status,headers});
  if(path==='/panel'){
    if(req.method!=='GET')return fail(405);
    const n=crypto.randomUUID();
    return new Response(html.replaceAll('NONCE_HERE',n),{headers:{...headers,'Content-Type':'text/html; charset=utf-8',
      'Content-Security-Policy':"default-src 'none'; connect-src 'self'; script-src 'nonce-"+n+"'; style-src 'nonce-"+n+"'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'"}});
  }
  if(req.method!=='POST')return fail(405);
  if(req.headers.get('Origin')!==new URL(req.url).origin)return fail(403);
  if(!/^[a-f0-9]{64}$/.test(env.PANEL_KEY_SHA256))return fail(503);
  const token=req.headers.get('Authorization')||'';
  if(!/^Bearer [a-zA-Z0-9_-]{32,128}$/.test(token))return fail(401);
  const hash=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
  const a=await hash(token.slice(7)), b=Uint8Array.from(env.PANEL_KEY_SHA256.match(/../g),x=>parseInt(x,16));
  if(a.reduce((acc,v,i)=>acc|(v^b[i]),0)!==0)return fail(401);
  try{
    const [stores,events]=await env.DB.batch([
      env.DB.prepare('SELECT tienda,nombre,primer_registro_argentina AS alta FROM registro_con_nombres ORDER BY alta DESC,tienda'),
      env.DB.prepare("SELECT fecha,tienda,cartel,accion,cantidad FROM uso_diario WHERE fecha >= date('now','-3 hours','-29 days') ORDER BY fecha DESC")
    ]);
    return Response.json({stores:stores.results,events:events.results,now:Date.now()},{headers});
  }catch{return fail(503)}
}
const html=`<!doctype html><html lang="es-AR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>A4 Studio · Panel privado</title>
<style nonce="NONCE_HERE">
*{box-sizing:border-box}body{background:#f3f6fc;color:#14213c;font:15px system-ui;margin:0}main{max-width:940px;margin:auto;padding:22px 16px 60px}
header,.row,summary{display:flex;align-items:center;justify-content:space-between;gap:8px}header{margin-bottom:30px}header b{font-size:19px;letter-spacing:-.7px}i{display:inline-block;background:#2458dd;color:white;padding:8px;border-radius:11px;font-style:normal;margin-right:6px}
button,input,select{font:inherit;font-size:16px;border:1px solid #d4ddec;border-radius:12px;padding:11px;background:white;color:inherit;min-width:0;min-height:46px}button,summary,select{cursor:pointer}button{font-weight:600;color:#2458dd}button:disabled{opacity:.55}
h1{font-size:29px;letter-spacing:-1px;margin:0}h2{font-size:19px;margin:0 0 15px}small,p{color:#55647d;line-height:1.5}small{display:block;font-size:13px;margin-top:4px}
section,form,article,details{border:1px solid #e0e6f2;border-radius:19px;background:white;padding:18px;margin:14px 0}form{max-width:405px;margin:12vh auto 0;padding:26px}form input,form button,#find{width:100%;margin-top:10px}form button,article:first-child{background:#2155d9;color:white}#error{color:#af2446}#cards{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:18px 0}article{margin:0;font-size:14px;padding:14px}strong{display:block;font-size:30px;letter-spacing:-1px}meter{width:100%;height:13px;margin:2px 0 10px;accent-color:#2458dd}meter::-webkit-meter-optimum-value{background:#2458dd}summary{list-style:none}summary::-webkit-details-marker{display:none}summary:after{content:'+';color:#2458dd;font-size:22px}details[open] summary:after{content:'−'}details{margin:9px 0}details section{padding:12px;margin-bottom:0}#list .row{margin:7px 0}#refresh{font-size:14px}#period{font-size:15px}#stamp{margin-bottom:18px}.store{overflow-wrap:anywhere;flex:1}.num{font-variant-numeric:tabular-nums;font-weight:bold} [hidden]{display:none!important}
@media(max-width:630px){#cards{grid-template-columns:1fr 1fr}main{padding:16px 12px 45px}h1{font-size:25px}section,details{padding:14px}.row{flex-wrap:wrap}form{padding:20px}}
</style><main><header><b><i>A4</i> Studio</b><button id="exit" hidden>Salir</button></header>
<form id="login"><h1>Panel privado</h1><p>Ingresá tu clave para consultar la actividad por tienda.</p><label>Clave de acceso<input required id="key" autocomplete="current-password" type="password" autocapitalize="none" spellcheck="false"></label><button id="enter">Entrar</button></form>
<p id="error" role="alert"></p>
<div id="dash" hidden><div class="row"><h1>Actividad</h1><button id="refresh">↻ Actualizar</button></div><small id="stamp"></small>
<div class="row"><select id="period" aria-label="Período"><option value="1">Hoy</option><option value="7" selected>Últimos 7 días</option><option value="30">Últimos 30 días</option></select><span id="range"></span></div>
<div id="cards"></div><section><h2>Modelos elegidos</h2><div id="models"></div></section>
<div class="row"><b id="count"></b><select id="filter" aria-label="Actividad"><option value="all">Todas</option><option value="yes">Con actividad</option><option value="no">Sin actividad</option></select></div>
<input id="find" type="search" aria-label="Buscar tienda" placeholder="Buscar por número o nombre"><div id="list"></div>
<small>El período aplica a las acciones, no a las altas. Los números de tienda son declarados. El registro de actividad empezó el 30/12/2026 a las 21:16 (Argentina). Una solicitud de impresión no confirma que se haya impreso. La falta de datos no descarta uso.</small></div></main>
<script nonce="NONCE_HERE">
const $=id=>document.getElementById(id), names={dni:'Cuenta DNI',mercadopago:'Mercado Pago',carrefour:'Cuenta Digital Carrefour',carrefour10:'Carrefour Banco · 10%',destacado:'Producto destacado',consumo:'Consumo inmediato'},labels={elegir:'Elecciones',foto:'Fotos de Carrefour',png:'Exportaciones PNG',imprimir:'Pedidos de impresión'};
let data,secret='',serial=0,timer;
function add(parent,tag,txt,cls=''){const el=document.createElement(tag);el.textContent=txt;el.className=cls;parent.append(el);return el}
function row(parent,title,value){let r=add(parent,'div','','row');add(r,'span',title);add(r,'span',value,'num')}
const day=ms=>new Date(ms-10800000).toISOString().slice(0,10),date=s=>s.slice(0,10).split('-').reverse().join('/'),sum=(arr,key)=>arr.reduce((n,e)=>n+(e.accion===key?Number(e.cantidad):0),0),norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function draw(){
 if(!data)return;
 const end=day(data.now),start=day(data.now-86400000*(Number($('period').value)-1)),ev=data.events.filter(e=>e.fecha>=start&&e.fecha<=end);
 $('stamp').textContent='Actualizado '+new Date(data.now-10800000).toISOString().slice(11,16)+' · Hora argentina';
 $('range').textContent=start===end?date(end):date(start).slice(0,5)+' al '+date(end).slice(0,5);
 const map=new Map();for(const e of ev){if(!map.has(e.tienda))map.set(e.tienda,[]);map.get(e.tienda).push(e)}
 for(const id of ['cards','models','list'])$(id).replaceChildren();
 for(const [title,n] of [['Tiendas activas',map.size],['Altas totales',data.stores.length],['Pedidos de impresión',sum(ev,'imprimir')],['Exportaciones PNG',sum(ev,'png')]])add(add($('cards'),'article',title),'strong',n);
 const total=sum(ev,'elegir');
 if(!total)add($('models'),'p','Sin elecciones registradas en este período.');
 for(const [id,n] of Object.keys(names).map(k=>[k,sum(ev.filter(e=>e.cartel===k),'elegir')]).sort((a,b)=>b[1]-a[1]))if(n){row($('models'),names[id],n);const bar=add($('models'),'meter','');bar.max=total;bar.value=n;bar.setAttribute('aria-label',names[id])}
 row($('models'),'Fotos de Carrefour agregadas',sum(ev,'foto'));
 let count=0;
 for(const s of data.stores){
 const acts=map.get(s.tienda)||[],name=s.tienda+' · '+(s.nombre||'Nombre no identificado');
 if(!norm(name).includes(norm($('find').value.trim()))||!['all',acts.length?'yes':'no'].includes($('filter').value))continue;
 count++;const d=add($('list'),'details',''),summary=add(d,'summary',''),box=add(summary,'div','','store');add(box,'b',name);
 add(box,'small',acts.length?'Última actividad: '+date(acts[0].fecha):'Sin actividad registrada en el período');
 add(d,'p','Alta: '+date(s.alta)+' a las '+s.alta.slice(11,16));
 for(const [k,v] of Object.entries(names)){const group=acts.filter(e=>e.cartel===k);if(!group.length)continue;const card=add(d,'section','');add(card,'b',v);for(const [a,l] of Object.entries(labels))row(card,l,sum(group,a))}
 }
 $('count').textContent=count===1?'1 tienda':count+' tiendas';if(!count)add($('list'),'p','No hay tiendas que coincidan.');
}
function closePanel(){serial++;clearTimeout(timer);secret='';data=null;$('login').reset();$('find').value='';$('filter').value='all';$('dash').hidden=$('exit').hidden=true;$('login').hidden=false;$('enter').disabled=$('refresh').disabled=false;for(const id of ['cards','models','list','stamp','count','error'])$(id).replaceChildren()}
async function load(){
 const id=++serial;$('error').textContent='';$('enter').disabled=$('refresh').disabled=true;
 try{const res=await fetch('/panel/data',{method:'POST',headers:{Authorization:'Bearer '+secret},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
 if(id!==serial)return;
 if(!res.ok){closePanel();$('error').textContent=res.status===401?'Clave incorrecta.':'Panel no disponible. Intentá más tarde.';return}
 const result=await res.json();if(id!==serial)return;data=result;draw();$('login').hidden=true;$('dash').hidden=$('exit').hidden=false;clearTimeout(timer);timer=setTimeout(closePanel,900000)
 }catch{if(id===serial){closePanel();$('error').textContent='No se pudo actualizar. Volvé a ingresar.'}}
 finally{if(id===serial)$('enter').disabled=$('refresh').disabled=false}
}
$('login').onsubmit=e=>{e.preventDefault();secret=$('key').value.trim();$('key').value='';load()};
$('exit').onclick=closePanel;window.addEventListener('pagehide',closePanel);$('refresh').onclick=load;$('period').onchange=$('filter').onchange=$('find').oninput=draw;
</script></html>`;
