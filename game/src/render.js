// Canvas rendering: island, castaway, wolves, firelight and weather.
import { PALETTE as P, TILE, VIEW, WORLD } from './config.js';
import { clamp, lerp } from './random.js';
import { isNight } from './game.js';

function daylight(game) {
  const t = game.time;
  if (t > 0.25 && t < 0.72) return 1;
  if (t >= 0.72 && t < 0.82) return lerp(1, 0.12, (t - 0.72) / 0.10);
  if (t >= 0.16 && t <= 0.25) return lerp(0.12, 1, (t - 0.16) / 0.09);
  return 0.12;
}

function drawTiles(ctx, game) {
  const cam = game.camera;
  const x0 = Math.max(0, Math.floor(cam.x / TILE)), x1 = Math.min(WORLD.cols - 1, x0 + 32);
  const y0 = Math.max(0, Math.floor(cam.y / TILE)), y1 = Math.min(WORLD.rows - 1, y0 + 22);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const tile = game.world.tiles[y][x];
    const sx = x * TILE - cam.x, sy = y * TILE - cam.y;
    ctx.fillStyle = tile.kind === 'water' ? P.deepWater : tile.kind === 'pond' ? P.water : tile.kind === 'sand' ? P.sand
      : tile.shade < 0.33 ? P.grassA : tile.shade < 0.66 ? P.grassB : P.grassC;
    ctx.fillRect(sx, sy, TILE + 1, TILE + 1);
    if (tile.kind === 'grass' && tile.shade > 0.86) {
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(sx + 7, sy + 20, 3, 6); ctx.fillRect(sx + 20, sy + 9, 3, 6);
    }
    if ((tile.kind === 'water' || tile.kind === 'pond') && tile.shade > 0.6) {
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx + 5, sy + 18); ctx.lineTo(sx + 18, sy + 18); ctx.stroke();
    }
  }
}

function shadow(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(20,35,20,0.25)';
  ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.32, 0, 0, Math.PI * 2); ctx.fill();
}

