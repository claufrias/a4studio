/* Mobile controls share the desktop editor's page state. */
(function(root){
  function validate(pages) {
    const cents = p => Number(p.entero)*100 + Number(p.centavos || 0);
    const errors = [];
    pages.forEach((p,i)=>{
      if(p.fondoActual !== 'destacado') return;
      const problems=[];
      if(p.featuredDetails?.offerSet && cents(p.precioOfertaObj)>cents(p.precioNormalObj))
        problems.push('la oferta supera el precio normal');
      const {desde,hasta}=p.vigenciaObj || {};
      if(desde && hasta && desde>hasta) problems.push('la fecha final es anterior al inicio');
      if(problems.length) errors.push('Página '+(i+1)+': '+problems.join(' y ')+'.');
    });
    return errors.join('\n');
  }
  function mount(api){
    const $=id=>document.getElementById(id), body=document.body;
    const paths=[
      'M10 5 4 11l6 6M4 11h10a6 6 0 0 1 6 6v2',
      'm14 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6v2',
      'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5M9 9h6v6H9z',
      'M4 20l1-5L17 3l4 4L9 19zM14 6l4 4',
      'M3 4h18v16H3zM3 17l5-5 4 4 4-5 5 6M9 8a1 1 0 1 0 0 .1',
      'M8 3h12v14H8zM4 7v14h12',
      'M3 6h7l2 3h9v11H3z',
      'M12 15V3m-5 5 5-5 5 5M6 11H4v10h16V11h-2',
      'M15 6l-6 6 6 6','M9 6l6 6-6 6'
    ];
    const icon=i=>'<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>';
    const button=(label,fn,html=label)=>{
      const b=document.createElement('button');
      b.type='button'; b.innerHTML=html; b.setAttribute('aria-label',label);
      b.addEventListener('click',fn);return b;
    };
    document.querySelectorAll('#mobileTopBar button,#mobileBottomDock .icon').forEach((el,i)=>{
      el.innerHTML=icon(i);
      if(el.title)el.setAttribute('aria-label',el.title);
    });
    const exporter=button('Compartir o descargar imagen',async()=>{
      if(api.cropping()) return alert('Terminá el recorte antes de exportar.');
      const problem=validate([api.page()]).replace('Página 1:', 'Página '+$('pagesCounter').textContent.split(' ')[0]+':');
      if(problem)return alert(problem);
      exporter.disabled=true;
      try{
        const poster=api.page().fondoActual;
        const canvas=api.preview();
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
        if(!blob) throw Error();
        const file=new File([blob],'A4-cartel-'+$('pagesCounter').textContent.split(' ')[0]+'.png',{type:'image/png'});
        if(navigator.share && navigator.canShare?.({files:[file]})){
          try{await navigator.share({files:[file]});root.A4Usage?.count('png',poster);return;}catch(e){if(e.name==='AbortError')return;}
        }
        const a=document.createElement('a');
        a.href=URL.createObjectURL(blob);a.download=file.name;body.append(a);a.click();a.remove();root.A4Usage?.count('png',poster);
        setTimeout(()=>URL.revokeObjectURL(a.href),60000);
      } catch(e){alert('No se pudo guardar la imagen. Probá Proyecto → Imprimir.');}
      finally{exporter.disabled=false;}
    },icon(7));
    exporter.className='mobile-icon-btn mobile-export';
    document.querySelector('.mobile-top-side-right').append(exporter);
    const hint=document.createElement('p');hint.className='manual-note';hint.textContent='Buscá por nombre o código. Para traer precios de Carrefour360 usá la extensión en la compu.';
    $('carrefourCard').before(hint);
    const count=()=>document.querySelector('.mobile-top-subtitle').textContent='Página '+$('pagesCounter').textContent;
    new MutationObserver(count).observe($('pagesCounter'),{childList:true});count();
    ['btnPrevPage','btnNextPage'].forEach((id,i)=>{
      const btn=$(id);const old=btn.innerHTML;
      btn.innerHTML='<span class="phone-only">'+icon(8+i)+'</span>'+old;
    });
    const tabs=document.createElement('div');tabs.className='phone-only phone-tabs';
    const select=i=>{
      $('panel').dataset.section=i;
      if(i===3)$('personalizarCard').open=true;
      Array.from(tabs.children).forEach((el,j)=>el.setAttribute('aria-pressed',i===j));
      $('panel').scrollTop=0;
    };
    ['Producto','Precios','Fechas','Estilo'].forEach((name,i)=>tabs.append(button(name,()=>select(i))));
    $('panel').prepend(tabs);select(0);
    for(const [id,label] of Object.entries({panel:'Editar cartel',imageSearchPanel:'Imagen',pagesPanel:'Páginas',header:'Proyecto',quickToolsPanel:'Texto',titleToolsPanel:'Título'})){
      const bar=document.createElement('div');bar.className='phone-only phone-bar';
      bar.textContent=label;
      bar.append(button('Ver cartel',()=>{api.clear();root.closeMobileTransientPanels();},'Listo'));
      $(id).prepend(bar);
    }
    $('panel').querySelectorAll('input[type=number]').forEach(el=>el.inputMode=el.step==='0.01'?'decimal':'numeric');
    const dock=$('mobileBottomDock');
    dock.addEventListener('click',e=>{if(e.target.closest('[data-mobile-panel="mobile-panel-open"]')&&body.classList.contains('mobile-panel-open'))select(0);});
    $('cropToggleBtn').addEventListener('click',()=>{if(api.cropping())root.closeMobileTransientPanels();});
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape' && body.classList.contains('mobile-sheet-open') && !body.matches('.modal-open')&&!document.querySelector('dialog[open],.product-suggestions:not([hidden])'))root.closeMobileTransientPanels();
    });
    const viewport=window.visualViewport;
    function fit(){
      const active=document.activeElement;
      const sheet=active?.closest('#panel,#imageSearchPanel,#pagesPanel,#header');
      const keyboard=body.matches('.mobile-ui.mobile-sheet-open') && sheet && viewport && viewport.height<innerHeight-90 && viewport.scale===1;
      body.classList.toggle('phone-keyboard',!!keyboard);
      if(!keyboard)return;
      body.style.setProperty('--phone-height',viewport.height+'px');
      body.style.setProperty('--phone-top',viewport.offsetTop+'px');
      requestAnimationFrame(()=>{
        const a=active.getBoundingClientRect(),s=sheet.getBoundingClientRect();
        if(a.top<s.top+64||a.bottom>s.bottom-12)sheet.scrollTop+=a.top-s.top-80;
      });
    }
    viewport?.addEventListener('resize',fit);
    viewport?.addEventListener('scroll',fit);
    document.addEventListener('focusin',fit);
    document.addEventListener('focusout',()=>requestAnimationFrame(fit));
    if(window.ResizeObserver)new ResizeObserver(()=>{if(body.matches('.mobile-ui'))api.redraw();}).observe($('canvas-container'));
  }
  root.A4Mobile={mount,validate};
})(typeof window==='undefined'?module.exports:window);
