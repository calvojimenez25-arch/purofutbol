# Configuración del Relay para Canales

## Opción A: Relay Local (Recomendado)

### Paso 1: Clona el repo
```bash
git clone https://github.com/calvojimenez25-arch/purofutbol
cd purofutbol
```

### Paso 2: Inicia el relay
```bash
node docs/relay-local.js
```

Verás algo como:
```
✓ Relay escuchando en http://192.168.1.100:3000

En el iPhone:
  Canales > Ajustes > Relay
  Pega: http://192.168.1.100:3000
  Guardar relay
```

**Nota:** La IP cambia según tu red. El script la detecta automáticamente.

### Paso 3: Abre la app en el iPhone
```
https://calvojimenez25-arch.github.io/purofutbol/
```

### Paso 4: Configura relay
1. Pestaña **Canales** > **Ajustes**
2. Pega la URL que el script mostró (ej: `http://192.168.1.100:3000`)
3. Toca **Guardar relay**
4. Debe decir "Relay guardado."

### Paso 5: Prueba
- Toca **Ver** en cualquier canal TNT Sports
- Debe reproducir

---

## Opción B: Relay Cloudflare (Producción)

URL: `https://purofutbol-relay.pacific-traffic.workers.dev`

**Requisito:** Reclamar la cuenta temporal

1. Ve a: https://dash.cloudflare.com/claim-preview?claimToken=TOQKTy8CY8vC2hSN7FThwAev9YDXdCnqMATmuUteWdM
2. Reclama la cuenta
3. En la app: Canales > Ajustes
4. Pega: `https://purofutbol-relay.pacific-traffic.workers.dev`
5. Guardar relay

---

## Canales Disponibles (15)

### TNT Sports (10 señales)
- HBO Max (oficial) → Safari
- TNT HD, 480p, SD → pasan por relay
- TNT TS → muestra "Necesita VLC" a los 8s
- 5 alternativas web → Safari

### Nacionales (3)
- TVN, Canal 13, Chilevisión → pasan por relay
- TV+ → directo (sin relay)

### Demo
- Señal de prueba HLS → directo

---

## Cómo Funciona

- Canales con `proxy: true` → usan relay
- Canales con `proxy: false` → directo
- Si una señal falla → intenta fallback automáticamente
