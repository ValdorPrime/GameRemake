import { Game } from './core/Game.js';

const game = new Game(document.querySelector('#game'));
const menu = document.querySelector('#menu');
const controls = document.querySelector('#controls');
const hud = document.querySelector('#hud');
const nameInput = document.querySelector('#playerName');

document.querySelector('#start').addEventListener('click', () => {
  const name = (nameInput.value || 'Cuy aventurero').trim().slice(0, 14);
  game.start(name);
  menu.hidden = true;
  controls.hidden = false;
  hud.hidden = false;
});
window.addEventListener('resize', () => game.resize());
game.resize();
game.run();
