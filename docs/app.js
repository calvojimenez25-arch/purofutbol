(() => {
  'use strict';
  const view = document.getElementById('view'), sub = document.getElementById('sub');
  const KEY_CANALES = 'purofutbol.canales', KEY_RELAY = 'purofutbol.relay';
  const HLS_CDN = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.13/dist/hls.min.js';
  const GRUPOS = ['TNT Sports', 'Nacional', 'Otros'];
  const TIPOS = ['hls', 'ts', 'iframe'];
  const TZ = 'America/Santiago';
  const state = {
    tab: 'partidos', partidos: null, canales: null,
    locales: leerLocales(), relay: leerRelay(),
    aviso: null, importBorrador: ''
  };

  // Relay HTTPS permanente (Vercel) - funciona siempre, sin Mixed Content.
  const DEFAULT_RELAY = 'https://purofutbol-relay-jsoluciones.vercel.app/api/relay';

  // Auto-detectar relay: red local primero (si existe), sino usar HTTPS permanente.
  function autodetectRelay() {
    if (state.relay) return;
    const urls = ['http://localhost:3000', 'http://127.0.0.1:3000'];
    for (const url of urls) {
      try {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url + '/', false); // síncrono, sin .timeout (no permitido)
        xhr.send();
        if (xhr.status === 200) { state.relay = url; localStorage.setItem(KEY_RELAY, url); return; }
      } catch {}
    }
    // Sin relay local: usar relay HTTPS permanente (sin Mixed Content).
    state.relay = DEFAULT_RELAY;
    localStorage.setItem(KEY_RELAY, DEFAULT_RELAY);
  }
  autodetectRelay();

  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    }
    n.append(...kids.filter((x) => x != null)); return n;
  };
  const dayLabel = (iso) => new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'));
  const todayCl = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
  const get = async (p) => { const r = await fetch(p, { cache: 'no-cache' }); if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); };

  /* Persistencia local: canales importados o agregados, y URL del relay. */
  function leerLocales() {
    try { const v = JSON.parse(localStorage.getItem(KEY_CANALES) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
  }
  function guardarLocales() { localStorage.setItem(KEY_CANALES, JSON.stringify(state.locales)); }
  function leerRelay() {
    try { return (localStorage.getItem(KEY_RELAY) || '').trim(); } catch { return ''; }
  }
  /* Mezcla el JSON del repo con los locales; un local con el mismo id pisa al del JSON. */
  function todosCanales() {
    const ids = new Set(state.locales.map((c) => c.id));
    return (state.canales || []).filter((c) => !ids.has(c.id)).concat(state.locales);
  }

  async function load() {
    view.replaceChildren(...[1, 2, 3, 4].map(() => el('div', { class: 'sk' })));
    try {
      [state.partidos, state.canales] = await Promise.all([get('data/partidos.json'), get('data/canales.json')]);
      render();
    } catch (e) {
      view.replaceChildren(el('div', { class: 'err' }, el('p', {}, 'No pudimos cargar los datos.'),
        el('button', { class: 'btn', type: 'button', onclick: load }, 'Reintentar')));
    }
  }

  const matchCard = (p) => el('div', { class: 'card' + (p.la_u ? ' u' : '') },
    el('div', { class: 't' }, `${p.local} vs ${p.visita}`),
    el('div', { class: 'm' }, [p.hora ? p.hora + ' h' : 'Hora por confirmar', p.ronda, p.estadio].filter(Boolean).join(' · ')),
    p.canal ? el('div', { class: 'm' }, 'Dónde ver: ' + p.canal) : null,
    p.referencia ? el('div', { class: 'row' }, el('a', { class: 'btn alt', href: p.referencia, target: '_blank', rel: 'noopener' }, 'Más información')) : null);

  function renderMatches(list, onlyUpcoming) {
    const t = todayCl(); let items = list, note = null;
    if (onlyUpcoming) {
      items = list.filter((p) => p.fecha >= t);
      if (!items.length) { items = list.slice(-20); note = 'No hay partidos próximos en el calendario. Se muestran los últimos.'; }
    }
    if (!items.length) return [el('p', {}, 'No hay partidos para mostrar.')];
    const out = note ? [el('p', { class: 'm' }, note)] : []; let cur = '';
    for (const p of items.slice(0, 60)) {
      if (p.fecha !== cur) { cur = p.fecha; out.push(el('h2', {}, dayLabel(cur))); }
      out.push(matchCard(p));
    }
    return out;
  }

  /* ---------- Canales ---------- */
  function mostrar(texto, ok) { state.aviso = { texto, ok }; render(); }

  function bannerAviso() {
    if (!state.aviso) return null;
    return el('p', { class: 'aviso ' + (state.aviso.ok ? 'ok' : 'bad'), role: 'status' }, state.aviso.texto);
  }

  function seccionAjustes() {
    const input = el('input', { type: 'url', placeholder: 'https://tu-worker.workers.dev/', value: state.relay, 'aria-label': 'URL del relay', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', inputmode: 'url' });
    const estado = el('p', { class: 'm' }, state.relay ? 'Relay configurado.' : 'Falta configurar el relay');
    const guardar = el('button', { class: 'btn', type: 'button', onclick: () => {
      const v = input.value.trim();
      if (!v) {
        try { localStorage.removeItem(KEY_RELAY); } catch {}
        state.relay = ''; mostrar('Falta configurar el relay.', false); return;
      }
      try { const u = new URL(v); if (!/^https?:$/.test(u.protocol)) throw new Error('protocolo'); }
      catch { mostrar('La URL del relay no es válida.', false); return; }
      try { localStorage.setItem(KEY_RELAY, v); } catch { mostrar('No se pudo guardar el relay (almacenamiento bloqueado).', false); return; }
      state.relay = v; mostrar('Relay guardado.', true);
    } }, 'Guardar relay');
    return el('section', { class: 'card' }, el('div', { class: 't' }, 'Ajustes'),
      el('label', { class: 'm' }, 'Relay (URL de tu worker)'), input,
      el('div', { class: 'row' }, guardar), estado);
  }

  function seccionAgregar() {
    const nombre = el('input', { type: 'text', placeholder: 'Nombre', maxlength: '60', 'aria-label': 'Nombre de la señal' });
    const url = el('input', { type: 'url', placeholder: 'http://IP:puerto/ruta/index.m3u8', 'aria-label': 'URL de la señal', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' });
    const usarRelay = el('input', { type: 'checkbox', id: 'add-proxy' });
    return el('section', { class: 'card' }, el('div', { class: 't' }, 'Agregar señal'),
      nombre, url,
      el('label', { class: 'm', for: 'add-proxy' }, usarRelay, ' Usar relay (necesario para http://)'),
      el('div', { class: 'row' }, el('button', { class: 'btn', type: 'button', onclick: () => {
        const n = nombre.value.trim(), u = url.value.trim();
        let parsed = null;
        try { parsed = new URL(u); } catch { parsed = null; }
        if (!n || !parsed || !/^https?:$/.test(parsed.protocol)) { mostrar('Escribe un nombre y una URL http(s) válida.', false); return; }
        const c = normalizar({ id: 'user-' + Date.now(), nombre: n, url: u, tipo: /\.m3u8($|\?)/i.test(u) ? 'hls' : 'ts', proxy: usarRelay.checked, vlc: true });
        state.locales = state.locales.concat(c);
        try { guardarLocales(); } catch { mostrar('No se pudo guardar (almacenamiento lleno o bloqueado).', false); return; }
        mostrar('Señal agregada: ' + n + '.', true);
      } }, 'Guardar señal')));
  }

  /* Validación y normalización de canales importados. */
  function validar(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return 'no es un objeto';
    if (typeof c.id !== 'string' || !c.id.trim()) return 'falta id';
    if (typeof c.nombre !== 'string' || !c.nombre.trim()) return 'falta nombre';
    if (typeof c.url !== 'string') return 'falta url';
    let u; try { u = new URL(c.url); } catch { return 'url inválida'; }
    if (!/^https?:$/.test(u.protocol)) return 'protocolo no soportado';
    if (c.externo !== undefined && typeof c.externo !== 'boolean') return 'externo debe ser booleano';
    if (c.proxy !== undefined && typeof c.proxy !== 'boolean') return 'proxy debe ser booleano';
    if (c.vlc !== undefined && typeof c.vlc !== 'boolean') return 'vlc debe ser booleano';
    if (c.grupo !== undefined && typeof c.grupo !== 'string') return 'grupo inválido';
    if (c.fallback !== undefined && c.fallback !== null && typeof c.fallback !== 'string') return 'fallback inválido';
    if (!c.externo && !TIPOS.includes(c.tipo)) return 'tipo debe ser hls, ts o iframe';
    return null;
  }
  function normalizar(c) {
    return {
      id: c.id.trim(), nombre: c.nombre.trim(),
      grupo: GRUPOS.includes(c.grupo) ? c.grupo : 'Otros',
      url: c.url.trim(), tipo: c.externo ? 'iframe' : c.tipo,
      externo: !!c.externo, proxy: !!c.proxy, vlc: !!c.vlc,
      fallback: c.fallback || null, local: true
    };
  }

  function importar(texto) {
    let datos;
    try { datos = JSON.parse(texto); } catch { return { error: 'El texto no es JSON válido.' }; }
    if (!Array.isArray(datos)) return { error: 'El JSON debe ser una lista de canales.' };
    const mapa = new Map(state.locales.map((c) => [c.id, c]));
    let ok = 0; const fallos = [];
    datos.forEach((c, i) => {
      const err = validar(c);
      if (err) { fallos.push(`#${i + 1}: ${err}`); return; }
      const n = normalizar(c); mapa.set(n.id, n); ok++;
    });
    const anterior = state.locales;
    state.locales = [...mapa.values()];
    try { guardarLocales(); } catch { state.locales = anterior; return { error: 'No se pudo guardar (almacenamiento lleno o bloqueado).' }; }
    return { ok, fail: fallos.length, detalle: fallos.slice(0, 5) };
  }

  function seccionImportar() {
    const ta = el('textarea', { rows: '6', placeholder: 'Pega aquí un JSON de canales', 'aria-label': 'JSON de canales', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' });
    ta.value = state.importBorrador;
    ta.addEventListener('input', () => { state.importBorrador = ta.value; });
    return el('section', { class: 'card' }, el('div', { class: 't' }, 'Importar / Exportar'),
      el('p', { class: 'm' }, `Canales importados: ${state.locales.length}`),
      ta,
      el('div', { class: 'row' },
        el('button', { class: 'btn', type: 'button', onclick: () => {
          const r = importar(ta.value);
          if (r.error) { mostrar(r.error, false); return; }
          state.importBorrador = '';
          let txt = `Importados: ${r.ok}. Fallidos: ${r.fail}.`;
          if (r.detalle && r.detalle.length) txt += ' ' + r.detalle.join(' · ');
          mostrar(txt, r.fail === 0);
        } }, 'Importar'),
        el('button', { class: 'btn alt', type: 'button', onclick: exportar }, 'Exportar'),
        el('button', { class: 'btn alt', type: 'button', onclick: borrarTodo }, 'Borrar todo')));
  }

  async function exportar() {
    if (!state.locales.length) { mostrar('No hay canales importados para exportar.', false); return; }
    const txt = JSON.stringify(state.locales, null, 2);
    try { await navigator.clipboard.writeText(txt); mostrar(`Copiado: ${state.locales.length} canales.`, true); }
    catch { mostrar('No se pudo copiar automáticamente.', false); }
  }

  function borrarTodo() {
    if (!confirm('¿Borrar todos los canales importados? Esta acción no se puede deshacer.')) return;
    state.locales = [];
    try { localStorage.removeItem(KEY_CANALES); } catch {}
    mostrar('Canales importados borrados.', true);
  }

  function borrar(id) {
    state.locales = state.locales.filter((c) => c.id !== id);
    try { guardarLocales(); } catch {}
    mostrar('Canal borrado.', true);
  }

  function tarjeta(c) {
    const kids = [c.externo
      ? el('a', { class: 'btn', href: c.url, target: '_blank', rel: 'noopener' }, 'Abrir en Safari')
      : el('button', { class: 'btn', type: 'button', onclick: () => openPlayer(c) }, 'Ver')];
    if (c.local) kids.push(el('button', { class: 'btn alt', type: 'button', onclick: () => borrar(c.id) }, 'Borrar'));
    return el('div', { class: 'card' }, el('div', { class: 't' }, c.nombre), el('div', { class: 'row' }, ...kids));
  }

  function renderCanales() {
    const out = [bannerAviso(), seccionAjustes(), seccionAgregar(), seccionImportar()].filter(Boolean);
    const lista = todosCanales();
    for (const g of GRUPOS) {
      const items = lista.filter((c) => (GRUPOS.includes(c.grupo) ? c.grupo : 'Otros') === g);
      if (!items.length) continue;
      out.push(el('h2', {}, g));
      for (const c of items) out.push(tarjeta(c));
    }
    return out;
  }

  function render() {
    document.querySelectorAll('.tabs button').forEach((b) => (b.dataset.tab === state.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    sub.textContent = state.tab === 'partidos' ? 'Liga de Primera 2026' : state.tab === 'la-u' ? 'Universidad de Chile' : 'Señales';
    const body = state.tab === 'partidos' ? renderMatches(state.partidos, true)
      : state.tab === 'la-u' ? renderMatches(state.partidos.filter((p) => p.la_u), false) : renderCanales();
    view.replaceChildren(...body);
  }
  document.querySelector('.tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]'); if (!b || !state.partidos) return;
    state.tab = b.dataset.tab; state.aviso = null; render(); scrollTo(0, 0);
  });

  /* ---------- Reproductor ---------- */
  const player = document.getElementById('player'), stage = document.getElementById('p-stage'), msg = document.getElementById('p-msg');
  const acciones = document.getElementById('p-actions'), pTitle = document.getElementById('p-title');
  let timers = [];
  const limpiar = () => { timers.forEach(clearTimeout); timers = []; };
  const programar = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

  /* URL final: con proxy y relay configurado va por el relay; si no, tal cual. */
  function srcDe(ch) {
    if (!ch.proxy || !state.relay) return ch.url;
    // transcode: señales sin keyframe IDR. El relay las recodifica segmento a
    // segmento; sin esto el navegador las rechaza enteras (pantalla negra).
    return state.relay + '?u=' + encodeURIComponent(ch.url) + (ch.transcode ? '&tc=1' : '');
  }

  function renderAcciones(ch, grande) {
    acciones.replaceChildren(
      el('a', { class: 'btn' + (grande ? ' grande' : ''), href: 'vlc-x-callback://x-callback-url/stream?url=' + encodeURIComponent(ch.url) }, 'Abrir en VLC'),
      el('button', { class: 'btn alt', type: 'button', onclick: () => copiar(ch.url) }, 'Copiar enlace'));
  }
  async function copiar(t) {
    try { await navigator.clipboard.writeText(t); msg.textContent = 'Enlace copiado.'; }
    catch { msg.textContent = 'No se pudo copiar. Enlace: ' + t; }
  }
  const enlaceSafari = (url) => el('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener' }, 'Abrir en Safari');

  /* hls.js solo si el navegador no reproduce HLS nativo; se carga desde CDN, sin empaquetar. */
  function cargarHls() {
    if (window.Hls) return Promise.resolve(window.Hls);
    if (!cargarHls.p) {
      cargarHls.p = new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = HLS_CDN; s.async = true;
        s.onload = () => (window.Hls ? res(window.Hls) : rej(new Error('hls.js no expuesto')));
        s.onerror = () => { cargarHls.p = null; rej(new Error('no se pudo cargar hls.js')); };
        document.head.append(s);
      });
    }
    return cargarHls.p;
  }

  function openPlayer(c) {
    try {
      limpiar();
      pTitle.textContent = c.nombre; msg.textContent = ''; stage.replaceChildren();
      player.hidden = false;
      reproducir(c, c.fallback, new Set([c.id]));
    } catch (e) {
      console.error('reproductor', e);
      limpiar(); stage.replaceChildren(); acciones.replaceChildren();
      msg.textContent = 'No se pudo abrir la señal. ';
      if (c && c.url) msg.append(enlaceSafari(c.url));
      player.hidden = false;
    }
  }

  function reproducir(ch, fb, vis) {
    limpiar(); stage.replaceChildren(); msg.textContent = '';
    if (ch.externo) {
      acciones.replaceChildren();
      msg.append(enlaceSafari(ch.url));
      return;
    }
    renderAcciones(ch, false);
    if (ch.navegador === false) return incompatible(ch, fb, vis);
    if (ch.proxy && !state.relay) msg.textContent = 'Falta configurar el relay. Usando enlace directo.';
    const src = srcDe(ch);
    if (ch.tipo === 'hls') return reproducirHls(ch, fb, src, vis);
    if (ch.tipo === 'ts') return reproducirTs(ch, fb, src, vis);
    return reproducirIframe(ch);
  }

  function reproducirHls(ch, fb, src, vis) {
    const v = el('video', { controls: '', playsinline: '', 'webkit-playsinline': '', preload: 'none' });
    const fallar = () => fallo(ch, fb, vis);
    v.addEventListener('error', fallar);
    const iniciar = () => {
      // canPlayType puede devolver 'maybe' (string truthy pero NO garantiza
      // reproducción real, ej. en Chromium). Solo usar <video> nativo con
      // 'probably' (Safari real); todo lo demás va por hls.js.
      if (v.canPlayType('application/vnd.apple.mpegurl') === 'probably') {
        v.src = src; v.play().catch(() => {});
        return;
      }
      cargarHls().then((Hls) => {
        if (!Hls.isSupported()) { fallar(); return; }
        const h = new Hls();
        let recuperado = 0;
        h.on(Hls.Events.MANIFEST_PARSED, () => { v.dataset.lista = '1'; });
        h.on(Hls.Events.ERROR, (_, d) => {
          if (!d.fatal) return;
          // Streams en vivo a veces fallan al decodificar el primer segmento
          // (sin keyframe inicial). hls.js puede recuperarse: reintentar antes
          // de rendirse, en vez de destruir al primer error.
          if (d.type === 'mediaError' && recuperado < 3) { recuperado++; h.recoverMediaError(); return; }
          if (d.type === 'networkError' && recuperado < 3) { recuperado++; h.startLoad(); return; }
          h.destroy(); fallar();
        });
        h.loadSource(src); h.attachMedia(v); v.play().catch(() => {});
        vigilar(() => h.destroy());
      }).catch(fallar);
    };
    // Vigía de códec: algunas señales chilenas traen audio MP2 (MPEG-1 Layer II),
    // que ningún navegador soporta en MSE. Los segmentos cargan, pero el
    // SourceBuffer queda vacío: pantalla negra, sin error. No hay reintento que
    // lo arregle, así que a los 10 s sin buffer se ofrece VLC.
    const vigilar = (cerrar) => programar(() => {
      if (v.buffered.length) return;
      try { cerrar(); } catch {}
      // Sin lista cargada el origen no respondió: es señal caída, no un
      // problema de códec. Decirlo como es.
      if (v.dataset.lista !== '1') return caida(ch, fb, vis);
      incompatible(ch, fb, vis);
      // Las señales que se recodifican en el relay tardan más en dar el primer
      // segmento (arranque en frío de la función), así que se les da margen.
    }, ch.transcode ? 30000 : 10000);
    const ov = el('div', { class: 'overlay' }, el('button', { class: 'btn', type: 'button', onclick: () => { ov.remove(); iniciar(); } }, 'Reproducir'));
    stage.append(v, ov);
  }

  /* MPEG-TS no reproducible en <video>: a los 8 s de error se pide VLC. */
  function reproducirTs(ch, fb, src, vis) {
    const v = el('video', { controls: '', playsinline: '', 'webkit-playsinline': '', preload: 'none' });
    let armado = false;
    v.addEventListener('error', () => {
      if (armado) return; armado = true;
      programar(() => {
        renderAcciones(ch, true);
        msg.textContent = 'Esta señal necesita VLC. ';
        const nx = fb && !vis.has(fb) && todosCanales().find((x) => x.id === fb);
        if (nx) msg.append(el('button', { class: 'btn alt', type: 'button', onclick: () => { vis.add(nx.id); reproducir(nx, nx.fallback, vis); } }, 'Probar alternativa'));
      }, 8000);
    });
    const ov = el('div', { class: 'overlay' }, el('button', { class: 'btn', type: 'button', onclick: () => { ov.remove(); v.src = src; v.play().catch(() => {}); } }, 'Reproducir'));
    stage.append(v, ov);
  }

  function reproducirIframe(ch) {
    const f = el('iframe', { allow: 'autoplay; fullscreen; encrypted-media', allowfullscreen: '', referrerpolicy: 'no-referrer' });
    const ov = el('div', { class: 'overlay' }, el('button', { class: 'btn', type: 'button', onclick: () => { f.src = ch.url; ov.remove(); } }, 'Reproducir'));
    stage.append(f, ov);
  }

  /* Señal que el navegador no puede decodificar. Dos causas medidas en TVN:
     audio MP2 (no soportado en MSE) y segmentos que no empiezan en keyframe
     IDR (MSE los rechaza entero). Ninguna se arregla desde el cliente ni
     desde un proxy; VLC y ffmpeg sí las toleran. */
  function incompatible(ch, fb, vis) {
    stage.replaceChildren();
    renderAcciones(ch, true);
    msg.textContent = 'Tu navegador no puede con esta señal. VLC sí. ';
    const nx = fb && !vis.has(fb) && todosCanales().find((x) => x.id === fb);
    if (nx) msg.append(el('button', { class: 'btn alt', type: 'button', onclick: () => { vis.add(nx.id); reproducir(nx, nx.fallback, vis); } }, 'Probar alternativa'));
  }

  /* El origen no entregó la lista: la señal está caída o cambió de dirección. */
  function caida(ch, fb, vis) {
    stage.replaceChildren();
    renderAcciones(ch, true);
    msg.textContent = 'La señal no está disponible ahora. ';
    const nx = fb && !vis.has(fb) && todosCanales().find((x) => x.id === fb);
    if (nx) msg.append(el('button', { class: 'btn alt', type: 'button', onclick: () => { vis.add(nx.id); reproducir(nx, nx.fallback, vis); } }, 'Probar alternativa'));
  }

  function fallo(ch, fb, vis) {
    const nx = fb && !vis.has(fb) && todosCanales().find((x) => x.id === fb);
    if (nx) {
      vis.add(nx.id);
      reproducir(nx, nx.fallback, vis);
      msg.textContent = 'La señal falló, probando alternativa.';
      return;
    }
    stage.replaceChildren();
    msg.textContent = 'No se pudo reproducir. ';
    msg.append(enlaceSafari(ch.url));
  }

  document.getElementById('p-close').addEventListener('click', () => {
    limpiar(); player.hidden = true; stage.replaceChildren(); acciones.replaceChildren(); msg.textContent = '';
  });

  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js', { scope: './' }).catch((e) => console.error('sw', e)));
  load();
})();
