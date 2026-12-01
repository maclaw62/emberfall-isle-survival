// Game state and rules: gather by day, build before dark, survive the wolves.
import { DAY_LENGTH, RECIPES, START_TIME } from './config.js';
import { generateWorld, isWalkable } from './world.js';
import { clamp, dist, makeRandom } from './random.js';

export function createGame(seed = 7) {
  const world = generateWorld(seed);
  return {
    seed, world, rand: makeRandom(seed * 31 + 5),
    time: START_TIME, day: 1, elapsed: 0,
    started: false, over: false, message: 'Gather wood and stone before dark.',
    player: {
      x: world.spawn.x, y: world.spawn.y, vx: 0, vy: 0, face: 1,
      health: 100, hunger: 86, stamina: 100, hurt: 0, swing: 0, step: 0,
    },
    inventory: { wood: 0, stone: 0, berry: 0, fiber: 0, meat: 0 },
    hasSpear: false, meals: 0,
    builds: [], wolves: [], particles: [], floaters: [], drops: [],
    wolfTimer: 4, rain: 0, kills: 0, gathered: 0,
    camera: { x: 0, y: 0 },
  };
}

export function isNight(game) { return game.time > 0.78 || game.time < 0.22; }
export function clockLabel(game) {
  const mins = Math.floor(game.time * 24 * 60);
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  return `Day ${game.day} · ${hh}:${mm}`;
}

function solids(game) {
  const list = game.builds.filter(b => b.kind === 'shelter').map(b => ({ x: b.x, y: b.y, r: 15 }));
  for (const n of game.world.nodes) if (n.hp > 0 && (n.kind === 'tree' || n.kind === 'pine' || n.kind === 'rock')) list.push({ x: n.x, y: n.y + 6, r: 11 });
  return list;
}

function addFloater(game, x, y, text, color) {
  game.floaters.push({ x, y, text, color, life: 1.1 });
}
function burst(game, x, y, color, n = 6) {
  for (let i = 0; i < n; i++) game.particles.push({
    x, y, vx: game.rand.range(-40, 40), vy: game.rand.range(-55, 5), life: game.rand.range(0.3, 0.7), color, size: game.rand.range(2, 4),
  });
}

function gather(game, node) {
  node.hp -= 1;
  game.player.swing = 0.22;
  burst(game, node.x, node.y - 6, node.kind === 'rock' ? '#c9d1d9' : '#8fce6a', 5);
  if (node.hp > 0) return;
  game.gathered += 1;
  const gains = { tree: ['wood', 2], pine: ['wood', 2], rock: ['stone', 2], bush: ['berry', 2], flowers: ['fiber', 1] };
  const [item, count] = gains[node.kind] || ['wood', 1];
  game.inventory[item] += count;
  if (node.kind === 'bush' && game.rand.chance(0.5)) game.inventory.fiber += 1;
  addFloater(game, node.x, node.y - 22, `+${count} ${item}`, '#fff3c4');
  if (node.kind === 'tree' || node.kind === 'pine') node.kind = 'stump';
}

