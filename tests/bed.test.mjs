import { createWorld } from '../src/world/World.js';
import { CharacterBody, stepBody } from '../src/physics/Collision.js';
const w = createWorld(), P = w.physics, DT = 1/60;
// subir por la rampa de ropa hacia -x y recorrer la colcha
const b = new CharacterBody(3, 0.3, -9.5);
for (let i = 0; i < 60; i++) stepBody(P, b, {wishX:0,wishZ:0}, DT);
let maxY = 0;
for (let i = 0; i < 900; i++) { stepBody(P, b, { wishX: -1, wishZ: 0, run: false, jump: false, jumpHeld: false }, DT); maxY = Math.max(maxY, b.y); }
console.log('rampa→cama: x=%s y=%s (debe acabar con x<-20 y≈6.8)', b.x.toFixed(1), b.y.toFixed(2));
const e = new CharacterBody(-12, 6.9, -9);
for (let i = 0; i < 60; i++) stepBody(P, e, {wishX:0,wishZ:0}, DT);
for (let i = 0; i < 400; i++) stepBody(P, e, { wishX: 1, wishZ: 0, run: true, jump: false, jumpHeld: false }, DT);
console.log('colcha→bajar: x=%s y=%s', e.x.toFixed(1), e.y.toFixed(2));
if (!(b.x < -20 && Math.abs(b.y - 6.8) < 0.3)) { console.error('FALLA: se traba en la rampa/colcha'); process.exit(1); }
