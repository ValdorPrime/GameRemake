// Interfaz: pantallas, selección de personaje, carga con progreso real, HUD y pausa.
import { CUY_TYPES } from '../characters/Cuy.js';
import { ABILITIES } from '../systems/Abilities.js';

const $ = (id) => document.getElementById(id);
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export const TIPS = [
  'Mantén SALTAR para llegar más alto: un toque corto da un salto bajo.',
  'Una cama es una montaña: busca los libros y las cajas que sirven de escalera.',
  'El alféizar de la ventana esconde un camino que casi nadie encuentra.',
  'Bajo la cama y dentro del armario hay escondites. Te servirán cuando llegue el impostor.',
  'Las plataformas móviles esperan a que subas: mira el ascensor de juguete junto al escritorio.',
  'La cima de la estantería es el mejor mirador del dormitorio.',
  'En el túnel de cajas nadie te ve venir… ni tú a ellos.',
  'Las paredes de la jaula son de barrotes: puedes ver a través, pero no pasar.',
];

export function cuySVG(t, size = 'card') {
  const b = hex(t.base), p = hex(t.patch), bl = hex(t.belly);
  return `<svg viewBox="0 0 120 100" aria-hidden="true">
    <ellipse cx="60" cy="90" rx="38" ry="7" fill="#0005"/>
    <ellipse cx="56" cy="62" rx="40" ry="28" fill="${b}"/>
    <ellipse cx="60" cy="74" rx="28" ry="14" fill="${bl}"/>
    <ellipse cx="42" cy="48" rx="14" ry="9" fill="${p}"/>
    <ellipse cx="88" cy="56" rx="22" ry="20" fill="${b}"/>
    <ellipse cx="86" cy="42" rx="11" ry="6" fill="${p}"/>
    <ellipse cx="102" cy="64" rx="11" ry="9" fill="${bl}"/>
    <ellipse cx="108" cy="60" rx="3.2" ry="2.6" fill="#7a4040"/>
    <ellipse cx="80" cy="38" rx="7" ry="9" fill="#f0a8a8" transform="rotate(-25 80 38)"/>
    <ellipse cx="78" cy="38" rx="5" ry="7" fill="${p}" transform="rotate(-25 78 38)"/>
    <circle cx="94" cy="52" r="3.6" fill="#15110f"/><circle cx="95.2" cy="50.8" r="1.1" fill="#fff"/>
    <ellipse cx="34" cy="86" rx="8" ry="5" fill="#f0a8a8"/><ellipse cx="74" cy="86" rx="8" ry="5" fill="#f0a8a8"/>
  </svg>`;
}

export class UI {
  constructor() {
    this.screens = ['splash', 'menu', 'char', 'load', 'help', 'pause', 'end'];
    this.role = 'random'; this.style = 'classic';
    this.selected = 0;
    this.tipTimer = null;
    this._toastT = null;
    $('emblem').innerHTML = cuySVG(CUY_TYPES[0]);
    this._buildGrid();
    document.querySelectorAll('#style-seg button').forEach((b) => b.addEventListener('click', () => {
      this.style = b.dataset.s;
      document.querySelectorAll('#style-seg button').forEach((x) => x.classList.toggle('on', x === b));
    }));
    document.querySelectorAll('#role-seg button').forEach((b) => b.addEventListener('click', () => {
      this.role = b.dataset.r;
      document.querySelectorAll('#role-seg button').forEach((x) => x.classList.toggle('on', x === b));
    }));
  }

  show(...names) {
    for (const n of this.screens) $('screen-' + n).classList.toggle('hidden', !names.includes(n));
    $('play').classList.toggle('hidden', !names.includes('play'));
  }
  overlay(name, on) { $('screen-' + name).classList.toggle('hidden', !on); }
  showPlay() { this.show('play'); }

  _buildGrid() {
    const grid = $('cuy-grid');
    grid.innerHTML = '';
    CUY_TYPES.forEach((t, i) => {
      const d = document.createElement('div');
      d.className = 'cuy-card' + (i === this.selected ? ' sel' : '');
      d.innerHTML = cuySVG(t) + `<b>${t.name}</b>`;
      d.addEventListener('click', () => this.select(i));
      grid.appendChild(d);
    });
    this.select(this.selected);
  }
  select(i) {
    this.selected = i;
    [...$('cuy-grid').children].forEach((c, k) => c.classList.toggle('sel', k === i));
    const a = ABILITIES[CUY_TYPES[i].id];
    $('cuy-desc').textContent = `${CUY_TYPES[i].name} · ${a.name}: ${a.hint} (recarga ${a.cooldown} s)`;
  }
  playerName() { return ($('in-name').value || 'Cuy').trim().slice(0, 14) || 'Cuy'; }

  // ---- Carga ----
  startLoading() {
    this.setProgress(0, 'Preparando…');
    $('load-err').classList.add('hidden');
    $('load-tip').textContent = TIPS[Math.floor(Math.random() * TIPS.length)];
    clearInterval(this.tipTimer);
    this.tipTimer = setInterval(() => { $('load-tip').textContent = TIPS[Math.floor(Math.random() * TIPS.length)]; }, 4200);
  }
  setProgress(f, label) {
    const pct = Math.round(f * 100);
    $('load-bar').style.width = pct + '%';
    $('load-pct').textContent = pct + '%';
    if (label) $('load-label').textContent = label;
  }
  stopLoading() { clearInterval(this.tipTimer); }
  loadError(msg) { $('load-err-msg').textContent = msg; $('load-err').classList.remove('hidden'); clearInterval(this.tipTimer); }

