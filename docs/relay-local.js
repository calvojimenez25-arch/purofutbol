#!/usr/bin/env node
import http from 'node:http';
import { URL } from 'node:url';
import { networkInterfaces } from 'node:os';

const PORT = 3000;
const ALLOW = new Set([
  '181.78.79.131','209.45.101.130','205.235.6.29','195.178.110.110','15.204.246.24',
  'play-fulltv.com.ar','iptv.bitred.cl','jireh-8-hls-video-us-isp.dps.live','test-streams.mux.dev'
]);
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15';
const C = { 'access-control-allow-origin':'*', 'access-control-allow-headers':'*' };

function getLocalIP() {
  for (const name of Object.keys(networkInterfaces())) {
    for (const iface of networkInterfaces()[name]) {
      if (iface.family === 'IPv4' && !iface.internal) return iface.address;
    }
  }
  return 'localhost';
}

const IP = getLocalIP();
http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://localhost:${PORT}`);
  if (req.method === 'OPTIONS') { res.writeHead(200, C); return res.end(); }
  
  const q = u.search.startsWith('?u=') ? u.search.slice(3) : null;
  if (!q) { res.writeHead(400, C); return res.end('falta u'); }
  
  let t;
  try { t = new URL(decodeURIComponent(q)); }
  catch { try { t = new URL(q); } catch { res.writeHead(400, C); return res.end('u invalida'); } }
  
  if (!/^https?:$/.test(t.protocol)) { res.writeHead(400, C); return res.end('protocolo no soportado'); }
  if (!ALLOW.has(t.hostname)) { res.writeHead(403, C); return res.end(`host no permitido: ${t.hostname}`); }
  
  try {
    const r = await fetch(t.toString(), {
      headers: { 'user-agent': UA, 'accept': '*/*', 'accept-language': 'es-CL,es;q=0.9' }
    });
    
    if (!r.ok) { res.writeHead(502, C); return res.end(`origen ${r.status}`); }
    
    const ct = r.headers.get('content-type') || '';
    const isHls = /mpegurl/i.test(ct) || /\.m3u8($|\?)/i.test(t.pathname + t.search);
    
    if (!isHls) {
      const hh = new Headers(r.headers);
      for (const [k, v] of Object.entries(C)) hh.set(k, v);
      hh.set('cache-control', 'no-store');
      res.writeHead(r.status, Object.fromEntries(hh));
      return res.end(await r.arrayBuffer());
    }
    
    const texto = await r.text();
    const base = new URL(t.toString());
    const prox = (abs) => `http://${IP}:${PORT}?u=${encodeURIComponent(abs)}`;
    const abs = (x) => { try { return new URL(x, base).toString(); } catch { return null; } };
    
    const salida = texto.split('\n').map(l => {
      const s = l.trim();
      if (!s) return l;
      if (s.startsWith('#')) return l.replace(/URI="([^"]+)"/g, (m, x) => { const a = abs(x); return a ? `URI="${prox(a)}"` : m; });
      const a = abs(s);
      return a ? prox(a) : l;
    }).join('\n');
    
    res.writeHead(200, {...C, 'content-type': 'application/vnd.apple.mpegurl', 'cache-control': 'no-store'});
    res.end(salida);
  } catch (e) {
    res.writeHead(502, C);
    res.end(`origen caido: ${e.message}`);
  }
}).listen(PORT, '0.0.0.0', () => {
  console.log(`\n✓ Relay escuchando en http://${IP}:${PORT}`);
  console.log(`\nEn el iPhone:`);
  console.log(`  Canales > Ajustes > Relay`);
  console.log(`  Pega: http://${IP}:${PORT}`);
  console.log(`  Guardar relay\n`);
});
