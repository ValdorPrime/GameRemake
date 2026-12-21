# GAMEC REMAKE — La habitación gigante

Videojuego 3D de supervivencia, exploración y engaño protagonizado por cuyes diminutos en un dormitorio humano gigante.
Remake independiente: el repositorio original `GameC` no se modifica.

> **Estado: Fase 1 completada (fundamentos y escenario).**
> Las fases 2 a 6 (objetos, habilidades, misiones, captura y rescate, bots, multijugador, progresión y audio) **todavía no existen**; en el menú aparecen bloqueadas a propósito.

## Qué hay hoy (Fase 1)

| Área | Estado |
|---|---|
| Arquitectura modular (física, mundo, personaje, cámara, controles, interfaz) | ✅ |
| Física propia: salto variable, coyote time, escalones, techos, plataformas móviles, colisión de cámara | ✅ probada con 14 pruebas automáticas |
| Dormitorio con 7 zonas conectadas (cama, escritorio, armario, cajas y juguetes, estantería, túnel, secretos) | ✅ |
| Jaula inicial con barrotes, bandeja, casita, comedero y rampa de salida | ✅ |
| Parkour: libros, cajas, cajones, escaleras internas, ascensor de juguete y carrito móvil | ✅ |
| Rutas secretas (alféizar de la ventana, cima de la estantería) | ✅ |
| Cuy 3D con animaciones: reposo, andar, correr, salto, caída, aterrizaje, parpadeo, orejas | ✅ 5 aspectos |
| Controles: joystick táctil, cámara por arrastre, saltar, correr; teclado y ratón | ✅ probados en navegador |
| Interfaz: bienvenida, menú, selección de cuy y nombre, carga con progreso real, HUD, pausa | ✅ |
| Calidad adaptativa (baja resolución/sombras si los FPS caen de 24) | ✅ |
| Objetos, habilidades, misiones, captura/rescate, roles | ⏳ Fase 2 |
| Bots y dificultades | ⏳ Fase 3 |
| Multijugador (PeerJS/WebRTC) | ⏳ Fase 4 |
| Progresión local (IndexedDB) | ⏳ Fase 5 |
| Sonido, efectos, optimización Android final | ⏳ Fase 6 |

Las zonas y escondites ya están definidos en el mundo (`world.zones`) para que las fases siguientes los usen.

## Cómo probarlo

Abrir mediante GitHub Pages o un servidor estático (`python3 -m http.server`). Se necesita Internet: Three.js 0.160.0 se carga desde jsDelivr. Si falla la descarga, la pantalla de carga muestra el error y un botón para reintentar.

### Controles
- **Móvil:** joystick a la izquierda · arrastrar a la derecha para mirar · SALTAR (mantener = más alto) · CORRER (alterna).
- **PC:** WASD/flechas · Espacio saltar · Shift correr · arrastrar con el ratón para mirar · rueda = zoom · Esc pausa.

## Pruebas automáticas (Node, sin dependencias)

```bash
node tests/physics.test.mjs   # física: salto, escalones, techos, plataformas móviles, rayos
node tests/reach.test.mjs     # explorador que simula la física real desde la jaula y comprueba que cada zona clave es alcanzable
node tests/sink.test.mjs      # la geometría visual no tiene caras invertidas
```

`reach.test.mjs` es la red de seguridad del parkour: si se cambia un mueble y una zona queda inaccesible, falla.

## Estructura

```
index.html · css/style.css
src/main.js                 flujo de pantallas, carga de Three.js bajo demanda
src/core/Game.js            motor: escena, luces, ciclo, calidad adaptativa
src/physics/Collision.js    física y colisiones (sin Three.js, probable en Node)
src/world/                  World.js, Builder.js, Props.js y zones/ (Shell, Bed, Desk, Wardrobe, Toys, Shelf, Cage, Secrets)
src/render/                 Materials.js (texturas procedurales), Sink.js (geometría fusionada por material)
src/characters/Cuy.js       modelo y animaciones del cuy
src/camera/                 cámara en tercera persona con colisión
src/input/Controls.js       táctil + teclado + ratón
src/ui/UI.js                pantallas, selección, carga, HUD
tests/                      pruebas automáticas
```

## Limitaciones conocidas de esta entrega
- El dibujado 3D con WebGL **no se pudo ver en el entorno donde se escribió el código** (sin acceso a Three.js). La lógica, la física, los controles y la interfaz sí se probaron en un navegador real con un Three.js simulado; la apariencia del mundo 3D debe revisarse en un dispositivo real y se ajustará según lo que se vea.
- El rendimiento objetivo (≈30 FPS en Android modesto) está diseñado (≈15 000 triángulos, 61 mallas, geometría fusionada, sombras desactivables) pero **no medido** en un teléfono.
- Un solo cuy jugable; los otros cuatro participantes llegan con los bots (Fase 3).
