# Inicio Rápido - PuroFútbol

## Prerequisitos
- Node.js v22+
- iPhone con WiFi en la MISMA RED que tu máquina
- O VLC Media Player

## Opción 1: Web App + Relay Local (Recomendado)

### Paso 1: En tu máquina
```bash
git clone https://github.com/calvojimenez25-arch/purofutbol
cd purofutbol
node docs/relay-local.js
```

Verás:
```
✓ Relay escuchando en http://192.168.X.X:3000

En el iPhone:
  Canales > Ajustes > Relay
  Pega: http://192.168.X.X:3000
  Guardar relay
```

**LA IP 192.168.X.X ES LA TUYA.** Cópiala exactamente como muestra.

### Paso 2: En tu iPhone (WiFi en la MISMA RED)
1. Safari: `https://calvojimenez25-arch.github.io/purofutbol/`
2. Espera que cargue (20 tarjetas de partidos)
3. Tab **Canales**
4. **Ajustes** (arriba)
5. Input Relay: pega la URL que copiaste en Paso 1
6. **Guardar relay**
   - Debe decir: "Relay guardado."
7. Toca **Ver** en cualquier TNT Sports
8. Debe reproducir

### Canales que reproducen:
- TNT Sports (HD, 480p, SD, TS, web) → por relay
- TVN, Canal 13, Chilevisión → por relay
- TV+ → directo (HTTPS)
- Señal de prueba HLS → directo

---

## Opción 2: VLC Media Player (Más simple)

### Sin Relay (3 canales, funciona YA):
1. Descarga: `https://raw.githubusercontent.com/calvojimenez25-arch/purofutbol/main/docs/purofutbol.m3u`
2. En iPhone: Compartir → Abrir en VLC
3. Reproduce

### Con Relay (todos los canales):
1. En tu máquina: `node docs/relay-local.js`
2. Descarga: `purofutbol-con-relay.m3u`
3. Abre con editor de texto
4. Reemplaza `RELAY_IP` con tu IP (ej: `192.168.1.100`)
5. En iPhone: Compartir → Abrir en VLC
6. Reproduce

---

## Troubleshooting

**"Falta configurar el relay"**
→ La IP es incorrecta o iPhone no está en la misma WiFi

**"No se pudo reproducir"**
→ Intenta otro canal (fallback automático)

**"Conexión rechazada"**
→ Verifica que relay sigue corriendo en tu máquina (`node docs/relay-local.js`)

---

## Archivos importantes
- `docs/relay-local.js` - Relay proxy
- `docs/app.js` - App web
- `docs/data/canales.json` - 15 canales
- `docs/purofutbol.m3u` - Playlist VLC
- `docs/RELAY.md` - Documentación completa

