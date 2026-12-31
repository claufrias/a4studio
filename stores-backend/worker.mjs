import { panel } from './panel.mjs';
const APP_ORIGIN = 'https://claufrias.github.io';

function reply(status, data, origin) {
  const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Vary': 'Origin' });
  if (origin === APP_ORIGIN) headers.set('Access-Control-Allow-Origin', APP_ORIGIN);
  return new Response(JSON.stringify(data), { status, headers });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const path = new URL(request.url).pathname;
    if (path === '/panel' || path === '/panel/data') return panel(request, env, path);
    if (path !== '/registrar' && path !== '/uso') return reply(404, { ok:false }, origin);
    if (origin !== APP_ORIGIN) return reply(403, { ok:false }, origin);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: {
        'Access-Control-Allow-Origin': APP_ORIGIN, 'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600', 'Vary': 'Origin'
      } });
    }
    if (request.method !== 'POST') return reply(405, { ok:false }, origin);
    if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) return reply(415, { ok:false }, origin);
    try {
      if (Number(request.headers.get('Content-Length') || 0) > 256) return reply(413, { ok:false }, origin);
      const reader = request.body?.getReader();
      if (!reader) return reply(400, { ok:false }, origin);
      let length = 0; const chunks = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > 256) { await reader.cancel(); return reply(413, { ok:false }, origin); }
        chunks.push(value);
      }
      const buffer = new Uint8Array(length);
      let offset = 0;
      for (const chunk of chunks) { buffer.set(chunk, offset); offset += chunk.byteLength; }
      let data;
      try { data = JSON.parse(new TextDecoder().decode(buffer)); } catch (_) { return reply(400, { ok:false }, origin); }
      if (path === '/uso') {
        if (!data || Object.keys(data).length !== 3 || typeof data.store !== 'string' ||
            !/^[1-9][0-9]{0,4}$/.test(data.store) ||
            !['dni','mercadopago','carrefour10','carrefour','destacado','consumo'].includes(data.poster) ||
            !['elegir','imprimir','png','foto','c360_pvp','c360_foto'].includes(data.action)) return reply(400,{ok:false},origin);
        await env.DB.prepare(`INSERT INTO store_usage(day_art,store_number,poster,action)
          SELECT date('now','-3 hours'),store_number,?2,?3 FROM stores WHERE store_number=?1
          ON CONFLICT(day_art,store_number,poster,action) DO UPDATE SET total=total+1`)
          .bind(data.store,data.poster,data.action).run();
        return reply(200,{ok:true},origin);
      }
      if (!data || Object.keys(data).length !== 1 || typeof data.store !== 'string' || !/^[1-9][0-9]{0,4}$/.test(data.store)) {
        return reply(400, { ok:false }, origin);
      }
      await env.DB.prepare('INSERT INTO stores (store_number) VALUES (?1) ON CONFLICT(store_number) DO NOTHING').bind(data.store).run();
      return reply(200, { ok:true }, origin);
    } catch (_) { return reply(503, { ok:false }, origin); }
  }
};
