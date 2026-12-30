(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.A4StoreRegistration = api;
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const STORAGE_KEY = 'a4studio.store.registration.v1';
  function normalizeStore(value) {
    const text = String(value ?? '').trim();
    if (!/^[0-9]{1,5}$/.test(text)) return null;
    const numeric = Number(text);
    return numeric > 0 ? String(numeric) : null;
  }
  function readRecord(storage) {
    try {
      const record = JSON.parse(storage?.getItem(STORAGE_KEY) || 'null');
      const store = normalizeStore(record?.store);
      return store ? { store, synced: record.synced === true } : null;
    } catch (_) { return null; }
  }
  function saveRecord(storage, record) {
    try { storage?.setItem(STORAGE_KEY, JSON.stringify(record)); return !!storage; }
    catch (_) { return false; }
  }
  async function register(endpoint, store, fetchImpl, timeout = 7000) {
    if (!endpoint || normalizeStore(store) !== store) return false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetchImpl(endpoint, {
        method: 'POST', credentials: 'omit', redirect: 'error',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ store }), signal: controller.signal
      });
      if (!response.ok) return false;
      const result = await response.json();
      return result?.ok === true;
    } catch (_) { return false; }
    finally { clearTimeout(timer); }
  }
  function start({ endpoint, onReady = () => {}, targetWindow = window } = {}) {
    const win = targetWindow;
    const doc = win.document;
    let storage = null;
    try { storage = win.localStorage; } catch (_) {}
    let ready = false;
    function done() { if (!ready) { ready = true; onReady(); } }
    async function sync(record) {
      if (record.synced || !endpoint) return;
      if (await register(endpoint, record.store, win.fetch.bind(win))) {
        // A stale response must not overwrite a value chosen in another tab.
        const current = readRecord(storage);
        if (current?.store === record.store) saveRecord(storage, { ...current, synced: true });
      }
    }
    const record = readRecord(storage);
    if (record) { void sync(record); done(); return; }
    // In a development checkout without a deployed endpoint, do not block the editor.
    if (!endpoint) { done(); return; }
    const dialog = doc.createElement('dialog');
    dialog.className = 'a4-store-registration';
    dialog.setAttribute('aria-labelledby', 'a4StoreTitle');
    dialog.innerHTML = `
      <form class="a4-store-form">
        <h2 id="a4StoreTitle">¿De qué tienda sos?</h2>
        <p>Ingresá el número de tienda desde donde usás A4 Studio. Te lo pedimos una sola vez en este navegador.</p>
        <label for="a4StoreNumber">Número de tienda</label>
        <input id="a4StoreNumber" type="text" inputmode="numeric" autocomplete="off" maxlength="5" required placeholder="Ej.: 6042" autofocus>
        <p class="a4-store-note">Guardamos solo el número de tienda en un registro privado de A4 Studio, sin tu nombre ni datos de tu cuenta.</p>
        <p id="a4StoreError" role="status" aria-live="polite"></p>
        <button type="submit">Guardar y continuar</button>
        <button type="button" class="a4-store-skip">Ahora no</button>
      </form>`;
    const style = doc.createElement('style');
    style.textContent = `
      .a4-store-registration { width:min(92vw, 420px); max-width:none; max-height:90vh; overflow:auto; background:#111b2b; color:#f4f7ff; border:1px solid #35445c; border-radius:18px; padding:24px; box-sizing:border-box; box-shadow:0 24px 80px #0008; font-family:Inter,system-ui,sans-serif; }
      .a4-store-registration::backdrop { background:#061020b8; backdrop-filter:blur(5px); }
      .a4-store-registration h2 { font-size:23px; margin:0 0 10px; line-height:1.2; font-weight:700; }
      .a4-store-registration p { font-size:14px; line-height:1.5; color:#c4cfdf; margin:0 0 18px; }
      .a4-store-registration label { display:block; font-size:13px; font-weight:600; margin-bottom:8px; color:#e8edf6; }
      .a4-store-registration input { display:block; box-sizing:border-box; width:100%; border-radius:10px; background:#091323; border:1px solid #506683; color:#fff; padding:12px; font-size:18px; margin:0 0 13px; }
      .a4-store-registration input:focus-visible,.a4-store-registration button:focus-visible { outline:2px solid #8ac9ff; outline-offset:2px; }
      .a4-store-registration .a4-store-note { font-size:12px; }
      .a4-store-registration #a4StoreError:empty { display:none; }
      .a4-store-registration #a4StoreError { font-size:13px; color:#ffb9b4; }
      .a4-store-registration button { width:100%; padding:11px; border-radius:10px; background:#287cc6; color:#fff; border:0; cursor:pointer; font-size:14px; font-weight:700; }
      .a4-store-registration .a4-store-skip { background:transparent; color:#c4cfdf; margin-top:8px; border:1px solid #35445c; }
      @media print {.a4-store-registration {display:none!important;} }
    `;
    dialog.appendChild(style);
    doc.body.appendChild(dialog);
    const input = dialog.querySelector('input');
    const error = dialog.querySelector('#a4StoreError');
    function close() { if (dialog.open) dialog.close(); dialog.remove(); done(); }
    dialog.addEventListener('keydown', (event) => event.stopPropagation());
    dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
    dialog.querySelector('.a4-store-skip').addEventListener('click', close);
    dialog.querySelector('form').addEventListener('submit', (event) => {
      event.preventDefault();
      const store = normalizeStore(input.value);
      if (!store) { error.textContent = 'Ingresá un número de tienda válido, de hasta cinco dígitos.'; input.focus(); return; }
      const next = { store, synced: false };
      // Keep the editor usable offline; a pending registration retries on the next visit.
      const persisted = saveRecord(storage, next);
      if (!persisted) error.textContent = 'Tu navegador no permite recordar esta elección.';
      void sync(next);
      close();
    });
    dialog.showModal();
    input.focus();
  }
  return { normalizeStore, readRecord, saveRecord, register, start, STORAGE_KEY };
});
