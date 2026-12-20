import * as THREE from 'three';

const material = (color, roughness = .9) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });
const wood = material('#79513a'), oak = material('#ad7951'), cream = material('#e7d6bd');
const fabric = material('#9b6268'), dark = material('#392c2a'), green = material('#647d55');

export function createRoom(scene) {
  const colliders = [];
  const box = (name, x, y, z, sx, sy, sz, mat, solid = false) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    mesh.name = name; mesh.position.set(x, y, z);
    mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
    if (solid) colliders.push({ x, z, r: Math.max(sx, sz) * .48 });
    return mesh;
  };
  const sphere = (x,y,z,sx,sy,sz,mat) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat);
    mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz);
    mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); return mesh;
  };

  // Habitación amplia; el personaje mide aproximadamente una cuarta parte de una unidad.
  box('suelo',0,-.25,0,38,.5,28,material('#987b63'));
  box('pared norte',0,5,-14,38,10,.5,material('#e5d7c5'));
  box('pared oeste',-19,5,0,.5,10,28,material('#ddc9b4'));
  box('pared este',19,5,0,.5,10,28,material('#ddc9b4'));
  box('techo',0,10.2,0,38,.3,28,material('#67584e'));
  box('alfombra',0,.015,1,15,.04,10,fabric);

  // Cama: gran referencia de escala para el roedor.
  box('estructura cama',-10,.65,-7,7.5,.65,4.5,wood,true);
  box('colchón',-10,1.05,-7,7.25,.3,4.25,cream);
  box('cabecera',-10,1.8,-9.15,7.5,1.8,.25,oak,true);
  box('almohada',-10,1.25,-8.45,2.4,.22,1.15,material('#f4eee4'));
  box('manta',-10,1.25,-5.3,7.1,.14,1.25,material('#9d626b'));

  // Escritorio y silla.
  box('tablero escritorio',10,1.8,-9,6.2,.28,2.7,oak,true);
  for (const x of [7.3,12.7]) for (const z of [-10,-8]) box('pata escritorio',x,.85,z,.2,1.8,.2,wood);
  box('monitor',9.3,2.9,-10.1,2.3,1.45,.16,dark);
  box('pantalla',9.3,2.9,-10,2.05,1.2,.025,material('#41616a'));
  box('teclado',9.4,2,-8.75,2.2,.1,.7,dark);
  for (let i=0;i<4;i++) box('tecla',8.55+i*.45,2.07,-8.75,.28,.025,.48,cream);
  box('silla asiento',10,1,-5.8,2,.25,2,fabric,true);
  box('silla respaldo',10,2,-6.7,2,2,.25,fabric,true);

  // Armario, estantería y libros.
  box('armario',15,3.7,-10.5,5.5,7.2,2,wood,true);
  box('puerta armario',15,3.7,-9.43,5.1,6.8,.12,oak);
  for (const x of [13.8,16.2]) { const knob = new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),material('#e5bd70'));knob.position.set(x,3.7,-9.3);scene.add(knob); }
  box('estantería',-5,2.8,-12.7,5,5.4,.35,wood,true);
  for (const y of [.65,2.2,3.8,5]) box('repisa',-5,y,-12.35,5,.15,.65,oak);
  const bookMats=['#a95e50','#557b83','#d0a75e','#79658c'].map(c=>material(c));
  for(let i=0;i<16;i++) box('libro',-7.1+(i%6)*.78,.95+Math.floor(i/6)*1.55,-11.95,.48,.85,.3,bookMats[i%4]);

  // Cajas, túnel y bloques de juego.
  box('caja de cartón',7,.7,6,2.2,1.4,2,oak,true);
  box('caja pequeña',4.5,.45,7.4,1.4,.9,1.4,wood,true);
  const tunnel = new THREE.Mesh(new THREE.TorusGeometry(.8,.2,8,18,Math.PI),material('#745344'));
  tunnel.rotation.z=Math.PI/2;tunnel.position.set(-2,.8,5);scene.add(tunnel);
  box('bloque verde',-6,.45,6,1.1,.9,1.1,green,true);
  box('bloque crema',-4,.35,7.5,1,.7,1,cream,true);

  // Ventana y cortinas con profundidad real.
  box('marco ventana',2,6,-13.65,6,4,.22,wood);
  box('cristal ventana',2,6,-13.5,5.5,3.5,.04,material('#8eafba',.25));
  box('paisaje',2,5.5,-13.46,5.3,2.4,.025,green);
  for(const x of [-1.5,5.5]) box('cortina',x,6,-13.1,1,4.4,.3,fabric);

  // Planta, lámpara y cuadros.
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(.45,.55,.8,12),material('#a56a54'));
  pot.position.set(14,.4,3);pot.castShadow=true;scene.add(pot);
  for(let i=0;i<5;i++) sphere(14+Math.cos(i*1.2)*.35,1.05+Math.sin(i)*.2,3+Math.sin(i*1.2)*.35,.18,.65,.18,green);
  for(let i=0;i<3;i++) {
    box('marco cuadro',-12+i*5,7.4,-13.58,3,2.2,.18,wood);
    box('ilustración',-12+i*5,7.4,-13.46,2.7,1.9,.035,bookMats[i]);
  }
  const lamp = new THREE.PointLight('#ffd49a',1.4,18);lamp.position.set(0,8,0);scene.add(lamp);
  const deskLamp = new THREE.PointLight('#ffc77d',.8,8);deskLamp.position.set(11,3,-8.5);scene.add(deskLamp);
  return { colliders };
}
