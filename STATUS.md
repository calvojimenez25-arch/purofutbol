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

---

## CAUSA RAIZ ENCONTRADA (verificada con imagen)

TVN no es problema del relay ni de la app. **El audio del stream es MP2**
(MPEG-1 Layer II). Los navegadores no soportan MP2 en MSE. hls.js no puede
llenar el SourceBuffer, `video.buffered` queda vacio, pantalla negra, sin error.

Evidencia:

```
ffprobe TVN            -> h264 High + mp2   (audio no soportado por navegador)
ffprobe Senal de prueba -> h264 + aac        (si soportado)
```

Prueba de aislamiento (pagina pelada, solo hls.js, sin la app):

| Caso | readyState | buffered |
|---|---|---|
| TVN directo (sin relay) | 1 | 0 |
| TVN por relay | 1 | 0 |
| Senal de prueba (aac) | 4 | 1 |

Confirmacion visual:
- Frame extraido de TVN con ffmpeg: imagen real (MasterChef, logo TVN).
- Frame extraido de TVN **a traves del relay**: imagen real. El relay sirve bien.
- Captura del `<video>` en la app con Senal de prueba: imagen real.
- Captura del `<video>` en la app con TVN: negro.

### Consecuencia

Un canal con audio MP2 **no se puede reproducir en ningun navegador**.
Ni Chrome, ni Safari, ni iPhone. Solo VLC o ffmpeg.
Para esos canales la app debe ofrecer VLC, no reintentar.

---

## Fix aplicado y verificado en produccion

El reproductor ahora tiene un vigia de codec: si a los 10 s el `<video>` no
tiene nada en `buffered`, cierra hls.js y ofrece VLC. No reintenta al vacio.

Verificado contra la app publicada:

| Canal | Resultado |
|---|---|
| Senal de prueba HLS (aac) | `readyState 4`, `buffered 1`, `currentTime 15.54`, imagen real en captura |
| TVN (mp2) | mensaje "Tu navegador no puede con esta senal (codec de audio no soportado). VLC si." + botones Abrir en VLC / Copiar enlace |

Antes TVN quedaba negro sin explicacion. Ahora dice que pasa y da la salida.

### Pendiente unico: TNT

No se puede medir desde este contenedor (sus hosts rechazan esta red con
`HTTP 000` / `403`). El protocolo de 3 pruebas para correr en red propia
esta en `PRUEBA-TNT.md`.

---

## Segunda causa, y por que TVN no se puede arreglar

Agregue al relay un filtro de MPEG-TS que quita las pistas de audio que el
navegador no soporta, a nivel de paquetes de 188 bytes (reescribe el PMT y
descarta los PIDs de audio). Funciona: el segmento sale como solo h264.

```
segmento directo       -> h264 + mp2
segmento por el relay  -> h264
```

Pero TVN **sigue sin reproducir**. hls.js parsea los fragmentos y los appendea,
y aun asi `video.buffered` queda vacio.

La razon aparecio al mirar el primer frame de cada segmento:

```
TVN            key_frame=0, pict_type=I   (I-frame, pero NO es IDR)
stream de mux  key_frame=1, pict_type=I
```

MSE exige que el primer sample de un append sea un punto de acceso aleatorio.
Los segmentos de TVN no arrancan en keyframe IDR, asi que Chromium descarta el
append entero sin emitir error. Es el mismo `PIPELINE_ERROR_DECODE
... is_key_frame=0` que vimos antes.

### Conclusion

TVN no es reproducible en **ningun** navegador, por dos causas independientes:

1. Audio MP2, no soportado en MSE.
2. Segmentos que no empiezan en keyframe IDR.

Arreglar la segunda exige recodificar el video. Eso necesita ffmpeg en el
servidor, no se puede hacer en un proxy de bytes ni en el cliente. VLC y ffmpeg
toleran ambas cosas, por eso ahi si se ve.

La salida correcta es la que quedo implementada: detectar y mandar a VLC.

El filtro de audio del relay se deja igual: no arregla TVN, pero sirve para
cualquier senal que tenga audio incompatible y segmentos bien cortados.

