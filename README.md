# Livre — App de Pasajeros

App de los pasajeros de **Viaja Livre**: piden un remis, ven el precio, pagan y siguen al
chofer en el mapa. También se puede pedir hablando con Livi.

- Producción: https://livre-pasajeros-production.up.railway.app
- Stack: HTML + JavaScript sin frameworks · Leaflet (mapa) · Nginx (Docker) · Railway
- Apps nativas: Capacitor (`android/`, `ios/`)
- Habla solo con Livre Cloud (`livre-cloud`)
- Desarrollado por Estudio HASH

## Cómo la usa el pasajero

1. Al entrar, Livi saluda con un **audio grabado** (no gasta ElevenLabs).
2. Escribe **origen y destino**, o toca el **botón rojo** para usar su ubicación (las casillas arrancan vacías; la ubicación se pide solo con ese botón).
3. Toca **Seguir**: ahí mismo aparecen **Livre Express** (efectivo) y **Livre Ahorro** (Mercado Pago) con su precio, y deja nombre y celular.
4. **Pedir viaje** → pasa al mapa con el seguimiento: buscando, en camino, afuera, en viaje.
5. **Ahorro** se paga antes: lo lleva a Mercado Pago y recién con el pago aprobado se busca chofer.
6. Opción **Hablar con Livi**: la conversación es en la misma pantalla de inicio hasta que el viaje está armado.

Además: chat con el chofer, historial, lugares guardados, cupones, billetera, tema claro/oscuro.

## Archivos

| Archivo | Para qué |
|---|---|
| `index.html` | App completa (pedido, seguimiento, Livi, cuenta) |
| `pagar.html`, `payment.html` | Pantallas de pago con Mercado Pago |
| `tracking-polling.js` | Actualización del seguimiento |
| `assets/livre-address-suggest.js` | Sugerencias de direcciones |
| `assets/audio/livi-bienvenida.mp3` | Saludo grabado de Livi |
| `css/` | Estilos |
| `privacy.html`, `terms.html`, `support.html` | Páginas legales y de soporte |
| `android/`, `ios/`, `capacitor.config.ts` | Apps nativas (Capacitor) |
| `docs/app-store/` | Material para las tiendas |

## Correr en local

```bash
python3 -m http.server 4173
```

## Tests

```bash
npm test
```

## Apps nativas

```bash
npm install
npm run cap:open:android   # o cap:open:ios
```

## Publicar

Rama desde `main` → pull request → merge. Railway publica solo al mergear a `main`.
Si se agregan archivos con caché, subir su `?v=`.

## Reglas del producto

- Choferes con el primer nombre solamente.
- Servicios: Livre Express y Livre Ahorro.

## Escena 3D

- `assets/livre-3d.js` dibuja el auto y la ciudad (Three.js 0.170, copiado en `assets/vendor/`). `assets/livre-scene.js` la carga sólo cuando hace falta. **Los dos archivos y `vendor/` son iguales en livre-pasajeros, livre-conductor (`assets/`) y livre-chatbot (`js/`)**: si se cambia uno, copiarlo a los otros dos y subir su `?v=`.
- Sin aceleración gráfica, o si el equipo va lento, pasa solo a los videos de `vendor/3d-2/`. Si cambia la escena hay que volver a grabarlos en una carpeta nueva (`3d-3`), porque quedan guardados en el navegador.
- `assets/livre-trip-scene.js` acompaña el viaje: etapas, color y patente del auto asignado, cierre «¡Llegaste!» y auto que se desliza en el mapa.

`pago-demo.html` es sólo para la demo: el viaje Ahorro espera hasta que se toca «Ya pagué».

### Autos e íconos

- El auto 3D es `vendor/3d-2/auto.bin` (crédito obligatorio en `assets/CREDITOS.md`).
- `LivreScene.mapCar({color, heading, ring})` dibuja el auto en cualquier mapa y `LivreScene.sideCar(color)` el auto de costado. Hay 14 colores.
- `livre-3d.js`, `livre-scene.js` y `vendor/3d-2/` son iguales en las tres apps: si cambian acá, copiarlos a conductor (`assets/`) y al panel (`js/`).
