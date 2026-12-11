# Configuración del Relay para Canales

## URL del Relay Desplegado

```
https://purofutbol-relay.pacific-traffic.workers.dev
```

## Cómo Configurar

1. Abre la app en tu iPhone: https://calvojimenez25-arch.github.io/purofutbol/
2. Pestaña **Canales** > **Ajustes**
3. Pega la URL del relay en el campo "Relay (URL de tu worker)"
4. Toca **Guardar relay**
5. Debe aparecer "Relay guardado."

## Cómo Funciona

- Canales con `proxy: true` (HTTP) se proxifican a través del relay
- Canales con `proxy: false` (HTTPS) usan enlace directo
- Si un canal falla, intenta el fallback automáticamente

## Canales Disponibles (15)

### TNT Sports (10 señales)
- HBO Max · TNT Sports (oficial) → Safari
- TNT Sports HD (1080p) → relay
- TNT Sports 480p → relay
- TNT Sports SD → relay
- TNT Sports TS → VLC (8 segundos)
- 5 alternativas web

### Nacionales (3)
- TVN → relay
- Canal 13 → relay
- Chilevisión → relay
- TV+ → directo

### Demo
- Señal de prueba HLS → directo

## Nota
El relay está en una cuenta temporal de Cloudflare. Será remplazado por una permanente pronto.
