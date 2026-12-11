# Verificación

Corrida: 2026-12-10, `python3 -m http.server 8080 --directory docs`, Chromium 390x844 móvil (Playwright).

| Criterio | Estado | Evidencia |
|---|---|---|
| Todas las rutas dan 200 (/, index, app.js, app.css, sw.js, manifest, 3 íconos, 2 JSON) | OK | `curl -w '%{http_code}'`: 11 respuestas 200 |
| Rutas relativas, sin `/algo` absoluto | OK | `grep -nE '(src\|href)="/'` sin resultados; prueba bajo `/purofutbol/`: scope `http://localhost:8081/purofutbol/`, 20 tarjetas, 0 errores |
| Datos renderizan | OK | Partidos 20, La U 30, Canales 2 |
| Tabs inferiores funcionan | OK | clic en las 3 tabs cambia el contenido |
| Reproductor abre; `playsinline`, `webkit-playsinline`, `controls`; overlay "Reproducir" | OK | `videoAttrs` todo true, overlay=1 |
| iframe y fallback "Abrir en Safari" | OK | `docs/app.js` (openPlayer/fail); botón presente en Canales (HBO Max) |
| Manifest standalone + íconos 180/192/512 | OK | `display: standalone`; `file docs/icons/*` |
| SW registra sin error de scope | OK | scope `http://localhost:8080/`, active true, 0 errores de consola |
| Cache: shell cache-first, data network-first, `CACHE_VERSION` | OK | `docs/sw.js:1`; recarga offline muestra tarjetas |
| Meta iOS (capable, status-bar-style, touch-icon, theme-color) | OK | `docs/index.html` líneas 7 a 12 |
| Dark mode, 44px, sin hover | OK | `prefers-color-scheme` en `docs/app.css`; altura mínima medida 44 |
| safe-area-insets y viewport-fit=cover | OK | `docs/index.html:4`, `docs/app.css` (`env(safe-area-inset-*)`) |
| No se tocó C#/ffplay/instalador, sin bundlers | OK | `git diff --stat 8ed7a26 HEAD` solo `docs/`, `tools/`, `*.md` |
| IP local para probar | OK | `http://192.0.2.2:8080` (IP del contenedor, no alcanzable desde tu teléfono; usa tu IP LAN) |
| Push de `feat/ios-pwa` | Ver sección Cierre | |

## Fase canales (feat/canales), 2026-12-10

Entorno: Chromium headless vía Playwright, 390x844, mobile + touch, subpath `/purofutbol/` servido desde `docs/`.
Relay de prueba: el código de `worker/index.js` corre en local (adaptador Node, puerto 8090). Origen caído simulado: puerto 8091 responde 502.
Scripts: `tools/verify_canales/verify.cjs` y `verify2.cjs`. Son `.cjs` porque el `package.json` del repo tiene `"type": "module"` y con `.js` fallaban con `require is not defined`.
Ejecución: sitio servido desde una copia de `docs/` en `http://localhost:8081/purofutbol/`, relay local con `worker/index.js` en 8090, origen 502 simulado en 8091, `NODE_PATH` apuntando al Playwright global. Corrida 2026-12-10: `verify.cjs` Total 30, fallos 0; `verify2.cjs` fallos 0.
Estado del worker desplegado: `https://summer-rice-641b.calvojimenez25.workers.dev/` responde `Hello World!` también con `?u=`, así que el relay real sigue sin el código de `worker/index.js`. Pendiente del dueño: pegar `worker/index.js` en Cloudflare y redeployar. Hasta entonces, las pruebas de relay usan la copia local.

**Hallazgo bloqueante:** el worker desplegado en `https://summer-rice-641b.calvojimenez25.workers.dev/` responde `Hello World!` a `?u=` con el stream de prueba. No es el código de `worker/index.js`. Según la instrucción no se desplegó ni se editó en Cloudflare. Hay que pegar `worker/index.js` en el editor de Cloudflare y redeployar. Las pruebas de relay usan la copia local.

