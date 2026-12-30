'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const renderer=require('../featured-poster.js');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
test('formato argentino y centavos exactos',()=>{
 assert.equal(renderer.priceText(12345,50),'$12.345,50');
 assert.equal(renderer.priceText(2990,0),'$2.990');
 assert.equal(renderer.priceText(10,5),'$10,05');
});
test('imagen centrada sin deformar ni recortar',()=>{
 for(const [w,h] of [[400,100],[100,400],[300,300]]){const r=renderer.fitImage(w,h); assert.ok(r.w<=796&&r.h<=475);assert.equal(r.w/r.h,w/h);assert.equal(r.x+r.w/2,450);assert.equal(r.y+r.h/2,542.5);}
 assert.equal(renderer.fitImage(0,0),null);
});
test('el cartel dibuja una sola foto y un único precio, incluso con centavos',()=>{
 const images=[],texts=[];const ctx={save(){},restore(){},fillRect(){},strokeRect(){},beginPath(){},arc(){},fill(){},rect(){},clip(){},drawImage(...args){images.push(args)},fillText(...args){texts.push(args)},measureText(text){return {width:text.length*parseInt(this.font.match(/(\d+)px/)[1])*0.6}}};
 const img={width:800,height:400};renderer.draw(ctx,{title:'OFERTA',product:'Producto de ejemplo',entero:12345,centavos:50,image:img});
 assert.equal(images.length,1);assert.equal(texts.filter(([x])=>x.startsWith('$')).length,1);assert.ok(texts.some(([x])=>x==='$12.345,50'));
});
test('opción integrada con precio normal de Carrefour360, foto y guardado por página',()=>{
 assert.match(html,/data-fondo-option="destacado"/);assert.match(html,/window\.A4FeaturedPoster\.draw\(mainCtx, \{title:tituloObj\.text,product:productoObj\.text,entero:precioNormalObj\.entero,centavos:precioNormalObj\.centavos,offer:precioOfertaObj,details:featuredDetails,validity:vigenciaObj,image:imagenObj\?\.img/);
 assert.match(html,/\['dni', 'mercadopago', 'carrefour10', 'carrefour', 'destacado', 'consumo'\]/);
 assert.match(html,/nextPage\.fondoActual=tipo; nextPage\.fondoPersonalizado=false/);
 assert.match(html,/featuredDetails: window\.A4FeaturedPoster\.normalizeDetails/);assert.match(html,/detailsFields\.hidden = !featuredMode/);
});

test('descuento calculado desde precios exactos y nunca exagerado',()=>{assert.equal(renderer.discountPercent({entero:2720,centavos:0},{entero:1765,centavos:0}),35);assert.equal(renderer.discountPercent({entero:100,centavos:0},{entero:65,centavos:50}),34);assert.equal(renderer.discountPercent({entero:100,centavos:0},{entero:120,centavos:0}),0);});
test('vigencia visible y fecha nunca inventada',()=>{const v=renderer.validityLabel({desde:'2026-12-18',hasta:'2027-01-07'},'OFERTA');assert.match(v,/18 de diciembre de 2026/);assert.match(v,/7 de enero de 2027/);assert.equal(renderer.validityLabel({},'OFERTA'),'OFERTA');});
test('la plantilla distingue precio normal de oferta y no inventa impuestos ni condiciones',()=>{const texts=[];const ctx={save(){},restore(){},fillRect(){},strokeRect(){},beginPath(){},arc(){},fill(){},rect(){},clip(){},drawImage(){},fillText(...args){texts.push(args[0])},measureText(t){return{width:t.length*parseInt(this.font.match(/(\d+)px/)[1])*0.55}}};renderer.draw(ctx,{title:'OFERTA',product:'Producto',entero:2720,centavos:0,offer:{entero:1765,centavos:0},details:{offerSet:true}});assert.ok(texts.includes('35%'));assert.ok(texts.some(t=>t.includes('$2.720')));assert.ok(texts.includes('$1.765'));assert.ok(!texts.some(t=>t.includes('IMPUESTOS')));});
test('IVA por producto: ida y vuelta en centavos sin modificar la oferta',()=>{
 assert.equal(renderer.netText({entero:2720,centavos:0},'21'),'$2.247,93');
 assert.equal(renderer.taxCents(renderer.parseAmount('$ 2.247,93'),'21',true),272000);
 assert.equal(renderer.taxCents(11050,'10.5'),10000);
 assert.equal(renderer.taxCents(100,'0'),100);
 assert.equal(renderer.taxCents(100,''),null);
 assert.equal(renderer.parseAmount('2247.93'),224793);
 assert.equal(renderer.parseAmount('12,3,4'),null);
 assert.equal(renderer.normalizeDetails({taxRate:'21'}).taxRate,'21');
});
test('Mostrar u ocultar el neto conserva el precio y la vigencia sin rótulo',()=>{
 const texts=[],ctx=new Proxy({measureText:t=>({width:t.length*10}),fillText:t=>texts.push(t)},{get:(o,k)=>o[k]||(()=>{})});
 const data={product:'Ejemplo',entero:2720,centavos:0,validity:{desde:'2026-12-30',hasta:'2026-12-31'},details:{taxRate:'21'}};
 for(const visible of [true,false,true]){
   texts.length=0;
   data.details.showTax=visible;
   renderer.draw(ctx,data);
   assert.equal(texts.join(' ').includes('$2.247,93'),visible);
   assert.ok(texts.includes('$2.720'));
   assert.ok(texts[0].includes('30 de diciembre')&&!texts.includes('VIGENCIA'));
 }
});
