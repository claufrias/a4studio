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
 for(const [w,h] of [[400,100],[100,400],[300,300]]){const r=renderer.fitImage(w,h); assert.ok(r.w<=760&&r.h<=550);assert.equal(r.w/r.h,w/h);assert.equal(r.x+r.w/2,450);assert.equal(r.y+r.h/2,560);}
 assert.equal(renderer.fitImage(0,0),null);
});
test('el cartel dibuja una sola foto y un único precio, incluso con centavos',()=>{
 const images=[],texts=[];const ctx={save(){},restore(){},fillRect(){},drawImage(...args){images.push(args)},fillText(...args){texts.push(args)},measureText(text){return {width:text.length*parseInt(this.font.match(/(\d+)px/)[1])*0.6}}};
 const img={width:800,height:400};renderer.draw(ctx,{title:'OFERTA',product:'Producto de ejemplo',entero:12345,centavos:50,image:img});
 assert.equal(images.length,1);assert.equal(texts.filter(([x])=>x.startsWith('$')).length,1);assert.ok(texts.some(([x])=>x==='$12.345,50'));
});
test('opción integrada con precio normal de Carrefour360, foto y guardado por página',()=>{
 assert.match(html,/data-fondo-option="destacado"/);assert.match(html,/window\.A4FeaturedPoster\.draw\(mainCtx, \{title:tituloObj\.text,product:productoObj\.text,entero:precioNormalObj\.entero,centavos:precioNormalObj\.centavos,image:imagenObj\?\.img/);
 assert.match(html,/\['dni', 'mercadopago', 'carrefour10', 'carrefour', 'destacado', 'consumo'\]/);
 assert.match(html,/nextPage\.fondoActual=tipo; nextPage\.fondoPersonalizado=false/);
 assert.match(html,/offerGroup\.style\.display = featuredMode \? 'none'/);
});
