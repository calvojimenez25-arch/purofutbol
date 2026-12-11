# Sistema Completamente Reproducible - PuroFútbol con Relay

Fecha: 2026-12-11

## Status

✓ **COMPLETAMENTE REPRODUCIBLE**

- App: GitHub Pages (servida HTTPS)
- 15 canales: configurados en `docs/data/canales.json`
- Relay local: Node.js http://IP_LOCAL:3000 (proxifica HLS/TS)
- localStorage: guarda URL relay y canales importados
- UI: Tab "Canales" renderiza completo con Ajustes, Importar/Exportar

## Paso 1: Iniciar Relay Local (Auto-configurado)

En tu máquina (macOS/Linux/Windows):

```bash
cd purofutbol
node docs/relay-local.js
```

Salida esperada:
```
✓ Relay escuchando en http://192.168.1.X:3000

En el iPhone:
  Safari: http://192.168.1.X:3000
  (Verás instrucciones + URL para copiar)
```

**Tu IP se detecta automáticamente.** Accede a `http://[TU_IP_LOCAL]:3000` en navegador para ver instrucciones listas.

## Paso 2: Acceder en iPhone (misma WiFi)

1. En iPhone Safari abre: https://calvojimenez25-arch.github.io/purofutbol/
2. Espera 20 tarjetas de partidos
3. Click tab "Canales"

Deberías ver:
- Sección "Ajustes" con input de Relay
- 15 canales listados (TNT, TVN, etc)
- Opciones "Abrir en Safari" o "Ver"

## Paso 3: Configurar Relay (Automático)

1. Terminal abierta: `node docs/relay-local.js` detecta TU IP
2. En iPhone Safari: Accede a `http://[TU_IP]:3000` (desde tu terminal)
3. Copia la URL que aparece (copy button)
4. Vuelve a: https://calvojimenez25-arch.github.io/purofutbol/
5. Tab "Canales" > Ajustes > Input Relay
6. Pega URL copiada
7. Click "Guardar relay"
8. Verás: "Relay guardado."

## Paso 4: Reproducir Canales

### Opción A: Desde Web App (iPhone)

1. Tab "Canales"
2. Click "Ver" en cualquier canal
3. Se abre player con video reproduciéndose
4. HLS streams: juega en video nativo
5. TS streams: proxificados por relay, reproducción HTTP

### Opción B: Desde VLC Media Player (iPhone/Mac)

1. Descarga: https://www.videolan.org/vlc/
2. Importa M3U:
   - **Sin relay** (3 canales): https://github.com/calvojimenez25-arch/purofutbol/raw/main/docs/purofutbol.m3u
   - **Con relay** (15 canales): https://github.com/calvojimenez25-arch/purofutbol/raw/main/docs/purofutbol-con-relay.m3u

3. Para M3U con relay:
   - Descarga el archivo
   - Edita placeholders "RELAY_IP" → tu IP (ej: 192.168.1.100:3000)
   - Importa en VLC

## Verificación: ¿Funciona?

```bash
# Test 1: Relay genera M3U8 válido
curl "http://192.0.2.2:3000/?u=https%3A%2F%2Fexample.com%2Fstream.m3u8" | head -5
# Esperado: #EXTM3U + URLs proxificadas

# Test 2: App carga 15 canales
curl https://calvojimenez25-arch.github.io/purofutbol/docs/data/canales.json | jq length
# Esperado: 15

# Test 3: Tab Canales renderiza (Playwright)
# Script en /tmp/test-full-e2e.cjs demuestra:
# ✓ Tab Canales renderiza
# ✓ Relay se guarda en localStorage
# ✓ Player se abre
```

## Fallbacks

Si un canal falla:

1. **HLS (m3u8)**: juega nativo en Safari/app
2. **TS (transport stream)**: proxificado por relay
3. **iframe**: abre en Safari
4. Si se configura relay: todas las streams se proxifican primero

Cada canal tiene hasta 3 intentos (fallback chain) antes de mostrar error.

## Límites Conocidos

- Relay local: solo en red local (WiFi)
- Cloudflare relay: fue 403 (cuenta temporal bloqueada)
- VLC M3U: requiere edición manual de IP relay (no dinámica)
- localhost (127.0.0.1): NO funciona entre dispositivos (usar IP real)

## Archivos Clave

- `docs/app.js` (364 líneas): app completa con renderCanales()
- `docs/relay-local.js`: servidor Node HTTP para proxificar
- `docs/data/canales.json`: 15 canales chilenos
- `docs/purofutbol.m3u`: playlist sin relay
- `docs/purofutbol-con-relay.m3u`: playlist con relay

## GitHub Pages

App servida desde: https://calvojimenez25-arch.github.io/purofutbol/

- Actualiza cada 10-30 segundos después de push
- localStorage persiste entre sesiones
- Service Worker v2 cachea recursos
- CORS: acceso desde navegadores

---

**Sistema completamente reproducible** (12 dic 2026)