function drawNode(ctx, game, n, t) {
  const x = n.x - game.camera.x, y = n.y - game.camera.y;
  if (x < -60 || y < -80 || x > VIEW.width + 60 || y > VIEW.height + 60) return;
  const sway = Math.sin(t * 1.6 + n.sway) * 1.6;
  if (n.kind === 'stump') {
    shadow(ctx, x, y + 8, 10);
    ctx.fillStyle = P.trunk; ctx.fillRect(x - 7, y - 2, 14, 10);
    ctx.fillStyle = '#a87c50'; ctx.beginPath(); ctx.ellipse(x, y - 2, 7, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (n.kind === 'tree' || n.kind === 'pine') {
    shadow(ctx, x, y + 10, 15);
    ctx.fillStyle = P.trunk; ctx.fillRect(x - 3, y - 8, 6, 18);
    if (n.kind === 'pine') {
      ctx.fillStyle = P.pine;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(x + sway, y - 38 + i * 11); ctx.lineTo(x - 17 + i * 3, y - 12 + i * 10); ctx.lineTo(x + 17 - i * 3, y - 12 + i * 10); ctx.closePath(); ctx.fill();
      }
    } else {
      ctx.fillStyle = P.leafDark; ctx.beginPath(); ctx.arc(x + sway, y - 22, 19, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = P.leaf; ctx.beginPath(); ctx.arc(x - 8 + sway, y - 28, 13, 0, Math.PI * 2); ctx.arc(x + 9 + sway, y - 27, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e2a63d'; ctx.beginPath(); ctx.arc(x - 5 + sway, y - 24, 2.4, 0, Math.PI * 2); ctx.arc(x + 8 + sway, y - 19, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (n.kind === 'rock') {
    shadow(ctx, x, y + 7, 13);
    ctx.fillStyle = P.rockDark; ctx.beginPath(); ctx.moveTo(x - 14, y + 7); ctx.lineTo(x - 8, y - 8); ctx.lineTo(x + 5, y - 13); ctx.lineTo(x + 15, y + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = P.rock; ctx.beginPath(); ctx.moveTo(x - 8, y - 8); ctx.lineTo(x + 5, y - 13); ctx.lineTo(x + 9, y - 2); ctx.lineTo(x - 3, y - 1); ctx.closePath(); ctx.fill();
  } else if (n.kind === 'bush') {
    shadow(ctx, x, y + 7, 12);
    ctx.fillStyle = P.leafDark; ctx.beginPath(); ctx.arc(x, y - 4, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.leaf; ctx.beginPath(); ctx.arc(x - 6, y - 8, 8, 0, Math.PI * 2); ctx.arc(x + 7, y - 7, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.berry;
    for (const [dx, dy] of [[-7, -7], [2, -11], [8, -4], [-2, -2]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 2.5, 0, Math.PI * 2); ctx.fill(); }
  } else if (n.kind === 'flowers') {
    ctx.fillStyle = P.flower;
    for (const [dx, dy] of [[-7, 2], [0, -3], [8, 3]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(x, y - 3, 1.4, 0, Math.PI * 2); ctx.fill();
  }
  if (n.hp < n.maxHp && n.hp > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x - 13, y - 46, 26, 4);
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(x - 13, y - 46, 26 * (n.hp / n.maxHp), 4);
  }
}

function drawBuild(ctx, game, b, t) {
  const x = b.x - game.camera.x, y = b.y - game.camera.y;
  if (b.kind === 'shelter') {
    shadow(ctx, x, y + 12, 24);
    ctx.fillStyle = P.woodDark; ctx.fillRect(x - 24, y - 18, 48, 30);
    ctx.fillStyle = P.woodWall;
    for (let i = 0; i < 4; i++) ctx.fillRect(x - 24, y - 18 + i * 8, 48, 5);
    ctx.fillStyle = '#5d3c20'; ctx.beginPath(); ctx.moveTo(x - 28, y - 18); ctx.lineTo(x, y - 34); ctx.lineTo(x + 28, y - 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2d1d10'; ctx.fillRect(x - 6, y - 4, 12, 16);
    return;
  }
  // Campfire with animated flame.
  shadow(ctx, x, y + 8, 15);
  ctx.fillStyle = P.rockDark;
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 13, y + 4 + Math.sin(a) * 5, 3.4, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = P.trunk; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x - 10, y + 6); ctx.lineTo(x + 10, y + 2); ctx.moveTo(x + 10, y + 7); ctx.lineTo(x - 9, y + 1); ctx.stroke();
  if (b.fuel > 0) {
    const flick = Math.sin(t * 11) * 2;
    ctx.fillStyle = P.ember; ctx.beginPath(); ctx.moveTo(x, y - 20 + flick); ctx.lineTo(x - 8, y + 3); ctx.lineTo(x + 8, y + 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = P.fire; ctx.beginPath(); ctx.moveTo(x, y - 12 + flick); ctx.lineTo(x - 5, y + 3); ctx.lineTo(x + 5, y + 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(x, y - 2, 3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPlayer(ctx, game, t) {
  const p = game.player;
  const x = p.x - game.camera.x, y = p.y - game.camera.y;
  const bob = Math.sin(p.step) * 1.6;
  shadow(ctx, x, y + 13, 12);
  ctx.fillStyle = P.pants; ctx.fillRect(x - 6, y + 4 + bob * 0.2, 5, 10); ctx.fillRect(x + 2, y + 4 - bob * 0.2, 5, 10);
  ctx.fillStyle = p.hurt > 0.4 ? '#e07a5f' : P.coat;
  ctx.beginPath(); ctx.roundRect(x - 8, y - 10 + bob * 0.3, 16, 16, 5); ctx.fill();
  ctx.fillStyle = P.scarf; ctx.fillRect(x - 7, y - 11 + bob * 0.3, 14, 4);
  ctx.fillStyle = P.skin; ctx.beginPath(); ctx.arc(x, y - 17 + bob * 0.3, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3220'; ctx.beginPath(); ctx.arc(x, y - 20 + bob * 0.3, 7, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#26313d'; ctx.fillRect(x + p.face * 3 - 1, y - 17 + bob * 0.3, 2, 2);
  const swing = p.swing > 0 ? Math.sin((0.22 - p.swing) / 0.22 * Math.PI) * 0.7 : 0;
  ctx.save(); ctx.translate(x + p.face * 8, y - 4); ctx.rotate(p.face * (0.5 + swing));
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.face * (game.hasSpear ? 26 : 15), 7); ctx.stroke();
  if (game.hasSpear) { ctx.fillStyle = '#d7dee6'; ctx.beginPath(); ctx.moveTo(p.face * 26, 7); ctx.lineTo(p.face * 33, 4); ctx.lineTo(p.face * 27, 11); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}

function drawWolf(ctx, game, w, t) {
  const x = w.x - game.camera.x, y = w.y - game.camera.y;
  if (x < -70 || y < -70 || x > VIEW.width + 70 || y > VIEW.height + 70) return;
  const face = game.player.x >= w.x ? 1 : -1;
  const run = Math.sin(t * 12 + w.phase) * 2;
  shadow(ctx, x, y + 9, 15);
  ctx.fillStyle = w.flash > 0 ? '#e8e2d4' : P.wolf;
  ctx.beginPath(); ctx.ellipse(x, y, 17, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + face * 16, y - 5, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.wolfDark;
  ctx.beginPath(); ctx.moveTo(x + face * 13, y - 11); ctx.lineTo(x + face * 16, y - 17); ctx.lineTo(x + face * 19, y - 11); ctx.closePath(); ctx.fill();
  ctx.fillRect(x - 11, y + 6 + run * 0.3, 4, 8); ctx.fillRect(x + 7, y + 6 - run * 0.3, 4, 8);
  ctx.strokeStyle = P.wolfDark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - face * 16, y - 2); ctx.lineTo(x - face * 25, y - 7 + run); ctx.stroke();
  ctx.fillStyle = isNight(game) ? '#ffd76a' : '#26313d';
  ctx.beginPath(); ctx.arc(x + face * 18, y - 6, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x - 15, y - 24, 30, 4);
  ctx.fillStyle = '#e05b2a'; ctx.fillRect(x - 15, y - 24, 30 * clamp(w.hp / 40, 0, 1), 4);
}

function drawLighting(ctx, game, t) {
  const light = daylight(game);
  if (light < 0.98) {
    ctx.fillStyle = `rgba(16,24,58,${(1 - light) * 0.62})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  if (game.time > 0.68 && game.time < 0.84) {
    ctx.fillStyle = 'rgba(242,120,60,0.14)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const b of game.builds) {
    if (b.kind !== 'campfire' || b.fuel <= 0) continue;
    const x = b.x - game.camera.x, y = b.y - game.camera.y;
    const r = 120 + Math.sin(t * 7) * 8;
    const grad = ctx.createRadialGradient(x, y, 8, x, y, r);
    grad.addColorStop(0, 'rgba(255,190,90,0.34)'); grad.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (game.rain > 0.05) {
    ctx.strokeStyle = `rgba(200,225,255,${0.35 * game.rain})`; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 70; i++) {
      const x = (i * 137 + t * 260) % VIEW.width, y = (i * 89 + t * 420) % VIEW.height;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 13);
    }
    ctx.stroke();
  }
  const grad = ctx.createRadialGradient(480, 320, 330, 480, 320, 640);
  grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(10,18,12,0.28)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

export function render(ctx, game, t) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawTiles(ctx, game);
  const sorted = [...game.world.nodes].sort((a, b) => a.y - b.y);
  for (const n of sorted) drawNode(ctx, game, n, t);
  for (const b of game.builds) drawBuild(ctx, game, b, t);
  for (const w of game.wolves) drawWolf(ctx, game, w, t);
  drawPlayer(ctx, game, t);
  for (const pt of game.particles) {
    ctx.globalAlpha = clamp(pt.life * 1.6, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - game.camera.x, pt.y - game.camera.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  ctx.font = '700 14px system-ui, sans-serif'; ctx.textAlign = 'center';
  for (const f of game.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.fillStyle = 'rgba(20,26,18,0.55)';
    const w = ctx.measureText(f.text).width + 12;
    ctx.beginPath(); ctx.roundRect(f.x - game.camera.x - w / 2, f.y - game.camera.y - 12, w, 19, 8); ctx.fill();
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x - game.camera.x, f.y - game.camera.y + 2);
  }
  ctx.globalAlpha = 1;
  drawLighting(ctx, game, t);
}