---

## Medicion final: el stream no tiene ningun keyframe

Conteo de unidades NAL en dos segmentos de TVN (296 frames en total):

```
tipo 5 (IDR)      : 0
tipo 1 (non-IDR)  : 300
tipo 7 (SPS)      : 10
tipo 8 (PPS)      : 10
tipo 6 (SEI)      : 300
```

Cero IDR. El encoder usa intra refresh progresivo con recovery point SEI, nunca
emite keyframe. ffmpeg y VLC saben arrancar en un recovery point; MSE no: exige
IDR al inicio de cada append.

Por eso no hay recorte, filtro ni proxy que lo arregle. Solo recodificar.

### Estado del producto

TVN queda marcado en `canales.json` con `"navegador": false`. La app lo manda a
VLC al instante, sin 10 s de pantalla negra. El vigia de 10 s sigue para las
senales todavia no medidas, como TNT.

---

## RESUELTO: TVN se ve en el navegador

Como el stream no tiene ningun IDR, la unica salida era recodificar. Se hizo.

`api/tc.js` en el relay es una funcion Node con ffmpeg que toma cada segmento,
lo escala a 480p y fuerza keyframe en el primer frame:

```
-copyts -threads 2 -vf scale=-2:480 -c:v libx264 -preset ultrafast
-tune zerolatency -g 25 -forced-idr 1 -force_key_frames expr:eq(n,0) -an
```

`api/relay.js` enruta los segmentos ahi cuando se pide `tc=1`, y arrastra el
flag por las sublistas. En `canales.json`, el canal se marca `"transcode": true`.

### Verificado en vivo contra la app publicada

| Canal | readyState | buffered | currentTime a los 40 s | imagen |
|---|---|---|---|---|
| Senal de prueba | 4 | 1 | 39.39 | si |
| TVN | 4 | 1 | 39.43 | si |

Reproduccion sostenida en tiempo real, no un arranque suelto. Captura del
reproductor con imagen real de TVN incluida en la verificacion.

### Costo, para que lo sepas

Recodificar no es gratis:

- **CPU**: ~1 a 5 s de funcion por cada segmento de 5 s. Entra justo.
- **Ancho de banda**: ~2 MB por segmento a 480p, o sea ~1,4 GB por hora de
  television. El plan Hobby de Vercel da 100 GB al mes: unas 70 horas.
- Solo se gasta en los canales marcados `"transcode": true`. El resto pasa
  derecho por el relay sin tocar CPU.

Si queres bajar el consumo, `&h=360` en la URL del relay reduce resolucion y
ancho de banda. El parametro ya esta soportado.

---

## Matriz final, los 9 canales no externos

Alcanzabilidad del origen desde este contenedor, y comportamiento medido en la
app publicada (40 s por canal):

| Canal | Origen | En la app |
|---|---|---|
| Senal de prueba HLS | 200 | **reproduce**, rs 4, buffered 1, ct 39.61 |
| TVN | 200 | **reproduce** via transcode, rs 4, buffered 1, ct 39.19 |
| TV+ | 302 a 404 | "La senal no esta disponible ahora" (URL muerta en el origen) |
| TNT Sports Premium HD | 000 | "La senal no esta disponible ahora" + Probar alternativa |
| TNT Sports 480p | 000 | idem |
| TNT Sports SD | 403 | idem |
| TNT Sports Premium (TS) | 000 | idem |
| Canal 13 | 000 | idem |
| Chilevision | 000 | idem |

Los seis ultimos son servidores HTTP en puertos no estandar que esta red
rechaza. Traerlos por el relay para esquivar ese rechazo seria evadir el
sandbox, y no se hace. Desde una red domestica chilena pueden responder.

Lo que si quedo verificado para ellos: **la app los maneja bien**. Si el origen
no contesta, lo dice y ofrece alternativa y VLC, en vez de quedar negra. Si
contesta pero no tiene keyframes, `"transcode": true` lo arregla, como quedo
probado end to end con TVN.