  // ---- HUD de la partida ----
  updateHud(h) {
    const mm = Math.floor(h.timeLeft / 60), ss = String(Math.floor(h.timeLeft % 60)).padStart(2, '0');
    $('hud-timer').textContent = `${mm}:${ss}`;
    $('hud-timer').classList.toggle('low', h.timeLeft < 60);
    const role = $('hud-role');
    role.textContent = h.role === 'impostor' ? '🔪 IMPOSTOR' : '🐹 SUPERVIVIENTE';
    role.classList.toggle('imp', h.role === 'impostor');
    // Misiones (supervivientes) o recuento (impostores)
    const box = $('missions');
    box.classList.remove('hidden');
    if (h.missions) {
      const extra = h.exitOpen ? '<div class="m open">✅ Salida abierta: ¡vuelve a la jaula!</div>' : '';
      box.innerHTML = '<b>Misiones</b>' + h.missions.map((m) => `<div class="m${m.done ? ' done' : ''}">${m.done ? '✔' : '•'} ${m.label} <em>${m.text}</em></div>`).join('') + extra +
        `<div class="m small">Libres ${h.survivors.free} · capturados ${h.survivors.captured} · a salvo ${h.survivors.home}</div>`;
    } else {
      box.innerHTML = `<b>Objetivo</b><div class="m">Captura a todos los supervivientes antes de que se acabe el tiempo.</div><div class="m small">Libres ${h.survivors.free} · capturados ${h.survivors.captured} · a salvo ${h.survivors.home} · eliminados ${h.survivors.out}</div>`;
    }
    // Estado
    const st = $('status'); let text = '';
    if (h.state === 'captured') text = `Capturado: ${Math.ceil(h.captureLeft)} s para ser rescatado`;
    else if (h.state === 'spectator') text = 'Eres espectador';
    else if (h.state === 'home') text = 'A salvo en la jaula: esperando al resto';
    else if (h.shield > 0) text = `🛡 Tapa activa ${Math.ceil(h.shield)} s`;
    else if (h.immune > 0) text = `Inmune ${Math.ceil(h.immune)} s`;
    else if (h.carrying) text = 'Llevas la chapa → comedero de la jaula';
    st.textContent = text; st.classList.toggle('hidden', !text);
    // Habilidad
    const ab = h.ability, bt = $('btn-ability');
    $('ab-icon').textContent = ab.icon; $('ab-name').textContent = ab.name;
    bt.classList.toggle('ready', ab.ready); bt.classList.toggle('active', ab.active);
    $('ab-cd').style.height = (ab.active ? 0 : Math.round(ab.cdFrac * 100)) + '%';
    bt.title = ab.hint;
    // Arma (impostor) y vida (supervivientes)
    const wp = $('btn-weapon');
    wp.classList.toggle('hidden', h.role !== 'impostor');
    wp.classList.toggle('armed', !!h.armed);
    $('wp-name').textContent = h.armed ? 'Guardar' : 'Sacar arma';
    const hpc = $('hp-chip'); hpc.classList.toggle('hidden', h.role !== 'survivor');
    $('hp-fill').style.width = Math.max(0, h.hp / h.maxHp * 100) + '%';
    $('hp-text').textContent = `♥ ${h.hp}/${h.maxHp}`;
    // Acción contextual
    const act = $('btn-act');
    act.classList.toggle('idle', !h.action); act.classList.toggle('off', !!(h.action && h.action.disabled));
    $('act-label').textContent = h.action ? h.action.label : (h.role === 'impostor' ? 'SACAR ARMA' : 'ACCIÓN');
  }
  flashDamage() { const d = $('dmg-flash'); d.classList.add('on'); setTimeout(() => d.classList.remove('on'), 90); }
  showEnd({ winner, reason, myRole, mine }) {
    const won = (winner === 'survivors') === (myRole === 'survivor');
    $('end-kicker').textContent = won ? '¡VICTORIA!' : 'DERROTA';
    $('end-title').textContent = winner === 'survivors' ? 'Ganaron los supervivientes' : 'Ganaron los impostores';
    const why = { 'all-home': 'Todos los supervivientes que quedaban volvieron a salvo a la jaula.', 'all-eliminated': 'No quedó ningún superviviente en juego.', time: 'Se acabaron los 15 minutos.' }[reason] || '';
    $('end-text').textContent = why + (mine === 'spectator' ? ' Fuiste eliminado.' : '');
    this.overlay('end', true);
  }

  // ---- HUD ----
  setHud(name) { $('hud-name').textContent = name; }
  setZone(z) {
    $('hud-zone').textContent = z;
    if (/secreto|Escondite|Rincón/i.test(z)) this.toast(/secreto/i.test(z) ? '✨ Descubriste: ' + z : '🫥 ' + z);
  }
  setFps(f) { $('hud-fps').textContent = Math.round(f) + ' FPS'; }
  toast(text) {
    const t = $('toast'); t.textContent = text; t.classList.add('show');
    clearTimeout(this._toastT); this._toastT = setTimeout(() => t.classList.remove('show'), 1800);
  }
  setQualityButtons(level) {
    document.querySelectorAll('#quality-seg button').forEach((b) => b.classList.toggle('on', Number(b.dataset.q) === level));
  }
}
