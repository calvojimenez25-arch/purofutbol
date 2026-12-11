// Referencia de copia del Worker desplegado en Cloudflare.
// Para agregar un host: edita el array ALLOW desde el panel de Cloudflare y redeploya.
// Esta copia debe mantenerse igual al código desplegado.

const ALLOW = new Set(['181.78.79.131','209.45.101.130','205.235.6.29','195.178.110.110','15.204.246.24','play-fulltv.com.ar','iptv.bitred.cl','jireh-8-hls-video-us-isp.dps.live','test-streams.mux.dev']);
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const C = {'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-expose-headers':'*'};
export default {
  async fetch(req) {
    const u = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, {headers: C});
    const q = u.search.startsWith('?u=') ? u.search.slice(3) : null;
    if (!q) return new Response('falta u', {status: 400, headers: C});
    let t;
    try { t = new URL(decodeURIComponent(q)); }
    catch { try { t = new URL(q); } catch { return new Response('u invalida', {status: 400, headers: C}); } }
    if (!/^https?:$/.test(t.protocol)) return new Response('protocolo no soportado', {status: 400, headers: C});
    if (!ALLOW.has(t.hostname)) return new Response('host no permitido: ' + t.hostname, {status: 403, headers: C});
    const h = {'user-agent': UA, accept: '*/*', 'accept-language': 'es-CL,es;q=0.9'};
    const r = u.searchParams.get('r');
    if (r) h.referer = r;
    let res;
    try { res = await fetch(t.toString(), {headers: h, redirect: 'follow'}); }
    catch (e) { return new Response('origen caido: ' + e.message, {status: 502, headers: C}); }
    if (!res.ok) return new Response('origen ' + res.status, {status: 502, headers: C});
    const ct = res.headers.get('content-type') || '';
    const lista = /mpegurl/i.test(ct) || /\.m3u8($|\?)/i.test(t.pathname + t.search);
    if (!lista) {
      const hh = new Headers(res.headers);
      for (const [k, v] of Object.entries(C)) hh.set(k, v);
      hh.set('cache-control', 'no-store');
      return new Response(res.body, {status: res.status, headers: hh});
    }
    const base = new URL(t.toString());
    const prox = (abs) => `${u.origin}${u.pathname}?u=${encodeURIComponent(abs)}` + (r ? '&r=' + encodeURIComponent(r) : '');
    const abs = (x) => { try { return new URL(x, base).toString(); } catch { return null; } };
    const texto = await res.text();
    const salida = texto.split('\n').map((l) => {
      const s = l.trim();
      if (!s) return l;
      if (s.startsWith('#')) return l.replace(/URI="([^"]+)"/g, (m, x) => { const a = abs(x); return a ? `URI="${prox(a)}"` : m; });
      const a = abs(s);
      return a ? prox(a) : l;
    }).join('\n');
    return new Response(salida, {status: 200, headers: {...C, 'content-type': 'application/vnd.apple.mpegurl', 'cache-control': 'no-store'}});
  }
};
