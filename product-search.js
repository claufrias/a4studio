(function (root) {
  'use strict';

  function normalizeName(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function createCatalog(products) {
    const byEan = new Map();
    const entries = [];
    products.forEach((product) => {
      const ean = String(product.ean);
      if (byEan.has(ean)) return;
      const entry = { ean, descripcion: String(product.descripcion) };
      byEan.set(ean, entry);
      entries.push({ product: entry, name: normalizeName(entry.descripcion) });
    });
    return {
      findByEan(value) {
        return byEan.get(String(value || '').replace(/\D/g, '')) || null;
      },
      search(value, limit = 8) {
        const query = normalizeName(value);
        if (query.length < 2) return [];
        const words = query.split(' ');
        const matches = entries.filter((entry) => words.every((word) => entry.name.includes(word)));
        matches.sort((a, b) => Number(b.name.startsWith(query)) - Number(a.name.startsWith(query)));
        return matches.slice(0, limit).map((entry) => entry.product);
      }
    };
  }

  const catalog = createCatalog(root.A4_PRODUCT_CATALOG || []);
  const closers = new Set();
  let nextId = 0;

  function closeAll(layoutChange = false) {
    closers.forEach((close) => close(layoutChange === true));
  }

  function bindNameInput(input, onSelect) {
    const doc = input.ownerDocument;
    const popup = doc.createElement('div');
    popup.className = 'product-suggestions';
    popup.hidden = true;
    const status = doc.createElement('div');
    status.className = 'product-suggestions-status';
    status.setAttribute('role', 'status');
    const list = doc.createElement('div');
    list.id = `product-suggestions-${++nextId}`;
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', 'Productos del catálogo');
    popup.append(status, list);
    doc.body.appendChild(popup);
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-haspopup', 'listbox');
    input.setAttribute('aria-controls', list.id);
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('autocomplete', 'off');
    let matches = [];
    let activeIndex = -1;

    const panel = input.closest('#panel');
    const inline = () => panel && doc.body.classList.contains('mobile-ui');
    input.setAttribute('autocorrect','off');
    input.spellcheck = false;
    let touch;
    function close(layoutChange = false) {
      // Keyboard animations and panel scrolling must not remove an option mid-tap.
      if (layoutChange === true && inline() && popup.parentNode === input.parentNode) return;
      touch = null;
      popup.hidden = true;
      activeIndex = -1;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }

    function choose(index) {
      const product = matches[index];
      if (!product) return;
      input.value = product.descripcion;
      close();
      onSelect(product);
      if (inline()) {
        input.blur();
        panel.scrollTop = 0;
      } else input.setSelectionRange(input.value.length, input.value.length);
    }

    function refresh() {
      if (doc.activeElement !== input || doc.body.classList.contains('modal-open')) return;
      closeAll();
      if (normalizeName(input.value).length < 2) return;
      matches = catalog.search(input.value);
      list.replaceChildren();
      status.textContent = matches.length
        ? (inline() ? 'Tocá el producto y verificá el código' : `${matches.length} sugerencias · Usá ↑ ↓ y Enter para elegir`)
        : 'Sin coincidencias. Podés escribir un nombre libre.';
      matches.forEach((product, index) => {
        const option = doc.createElement('div');
        option.id = `${list.id}-${index}`;
        option.className = 'product-suggestion';
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', 'false');
        const name = doc.createElement('span');
        name.textContent = product.descripcion;
        const ean = doc.createElement('small');
        ean.textContent = product.ean;
        option.append(name, ean);
        option.addEventListener('click', () => {
          if (!popup.hidden && matches[index] === product) choose(index);
        });
        option.addEventListener('touchstart', event => {
          if (!inline() || event.touches.length !== 1) { touch=null; return; }
          const t=event.touches[0];
          touch={id:t.identifier,x:t.clientX,y:t.clientY,index,top:popup.scrollTop,panelTop:panel.scrollTop};
        }, {passive:true});
        option.addEventListener('touchmove', event => {
          if (!touch) return;
          const t=event.touches[0];
          if (event.touches.length!==1 || Math.hypot(t.clientX-touch.x,t.clientY-touch.y)>10) touch=null;
        }, {passive:true});
        option.addEventListener('touchcancel', () => { touch=null; });
        option.addEventListener('touchend', event => {
          if (!inline()) return;
          const start=touch, t=event.changedTouches[0];
          touch=null;
          if (event.cancelable) event.preventDefault();
          if (!start || !t || start.index!==index || start.id!==t.identifier || popup.hidden
            || matches[index]!==product || event.touches.length || start.top!==popup.scrollTop
            || start.panelTop!==panel.scrollTop || Math.hypot(t.clientX-start.x,t.clientY-start.y)>10) return;
          choose(index);
        }, {passive:false});
        list.appendChild(option);
      });
      if (inline()) {
        input.after(popup);
        popup.removeAttribute('style');
        popup.classList.add('phone-results');
        popup.hidden=false;
        popup.scrollTop=0;
        input.setAttribute('aria-expanded','true');
        requestAnimationFrame(()=>{
          if (popup.hidden || !inline()) return;
          const top=panel.getBoundingClientRect().top+(doc.body.classList.contains('phone-keyboard')?58:112);
          const delta=input.getBoundingClientRect().top-top;
          if (delta>0 || delta<-6) panel.scrollTop+=delta;
        });
        return;
      }
      if (popup.parentNode!==doc.body) doc.body.appendChild(popup);
      popup.classList.remove('phone-results');
      const rect = input.getBoundingClientRect();
      const viewport = root.visualViewport;
      const viewportTop = viewport ? viewport.offsetTop : 0;
      const viewportBottom = viewportTop + (viewport ? viewport.height : root.innerHeight);
      const below = viewportBottom - rect.bottom - 8;
      const above = rect.top - viewportTop - 8;
      const showAbove = below < 180 && above > below;
      const height = Math.max(0, Math.min(280, showAbove ? above : below));
      if (height < 55) return;
      const width = Math.min(Math.max(rect.width, 250), root.innerWidth - 16);
      popup.style.width = `${width}px`;
      popup.style.left = `${Math.max(8, Math.min(rect.left, root.innerWidth - width - 8))}px`;
      popup.style.maxHeight = `${height}px`;
      popup.hidden = false;
      popup.style.top = `${showAbove ? rect.top - popup.offsetHeight - 4 : rect.bottom + 4}px`;
      input.setAttribute('aria-expanded', 'true');
    }

    function onKeyDown(event) {
      if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
      if (popup.hidden) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        close();
      } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && matches.length) {
        event.preventDefault();
        event.stopImmediatePropagation();
        activeIndex = activeIndex < 0
          ? (event.key === 'ArrowDown' ? 0 : matches.length - 1)
          : (activeIndex + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length;
        Array.from(list.children).forEach((option, index) => {
          option.setAttribute('aria-selected', String(index === activeIndex));
        });
        const active = list.children[activeIndex];
        input.setAttribute('aria-activedescendant', active.id);
        active.scrollIntoView({ block: 'nearest' });
      } else if (event.key === 'Enter' && activeIndex >= 0 && !event.shiftKey) {
        event.preventDefault();
        event.stopImmediatePropagation();
        choose(activeIndex);
      } else if (event.key === 'Tab') {
        close();
      }
    }

    function onInput(event) {
      if (!event.isComposing) refresh();
    }

    // Keep textarea focus, including the canvas editor, while choosing a result.
    popup.addEventListener('pointerdown', (event) => event.preventDefault());
    input.addEventListener('input', onInput);
    input.addEventListener('compositionend', refresh);
    input.addEventListener('keydown', onKeyDown, true);
    function onBlur() { if (!touch) close(); }
    input.addEventListener('blur', onBlur);
    closers.add(close);
    return {
      close,
      destroy() {
        close();
        closers.delete(close);
        input.removeEventListener('input', onInput);
        input.removeEventListener('compositionend', refresh);
        input.removeEventListener('keydown', onKeyDown, true);
        input.removeEventListener('blur', onBlur);
        popup.remove();
      }
    };
  }

  if (root.document) {
    root.addEventListener('resize', () => closeAll(true));
    root.document.addEventListener('scroll', (event) => {
      if (!event.target.closest || !event.target.closest('.product-suggestions')) closeAll(true);
    }, true);
    root.document.addEventListener('pointerdown', (event) => {
      if (!event.target.closest('.product-suggestions') && event.target.getAttribute('aria-autocomplete') !== 'list') closeAll();
    });
    if (root.visualViewport) root.visualViewport.addEventListener('resize', () => closeAll(true));
  }

  root.A4ProductSearch = { catalog, createCatalog, bindNameInput, closeAll };
})(globalThis);
