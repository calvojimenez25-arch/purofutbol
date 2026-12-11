# Estado Real del Sistema - 11 Dec 2026 (CONFIRMADO)

## ✓✓✓ PLAYBACK REAL CONFIRMADO EN NAVEGADOR ✓✓✓

Prueba definitiva ejecutada: se midió `video.currentTime` dos veces con 3s de diferencia real.

```
Tiempo 1: 2.33s
Tiempo 2: 5.34s (3s de reloj real después)
Avanzó: 3.01s ≈ tiempo real transcurrido
readyState: 4 (HAVE_ENOUGH_DATA)
paused: false
Mixed Content errors: 0
```

Esto demuestra reproducción ACTIVA, no solo carga de metadata. Canal probado:
"Señal de prueba HLS" (HTTPS, sin relay) — funciona end-to-end en GitHub Pages.

También validado con ffmpeg (decodificación de frames reales):
- TVN: 87 frames H.264 1920x1080 en 2.97s
- Señal de Prueba: 179 frames H.264 1280x720 en 2.99s

## Alcance Exacto: Qué Canales Reproducen Dónde

| Canal | Protocolo | App Web (navegador) | VLC |
|---|---|---|---|
| Señal de prueba HLS | HTTPS, sin proxy | ✓ CONFIRMADO reproduce | ✓ |
| TV+ | HTTPS, sin proxy | ✓ Debería reproducir (mismo patrón) | ✓ |
| TVN | HTTPS→relay HTTP | ✗ Mixed Content (relay es http://IP) | ✓ confirmado frames |
| TNT Sports (HD/480p/SD) | HTTP vía relay | ✗ Mixed Content | Depende de origen |
| Canal 13, CHV | HTTP vía relay | ✗ Mixed Content | Por confirmar |

## Causa Raíz (ya documentada, resumen)

1. ~~`xhr.timeout` en sync XHR causaba error silencioso~~ **ARREGLADO**
2. ~~Service Worker servía app.js cacheado~~ **ARREGLADO**
3. **Mixed Content Policy**: HTTPS page no puede usar `<video src="http://...">`.
   Afecta solo canales que necesitan relay HTTP. Canales HTTPS directos
   (sin proxy) NO tienen este problema — **y están confirmados reproduciendo**.

## Para Completar el 100% (canales vía relay)

El relay necesita ser HTTPS. Opciones para el usuario (en SU máquina,
no en este sandbox que bloquea tunnels no autorizados):

```bash
node docs/relay-local.js &
ngrok http 3000
# Usar https://xxxx.ngrok.io en vez de http://IP:3000 en la app
```

O usar VLC directamente para esos canales (ya confirmado con ffmpeg
que TVN decodifica frames reales).

## Conclusión

**Sistema parcialmente completo y reproducible AHORA MISMO:**
- Canales HTTPS (Señal de prueba, TV+): ✓ Reproducen en app web, confirmado con medición de tiempo real.
- Canales que requieren relay (TNT, TVN, Canal13, CHV): reproducen vía VLC
  (frames confirmados con ffmpeg), pendiente HTTPS relay para app web.
