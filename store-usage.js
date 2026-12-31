(() => {
  const types = ['dni','mercadopago','carrefour10','carrefour','destacado','consumo'];
  const actions = ['elegir','imprimir','png','foto','c360_pvp','c360_foto'];
  function storeNumber() {
    try { return window.A4StoreRegistration.readRecord(window.localStorage)?.store; }
    catch { return null; }
  }
  window.A4Usage = { count(action,poster) {
    try {
      const store = storeNumber();
      if (!store || 
          !types.includes(poster) || !actions.includes(action)) return;
      const url = new URL('/uso',window.A4_STORE_REGISTRY_ENDPOINT);
      void fetch(url,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',
        redirect:'error',keepalive:true,headers:{'Content-Type':'application/json'},
        body:JSON.stringify({store,poster,action})}).catch(()=>{});
    } catch {}
  }};
})();
