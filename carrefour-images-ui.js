(function (root) {
  'use strict';

  function mobileClient(win) {
    let current;
    function cancelPending() { current?.abort(); }
    async function image(ean) {
      if (typeof ean!=='string' || !/^\d{4,14}$/.test(ean)) throw new Error('Revisá el código de barras.');
      cancelPending();
      const controller = new AbortController();
      current = controller;
      const timeout = setTimeout(()=>controller.abort(), 20000);
      try {
        const response = await win.fetch('https://a4studio-fotos.friasclaudio96.workers.dev/foto/'+ean, {
          credentials:'omit', redirect:'error', referrerPolicy:'no-referrer', signal:controller.signal
        });
        if (response.status === 404) throw new Error('NOT_FOUND');
        if (!response.ok || !response.headers.get('content-type')?.startsWith('application/json')) throw new Error();
        return win.A4Carrefour360.validateImage(await response.json(), ean);
      } catch(e) {
        if(e.message==='NOT_FOUND') throw new Error('No hay foto para ese código. Revisalo o tocá Agregar para elegir una de tu galería.');
        throw new Error('No se pudo traer la foto. Volvé a intentar o tocá Agregar para elegir una de tu galería.');
      } finally {
        clearTimeout(timeout);
        if(current===controller) current=null;
      }
    }
    return {image,cancelPending,destroy:cancelPending};
  }

  function automaticClient(win) {
    const phone=mobileClient(win);
    let desktop;
    function cancelPending(){phone.cancelPending();desktop?.cancelPending();}
    return {
      cancelPending,
      image(ean){
        if(win.document.body.matches('.phone-manual, .mobile-ui')) return phone.image(ean);
        desktop ||= win.A4Carrefour360.createClient();
        return desktop.image(ean).then(result=>({...result,viaConnector:true}));
      },
      destroy(){phone.destroy();desktop?.destroy();}
    };
  }

  function start(options) {
    const window = options.targetWindow || root;
    const document = window.document;
    const client = options.client || automaticClient(window);
    const search = document.getElementById('carrefourImageSearch');
    const preview = document.getElementById('carrefourImagePreview');
    const image = document.getElementById('carrefourImagePhoto');
    const caption = document.getElementById('carrefourImageCaption');
    const source = document.getElementById('carrefourImageSource');
    const use = document.getElementById('carrefourImageUse');
    const status = document.getElementById('carrefourImageStatus');
    let generation = 0;
    let candidate = null;
    let applying = false;
    let destroyed = false;

    function clearPreview() {
      candidate = null;
      preview.hidden = true;
      image.removeAttribute('src');
      use.disabled = true;
    }

    function targetAvailable(target) {
      return !target.consumo && /^\d{4,14}$/.test(target.ean) && options.canApply();
    }

    async function find() {
      if (destroyed || applying) return;
      const request = ++generation;
      client.cancelPending();
      clearPreview();
      search.disabled = false;
      const target = options.getTarget();
      if (!targetAvailable(target)) {
        status.textContent = 'Ingresá el código de barras de un cartel normal y terminá de editar para buscar su foto.';
        return;
      }
      search.disabled = true;
      status.textContent = 'Buscando la foto de este producto en Carrefour…';
      try {
        const result = await client.image(target.ean);
        if (destroyed || request !== generation) return;
        if (!options.isCurrentTarget(target) || !options.canApply()) {
          status.textContent = 'El cartel cambió durante la búsqueda. Volvé a buscar la foto del producto actual.';
          return;
        }
        if(result.viaConnector===true) options.onConnectorSuccess?.();
        candidate = { result, target };
        image.src = result.imageDataUrl;
        image.alt = result.descripcion;
        caption.textContent = `${result.descripcion} · Código ${result.ean}`;
        source.href = result.productUrl;
        preview.hidden = false;
        use.disabled = false;
        if (document.body?.classList.contains('mobile-ui')) {
          const reveal = () => {
            if (!destroyed && request === generation && !preview.hidden && document.body.classList.contains('mobile-image-open'))
              use.scrollIntoView({block:'nearest'});
          };
          image.decode?.().then(reveal,()=>{});
          reveal();
        }
        status.textContent = 'Revisá que sea el producto correcto. Tu cartel conserva su imagen hasta que elijas usar esta foto.';
      } catch (error) {
        if (destroyed || request !== generation || error?.code === 'CANCELLED') return;
        status.textContent = error?.message || 'No pudimos buscar la foto. Podés agregar una imagen desde tu dispositivo.';
      } finally {
        if (!destroyed && request === generation) search.disabled = false;
      }
    }

    async function apply() {
      if (destroyed || applying || !candidate) return;
      const selected = candidate;
      if (!options.isCurrentTarget(selected.target) || !options.canApply()) {
        clearPreview();
        status.textContent = 'El cartel o su imagen cambiaron. Volvé a buscar antes de reemplazar la foto.';
        return;
      }
      applying = true;
      search.disabled = true;
      use.disabled = true;
      status.textContent = 'Agregando la foto al cartel…';
      try {
        const applied = await options.applyImage(selected.result.imageDataUrl, selected.target);
        if (destroyed) return;
        clearPreview();
        status.textContent = applied
          ? 'Foto agregada. Podés moverla, recortarla o deshacer el cambio.'
          : 'No se aplicó la foto. Revisá el cartel y volvé a buscar.';
      } catch (_) {
        if (!destroyed) status.textContent = 'No se pudo agregar la foto. Tu imagen anterior se conserva.';
      } finally {
        applying = false;
        if (!destroyed) {
          search.disabled = false;
          use.disabled = !candidate;
        }
      }
    }

    function failedPreview() {
      clearPreview();
      status.textContent = 'No se pudo mostrar la foto. Podés volver a buscar o agregar una imagen desde tu dispositivo.';
    }

    search.addEventListener('click', find);
    use.addEventListener('click', apply);
    image.addEventListener('error', failedPreview);
    return {
      find, apply,
      destroy() {
        destroyed = true;
        generation += 1;
        client.destroy();
        search.removeEventListener('click', find);
        use.removeEventListener('click', apply);
        image.removeEventListener('error', failedPreview);
        clearPreview();
      }
    };
  }

  root.A4CarrefourImagesUi = { start };
})(window);
