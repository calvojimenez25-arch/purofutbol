# PuroFútbol en iPhone (PWA)

1. En GitHub: **Settings, Pages**. En *Build and deployment* elige **Deploy from a branch**, Branch **main**, carpeta **/docs**, **Save** (primero fusiona `feat/ios-pwa` a `main`).
2. Espera 1 a 2 minutos. La URL será `https://calvojimenez25-arch.github.io/purofutbol/`.
3. Ábrela en **Safari** del iPhone (iOS 17+).
4. Toca **Compartir**, luego **Añadir a pantalla de inicio**.

Prueba local: `python3 -m http.server 8080 --directory docs` y abre `http://IP-DEL-PC:8080` en el teléfono (el service worker solo se activa con HTTPS o localhost).
Datos: edita `docs/data/*.json` o corre `python3 tools/extract_ios_data.py`.

## Relay (Cloudflare Worker)
- Copia de referencia del código: `worker/index.js`. Es el mismo código que está desplegado.
- Para agregar un host: edita el array `ALLOW` desde el panel de Cloudflare y redeploya. Después, si cambias el código, mantén `worker/index.js` igual.
- En la app: pestaña **Canales**, sección **Ajustes**, pega la URL de tu worker y **Guardar relay**. Se guarda en `localStorage` (`purofutbol.relay`).
- Canales con `"proxy": true` se reproducen por el relay: `relay + '?u=' + encodeURIComponent(url)`. Sin relay, usan la URL tal cual.

## Importar canales
- Sección **Importar / Exportar**: pega un JSON (lista de canales) y **Importar**. Las entradas se validan y se mezclan por `id` en `localStorage` (`purofutbol.canales`); un `id` repetido pisa al anterior.
- Campos: `id`, `nombre`, `url` (http o https), `tipo` (`hls`, `ts` o `iframe`), `externo`, `proxy`, `vlc`, `grupo` (`TNT Sports`, `Nacional` u `Otros`), `fallback` (id de otro canal).
- **Exportar** copia al portapapeles el JSON de los canales importados. **Borrar todo** elimina solo los importados.
- La lista de canales no vive en el repo: cada persona la importa en su teléfono.
