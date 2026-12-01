// Boot: wire input, HUD and the render loop; support screenshot scenes.
import { VIEW } from './config.js';
import { createGame, craft, update } from './game.js';
import { createInput, endFrame } from './input.js';
import { render } from './render.js';
import { buildHud, updateHud } from './hud.js';
import { gameForShot } from './shots.js';

const canvas = document.querySelector('#game');
canvas.width = VIEW.width; canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
let game = shot ? gameForShot(shot, seed) : createGame(seed);
const input = createInput(canvas);
const hud = buildHud(document.querySelector('#hud'), (recipe) => { if (game.started) craft(game, recipe); });
const overlay = document.querySelector('#overlay');
const startButton = document.querySelector('#start');

function syncOverlay() {
  overlay.hidden = game.started && !game.over;
  if (game.over) {
    overlay.querySelector('h1').textContent = 'The island wins this time';
    overlay.querySelector('p').textContent = game.message;
    startButton.textContent = 'Try again (R)';
  }
}
startButton.addEventListener('click', () => {
  if (game.over) game = createGame(seed);
  game.started = true; syncOverlay();
});
syncOverlay();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (input.pressed.has('r') && game.over) { game = createGame(seed); game.started = true; }
  update(game, input, dt);
  render(ctx, game, now / 1000);
  updateHud(hud, game);
  syncOverlay();
  endFrame(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
