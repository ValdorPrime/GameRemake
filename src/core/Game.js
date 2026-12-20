import * as THREE from 'three';
import { createRoom } from '../world/Room.js';
import { createRodent } from '../characters/Rodent.js';
import { Controls } from '../input/Controls.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#8c8276');
    this.scene.fog = new THREE.Fog('#8c8276', 42, 90);
    this.camera = new THREE.PerspectiveCamera(58, 1, .1, 120);
    this.clock = new THREE.Clock();
    this.started = false;
    this.yaw = 0;
    this.pitch = .28;
    this.velocityY = 0;
    this.onGround = true;
    this.room = createRoom(this.scene);
    this.player = createRodent();
    this.scene.add(this.player);
    this.player.position.set(0, 0, 9);
    this.controls = new Controls(canvas);\n    this.controls.setGame(this);
    this.scene.add(new THREE.HemisphereLight(0xffe9d6, 0x51443e, 1.35));
    const sun = new THREE.DirectionalLight(0xffdfb5, 2.6);
    sun.position.set(-12, 22, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -25; sun.shadow.camera.right = 25;
    sun.shadow.camera.top = 22; sun.shadow.camera.bottom = -22;
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight(0xc5d8e4, .55);
    fill.position.set(12, 8, 5); this.scene.add(fill);
  }

  start(name) {
    this.started = true;
    document.querySelector('#playerLabel').textContent = name;
    this.controls.enable();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  update(dt) {
    if (!this.started) return;
    const input = this.controls.read();
    const forward = input.forward, strafe = input.strafe;
    const length = Math.hypot(forward, strafe);
    if (length > .06) {
      const f = forward / Math.max(1, length), s = strafe / Math.max(1, length);
      const dx = s * Math.cos(this.yaw) - f * Math.sin(this.yaw);
      const dz = -s * Math.sin(this.yaw) - f * Math.cos(this.yaw);
      const speed = input.running ? 3.3 : 2.1;
      this.player.position.x += dx * speed * dt;
      this.player.position.z += dz * speed * dt;
      this.player.rotation.y = Math.atan2(dx, dz);
      this.player.userData.walk += dt * (input.running ? 13 : 9);
      this.player.userData.body.position.y = Math.abs(Math.sin(this.player.userData.walk)) * .035;
    } else {
      this.player.userData.body.position.y = THREE.MathUtils.damp(this.player.userData.body.position.y, 0, 10, dt);
    }
    if (input.jump && this.onGround) { this.velocityY = 4.1; this.onGround = false; }
    this.velocityY -= 13 * dt;
    this.player.position.y += this.velocityY * dt;
    if (this.player.position.y <= 0) { this.player.position.y = 0; this.velocityY = 0; this.onGround = true; }
    this.player.position.x = THREE.MathUtils.clamp(this.player.position.x, -17, 17);
    this.player.position.z = THREE.MathUtils.clamp(this.player.position.z, -12, 12);
    for (const c of this.room.colliders) {
      const dx = this.player.position.x - c.x, dz = this.player.position.z - c.z;
      const d = Math.hypot(dx, dz), min = c.r + .23;
      if (d > 0 && d < min) { this.player.position.x = c.x + dx / d * min; this.player.position.z = c.z + dz / d * min; }
    }
    const target = new THREE.Vector3(this.player.position.x, this.player.position.y + .42, this.player.position.z);
    const distance = 3.4;
    const offset = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch) * distance, Math.sin(this.pitch) * distance + 1.0, Math.cos(this.yaw) * Math.cos(this.pitch) * distance);
    this.camera.position.lerp(target.clone().add(offset), Math.min(1, dt * 8));
    this.camera.lookAt(target);
  }

  run = () => {
    requestAnimationFrame(this.run);
    const dt = Math.min(this.clock.getDelta(), .04);
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
  };
}
