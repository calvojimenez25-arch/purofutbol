# VLC Media Player - Playlists

Alternativa a la app web. Usa VLC de la App Store directamente.

## Opción 1: Sin Relay (Rápido)

**Archivo:** `purofutbol.m3u`

Canales que funcionan directo (HTTPS + TS):
- TNT Sports Premium (TS)
- Señal de prueba HLS
- TV+

### Pasos:

1. **Descarga el archivo:**
```
https://raw.githubusercontent.com/calvojimenez25-arch/purofutbol/main/docs/purofutbol.m3u
```

2. **Abre en VLC:**
   - En el iPhone, Safari: descarga el archivo
   - Toca "Compartir" > "Abrir en VLC"
   - VLC abre automáticamente

3. **Reproduce:**
   - Elige un canal
   - Toca Play

---

## Opción 2: Con Relay (Todos los canales)

**Archivo:** `purofutbol-con-relay.m3u`

Incluye todos los 15 canales, pero requiere relay local.

### Pasos:

1. **En tu máquina, inicia relay:**
```bash
cd purofutbol
node docs/relay-local.js
```
Verás: `✓ Relay escuchando en http://192.168.X.X:3000`

2. **Edita el archivo M3U:**
   - Descarga: https://raw.githubusercontent.com/calvojimenez25-arch/purofutbol/main/docs/purofutbol-con-relay.m3u
   - Reemplaza `RELAY_IP` con tu IP (ej: `192.168.1.100`)

3. **Abre en VLC en el iPhone:**
   - Safari: comparte el archivo
   - "Abrir en VLC"

4. **Reproduce:**
   - Elige canal
   - Play

---

## Canales por Opción

### Sin Relay (purofutbol.m3u)
- TNT Sports Premium (TS) ✓
- Señal de Prueba HLS ✓
- TV+ ✓

### Con Relay (purofutbol-con-relay.m3u)
- TNT Sports HD, 480p, SD ✓
- TNT Sports Premium (TS) ✓
- TVN, Canal 13, Chilevisión ✓
- TV+ ✓
- Señal de Prueba ✓

---

## Notas

- VLC maneja HLS, TS, e iframes automáticamente
- Sin CORS necesario
- Sin errores de navegador
- Reproducción nativa

