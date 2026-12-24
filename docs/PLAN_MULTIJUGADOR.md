# Plan: multijugador y configuración de partida

Requisitos acordados. **Aún no implementados**: se desarrollan en la fase de partidas y multijugador.

## Jugadores y bots
- Hasta 5 jugadores humanos.
- Los bots son opcionales: antes de cada partida se elige cuántos añadir, incluido 0.
- Se puede jugar solo (con o sin bots).
- No hay un total fijo de 15: la partida se adapta a la cantidad elegida.

## Pantalla previa a la partida
1. Jugadores humanos conectados.
2. Selector de cantidad de bots.
3. Total de participantes.
4. Reparto de impostores y supervivientes según las reglas.
5. Validación antes de permitir empezar.

## Implicaciones técnicas
- El número de participantes y el reparto de roles deben ser datos de la configuración, no constantes (hoy: 15 = 5 impostores + 10 supervivientes).
- Objetivos, tiempos y condiciones de victoria deben escalar con el tamaño de la partida.
- La partida recibe las órdenes de cada participante (humano o bot) con el mismo formato.
- GitHub Pages y Netlify sirven archivos estáticos: el multijugador necesita además un servicio en tiempo real (por decidir).

## Objetos recogibles y armas de defensa (requisito pendiente)
- Objetos dispersos por la habitación que se puedan recoger, con un botón para recoger en pantalla táctil.
- Armas para que los supervivientes se defiendan: aturden al impostor 4 segundos, sin eliminarlo.
- Al llevar un objeto o arma, el cuy camina erguido y lo sujeta con las patas.

## Por decidir
- Máximo de participantes contando bots.
- Tabla de reparto de roles para cada tamaño.
- Qué ocurre con 1 participante y 0 bots (no hay rival): propuesta, modo de práctica y exploración.
