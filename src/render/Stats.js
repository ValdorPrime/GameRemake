// Medidor de rendimiento. Cuenta también la pasada de sombras (info.autoReset desactivado).
export class Stats {
  constructor(renderer) {
    this.renderer = renderer; renderer.info.autoReset = false;
    this.last = { fps: 0, worst: 0, calls: 0, tris: 0 };
    this._frames = 0; this._time = 0; this._worst = 0; this.visible = false;
    this.el = document.createElement('div');
    this.el.id = 'stats';
    this.el.style.cssText = 'position:fixed;left:8px;top:64px;z-index:30;padding:6px 9px;border-radius:8px;background:#000b;color:#9f9;font:11px/1.45 monospace;white-space:pre;pointer-events:none;display:none';
    document.body.appendChild(this.el);
  }

  show(on) { this.visible = on; this.el.style.display = on ? 'block' : 'none'; }

  // Una vez por fotograma, después de dibujar. Usa el reloj real: el dt del juego está recortado a 100 ms
  frame(now = performance.now()) {
    const info = this.renderer.info.render, calls = info.calls, tris = info.triangles;
    this.renderer.info.reset();
    const dt = this._at ? (now - this._at) / 1000 : 0;
    this._at = now;
    if (dt <= 0 || dt > 5) return; // primer fotograma o pestaña en segundo plano
    this._frames++; this._time += dt; this._worst = Math.max(this._worst, dt);
    if (this._time < 1) return;
    this.last = { fps: +(this._frames / this._time).toFixed(this._frames / this._time < 10 ? 1 : 0), worst: Math.round(this._worst * 1000), calls, tris };
    this._frames = 0; this._time = 0; this._worst = 0;
    if (this.visible) this.el.textContent = `FPS ${this.last.fps}  peor ${this.last.worst} ms\ndraw calls ${calls}\ntriángulos ${Math.round(tris / 1000)} mil\npixel ratio ${this.renderer.getPixelRatio()}`;
  }
}
