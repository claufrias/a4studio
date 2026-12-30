(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.A4FeaturedPoster = api;
})(typeof window === 'undefined' ? globalThis : window, function() {
  'use strict';
  const W=900, H=1200;
  const imageBox={x:70,y:285,w:760,h:550};
  function fitImage(width,height,box=imageBox) {
    if (!(width>0 && height>0)) return null;
    const scale=Math.min(box.w/width,box.h/height);
    const w=width*scale,h=height*scale;
    return {x:box.x+(box.w-w)/2,y:box.y+(box.h-h)/2,w,h};
  }
  function priceText(entero,centavos) {
    const whole=Math.max(0,Math.floor(Number(entero)||0));
    const cents=Math.max(0,Math.min(99,Math.floor(Number(centavos)||0)));
    return '$'+String(whole).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+(cents?','+String(cents).padStart(2,'0'):'');
  }
  function wordsToLines(ctx,text,maxWidth) {
    const words=String(text||'').trim().split(/\s+/).filter(Boolean);
    const lines=[];let line='';
    for(const word of words){
      const next=line?line+' '+word:word;
      if(line&&ctx.measureText(next).width>maxWidth){lines.push(line);line=word;} else line=next;
    }
    if(line)lines.push(line);
    return lines;
  }
  function centeredText(ctx,text,x,y,w,h,maxSize,weight,color){
    let size=maxSize,lines=[];
    for(;size>12;size--){ctx.font=`${weight} ${size}px Arial, sans-serif`;lines=wordsToLines(ctx,text,w);if(lines.length*size*1.09<=h&&lines.every(l=>ctx.measureText(l).width<=w))break;}
    ctx.font=`${weight} ${size}px Arial, sans-serif`;
    ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
    const lineH=size*1.09; const top=y+(h-(lines.length-1)*lineH)/2;
    lines.forEach((line,i)=>ctx.fillText(line,x+w/2,top+i*lineH,w));
  }
  function draw(ctx,{title,product,entero,centavos,image,sourceRect}){
    ctx.save();
    ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#b5380b';ctx.fillRect(0,0,W,138);
    ctx.fillStyle='#ed6b27';ctx.fillRect(0,138,W,10);
    centeredText(ctx,title||'PRECIO DESTACADO',36,10,828,122,64,'800','#fff');
    centeredText(ctx,product,55,160,790,113,52,'700','#202020');
    if(image){
      const sx=sourceRect?.sx||0,sy=sourceRect?.sy||0;
      const sw=sourceRect?.sw||image.naturalWidth||image.width,sh=sourceRect?.sh||image.naturalHeight||image.height;
      const bounds=fitImage(sw,sh);
      if(bounds)ctx.drawImage(image,sx,sy,sw,sh,bounds.x,bounds.y,bounds.w,bounds.h);
    }
    ctx.fillStyle='#b5380b';ctx.fillRect(40,866,820,237);
    ctx.fillStyle='#ed6b27';ctx.fillRect(40,866,820,10);
    const price=priceText(entero,centavos);
    let size=174;ctx.font=`900 ${size}px Arial, sans-serif`;
    while(ctx.measureText(price).width>738&&size>20){size--;ctx.font=`900 ${size}px Arial, sans-serif`;}
    ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(price,450,986,738);
    ctx.restore();
  }
  return {fitImage,priceText,wordsToLines,draw,imageBox};
});
