// Deterministic screenshot scenes, reached with ?shot=cover|night|craft|dawn.
import { createGame } from './game.js';

function stocked(game, values) { Object.assign(game.inventory, values); }

export function applyShot(game, name) {
  game.started = true;
  const p = game.player;
  const cx = game.world.spawn.x, cy = game.world.spawn.y;
  if (name === 'cover') {
    game.day = 2; game.time = 0.70;
    stocked(game, { wood: 7, stone: 4, berry: 5, fiber: 3, meat: 2 });
    p.health = 92; p.hunger = 68; p.x = cx - 30; p.y = cy + 18; game.hasSpear = true;
    game.builds.push({ kind: 'campfire', x: cx + 38, y: cy + 30, fuel: 80 });
    game.builds.push({ kind: 'shelter', x: cx - 86, y: cy - 26, hp: 30 });
    game.wolves.push({ x: cx + 250, y: cy - 40, hp: 34, speed: 60, bite: 0, flash: 0, phase: 1 });
    game.gathered = 9; game.kills = 1;
    game.message = 'Dusk on day 2: fire lit, shelter raised, a wolf tests the light.';
    game.floaters.push({ x: cx - 70, y: cy - 40, text: '+2 wood', color: '#fff3c4', life: 1 });
  } else if (name === 'night') {
    game.day = 3; game.time = 0.90;
    stocked(game, { wood: 4, stone: 2, berry: 2, fiber: 1, meat: 3 });
    p.health = 64; p.hunger = 41; p.x = cx - 10; p.y = cy + 8; game.hasSpear = true;
    game.builds.push({ kind: 'campfire', x: cx + 34, y: cy + 18, fuel: 70 });
    game.builds.push({ kind: 'shelter', x: cx - 78, y: cy - 30, hp: 22 });
    game.wolves.push({ x: cx + 190, y: cy - 70, hp: 38, speed: 62, bite: 0, flash: 0, phase: 2 });
    game.wolves.push({ x: cx - 210, y: cy + 80, hp: 30, speed: 58, bite: 0, flash: 0, phase: 4 });
    game.kills = 3; game.gathered = 14;
    game.message = 'Night: stay in the firelight or spend wood to feed it.';
  } else if (name === 'craft') {
    game.day = 1; game.time = 0.62;
    stocked(game, { wood: 6, stone: 3, berry: 4, fiber: 2, meat: 1 });
    p.health = 100; p.hunger = 76; p.x = cx + 10; p.y = cy + 6;
    game.builds.push({ kind: 'shelter', x: cx + 82, y: cy - 34, hp: 30 });
    game.gathered = 7;
    game.message = 'Enough for a campfire: press 1 before the light goes.';
    game.floaters.push({ x: cx + 90, y: cy - 70, text: 'Shelter wall built', color: '#ffe9a8', life: 1 });
  } else if (name === 'dawn') {
    game.day = 4; game.time = 0.24; game.rain = 0.8;
    stocked(game, { wood: 5, stone: 5, berry: 6, fiber: 4, meat: 2 });
    p.health = 88; p.hunger = 58; p.x = cx - 44; p.y = cy + 26; game.hasSpear = true;
    game.builds.push({ kind: 'campfire', x: cx + 30, y: cy + 22, fuel: 45 });
    game.builds.push({ kind: 'shelter', x: cx - 92, y: cy - 20, hp: 30 });
    game.wolves.push({ x: cx + 280, y: cy + 90, hp: 42, speed: 64, bite: 0, flash: 0, phase: 3 });
    game.kills = 5; game.gathered = 21;
    game.message = 'Dawn rain: berries picked, fire low, wolves fading east.';
    game.floaters.push({ x: cx - 90, y: cy - 30, text: '+2 berry', color: '#ffc7da', life: 1 });
  }
  game.camera.x = Math.max(0, Math.min(game.world.width - 960, p.x - 480));
  game.camera.y = Math.max(0, Math.min(game.world.height - 640, p.y - 320));
  return game;
}

export function gameForShot(name, seed) {
  return applyShot(createGame(seed), name);
}
