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
main{max-width:1000px}body{background:#f1f5fb}header{margin-bottom:18px}article,section,details{box-shadow:0 4px 16px #18356706}article{font-size:13px;font-weight:550}article:first-child{background:linear-gradient(120deg,#174acb,#4274fa)}strong{font-size:32px;margin-top:5px}#range,#stamp{font-size:13px;color:#536888}.grid{display:grid;grid-template-columns:1.25fr 1fr;gap:14px;margin-bottom:26px}.grid section{margin:0;min-width:0}.track{display:block;margin:6px 0 14px}.grid h2{letter-spacing:-.5px}.grid .row{font-size:14px}.grid h2:before{content:'';display:inline-block;width:4px;height:17px;background:#315de7;border-radius:6px;margin-right:8px;vertical-align:-1px}#ring{display:flex;gap:16px;align-items:center;justify-content:center;flex-wrap:wrap;padding:8px 0}#ring b{display:block;font-size:14px;margin-bottom:9px}#ring b:before{content:'';display:inline-block;width:10px;height:10px;background:#315de7;margin-right:6px;border-radius:50%}#ring .idle:before{background:#d1dbee}#metric{font-size:14px;padding:7px;min-height:40px;width:100%;background:#f5f8ff;color:#224ba8;font-weight:600}.dayLabel{font-size:14px;font-weight:650;margin:14px 0 4px;font-variant-numeric:tabular-nums}#timeline input{width:100%;accent-color:#315de7;padding:0;margin:0;min-height:32px}#timeline svg{cursor:pointer}#models p{color:#536888;font-size:14px}#ring svg{max-width:40%}#actions .num,#models .num{font-size:15px}.grid section:nth-child(2){display:flex;flex-direction:column}#ring{flex:1}#cards{gap:8px}#models .row{flex-wrap:nowrap}
@media(max-width:760px){.grid{grid-template-columns:1fr;gap:12px}#cards{grid-template-columns:1fr 1fr}article{padding:12px 10px}.grid section{padding:16px}#ring{gap:10px}#ring b{font-size:13px}#ring small{font-size:12px}}
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;background:#f5f6fa;color:#161933}main{padding:20px 16px 60px}header{margin-bottom:25px}header b{font-size:21px}i{background:#5144ed;border-radius:10px;transform:rotate(-6deg);font-size:17px}button,select{color:#323357;font-size:14px;cursor:pointer}#exit{border:0;background:none;color:#565b76}h1{font-size:30px;letter-spacing:-1.2px}#stamp{font-size:12px;margin:5px 0 0}#refresh{border:none;border-radius:50%;width:44px;height:44px;min-height:44px;font-size:24px;line-height:20px;box-shadow:0 2px 8px #1318560b}
nav{display:flex;gap:4px;background:#e7e9f2;padding:4px;border-radius:16px;margin:19px 0 14px}nav button{flex:1;background:none;border:none;border-radius:13px;min-height:39px;padding:7px;color:#646881}nav button[aria-pressed=true]{background:white;color:#4335e1;box-shadow:0 2px 5px #1f175517}
#hero{color:white;background:radial-gradient(ellipse at 93% -15%,#544cac,transparent 60%),linear-gradient(130deg,#131934,#222357);border:none;padding:20px;border-radius:24px;box-shadow:0 9px 22px #15135221;margin:0;min-width:0}#metric{border:0;background:transparent;color:#eeefff;font-size:15px;padding:0;width:auto;min-height:34px;max-width:100%}#metric option{color:#171633}#range{color:#dddafa;font-size:12px}#hero strong{font-size:38px;letter-spacing:-1px;margin:0}.dayLabel{font-size:12px;margin:0;color:#76f0da;font-weight:600}#timeline>svg{display:block;max-height:218px;touch-action:pan-y;margin:9px auto 0}#timeline small{color:#cecfeb;font-size:11px}#timeline input{position:absolute;width:1px;height:1px;clip-path:inset(50%)}#timeline:focus-within{outline:2px solid #83ffe2}
#cards{grid-template-columns:1fr 1fr;gap:10px;margin:15px 0}article,article:first-child{background:#fff;color:#606584;font-size:13px;border:0;border-radius:18px;padding:14px;display:grid;grid-template-columns:34px auto;gap:4px 9px;align-items:center}article strong{color:#181a38;font-size:24px;grid-column:2;margin:0}article svg{grid-row:1/3;padding:7px;border-radius:12px;background:#eeebff;color:#6150eb}article:nth-child(2) svg{background:#ddf9f2;color:#05806f}article:nth-child(3) svg{background:#fff1df;color:#bc5a08}article:nth-child(4) svg{background:#e5efff;color:#2260cc}
.grid{grid-template-columns:1fr 1fr}.grid section{border:0;padding:20px;border-radius:21px}.grid h2:before{display:none}.grid h2,h2{letter-spacing:-.5px;font-size:19px}.grid section:first-child{grid-row:1/3;grid-column:2}.track{margin:8px 0 17px}.used:before{background:#5548eb!important}#ring{justify-content:space-evenly}#filter{font-size:14px}#login button{background:#5144ed}
@media(min-width:761px){#cards{grid-template-columns:repeat(4,1fr)}nav{width:340px}#hero{padding:20px 26px}#timeline>svg{max-height:260px}}
@media(max-width:760px){.grid{grid-template-columns:1fr}.grid section:first-child{grid-column:auto;grid-row:auto}.grid section:nth-child(2){grid-row:1}}
@media(max-width:370px){article,article:first-child{padding:11px 8px;font-size:12px;gap:4px}#hero{padding:15px}main{padding:16px 10px}#range{font-size:11px}#metric{font-size:13px}}
@media(min-width:761px){.grid section:first-child{grid-row:1;grid-column:2}.grid section:nth-child(2){grid-row:1/3;grid-column:1;justify-content:space-between}.grid section:nth-child(3){grid-column:2}#models .track{margin-bottom:27px}#ring svg{width:146px;height:146px}}
#connector{background:#e7f7f4;border:1px solid #c4ebe5;padding:16px;margin:0 0 15px;color:#0b4947}#connector h2{font-size:17px;margin:0 0 4px}#connector small,.tag{color:#056b61}#see{color:white;background:#086c62;border:none;font-size:14px}#connector .row{flex-wrap:wrap}#connector p{margin:9px 0 0;color:#385c5e;font-size:13px}.tag{display:block;font-size:13px;margin-top:7px}#filter{max-width:100%}#count{scroll-margin-top:20px}
</style><main><header><b><i>A4</i> Studio</b><button id="exit" hidden>Salir</button></header>
<form id="login"><h1>Panel privado</h1><p>Ingresá tu clave para consultar la actividad por tienda.</p><label>Clave de acceso<input required id="key" autocomplete="current-password" type="password" autocapitalize="none" spellcheck="false"></label><button id="enter">Entrar</button></form>
<p id="error" role="alert"></p>
<div id="dash" hidden><div class="row"><div><h1>Resumen</h1><small id="stamp"></small></div><button id="refresh" aria-label="Actualizar">↻</button></div>
<nav aria-label="Período"><button data-days="1">Hoy</button><button data-days="7">7 días</button><button data-days="30">30 días</button></nav><select hidden id="period" aria-label="Período"><option value="1">Hoy</option><option value="7" selected>Últimos 7 días</option><option value="30">Últimos 30 días</option></select>

<section id="hero"><div class="row"><select id="metric" aria-label="Métrica diaria"><option value="all">Acciones totales</option><option value="connector">Consultas 360</option><option value="alta">Nuevas tiendas</option><option value="elegir">Elecciones</option><option value="foto">Fotos agregadas</option><option value="png">Exportaciones PNG</option><option value="imprimir">Pedidos de impresión</option></select><span id="range"></span></div><div id="timeline"></div></section><div id="cards"></div><section id="connector"><div class="row"><div><h2>Conector Carrefour 360</h2><b id="users360"></b></div><button id="see">Ver tiendas</button></div><p id="stats360"></p><small>Consultas exitosas de la extensión, por tienda declarada. No incluye el buscador móvil.</small></section><div class="grid">
<section><h2>Tiendas activas</h2><div id="ring"></div></section>
<section><h2>Modelos elegidos</h2><div id="models"></div></section>
<section><h2>Acciones por tipo</h2><div id="actions"></div></section></div>
<h2>Detalle por tienda</h2>
<div class="row"><b id="count"></b><select id="filter" aria-label="Actividad"><option value="all">Todas</option><option value="yes">Con actividad</option><option value="connector">Conector 360</option><option value="no">Sin actividad</option></select></div>
<input id="find" type="search" aria-label="Buscar tienda" placeholder="Buscar por número o nombre"><div id="list"></div>
<small>El listado incluye todas las altas. Los gráficos muestran el período elegido. Los números de tienda son declarados. El registro de actividad empezó el 30/12/2026 a las 21:16 (Argentina). Una solicitud de impresión no confirma que se haya impreso. El conector se cuenta desde la actualización del 31/12/2026. La falta de datos no descarta uso.</small></div></main>
<script nonce="NONCE_HERE">
const $=id=>document.getElementById(id), names={dni:'Cuenta DNI',mercadopago:'Mercado Pago',carrefour:'Cuenta Digital Carrefour',carrefour10:'Carrefour Banco · 10%',destacado:'Producto destacado',consumo:'Consumo inmediato'},labels={elegir:'Elecciones',foto:'Fotos de Carrefour',png:'Exportaciones PNG',imprimir:'Pedidos de impresión',c360_pvp:'Precios · 360',c360_foto:'Fotos · 360'};
let data,secret='',serial=0,timer;
function add(parent,tag,txt,cls=''){const el=document.createElement(tag);el.textContent=txt;el.className=cls;parent.append(el);return el}
function row(parent,title,value){let r=add(parent,'div','','row');add(r,'span',title);add(r,'span',value,'num')}
const day=ms=>new Date(ms-10800000).toISOString().slice(0,10),date=s=>s.slice(0,10).split('-').reverse().join('/'),sum=(arr,key)=>arr.reduce((n,e)=>n+(e.accion===key?Number(e.cantidad):0),0),norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function svg(parent,tag,props){
 const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [k,v] of Object.entries(props))el.setAttribute(k,v);
 parent.append(el);return el
}
const palette=['#5748ee','#14ad98','#ff9656','#4888ee'];
function bars(parent,pairs){
 const max=Math.max(1,...pairs.map(x=>x[1]));
 for(const [i,[label,n]] of pairs.entries()){
  row(parent,label,n);
  const s=svg(parent,'svg',{width:'100%',height:9,'aria-hidden':true,class:'track'});
  svg(s,'rect',{width:'100%',height:9,rx:4,fill:'#edf1f8'});
  svg(s,'rect',{width:100*n/max+'%',height:9,rx:4,fill:palette[i%4]})
 }
}
function charts(ev,map){
 const ring=$('ring'),timeline=$('timeline'),actions=$('actions');
 for(const box of [ring,timeline,actions])box.replaceChildren();
 const total=data.stores.length,pct=total?Math.round(map.size*100/total):0;
 const donut=svg(ring,'svg',{viewBox:'0 0 120 120',width:118,height:118,role:'img','aria-label':map.size+' de '+total+' tiendas con actividad'});
 const base={cx:60,cy:60,r:49,fill:'none','stroke-width':13};
 svg(donut,'circle',{...base,stroke:'#e6ebf5'});
 if(map.size)svg(donut,'circle',{...base,stroke:'#5548eb',transform:'rotate(-90 60 60)',pathLength:100,'stroke-dasharray':(100*map.size/total)+' 100'});
 svg(donut,'text',{x:60,y:68,'text-anchor':'middle','font-size':24,'font-weight':750,fill:'#14213c'}).textContent=total?pct+'%':'—';
 const legend=add(ring,'div','');
 add(legend,'b',map.size+' con actividad','used');add(legend,'b',(total-map.size)+' sin actividad','idle');
 add(legend,'small','Sobre el total de altas');
 bars(actions,Object.entries(labels).map(([k,v])=>[v,sum(ev,k)]));
 trend(ev)
}
function uses(group){return sum(group,'c360_pvp')+sum(group,'c360_foto')}
function trend(ev){
 const timeline=$('timeline');timeline.replaceChildren();
 const days=Number($('period').value),metric=$('metric').value;
 const series=Array.from({length:days},(_,i)=>{
  const d=day(data.now-(days-i-1)*86400000),e=ev.filter(x=>x.fecha===d);
  const n=metric==='alta'?data.stores.filter(s=>s.alta.slice(0,10)===d).length:
   d<'2026-12-30'||(metric==='connector'&&d<'2026-12-31')?null:metric==='connector'?uses(e):metric==='all'?e.reduce((a,b)=>a+Number(b.cantidad),0):sum(e,metric);
  return {d,n}
 });
 const max=Math.max(1,...series.map(x=>x.n)),step=300/days;
 const top=add(timeline,'div','','row');
 add(top,'strong',series.reduce((a,b)=>a+(b.n||0),0).toLocaleString('es-AR'));
 const label=add(top,'div','','dayLabel');
 const s=svg(timeline,'svg',{viewBox:'0 0 300 124',width:'100%',role:'img','aria-label':series.map(x=>date(x.d)+': '+(x.n??'sin datos')).join('; ')});
 const grad=svg(svg(s,'defs',{}),'linearGradient',{id:'fade',x1:0,y1:0,x2:0,y2:1});
 svg(grad,'stop',{offset:'0%','stop-color':'#63e8d8','stop-opacity':.36});
 svg(grad,'stop',{offset:'100%','stop-color':'#63e8d8','stop-opacity':0});
 for(const y of [12,54,96])svg(s,'line',{x1:0,x2:300,y1:y,y2:y,stroke:'#ffffff','stroke-opacity':.18,'stroke-dasharray':'3 4'});
 const pts=series.map(({n},i)=>[days===1?150:16+i*268/(days-1),96-84*n/max]);
 const valid=pts.filter((p,i)=>series[i].n!==null);
 if(valid.length>1){
  const line='M'+valid.join(' L');
  svg(s,'path',{d:line+' L284 96 L'+valid[0][0]+' 96 Z',fill:'url(#fade)'});
  svg(s,'path',{d:line,fill:'none',stroke:'#68f3dd','stroke-width':2.6,'stroke-linejoin':'round'})
 }
 series.forEach(({d,n},i)=>{
  const [x,y]=pts[i];
  if(n!==null&&days<8)svg(s,'circle',{cx:x,cy:y,r:3,fill:'#72f5e2'});
  if(days<8||[0,6,12,18,24,29].includes(i))svg(s,'text',{x,y:118,'text-anchor':'middle','font-size':10,fill:'#d0d4ed'}).textContent=days===1?'Hoy':date(d).slice(0,5)
 });
 const marker=svg(s,'line',{stroke:'#fff','stroke-opacity':.6,'stroke-dasharray':'2 3',y2:96});
 const dot=svg(s,'circle',{r:5,fill:'#54edd7',stroke:'#fff','stroke-width':2});
 const select=i=>{
  const {d,n}=series[i], [x,y]=pts[i];
  for(const [el,key,val] of [[marker,'x1',x],[marker,'x2',x],[marker,'y1',y],[dot,'cx',x],[dot,'cy',y],[dot,'opacity',n===null?0:1]])el.setAttribute(key,val);
  label.textContent=date(d).slice(0,5)+'  ·  '+(n===null?'Sin medición':n+' ese día')
 };
 const slider=add(timeline,'input','');slider.type='range';slider.min=0;slider.max=days-1;slider.setAttribute('aria-label','Día del gráfico');slider.hidden=days===1;
 function pick(i){slider.value=i;select(i);slider.setAttribute('aria-valuetext',label.textContent)}
 slider.oninput=()=>pick(+slider.value);
 function point(e){
 const rect=s.getBoundingClientRect(),w=Math.min(rect.width,rect.height*300/124);
 const x=300*(e.clientX-rect.left-(rect.width-w)/2)/w;
 pick(Math.min(days-1,Math.max(0,Math.round((x-16)*(days-1)/268))))
 }
 s.onpointerdown=point;s.onpointermove=e=>{if(e.buttons||e.pointerType==='mouse')point(e)};
 const latest=series.map(x=>x.n>0).lastIndexOf(true);
 pick(latest<0?days-1:latest);
 if(metric!=='alta'&&series.some(x=>x.n===null))add(timeline,'small','Los días sin punto ni barra son anteriores al inicio de la medición.')
}
const tabs=document.querySelectorAll('[data-days]');
 tabs.forEach(t=>t.onclick=()=>{$('period').value=t.dataset.days;draw()});
function draw(){
 tabs.forEach(t=>t.setAttribute('aria-pressed',String(t.dataset.days===$('period').value)));
 if(!data)return;
 const end=day(data.now),start=day(data.now-86400000*(Number($('period').value)-1)),ev=data.events.filter(e=>e.fecha>=start&&e.fecha<=end);
 $('stamp').textContent='Actualizado '+new Date(data.now-10800000).toISOString().slice(11,16)+' · Hora argentina';
 $('range').textContent=start===end?date(end):date(start).slice(0,5)+' al '+date(end).slice(0,5);
 const map=new Map();for(const e of ev){if(!map.has(e.tienda))map.set(e.tienda,[]);map.get(e.tienda).push(e)}
 for(const id of ['cards','models','list'])$(id).replaceChildren();
 for(const [title,n] of [['Tiendas activas',map.size],['Altas totales',data.stores.length],['Pedidos de impresión',sum(ev,'imprimir')],['PNG exportados',sum(ev,'png')]])add(add($('cards'),'article',title),'strong',n);
 const connected=[...map.values()].filter(group=>uses(group)>0).length;
 $('users360').textContent=connected+(connected===1?' tienda':' tiendas')+' de '+data.stores.length;
 $('stats360').textContent=uses(ev)?'Consultas de precio: '+sum(ev,'c360_pvp')+' · Fotos: '+sum(ev,'c360_foto'):'Sin consultas registradas en este período.';
 charts(ev,map);
 const icons=['M3 10v11h18V10M2 10l2-7h16l2 7q-3 4-6 0-4 4-8 0-3 4-6 0M9 21v-6h6v6','M12 3v18M3 12h18','M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z','M3 3h18v18H3zM3 18l6-7 4 4 3-3 5 6M15 8h1'];
 document.querySelectorAll('article').forEach((el,i)=>{const icon=svg(el,'svg',{width:34,height:34,viewBox:'0 0 24 24','aria-hidden':true});svg(icon,'path',{d:icons[i],fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round'})});
 const ranking=Object.keys(names).map(k=>[names[k],sum(ev.filter(e=>e.cartel===k),'elegir')]).sort((a,b)=>b[1]-a[1]);
 bars($('models'),ranking);
 if(!sum(ev,'elegir'))add($('models'),'p','Todavía no hay elecciones en este período.');
 let count=0;
 for(const s of data.stores){
 const acts=map.get(s.tienda)||[],name=s.tienda+' · '+(s.nombre||'Nombre no identificado');
 if(!norm(name).includes(norm($('find').value.trim()))||!['all',acts.length?'yes':'no',uses(acts)?'connector':''].includes($('filter').value))continue;
 count++;const d=add($('list'),'details',''),summary=add(d,'summary',''),box=add(summary,'div','','store');add(box,'b',name);
 add(box,'small',acts.length?'Última actividad: '+date(acts[0].fecha):'Sin actividad registrada en el período');
 if(uses(acts))add(box,'b','360 · '+sum(acts,'c360_pvp')+' de precio · '+sum(acts,'c360_foto')+' de foto','tag');
 add(d,'p','Alta: '+date(s.alta)+' a las '+s.alta.slice(11,16));
 for(const [k,v] of Object.entries(names)){const group=acts.filter(e=>e.cartel===k);if(!group.length)continue;const card=add(d,'section','');add(card,'b',v);bars(card,Object.entries(labels).map(([a,l])=>[l,sum(group,a)]))}
 }
 $('count').textContent=count===1?'1 tienda':count+' tiendas';if(!count)add($('list'),'p','No hay tiendas que coincidan.');
}
function closePanel(){serial++;clearTimeout(timer);secret='';data=null;$('login').reset();$('find').value='';$('filter').value='all';$('dash').hidden=$('exit').hidden=true;$('login').hidden=false;$('enter').disabled=$('refresh').disabled=false;for(const id of ['users360','stats360','timeline','ring','actions','cards','models','list','stamp','count','error'])$(id).replaceChildren()}
async function load(){
 const id=++serial;$('error').textContent='';$('enter').disabled=$('refresh').disabled=true;
 try{const res=await fetch('/panel/data',{method:'POST',headers:{Authorization:'Bearer '+secret},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
 if(id!==serial)return;
 if(!res.ok){closePanel();$('error').textContent=res.status===401?'Clave incorrecta.':'Panel no disponible. Intentá más tarde.';return}
 const result=await res.json();if(id!==serial)return;if(!data)$('metric').value=result.events.length?'all':'alta';data=result;draw();$('login').hidden=true;$('dash').hidden=$('exit').hidden=false;clearTimeout(timer);timer=setTimeout(closePanel,900000)
 }catch{if(id===serial){closePanel();$('error').textContent='No se pudo actualizar. Volvé a ingresar.'}}
 finally{if(id===serial)$('enter').disabled=$('refresh').disabled=false}
}
$('login').onsubmit=e=>{e.preventDefault();secret=$('key').value.trim();$('key').value='';load()};
$('see').onclick=()=>{$('find').value='';$('filter').value='connector';draw();$('count').scrollIntoView({block:'start'})};
$('exit').onclick=closePanel;window.addEventListener('pagehide',closePanel);$('refresh').onclick=load;$('metric').onchange=$('period').onchange=$('filter').onchange=$('find').oninput=draw;
</script></html>`;