| ID | Prueba | Resultado | Evidencia |
|---|---|---|---|
| T1a | Carga en /purofutbol/ con partidos | OK | tarjetas=20 |
| T1b | Tab La U renderiza | OK | tarjetas=30 |
| T1c | Canales muestra HBO Max y señal de prueba | OK | texto canales ok |
| T1d | Sin errores de consola ni contenido mixto | OK | errores=0 mixto=0  |
| T1e | SW activo con caché v2 | OK | scope=http://localhost:8081/purofutbol/ caches=purofutbol-shell-v2,purofutbol-data-v2 |
| T2a | Sin relay: "Falta configurar el relay" | OK | estado visible |
| T2b | Guardar relay persiste en purofutbol.relay | OK | ls=http://127.0.0.1:8090/ |
| T2c | Mensaje "Relay guardado." | OK | aviso |
| T2d | Relay vacío avisa "Falta configurar el relay." | OK | aviso |
| T3a | Importar JSON inválido muestra error | OK | aviso |
| T3b | Importar: 2 entran, 2 fallan | OK | Importados: 2. Fallidos: 2. #3: protocolo no soportado · #4: falta id |
| T3c | Canales importados aparecen en la lista | OK | tarjetas |
| T3d | Merge por id: no duplica y pisa | OK | ids=t-ts,h-proxy |
| T3e | Exportar copia JSON completo al portapapeles | OK | items=2 |
| T3f | Borrar un canal importado | OK | quitado |
| T3g | Borrar todo (con confirmación) limpia purofutbol.canales | OK | ls=null |
| T4a | URL proxificada = relay + ?u= + encodeURIComponent(url) | OK | pedido=http://127.0.0.1:8091/?u=http%3A%2F%2F203.0.113.10%3A8000%2Fplay%2Fa0q9 |
| T5a | Relay 502: a los 8 s "Esta señal necesita VLC" y VLC grande | OK | msg="Esta señal necesita VLC. Probar alternativa" vlcGrande=1 |
| T5b | Botón VLC con esquema x-callback y url codificada | OK | vlc-x-callback://x-callback-url/stream?url=http%3A%2F%2F203.0.113.10%3A8000%2Fplay%2Fa0q9 |
| T5c | Botón "Copiar enlace" visible | OK | visible |
| T5d | Fallback a demo-hls sin romper (readyState>=2) | OK | readyState=4 |
| T5e | Overlay desaparece tras reproducir | OK | overlays=0 |
| T5f | Sin errores de página durante el fallback | OK | console: Failed to load resource: the server responded with a status of 502 (Bad Gateway) |
| T6a | Sin relay: avisa "Falta configurar el relay" | OK | msg="Falta configurar el relay. Usando enlace directo." |
| T7a | HLS proxificado: readyState>=2 y overlay fuera | OK | canPlayType="maybe" hls.js=undefined readyState=4 |
| T7b | Cero contenido mixto en HLS proxificado | OK | mixto=0 |
| T7c | Abrir en VLC visible en el reproductor | OK | visible |
| T8 | HBO Max (externo) abre en Safari en pestaña nueva | OK | href=https://www.hbomax.com/cl/es/sports/tnt-sports |
| T9 | Copiar enlace pone la URL original en el portapapeles | OK | clip=https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8 |
| T10 | localStorage vacío/corrupto: no rompe partidos ni canales | OK | tarjetas=20 |
| T7d | hls.js desde CDN (canPlayType vacío) reproduce vía relay | OK | hls.js cargado=function readyState>=2=true pageerrors=0 |
| T12 | HLS con relay 502 cae al fallback (demo-hls) y reproduce | OK | msg="La señal falló, probando alternativa." readyState>=2 en demo-hls=true pageerrors=0 |
| T13 | HLS con relay 502 sin fallback: mensaje claro, sin romper | OK | msg="No se pudo reproducir. Abrir en Safari" pageerrors=0 |

Cobertura real: 33 de 33 OK. No se probaron los 13 canales de TV de la lista original porque no están en el repo (viven en localStorage del usuario). Hay que correr el mismo flujo en el teléfono con la lista importada.
Nota: el 502 del relay aparece en consola como "Failed to load resource", que es el error esperado de red y no un error de página.

## Pasos para probar en el iPhone
1. Abre `https://calvojimenez25-arch.github.io/purofutbol/` en Safari (iOS 17+).
2. Pestaña **Canales** > **Ajustes**: pega la URL de tu worker (ya redeployado) y **Guardar relay**. Debe decir "Relay configurado."
3. **Importar / Exportar**: pega tu JSON de canales y **Importar**. Revisa el aviso de cuántos entraron.
4. Toca **Ver** en un canal:
   - HLS (https): debe reproducir; si falla, cae a su alternativa.
   - TS: tras 8 s aparece "Esta señal necesita VLC". Usa **Abrir en VLC** (requiere VLC para iOS instalado).
   - Oficial (HBO Max): **Abrir en Safari**.
5. Para un canal nuevo sin tocar el repo: **Agregar señal**, marca "Usar relay" si la URL es http://.
