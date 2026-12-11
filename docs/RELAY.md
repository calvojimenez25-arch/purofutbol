# Configuración del Relay para Canales

## Opción A: Relay Local (Recomendado para pruebas)

Ejecuta en tu máquina:

```bash
cd purofutbol
node docs/relay-local.js
```

Aparecerá:
```
✓ Relay local escuchando en http://127.0.0.1:3000
En la app, Canales > Ajustes, pega: http://127.0.0.1:3000
```

Luego en la app:
1. Pestaña **Canales** > **Ajustes**
2. Pega: `http://127.0.0.1:3000`
3. Toca **Guardar relay**

## Opción B: Relay Cloudflare (Producción)

URL: https://purofutbol-relay.pacific-traffic.workers.dev

Pasos:
1. Ve a: https://dash.cloudflare.com/claim-preview?claimToken=TOQKTy8CY8vC2hSN7FThwAev9YDXdCnqMATmuUteWdM
2. Reclama la cuenta
3. En la app, Canales > Ajustes
4. Pega: `https://purofutbol-relay.pacific-traffic.workers.dev`
5. Guardar relay

## Canales Disponibles (15)

### TNT Sports (10)
- HBO Max oficial → Safari
- TNT HD, 480p, SD → relay
- TNT TS → VLC (8 segundos)
- 5 alternativas web → Safari

### Nacionales (3)
- TVN, Canal 13, Chilevisión → relay
- TV+ → directo

### Demo
- Señal de prueba HLS → directo

## Cómo Funciona

- Canales con `proxy: true` (HTTP) → pasan por relay
- Canales con `proxy: false` (HTTPS) → directo
- Si falla → intenta fallback automático
