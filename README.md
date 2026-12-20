# GameC Remake — La habitación gigante

Remake independiente en desarrollo. El repositorio original `GameC` no se modifica.

## Estado actual: fase 1 — base 3D modular
- Entrada móvil y menú inicial.
- Escena 3D en Three.js organizada por módulos.
- Habitación a escala de roedor con cama, escritorio, armario, estantería, ventana, cajas, túnel y decoración.
- Personaje roedor 3D de geometría low-poly.
- Cámara en tercera persona con giro horizontal y vertical mediante arrastre.
- Joystick táctil, salto y carrera; teclado WASD/flechas y espacio.
- Colisiones básicas con muebles y límites de habitación.

## Estructura
- `src/main.js`: punto de entrada.
- `src/core/Game.js`: ciclo del juego, cámara, física básica.
- `src/world/Room.js`: habitación y mobiliario.
- `src/characters/Rodent.js`: personaje.
- `src/input/Controls.js`: controles táctiles y teclado.

## Ejecutar
Abrir mediante GitHub Pages o un servidor estático. Se necesita conexión a Internet para cargar Three.js 0.160.0 desde jsDelivr.

## Controles
- Móvil: joystick izquierdo; arrastrar sobre el escenario para mover la cámara; botones Saltar y Correr.
- PC: WASD o flechas; espacio para saltar; Shift para correr; arrastrar para girar la cámara.

## Próximas fases
1. Pulir escala, colisiones, navegación y rendimiento en Android.
2. Misiones, objetos y mecánicas de supervivencia.
3. Bots con personalidades y dificultades.
4. Roles, capturas, rescates y condiciones de victoria.
5. Multijugador y salas.
6. Progresión local, interfaz y audio.
7. Optimización y pruebas.

Las funciones de supervivencia, bots, progresión y multijugador todavía no están implementadas en esta entrega.
