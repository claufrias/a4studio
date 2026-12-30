import '../extensions/carrefour360/catalog-images.js';

const origin = 'https://claufrias.github.io';
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
  'Vary': 'Origin'
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const error = (status, code) => new Response(JSON.stringify({code}), {status,headers});
    if (request.headers.get('Origin') !== origin) return error(403,'ORIGIN');
    if (request.method !== 'GET') return error(405,'METHOD');
    const match = /^\/foto\/(\d{4,14})$/.exec(url.pathname);
    if (!match || url.search) return error(400,'INVALID_EAN');
    const cache = globalThis.caches?.default;
    const key = new Request(url.href, {headers:{Origin:origin}});
    try {
      const hit = await cache?.match(key);
      if (hit) return hit;
    } catch { /* Cache is optional. */ }
    try {
      const result = await globalThis.A4CarrefourImages.lookup(match[1]);
      const response = new Response(JSON.stringify(result), {
        headers: {...headers, 'Cache-Control':'public, max-age=900'}
      });
      if (cache && ctx) ctx.waitUntil(cache.put(key,response.clone()).catch(()=>{}));
      return response;
    } catch (e) {
      if(e.code==='IMAGE_NOT_FOUND') return error(404,e.code);
      if(e.code==='IMAGE_TIMEOUT') return error(504,e.code);
      return error(502,'IMAGE_UNAVAILABLE');
    }
  }
};