function nearestNode(game, range) {
  let best = null, bestD = range;
  for (const n of game.world.nodes) {
    if (n.hp <= 0) continue;
    const d = dist(game.player.x, game.player.y, n.x, n.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

export function canCraft(game, recipe) {
  return Object.entries(recipe.cost).every(([item, n]) => game.inventory[item] >= n);
}

export function craft(game, recipe) {
  if (!canCraft(game, recipe)) { game.message = `Need more for ${recipe.name}.`; return false; }
  for (const [item, n] of Object.entries(recipe.cost)) game.inventory[item] -= n;
  const p = game.player;
  if (recipe.id === 'campfire') game.builds.push({ kind: 'campfire', x: p.x + p.face * 26, y: p.y + 10, fuel: 90 });
  if (recipe.id === 'shelter') game.builds.push({ kind: 'shelter', x: p.x + p.face * 30, y: p.y - 4, hp: 30 });
  if (recipe.id === 'spear') game.hasSpear = true;
  if (recipe.id === 'meal') { game.meals += 1; p.hunger = clamp(p.hunger + 45, 0, 100); p.health = clamp(p.health + 8, 0, 100); }
  game.message = recipe.id === 'meal' ? 'Warm meal eaten. Hunger eased.' : `${recipe.name} ready.`;
  addFloater(game, p.x, p.y - 30, recipe.name, '#ffe9a8');
  return true;
}

function spawnWolf(game) {
  const angle = game.rand.range(0, Math.PI * 2);
  const x = clamp(game.player.x + Math.cos(angle) * 330, 40, game.world.width - 40);
  const y = clamp(game.player.y + Math.sin(angle) * 260, 40, game.world.height - 40);
  game.wolves.push({ x, y, hp: 26 + game.day * 4, speed: game.rand.range(52, 68), bite: 0, flash: 0, phase: game.rand.range(0, 6) });
}

function hitWolf(game, wolf) {
  wolf.hp -= game.hasSpear ? 15 : 8;
  wolf.flash = 0.15;
  game.player.swing = 0.22;
  burst(game, wolf.x, wolf.y - 8, '#e8e2d4', 5);
  if (wolf.hp <= 0) {
    wolf.dead = true; game.kills += 1; game.inventory.meat += 1;
    addFloater(game, wolf.x, wolf.y - 24, '+1 meat', '#ffd9c9');
  }
}

export function update(game, input, dt) {
  if (!game.started || game.over) return;
  const p = game.player;
  game.elapsed += dt;
  const before = game.time;
  game.time = (game.time + dt / DAY_LENGTH) % 1;
  if (game.time < before) { game.day += 1; game.message = `Dawn of day ${game.day}. The island resets its hunger.`; }
  game.rain = Math.max(0, game.rain - dt * 0.02);
  if (game.rand.chance(dt * 0.004)) game.rain = 1;

  // Movement with sprint stamina.
  let mx = 0, my = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) mx -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) mx += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) my -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) my += 1;
  const len = Math.hypot(mx, my) || 1;
  const sprint = input.keys.has('shift') && p.stamina > 2;
  const speed = sprint ? 168 : 112;
  if (mx || my) {
    p.face = mx < 0 ? -1 : mx > 0 ? 1 : p.face;
    p.step += dt * (sprint ? 11 : 8);
    const nx = p.x + (mx / len) * speed * dt, ny = p.y + (my / len) * speed * dt;
    const blockers = solids(game);
    if (isWalkable(game.world, nx, p.y, blockers)) p.x = nx;
    if (isWalkable(game.world, p.x, ny, blockers)) p.y = ny;
    p.stamina = clamp(p.stamina + (sprint ? -26 : 10) * dt, 0, 100);
  } else p.stamina = clamp(p.stamina + 16 * dt, 0, 100);

  // Gather or fight with E / click.
  if (input.pressed.has('e') || input.clicked) {
    const wolf = game.wolves.find(w => !w.dead && dist(p.x, p.y, w.x, w.y) < (game.hasSpear ? 58 : 42));
    if (wolf) hitWolf(game, wolf);
    else { const node = nearestNode(game, 46); if (node) gather(game, node); }
  }
  if (input.pressed.has('q') && game.inventory.berry > 0) {
    game.inventory.berry -= 1; p.hunger = clamp(p.hunger + 14, 0, 100);
    addFloater(game, p.x, p.y - 28, '+14 hunger', '#ffc7da');
  }
  for (const recipe of RECIPES) if (input.pressed.has(recipe.key)) craft(game, recipe);
  if (input.pressed.has('f')) {
    const fire = game.builds.find(b => b.kind === 'campfire' && dist(p.x, p.y, b.x, b.y) < 60);
    if (fire && game.inventory.wood > 0) { game.inventory.wood -= 1; fire.fuel += 35; game.message = 'Fire fed. Wolves keep their distance.'; }
  }

  // Hunger, healing and firelight.
  p.hunger = clamp(p.hunger - dt * (game.rain > 0.4 ? 0.55 : 0.42), 0, 100);
  const nearFire = game.builds.some(b => b.kind === 'campfire' && b.fuel > 0 && dist(p.x, p.y, b.x, b.y) < 78);
  if (p.hunger <= 0) p.health -= dt * 2.2;
  else if (nearFire && p.hunger > 25) p.health = clamp(p.health + dt * 2.4, 0, 100);
  for (const b of game.builds) if (b.kind === 'campfire') b.fuel = Math.max(0, b.fuel - dt);
  p.hurt = Math.max(0, p.hurt - dt * 3);
  p.swing = Math.max(0, p.swing - dt);

  // Wolves hunt at night and shy away from a lit fire.
  if (isNight(game)) {
    game.wolfTimer -= dt;
    if (game.wolfTimer <= 0 && game.wolves.filter(w => !w.dead).length < 2 + game.day) { spawnWolf(game); game.wolfTimer = game.rand.range(5, 9); }
  }
  for (const wolf of game.wolves) {
    if (wolf.dead) continue;
    wolf.flash = Math.max(0, wolf.flash - dt);
    wolf.bite = Math.max(0, wolf.bite - dt);
    const d = dist(wolf.x, wolf.y, p.x, p.y);
    const fireNear = game.builds.some(b => b.kind === 'campfire' && b.fuel > 0 && dist(wolf.x, wolf.y, b.x, b.y) < 95);
    const fleeing = !isNight(game) || (fireNear && d > 46);
    const dir = fleeing ? -1 : 1;
    const vx = ((p.x - wolf.x) / (d || 1)) * wolf.speed * dir;
    const vy = ((p.y - wolf.y) / (d || 1)) * wolf.speed * dir;
    const blockers = solids(game);
    if (isWalkable(game.world, wolf.x + vx * dt, wolf.y, blockers)) wolf.x += vx * dt;
    if (isWalkable(game.world, wolf.x, wolf.y + vy * dt, blockers)) wolf.y += vy * dt;
    if (d < 30 && wolf.bite <= 0 && !fleeing) {
      wolf.bite = 0.9; p.health -= 7; p.hurt = 1;
      addFloater(game, p.x, p.y - 30, '-7 health', '#ffb3a3');
    }
  }
  game.wolves = game.wolves.filter(w => !w.dead && dist(w.x, w.y, p.x, p.y) < 900);

  for (const pt of game.particles) { pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 90 * dt; }
  game.particles = game.particles.filter(pt => pt.life > 0);
  for (const f of game.floaters) { f.life -= dt; f.y -= 22 * dt; }
  game.floaters = game.floaters.filter(f => f.life > 0);

  if (p.health <= 0) { game.over = true; game.message = `The island keeps day ${game.day}. Press R to try again.`; }
  game.camera.x = clamp(p.x - 480, 0, Math.max(0, game.world.width - 960));
  game.camera.y = clamp(p.y - 320, 0, Math.max(0, game.world.height - 640));
}

export function objective(game) {
  if (game.over) return 'Press R to restart';
  if (game.builds.some(b => b.kind === 'campfire')) return isNight(game) ? 'Stay near firelight. Feed it with F.' : 'Build a shelter wall and a spear.';
  if (game.inventory.wood >= 3 && game.inventory.stone >= 2) return 'Press 1 to build a campfire.';
  return 'Gather 3 wood and 2 stone before dark.';
}
