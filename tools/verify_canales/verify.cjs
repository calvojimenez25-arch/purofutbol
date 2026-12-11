const { chromium } = require('playwright');
const BASE = 'http://localhost:8081/purofutbol/';
const RELAY_OK = 'http://127.0.0.1:8090/';   // codigo de worker/index.js ejecutado en local
const RELAY_502 = 'http://127.0.0.1:8091/';  // origen caido simulado
const results = [];
const rec = (id, nombre, ok, evidencia) => { results.push({ id, nombre, ok, evidencia }); console.log(ok ? 'OK  ' : 'FAIL', id, nombre, '|', evidencia); };

const FIX_TS = { id: 't-ts', nombre: 'Canal TS prueba', url: 'http://203.0.113.10:8000/play/a0q9', tipo: 'ts', proxy: true, vlc: true, fallback: 'demo-hls', grupo: 'Otros' };
const FIX_HLS_PROXY = { id: 'h-proxy', nombre: 'HLS por relay', url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', tipo: 'hls', proxy: true, grupo: 'Nacional' };

async function nuevo(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  const errores = []; const mixed = [];
  page.on('pageerror', (e) => errores.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errores.push('console: ' + m.text()); if (/mixed content/i.test(m.text())) mixed.push(m.text()); });
  page.on('dialog', (d) => d.accept());
  return { ctx, page, errores, mixed };
}
async function seed(page, { relay, locales }) {
  await page.goto(BASE, { waitUntil: 'load' });
  await page.evaluate(({ relay, locales }) => {
    localStorage.clear();
    if (relay !== undefined) localStorage.setItem('purofutbol.relay', relay);
    if (locales !== undefined) localStorage.setItem('purofutbol.canales', JSON.stringify(locales));
  }, { relay, locales });
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForSelector('.tabs');
  await page.waitForTimeout(400);
}
const irCanales = async (page) => { await page.click('button[data-tab=canales]'); await page.waitForTimeout(150); };
const tarjetaDe = (page, nombre) => page.locator('.card', { has: page.locator('.t', { hasText: nombre }) });

