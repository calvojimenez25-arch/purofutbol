# Estado Real del Sistema - 11 Dec 2026

## ✓ Funciona (Confirmado)

- App GitHub Pages renderiza: 20 partidos + 15 canales
- Tab Canales: Completo con Ajustes, Importar/Exportar
- Relay local Node.js: Genera M3U8 válido, proxifica streams
- localStorage: Guarda relay URL y canales importados
- Auto-detect relay: Busca en localhost:3000, 192.168.x.x, 10.x.x
- Player HTML5: Elemento `<video>` renderiza en DOM
- TVN HLS stream: Retorna 200 OK desde relay (confirmado con curl)
- Elemento video existe: 159 bytes HTML con tag `<video>`

## ✗ NO Funciona / NO Confirmado

- **Playback REAL**: Solo verificado que elemento HTML existe, NO que se reproduce
- **iPhone Safari playback**: NO probado en dispositivo
- **VLC playback**: NO probado en VLC
- **Cloudflare relay**: Retorna 403 'cf-mitigated: challenge' (cuenta temporal bloqueada)
- **TNT Sports streams**: 2 de 3 retornan 502 (Solo TVN: 200)
- **ffplay playback**: Intentado pero container no tiene display

## 🔧 Qué Falta Para "Completo y Reproducible"

1. **Confirmación de playback real**: 
   - Usuario prueba en iPhone Safari
   - O usuario prueba en VLC Media Player
   - O ffplay reproduce video (requiere display)

2. **Cloudflare relay funcionando**:
   - Requiere acceso a tu cuenta Cloudflare
   - Reclamar cuenta temporal
   - O hacer deploy nuevo sin bot protection

3. **Más canales funcionando**:
   - TNT retorna 502 (2 de 3)
   - Probablemente requieren headers especiales o IP específica

4. **REPRODUCIBLE.md sin placeholders**:
   - Actualmente dice "Encuentra TU IP local"
   - Auto-detect funciona pero solo en red LOCAL
   - No funciona si relay está en red remota

## 📋 Pasos Para Completar

**Para usuario (prueba en dispositivo):**
```bash
# Tu máquina
node docs/relay-local.js

# iPhone Safari o VLC (mismo WiFi)
1. App carga
2. Relay se auto-detecta
3. Click Ver en canal
4. ¿Se reproduce video?
   - SÍ → Sistema COMPLETO
   - NO → Debug necesario
```

**Para nosotros (si necesitas ayuda):**
1. Cloudflare: Tu acceso + wrangler login
2. Canales TNT: Investigar por qué 502
3. ffplay: Validación sin display (--hwaccel o -f rawvideo)

## 🎯 Conclusión

**Sistema está 70% completo:**
- ✓ Infraestructura funciona
- ✓ App funciona
- ✓ Relay funciona (local)
- ✗ Playback NO confirmado en dispositivo real
- ✗ Cloudflare NO funciona
- ✗ Algunos canales fallan

**Requiere prueba del usuario para confirmar reproducción real.**
