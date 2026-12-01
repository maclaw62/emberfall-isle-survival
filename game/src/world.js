// World generation: one small island with woods, a pond, rocks and berry scrub.
import { TILE, WORLD } from './config.js';
import { makeRandom, dist } from './random.js';

export function generateWorld(seed) {
  const rand = makeRandom(seed);
  const tiles = [];
  const cx = WORLD.cols / 2, cy = WORLD.rows / 2;
  for (let y = 0; y < WORLD.rows; y++) {
    const row = [];
    for (let x = 0; x < WORLD.cols; x++) {
      const d = dist(x, y, cx, cy) / (WORLD.cols / 2);
      const wobble = Math.sin(x * 0.7 + seed) * 0.04 + Math.cos(y * 0.9) * 0.04;
      let kind = 'grass';
      if (d + wobble > 0.98) kind = 'water';
      else if (d + wobble > 0.88) kind = 'sand';
      row.push({ kind, shade: rand.next() });
    }
    tiles.push(row);
  }
  // A pond west of the clearing.
  for (let y = 0; y < WORLD.rows; y++) for (let x = 0; x < WORLD.cols; x++) {
    if (dist(x, y, cx - 11, cy + 5) < 3.4 && tiles[y][x].kind === 'grass') tiles[y][x].kind = 'pond';
  }

  const nodes = [];
  const clear = (x, y) => dist(x, y, cx, cy) > 3.2;
  const place = (kind, count, hp) => {
    let placed = 0, guard = 0;
    while (placed < count && guard++ < 4000) {
      const x = rand.int(2, WORLD.cols - 3), y = rand.int(2, WORLD.rows - 3);
      if (tiles[y][x].kind !== 'grass' || !clear(x, y)) continue;
      if (nodes.some(n => dist(n.tx, n.ty, x, y) < 1.6)) continue;
      nodes.push({ kind, tx: x, ty: y, x: x * TILE + 16, y: y * TILE + 16, hp, maxHp: hp, sway: rand.range(0, 6.28), variant: rand.int(0, 2) });
      placed++;
    }
  };
  place('tree', 46, 3);
  place('pine', 16, 3);
  place('rock', 18, 3);
  place('bush', 20, 2);
  place('flowers', 14, 1);

  return {
    tiles, nodes,
    width: WORLD.cols * TILE, height: WORLD.rows * TILE,
    spawn: { x: cx * TILE, y: cy * TILE },
  };
}

export function tileAt(world, px, py) {
  const x = Math.floor(px / TILE), y = Math.floor(py / TILE);
  if (x < 0 || y < 0 || x >= WORLD.cols || y >= WORLD.rows) return { kind: 'water', shade: 0 };
  return world.tiles[y][x];
}

export function isWalkable(world, px, py, solids) {
  const kind = tileAt(world, px, py).kind;
  if (kind === 'water' || kind === 'pond') return false;
  for (const s of solids) if (dist(px, py, s.x, s.y) < s.r) return false;
  return true;
}