(async () => {
  const browser = await chromium.launch();

  // T1: carga en subpath, sin errores, partidos y tabs
  {
    const { ctx, page, errores, mixed } = await nuevo(browser);
    await seed(page, {});
    const n = await page.locator('.card').count();
    rec('T1a', 'Carga en /purofutbol/ con partidos', n >= 20, `tarjetas=${n}`);
    await page.click('button[data-tab=la-u]'); await page.waitForTimeout(100);
    rec('T1b', 'Tab La U renderiza', (await page.locator('.card').count()) > 0, `tarjetas=${await page.locator('.card').count()}`);
    await irCanales(page);
    const txt = await page.locator('#view').innerText();
    rec('T1c', 'Canales muestra HBO Max y señal de prueba', /HBO Max/.test(txt) && /Señal de prueba/.test(txt), 'texto canales ok');
    rec('T1d', 'Sin errores de consola ni contenido mixto', errores.length === 0 && mixed.length === 0, `errores=${errores.length} mixto=${mixed.length} ${errores.slice(0, 2).join(' | ')}`);
    const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return { scope: r.scope, keys: await caches.keys() }; });
    rec('T1e', 'SW activo con caché v2', sw.keys.some((k) => k.endsWith('-v2')), `scope=${sw.scope} caches=${sw.keys.join(',')}`);
    await ctx.close();
  }

  // T2: sin relay avisa; guardar relay persiste; vacío avisa
  {
    const { ctx, page } = await nuevo(browser);
    await seed(page, { locales: [] });
    await irCanales(page);
    const aviso0 = await page.locator('#view').innerText();
    rec('T2a', 'Sin relay: "Falta configurar el relay"', aviso0.includes('Falta configurar el relay'), 'estado visible');
    await page.fill('input[aria-label="URL del relay"]', RELAY_OK);
    await page.click('button:has-text("Guardar relay")'); await page.waitForTimeout(150);
    const ls = await page.evaluate(() => localStorage.getItem('purofutbol.relay'));
    rec('T2b', 'Guardar relay persiste en purofutbol.relay', ls === RELAY_OK, `ls=${ls}`);
    rec('T2c', 'Mensaje "Relay guardado."', (await page.locator('.aviso').innerText()).includes('Relay guardado.'), 'aviso');
    await page.fill('input[aria-label="URL del relay"]', '');
    await page.click('button:has-text("Guardar relay")'); await page.waitForTimeout(150);
    rec('T2d', 'Relay vacío avisa "Falta configurar el relay."', (await page.locator('.aviso').innerText()).includes('Falta configurar el relay.'), 'aviso');
    await ctx.close();
  }

  // T3: importar (JSON invalido, validos, invalidos, merge por id, exportar, borrar)
  {
    const { ctx, page } = await nuevo(browser);
    await seed(page, { relay: RELAY_OK, locales: [] });
    await irCanales(page);
    await page.fill('textarea', 'no es json');
    await page.click('button:has-text("Importar")'); await page.waitForTimeout(150);
    rec('T3a', 'Importar JSON inválido muestra error', (await page.locator('.aviso').innerText()).includes('no es JSON válido'), 'aviso');
    const lote = [FIX_TS, FIX_HLS_PROXY, { id: 'malo', nombre: 'x', url: 'ftp://nope', tipo: 'hls' }, { nombre: 'sin id', url: 'http://a.b/c', tipo: 'ts' }];
    await page.fill('textarea', JSON.stringify(lote));
    await page.click('button:has-text("Importar")'); await page.waitForTimeout(150);
    const av = await page.locator('.aviso').innerText();
    rec('T3b', 'Importar: 2 entran, 2 fallan', av.includes('Importados: 2. Fallidos: 2'), av);
    rec('T3c', 'Canales importados aparecen en la lista', (await tarjetaDe(page, 'Canal TS prueba').count()) === 1 && (await tarjetaDe(page, 'HLS por relay').count()) === 1, 'tarjetas');
    await page.fill('textarea', JSON.stringify([{ ...FIX_TS, nombre: 'Canal TS editado' }]));
    await page.click('button:has-text("Importar")'); await page.waitForTimeout(150);
    const ids = await page.evaluate(() => JSON.parse(localStorage.getItem('purofutbol.canales')).map((c) => c.id));
    rec('T3d', 'Merge por id: no duplica y pisa', ids.filter((x) => x === 't-ts').length === 1 && (await tarjetaDe(page, 'Canal TS editado').count()) === 1, `ids=${ids.join(',')}`);
    await page.click('button:has-text("Exportar")'); await page.waitForTimeout(150);
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    rec('T3e', 'Exportar copia JSON completo al portapapeles', JSON.parse(clip).length === 2, `items=${JSON.parse(clip).length}`);
    await tarjetaDe(page, 'HLS por relay').locator('button:has-text("Borrar")').click(); await page.waitForTimeout(150);
    rec('T3f', 'Borrar un canal importado', (await tarjetaDe(page, 'HLS por relay').count()) === 0, 'quitado');
    await page.click('button:has-text("Borrar todo")'); await page.waitForTimeout(150);
    const ls = await page.evaluate(() => localStorage.getItem('purofutbol.canales'));
    rec('T3g', 'Borrar todo (con confirmación) limpia purofutbol.canales', ls === null, `ls=${ls}`);
    await ctx.close();
  }

  // T4: proxy construye la URL correcta (captura de la peticion al relay)
  {
    const { ctx, page, errores } = await nuevo(browser);
    await seed(page, { relay: RELAY_502, locales: [FIX_TS] });
    const pedidos = [];
    page.on('request', (r) => { if (r.url().startsWith(RELAY_502)) pedidos.push(r.url()); });
    await irCanales(page);
    await tarjetaDe(page, 'Canal TS prueba').locator('button:has-text("Ver")').click();
    await page.waitForTimeout(200);
    await page.locator('.overlay button').click();
    await page.waitForTimeout(800);
    const esperada = RELAY_502 + '?u=' + encodeURIComponent(FIX_TS.url);
    rec('T4a', 'URL proxificada = relay + ?u= + encodeURIComponent(url)', pedidos.some((u) => u === esperada), `pedido=${pedidos[0] || 'ninguno'}`);
    // T5: relay 502 -> a los 8 s pide VLC y ofrece alternativa, sin romper
    await page.waitForTimeout(8500);
    const msg = await page.locator('#p-msg').innerText();
    const vlcGrande = await page.locator('#p-actions a.grande').count();
    rec('T5a', 'Relay 502: a los 8 s "Esta señal necesita VLC" y VLC grande', msg.includes('Esta señal necesita VLC') && vlcGrande === 1, `msg="${msg.trim()}" vlcGrande=${vlcGrande}`);
    const vlcHref = await page.locator('#p-actions a', { hasText: 'Abrir en VLC' }).getAttribute('href');
    rec('T5b', 'Botón VLC con esquema x-callback y url codificada', vlcHref === 'vlc-x-callback://x-callback-url/stream?url=' + encodeURIComponent(FIX_TS.url), vlcHref);
    const copiarOk = await page.locator('#p-actions button', { hasText: 'Copiar enlace' }).count();
    rec('T5c', 'Botón "Copiar enlace" visible', copiarOk === 1, 'visible');
    await page.click('#p-msg button:has-text("Probar alternativa")');
    await page.waitForTimeout(300);
    await page.locator('.overlay button').click();
    const ready = await page.waitForFunction(() => { const v = document.querySelector('#p-stage video'); return v && v.readyState >= 2; }, null, { timeout: 25000 }).then(() => true).catch(() => false);
    const rs = await page.evaluate(() => { const v = document.querySelector('#p-stage video'); return v ? v.readyState : -1; });
    rec('T5d', 'Fallback a demo-hls sin romper (readyState>=2)', ready, `readyState=${rs}`);
    const over = await page.locator('#p-stage .overlay').count();
    rec('T5e', 'Overlay desaparece tras reproducir', over === 0, `overlays=${over}`);
    rec('T5f', 'Sin errores de página durante el fallback', errores.filter((e) => e.startsWith('pageerror')).length === 0, errores.slice(0, 3).join(' | ') || 'ninguno');
    await ctx.close();
  }

  // T6: sin relay: aviso y enlace directo
  {
    const { ctx, page } = await nuevo(browser);
    await seed(page, { locales: [FIX_TS] });
    await irCanales(page);
    await tarjetaDe(page, 'Canal TS prueba').locator('button:has-text("Ver")').click();
    await page.waitForTimeout(300);
    const msg = await page.locator('#p-msg').innerText();
    rec('T6a', 'Sin relay: avisa "Falta configurar el relay"', msg.includes('Falta configurar el relay'), `msg="${msg.trim()}"`);
    await ctx.close();
  }

  // T7: HLS proxificado por el relay real + hls.js desde CDN (sin HLS nativo en Chromium)
  {
    const { ctx, page, errores, mixed } = await nuevo(browser);
    await seed(page, { relay: RELAY_OK, locales: [FIX_HLS_PROXY] });
    await irCanales(page);
    await tarjetaDe(page, 'HLS por relay').locator('button:has-text("Ver")').click();
    await page.waitForTimeout(200);
    const canHls = await page.evaluate(() => document.createElement('video').canPlayType('application/vnd.apple.mpegurl'));
    await page.locator('.overlay button').click();
    const ok = await page.waitForFunction(() => { const v = document.querySelector('#p-stage video'); return v && v.readyState >= 2; }, null, { timeout: 30000 }).then(() => true).catch(() => false);
    const hlsjs = await page.evaluate(() => typeof window.Hls);
    const rs = await page.evaluate(() => document.querySelector('#p-stage video')?.readyState ?? -1);
    rec('T7a', 'HLS proxificado: readyState>=2 y overlay fuera', ok && (await page.locator('.overlay').count()) === 0, `canPlayType="${canHls}" hls.js=${hlsjs} readyState=${rs}`);
    rec('T7b', 'Cero contenido mixto en HLS proxificado', mixed.length === 0, `mixto=${mixed.length}`);
    rec('T7c', 'Abrir en VLC visible en el reproductor', (await page.locator('#p-actions a', { hasText: 'Abrir en VLC' }).count()) === 1, 'visible');
    await page.click('#p-close');
    await ctx.close();
  }

  // T8: HBO Max externo abre en Safari (enlace)
  {
    const { ctx, page } = await nuevo(browser);
    await seed(page, { locales: [] });
    await irCanales(page);
    const a = page.locator('a', { hasText: 'Abrir en Safari' }).first();
    const href = await a.getAttribute('href'), tg = await a.getAttribute('target');
    rec('T8', 'HBO Max (externo) abre en Safari en pestaña nueva', href === 'https://www.hbomax.com/cl/es/sports/tnt-sports' && tg === '_blank', `href=${href}`);
    await ctx.close();
  }

  // T9: Copiar enlace en el reproductor
  {
    const { ctx, page } = await nuevo(browser);
    await seed(page, { relay: RELAY_OK, locales: [FIX_HLS_PROXY] });
    await irCanales(page);
    await tarjetaDe(page, 'HLS por relay').locator('button:has-text("Ver")').click();
    await page.waitForTimeout(150);
    await page.locator('#p-actions button', { hasText: 'Copiar enlace' }).click();
    await page.waitForTimeout(150);
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    rec('T9', 'Copiar enlace pone la URL original en el portapapeles', clip === FIX_HLS_PROXY.url && (await page.locator('#p-msg').innerText()).includes('copiado'), `clip=${clip}`);
    await ctx.close();
  }

  // T10: partidos y La U no cambian; localStorage vacio no rompe
  {
    const { ctx, page, errores } = await nuevo(browser);
    await page.goto(BASE, { waitUntil: 'load' });
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('purofutbol.canales', '{roto'); localStorage.setItem('purofutbol.relay', ''); });
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(400);
    const n = await page.locator('.card').count();
    await irCanales(page);
    const txt = await page.locator('#view').innerText();
    rec('T10', 'localStorage vacío/corrupto: no rompe partidos ni canales', n >= 20 && txt.includes('HBO Max') && errores.filter((e) => e.startsWith('pageerror')).length === 0, `tarjetas=${n}`);
    await ctx.close();
  }

  await browser.close();
  const fallos = results.filter((r) => !r.ok).length;
  require('fs').writeFileSync(__dirname + '/resultados.json', JSON.stringify(results, null, 2));
  console.log(`\nTotal ${results.length}, fallos ${fallos}`);
})().catch((e) => { console.error('ERROR', e); process.exit(1); });
