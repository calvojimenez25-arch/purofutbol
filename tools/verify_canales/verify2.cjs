const { chromium } = require('playwright');
const BASE = 'http://localhost:8081/purofutbol/';
const RELAY_502 = 'http://127.0.0.1:8091/';
const out = [];
const rec = (id, ok, ev) => { out.push({ id, ok, ev }); console.log(ok ? 'OK  ' : 'FAIL', id, '|', ev); };
(async () => {
  const b = await chromium.launch();
  // T7d: fuerza ruta hls.js (canPlayType vacio) con stream real via relay real
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(() => { HTMLMediaElement.prototype.canPlayType = function (t) { return /mpegurl/i.test(t) ? '' : ''; }; });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('purofutbol.relay', 'http://127.0.0.1:8090/'); localStorage.setItem('purofutbol.canales', JSON.stringify([{ id: 'h-proxy', nombre: 'HLS por relay', url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', tipo: 'hls', proxy: true, grupo: 'Nacional' }])); });
    await p.goto(BASE); await p.waitForSelector('.tabs');
    await p.click('button[data-tab=canales]');
    await p.locator('.card', { has: p.locator('.t', { hasText: 'HLS por relay' }) }).locator('button:has-text("Ver")').click();
    await p.locator('.overlay button').click();
    const ok = await p.waitForFunction(() => { const v = document.querySelector('#p-stage video'); return v && v.readyState >= 2; }, null, { timeout: 40000 }).then(() => true).catch(() => false);
    const hl = await p.evaluate(() => typeof window.Hls);
    rec('T7d', ok && hl === 'function' && errs.length === 0, `hls.js cargado=${hl} readyState>=2=${ok} pageerrors=${errs.length}`);
    await ctx.close();
  }
  // T12: HLS con relay 502 y fallback a demo-hls (ruta nativa de error)
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE); await p.evaluate((r) => { localStorage.clear(); localStorage.setItem('purofutbol.relay', r); localStorage.setItem('purofutbol.canales', JSON.stringify([
      { id: 'h-down', nombre: 'HLS caido', url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', tipo: 'hls', proxy: true, grupo: 'Nacional', fallback: 'demo-hls' }])); }, RELAY_502);
    await p.goto(BASE); await p.waitForSelector('.tabs');
    await p.click('button[data-tab=canales]');
    await p.locator('.card', { has: p.locator('.t', { hasText: 'HLS caido' }) }).locator('button:has-text("Ver")').click();
    await p.locator('.overlay button').click();
    await p.waitForFunction(() => /probando alternativa/.test(document.querySelector('#p-msg').textContent), null, { timeout: 20000 }).catch(() => {});
    const msg1 = await p.locator('#p-msg').innerText();
    await p.locator('.overlay button').click();
    const ok = await p.waitForFunction(() => { const v = document.querySelector('#p-stage video'); return v && v.readyState >= 2 && v.src.includes('test-streams'); }, null, { timeout: 30000 }).then(() => true).catch(() => false);
    rec('T12', ok && errs.length === 0 && /alternativa/.test(msg1), `msg="${msg1.trim()}" readyState>=2 en demo-hls=${ok} pageerrors=${errs.length}`);
    await ctx.close();
  }
  // T13: relay 502 en HLS sin fallback: mensaje claro, sin romper
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE); await p.evaluate((r) => { localStorage.clear(); localStorage.setItem('purofutbol.relay', r); localStorage.setItem('purofutbol.canales', JSON.stringify([
      { id: 'h-solo', nombre: 'HLS sin alternativa', url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', tipo: 'hls', proxy: true, grupo: 'Otros' }])); }, RELAY_502);
    await p.goto(BASE); await p.waitForSelector('.tabs');
    await p.click('button[data-tab=canales]');
    await p.locator('.card', { has: p.locator('.t', { hasText: 'HLS sin alternativa' }) }).locator('button:has-text("Ver")').click();
    await p.locator('.overlay button').click();
    await p.waitForFunction(() => /No se pudo reproducir/.test(document.querySelector('#p-msg').textContent), null, { timeout: 20000 }).catch(() => {});
    const msg = await p.locator('#p-msg').innerText();
    rec('T13', /No se pudo reproducir/.test(msg) && errs.length === 0 && (await p.locator('#p-msg a', { hasText: 'Abrir en Safari' }).count()) === 1, `msg="${msg.trim()}" pageerrors=${errs.length}`);
    await ctx.close();
  }
  await b.close();
  require('fs').writeFileSync(__dirname + '/resultados2.json', JSON.stringify(out, null, 2));
  console.log('fallos', out.filter((r) => !r.ok).length);
})().catch((e) => { console.error('ERROR', e); process.exit(1); });
