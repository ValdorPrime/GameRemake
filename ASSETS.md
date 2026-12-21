# Recursos de GAMEC REMAKE

No hay modelos GLB, imágenes ni audio: el escenario, los muebles, los objetos, el cuy y las texturas se generan por código
(geometría propia fusionada por material y texturas dibujadas en `canvas`). Esto evita descargas y reduce el tiempo de carga.

La única dependencia externa es **Three.js 0.160.0**, cargado desde jsDelivr mediante import map (ver `index.html`).
Hace falta conexión a Internet para iniciar el motor 3D.
