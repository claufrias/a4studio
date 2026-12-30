const test=require('node:test');
const assert=require('node:assert/strict');
const {validate}=require('../mobile-editor.js').A4Mobile;
const page=(amount,offerSet=true)=>({fondoActual:'destacado',precioNormalObj:{entero:3000,centavos:0},precioOfertaObj:{entero:amount,centavos:0},featuredDetails:{offerSet}});
test('Precio destacado sin descuento o con oferta válida',()=>{
  assert.equal(validate([page(3000,false),page(2700),page(3000)]),'');
});
test('El control identifica la hoja con errores sin cambiar sus datos',()=>{
  const pages=[page(2700),{...page(3500),vigenciaObj:{desde:'2027-01-03',hasta:'2027-01-01'}}];
  const saved=JSON.stringify(pages);
  assert.match(validate(pages),/^Página 2: .*oferta.*fecha/);
  assert.equal(JSON.stringify(pages),saved);
});
test('Compara centavos y conserva otras plantillas',()=>{
  const p=page(3000);p.precioOfertaObj.centavos=1;
  assert.match(validate([p]),/oferta/);
  assert.equal(validate([{...p,fondoActual:'consumo'}]),'');
});
