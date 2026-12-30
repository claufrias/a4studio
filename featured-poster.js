(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.A4FeaturedPoster=api;})(typeof window==='undefined'?globalThis:window,function(){
'use strict';
const W=900,H=1200,RED='#d64040',INK='#222222';
const imageBox={x:52,y:305,w:796,h:475};
function fitImage(w,h,box=imageBox){if(!(w>0&&h>0))return null;const scale=Math.min(box.w/w,box.h/h);const width=w*scale,height=h*scale;return{x:box.x+(box.w-width)/2,y:box.y+(box.h-height)/2,w:width,h:height};}
function moneyCents(whole,cents){return Math.max(0,Math.floor(Number(whole)||0))*100+Math.max(0,Math.min(99,Math.floor(Number(cents)||0)));}
function priceText(whole,cents){const total=moneyCents(whole,cents),decimal=total%100;return '$'+String(Math.floor(total/100)).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+(decimal?','+String(decimal).padStart(2,'0'):'');}
function discountPercent(normal,offer){const n=moneyCents(normal?.entero,normal?.centavos),o=moneyCents(offer?.entero,offer?.centavos);return n>0&&o>0&&o<n?Math.floor((n-o)*100/n):0;}
function rate(value){return ['0','10.5','21','27'].includes(String(value))?String(value):'';}
function taxCents(amount,percent,add=false){
 const r=rate(percent);
 if(!r || !Number.isSafeInteger(amount) || amount<0 || amount>99999999999)return null;
 const factor=1000+Number(r)*10;
 return Math.round(add ? amount*factor/1000 : amount*1000/factor);
}
function parseAmount(value){
 const raw=String(value).trim().replace(/^\$\s*/,'');
 if(!/^(?:\d{1,9}|\d{1,3}(?:\.\d{3}){1,2})(?:,\d{1,2})?$/.test(raw) && !/^\d{1,9}\.\d{1,2}$/.test(raw))return null;
 const n=raw.includes(',') || /\.\d{3}$/.test(raw)?raw.replace(/\./g,'').replace(',','.'):raw;
 return Math.round(Number(n)*100);
}
function netText(normal,r){
 const n=taxCents(moneyCents(normal.entero,normal.centavos),r);
 return n===null?'':priceText(Math.floor(n/100),n%100);
}
function normalizeDetails(value){return{taxRate:rate(value?.taxRate),offerSet:value?.offerSet===true,taxPrice:String(value?.taxPrice??'').trim().slice(0,24),unitPrice:String(value?.unitPrice??'').trim().slice(0,100),terms:String(value?.terms??'').trim().slice(0,400)};}
function dateLabel(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(String(value||'')))return '';const d=new Date(value+'T12:00:00Z');if(Number.isNaN(d.getTime())||d.toISOString().slice(0,10)!==value)return '';return new Intl.DateTimeFormat('es-AR',{day:'numeric',month:'long',year:'numeric',weekday:'long',timeZone:'UTC'}).format(d).replace(',', '');}
function validityLabel(v,title){const from=dateLabel(v?.desde),to=dateLabel(v?.hasta);return from&&to?`Del ${from} al ${to}`:from?`Desde el ${from}`:to?`Hasta el ${to}`:String(title||'PRECIO DESTACADO');}
function wordsToLines(ctx,text,maxWidth){const lines=[];let line='';for(const word of String(text||'').trim().split(/\s+/).filter(Boolean)){const next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>maxWidth){lines.push(line);line=word;}else line=next;}if(line)lines.push(line);return lines;}
function fitText(ctx,text,w,h,maxSize,weight,minSize=10){let lines=[],size=maxSize;for(;size>=minSize;size--){ctx.font=`${weight} ${size}px Arial, sans-serif`;lines=wordsToLines(ctx,text,w);if(lines.length*size*1.14<=h&&lines.every(l=>ctx.measureText(l).width<=w))break;}size=Math.max(size,minSize);return{size,lines};}
function drawText(ctx,text,x,y,w,h,maxSize,weight,color,align='left',vertical='middle'){
 const {size,lines}=fitText(ctx,text,w,h,maxSize,weight);ctx.font=`${weight} ${size}px Arial,sans-serif`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';const lh=size*1.14;const top=vertical==='top'?y+lh/2:y+(h-(lines.length-1)*lh)/2;const tx=align==='center'?x+w/2:x;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();lines.forEach((l,i)=>ctx.fillText(l,tx,top+i*lh,w));ctx.restore();}
function draw(ctx,{title,product,entero,centavos,offer,details,validity,image,sourceRect}){
 const d=normalizeDetails(details),normal={entero,centavos},shown=d.offerSet?offer||normal:normal;
 if(d.taxRate)d.taxPrice=netText(normal,d.taxRate);
 const percent=discountPercent(normal,shown),normalCents=moneyCents(entero,centavos),shownCents=moneyCents(shown.entero,shown.centavos);
 ctx.save();ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
 ctx.fillStyle=INK;ctx.fillRect(32,27,836,82);const period=validityLabel(validity,title);
 if(validity?.desde||validity?.hasta){
   ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='700 17px Arial,sans-serif';ctx.fillText('VIGENCIA',450,48);
   ctx.font='600 24px Arial,sans-serif';ctx.fillText(period,450,80,796);
 }else drawText(ctx,period,47,34,806,68,33,'700','#fff','center');
 if(percent>0){ctx.fillStyle=RED;ctx.beginPath();ctx.arc(194,214,92,0,Math.PI*2);ctx.fill();drawText(ctx,`${percent}%`,111,148,166,86,78,'900','#fff','center');ctx.fillStyle='#fff';ctx.fillRect(123,239,142,27);drawText(ctx,'DESCUENTO',129,241,130,23,19,'800',RED,'center');}
 if(image){const sx=sourceRect?.sx||0,sy=sourceRect?.sy||0,sw=sourceRect?.sw||image.naturalWidth||image.width,sh=sourceRect?.sh||image.naturalHeight||image.height;const r=fitImage(sw,sh,percent?imageBox:{x:52,y:155,w:796,h:625});if(r)ctx.drawImage(image,sx,sy,sw,sh,r.x,r.y,r.w,r.h);}
 drawText(ctx,product,43,817,362,d.unitPrice?152:218,39,'700',INK,'left','top');
 if(d.unitPrice)drawText(ctx,d.unitPrice,43,976,362,65,25,'500',INK,'left','top');
 const x=423,w=435;let priceY=809;
 if((d.offerSet&&normalCents>shownCents&&shownCents>0)||d.taxPrice){
  ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.strokeRect(x,priceY,w,102);
  const normalText=d.offerSet&&normalCents>shownCents&&shownCents>0?`PRECIO NORMAL: ${priceText(entero,centavos)}`:'';
  const taxText=d.taxPrice?`PRECIO SIN IMPUESTOS NACIONALES: ${d.taxPrice.startsWith('$')?d.taxPrice:'$'+d.taxPrice}`:'';
  if(normalText&&taxText){drawText(ctx,normalText,x+8,priceY+6,w-16,40,27,'700',INK,'center');drawText(ctx,taxText,x+8,priceY+47,w-16,49,22,'600',INK,'center');}
  else drawText(ctx,normalText||taxText,x+9,priceY+6,w-18,90,28,'700',INK,'center');
  priceY+=108;
 }
 ctx.fillStyle=RED;ctx.fillRect(x,priceY,w,1055-priceY);
 drawText(ctx,priceText(shown.entero,shown.centavos),x+14,priceY+5,w-28,1045-priceY,125,'900','#fff','center');
 if(d.terms)drawText(ctx,d.terms,42,1072,815,72,17,'400',INK,'left','top');
 ctx.restore();
}
return{taxCents,parseAmount,netText,fitImage,priceText,discountPercent,normalizeDetails,validityLabel,wordsToLines,draw,imageBox,moneyCents};
});
