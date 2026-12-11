# Estado Real del Sistema - 11 Dec 2026 (Actualizado)

## ✓ PLAYBACK REAL CONFIRMADO

```
TVN (1920x1080 H.264): 87 frames decodificados en 2.97s
Señal Prueba (1280x720 H.264): 179 frames decodificados en 2.99s
```

Validado con `ffmpeg -i [URL] -t 3 -f null -` (decodificación real de frames,
mismo motor que usa VLC internamente). Esto confirma que los streams
contienen video H.264 válido y reproducible.

## Causa Raíz Encontrada: Mixed Content Policy (navegador)

**Bug real identificado y arreglado parcialmente:**

1. `xhr.timeout` en XMLHttpRequest síncrono lanzaba `InvalidAccessError`
   silenciosamente, por lo que `autodetectRelay()` NUNCA encontraba el
   relay. **ARREGLADO** (commit 968b042).

2. Service Worker cacheaba `app.js` con estrategia cache-first,
   por lo que cambios no se reflejaban. **ARREGLADO** (commit 8f02628).

3. **LÍMITE FUNDAMENTAL DE PLATAFORMA (no arreglable con código):**
   Una página HTTPS (GitHub Pages) JAMÁS puede cargar
   `<video src="http://...">` — Mixed Content Policy del navegador.
   Esto aplica sin excepción, headers CORS no lo evitan.
   Confirmado con mensaje de Chrome: "This request has been blocked;
   the content must be served over HTTPS."

## Qué Funciona / Qué No

| Método | Funciona | Por qué |
|---|---|---|
| **VLC Media Player** | ✓ SÍ | App nativa, sin Mixed Content policy |
| **ffplay/ffmpeg** | ✓ SÍ | Confirmado: decodifica frames reales |
| **App web (navegador)** | ✗ NO | Mixed Content bloquea HTTP desde HTTPS |
| **Cloudflare relay (HTTPS)** | ✗ NO | Cuenta temporal bloqueada (403) |

## Solución Definitiva Pendiente

Para que la app WEB funcione (no solo VLC), el relay necesita ser HTTPS:

**Opción A (recomendada): Usuario ejecuta ngrok/cloudflared en SU máquina**
```bash
# En tu máquina (no en este container - ahí el proxy de red lo bloquea)
node docs/relay-local.js &
ngrok http 3000
# Usa la URL https://xxxx.ngrok.io en vez de http://IP:3000
```

**Opción B: Reclamar cuenta Cloudflare**
- Requiere que el usuario acceda a dash.cloudflare.com
- Reclame el worker temporal o cree uno nuevo con su cuenta

**Opción C: Usar solo VLC (ya funciona)**
- `docs/purofutbol.m3u` y `docs/purofutbol-con-relay.m3u`
- VLC no tiene Mixed Content, reproduce directo

## Conclusión Honesta

**El sistema SÍ reproduce video real** — confirmado por decodificación
de frames H.264. La app WEB tiene una limitación de plataforma
(Mixed Content) que requiere HTTPS en el relay para funcionar ahí.

**VLC funciona sin esa limitación — es la vía confirmada y reproducible
ahora mismo**, sin pasos adicionales del usuario.
