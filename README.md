# GAMEC REMAKE — La habitación gigante

Videojuego 3D de supervivencia, exploración y engaño protagonizado por cuyes diminutos en un dormitorio humano gigante.
Remake independiente: el repositorio original `GameC` no se modifica.

> **Estado: Fase 1 completada · Fase 2 (primera parte) jugable.**
> Fases 3 a 6 (bots que juegan, multijugador, progresión, audio) **todavía no existen**.

## Regla de partida: 15 participantes
Cada partida es de **15**: los humanos que se conecten y el resto se completa con bots hasta llegar a 15
(por ejemplo, entran 4 personas → 11 bots). Con 15 hay **5 impostores y 10 supervivientes** (`floor(n/3)`). Dura 15 minutos.
Hoy hay un solo humano (tú); el multijugador (Fase 4) usará el mismo `fillRoster`.

## Qué hay hoy

| Área | Estado |
|---|---|
| Arquitectura modular, física propia (14 pruebas), dormitorio con 7 zonas y rutas secretas, jaula | ✅ Fase 1 |
| Cuy rediseñado según la referencia (pelaje esponjoso con mechones y remolino, franja blanca, ojos grandes con brillos, orejas de rosa), contorno, sombra, 5 pelajes y 6 estilos cosméticos (Clásico, Explorador, Bombero, Constructor, Rey, Ninja) | ✅ (aspecto sin verificar en móvil real) |
| Dormitorio ampliado ×1,9 con una **sala de estar**: sofá con escondite debajo, sillón, mesa baja, rascador de plataformas, cómoda con acuario, tele, librería, saco puf, tren de juguete móvil, lámpara y planta | ✅ alcance comprobado |
| Animaciones del escenario: ventilador, cortinas, péndulo, planta, peces y burbujas, móvil colgante, haces de luz, lámpara | ✅ |
| Rampa de la cama sin escalones que traben; el cuy se inclina con la pendiente; colcha acolchada con textura | ✅ |
| Joystick fijo abajo a la izquierda, botón de pantalla completa (bloquea horizontal donde el navegador lo permite) | ✅ |
| Cámara más lejana y alta, niebla suave, más luz, antialias | ✅ (sin verificar en móvil real) |
| Partida de 15 con bots de relleno, roles aleatorios (o a elegir para probar) | ✅ lógica con 21 pruebas |
| **Arma del impostor:** R / botón saca o guarda el arma (con ella: traje negro + gafas; guardada: cuy normal). E dispara, 10 de daño; los supervivientes tienen 50 de vida (5 disparos). Apuntado asistido con la cámara, línea de tiro libre, escondidos, tapa que absorbe un disparo | ✅ lógica con pruebas |
| Capturado: 60 s para ser rescatado (mantener E 3 s), inmunidad 4 s, si no → espectador | ✅ |
| 5 habilidades (veloz, excavador, escurridizo, saltador, astuto) con duración y recarga | ✅ 12 pruebas + prueba en navegador de Impulso |
| Misiones cooperativas con mecánica real: 6 semillas · llevar la chapa al comedero (te frena) · mantener la palanca 3 s | ✅ |
| Salida: al cumplir las 3 misiones la lámpara de la jaula pasa a verde y hay que volver a ella | ✅ |
| Victoria/derrota y pantalla final | ✅ |
| Tapa (escudo contra una captura) como objeto recogible | ✅ |
| Heno, polvo, trampas, semillas-señuelo, cuerdas | ⏳ pendiente |
| **Bots que se mueven, hacen misiones, capturan y rescatan** | ⏳ **Fase 3: hoy los 14 bots esperan quietos** |
| Multijugador, progresión, sonido y optimización final | ⏳ Fases 4–6 |

**Honestidad sobre los bots:** como todavía no se mueven, los impostores bot no capturan y los supervivientes bot no hacen misiones.
Para que una partida pueda terminar, cuando se abre la salida los supervivientes bot se dan por a salvo dentro de la jaula
(solución provisional que desaparece en la Fase 3). Los capturados nadie los rescata y pasan a espectadores a los 60 s.

## Cómo probarlo

Abrir mediante GitHub Pages o un servidor estático (`python3 -m http.server`). Se necesita Internet: Three.js 0.160.0 se carga desde jsDelivr. Si falla la descarga, la pantalla de carga muestra el error y un botón para reintentar.

### Controles
- **Móvil:** joystick a la izquierda · arrastrar a la derecha para mirar · SALTAR (mantener = más alto) · CORRER (alterna) · botón de habilidad y botón de acción (CAPTURAR / RESCATAR / RECOGER / ACTIVAR).
- **PC:** WASD/flechas · Espacio saltar · Shift correr · **E** acción (mantener para rescatar/palanca) · **Q** habilidad · **R** sacar/guardar arma (impostor) · arrastrar con el ratón para mirar · rueda = zoom · Esc pausa.

## Pruebas automáticas (Node, sin dependencias)

```bash
node tests/physics.test.mjs   # física: salto, escalones, techos, plataformas móviles, rayos
node tests/reach.test.mjs     # explorador que simula la física real desde la jaula y comprueba que cada zona clave es alcanzable
node tests/sink.test.mjs      # la geometría visual no tiene caras invertidas
node tests/match.test.mjs     # reglas de partida: roster de 15, roles, captura, rescate, victoria
node tests/abilities.test.mjs # habilidades: duración, recarga, límites
node tests/missions.test.mjs  # misiones cooperativas
node tests/bed.test.mjs       # la rampa de la cama y la colcha no traben al cuy
```

`reach.test.mjs` (tarda ~1,5 min) comprueba también los puntos de misión, las tapas y que la rendija de la madriguera sólo la cruza el excavador encogido. Es la red de seguridad del parkour: si se cambia un mueble y una zona queda inaccesible, falla.

## Estructura

```
index.html · css/style.css
src/main.js                 flujo de pantallas, carga de Three.js bajo demanda
src/core/Game.js            motor: escena, luces, ciclo, calidad adaptativa
src/physics/Collision.js    física y colisiones (sin Three.js, probable en Node)
src/world/                  World.js, Builder.js, Props.js, Ambient.js (animaciones) y zones/ (Shell, Bed, Desk, Wardrobe, Toys, Shelf, Cage, Secrets, Lounge)
src/render/                 Materials.js (texturas procedurales), Sink.js (geometría fusionada por material)
src/characters/Cuy.js       modelo, contorno, sombra, etiqueta y animaciones del cuy
src/match/                  MatchConfig.js (15 participantes, roles) y Match.js (reglas puras)
src/systems/                Abilities.js y Missions.js (lógica pura)
src/camera/                 cámara en tercera persona con colisión
src/input/Controls.js       táctil + teclado + ratón
src/ui/UI.js                pantallas, selección, carga, HUD
tests/                      pruebas automáticas
```

## Limitaciones conocidas de esta entrega
- El dibujado 3D con WebGL **no se pudo ver en el entorno donde se escribió el código** (sin acceso a Three.js). Lógica, física, controles, HUD y flujo de partida sí se probaron en un navegador real con un Three.js simulado; el aspecto 3D (cuyes, luz, niebla, contornos) debe revisarse en el dispositivo y se ajustará según lo que se vea.
- Rendimiento: 15 cuyes (~2 400 triángulos cada uno) + escenario ≈ 50 000 triángulos; el contorno sólo lo lleva el cuy local. **No medido** con 15 cuyes en un teléfono; la calidad adaptativa baja resolución y sombras si los FPS caen de 24.
- Los 14 bots están quietos hasta la Fase 3.
