# Protocolo de prueba de TNT (lo corrés vos)

Desde este contenedor no puedo probar TNT: sus servidores rechazan mi red
(`HTTP 000` y `HTTP 403`). Vos sí podés, desde tu casa. Son 3 pruebas cortas.

URL de TNT Sports Premium HD:

```
http://205.235.6.29:8000/play/a104/index.m3u8
```

---

## Prueba 1: ¿el servidor te responde a vos?

Abrí la terminal y pegá:

```bash
curl -s -o /dev/null -w "%{http_code}\n" -m 15 "http://205.235.6.29:8000/play/a104/index.m3u8"
```

- `200` -> el servidor te habla. Seguí a la prueba 2.
- `000` -> no te responde (caído, o bloqueado por tu proveedor). **Fin.**
  Ese canal no sirve desde tu red, no hay nada que arreglar en la app.
- `403` -> te rechaza. **Fin**, mismo caso.

**Anotá el número.**

---

## Prueba 2: ¿VLC lo reproduce?

1. Abrí VLC.
2. `Medio` > `Abrir ubicación de red`, pegá la URL, `Reproducir`.
3. Si se ve imagen: andá a `Herramientas` > `Información del códec`.
4. Mirá la línea **Códec** de la pista de **Audio**.

**Anotá el códec de audio.** Va a ser uno de estos:

| Códec de audio | ¿Anda en navegador? |
|---|---|
| `MPEG AAC Audio (mp4a)` | **Sí** |
| `MPEG Audio layer 1/2 (mpga)` | **No.** Es MP2, el mismo caso que TVN. |
| `A52 / AC-3` | **No.** |

---

## Prueba 3: ¿qué hace la app?

Entrá a https://calvojimenez25-arch.github.io/purofutbol/ desde el iPhone,
pestaña **Canales**, tocá **Ver** en TNT Sports Premium HD, tocá **Reproducir**,
y esperá 15 segundos.

**Anotá cuál de estos pasa:**

- **A)** Se ve el partido. Listo, anda.
- **B)** Sale *"Tu navegador no puede con esta señal (códec de audio no soportado). VLC sí."*
  Confirmado: el canal es incompatible con navegador. Usá el botón **Abrir en VLC**.
- **C)** Sale *"La señal falló, probando alternativa."* o *"No se pudo reproducir"*.
  El servidor no respondió. Es el caso de la prueba 1.
- **D)** Queda negro y nunca sale mensaje. Eso sería un bug mío: avisame.

---

## Qué me reportás

Tres datos:

```
Prueba 1 (curl):   ___
Prueba 2 (códec):  ___
Prueba 3 (letra):  ___
```

Con eso sé exactamente qué arreglar, o si no hay nada que arreglar.

---

## Si TNT responde pero no se ve

Probalo con recodificación, igual que TVN. Pegá esto en el navegador:

```
https://purofutbol-relay-jsoluciones.vercel.app/api/relay?u=http%3A%2F%2F205.235.6.29%3A8000%2Fplay%2Fa104%2Findex.m3u8&tc=1
```

Si eso te da video, avisame y marco TNT con `"transcode": true` en
`canales.json`, como quedó TVN.

## Lo que ya está confirmado (sin TNT)

- El relay HTTPS funciona: saqué un frame de video real de TVN pasando por él.
- La app reproduce imagen real en navegador (confirmado con captura de pantalla).
- TVN **sí se ve ahora** en el navegador: el relay recodifica sus segmentos
  forzando keyframe. Verificado con `readyState 4` y 40 s de reproducción
  sostenida, con captura de imagen.
- Para señales aún no medidas, la app espera 10 s y si no hay buffer ofrece VLC.
