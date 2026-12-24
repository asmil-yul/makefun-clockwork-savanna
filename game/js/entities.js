// entities.js — living things: the explorer, her mechanical ostrich, the townsfolk
// who wander Brasswater, and the wild herds of the plains. Movement + simple AI.

import { dist, rng, inLake, inRiver, onBridge, SOLIDS, WORLD } from './world.js';

export const player = {
  x: 700, y: 1600, vx: 0, vy: 0, face: 1, walkPh: 0, moving: false,
  stamina: 1, mounted: false, target: null, speedNow: 0,
};

// Kito, the wind-up ostrich: faster than feet, toggled with F.
export const mount = { x: 880, y: 1680, face: -1, legPh: 0, bob: 0 };

const VILLAGERS = [
  ['Mayor Nia', '#8e44ad', 'The three giants slept a hundred years. Four Sun-Gears each, child — that is the old recipe.'],
  ['Old Jengo', '#2471a3', 'Gears roll downhill and hide at landmarks. Follow the roads, then leave them.'],
  ['Penda', '#c0392b', 'Tembo first, I say. A walking elephant makes the whole lake crossable.'],
  ['Baraka', '#229954', 'Zuri the giraffe can see every road from her heights. Wake her and the fog gives up.'],
  ['Zawadi', '#b7950b', 'Simba’s mane turns the wind itself. After him, nowhere on the plains is far.'],
  ['Kito’s Keeper', '#a0522d', 'Press F near Kito to ride. Ostriches respect stamina less than you do.'],
  ['Little Amina', '#e67e22', 'I counted twelve gears once. Or was it eleven? Count them again for me!'],
  ['Sefu', '#16a085', 'Brass rings south of town? That is the old checkpoint race. Beat my 90 seconds.'],
];
export const npcs = VILLAGERS.map(([name, color, line], i) => {
  const a = (i / VILLAGERS.length) * Math.PI * 2;
  return {
    name, color, line,
    x: 700 + Math.cos(a) * (120 + (i % 3) * 70), y: 1520 + Math.sin(a) * (95 + (i % 2) * 60),
    hx: 700 + Math.cos(a) * 170, hy: 1520 + Math.sin(a) * 130,
    tx: 0, ty: 0, wait: i * 0.7, face: 1, walkPh: i, moving: false, mayor: i === 0,
  };
});

// Wild herds: zebra-striped grazers and springbok that drift and startle.
const rand = rng(777);
export const wildlife = [];
for (let i = 0; i < 26; i++) {
  const herd = i < 14 ? [2900, 1200] : [1250, 950];
  wildlife.push({
    kind: i % 3 === 0 ? 'bok' : 'zebra',
    x: herd[0] + (rand() - 0.5) * 620, y: herd[1] + (rand() - 0.5) * 420,
    hx: herd[0], hy: herd[1], tx: 0, ty: 0, wait: rand() * 4, face: 1, ph: rand() * 6.28, flee: 0,
  });
}
export const birds = Array.from({ length: 14 }, (_, i) => ({
  x: rand() * WORLD.w, y: rand() * 900, ph: i * 1.7, sp: 26 + rand() * 30,
}));

// Can a body stand here? Water blocks until Tembo wakes (state.wade).
export function blocked(x, y, state) {
  if (x < 36 || y < 36 || x > WORLD.w - 36 || y > WORLD.h - 36) return true;
  if (!state.wade && !onBridge(x, y) && (inRiver(x, y) || inLake(x, y))) return true;
  for (const s of SOLIDS) if (dist(x, y, s.x, s.y) < s.r + 12) return true;
  return false;
}

function slide(e, nx, ny, state) {
  if (!blocked(nx, ny, state)) { e.x = nx; e.y = ny; return; }
  if (nx !== e.x && !blocked(nx, e.y, state)) { e.x = nx; return; }
  if (ny !== e.y && !blocked(e.x, ny, state)) { e.y = ny; return; }
  // Head-on against a round hut or beast: slide along its tangent instead of sticking.
  const dx = nx - e.x, dy = ny - e.y, step = Math.hypot(dx, dy) || 1;
  let near = null, nd = 1e9;
  for (const s of SOLIDS) { const d = dist(e.x, e.y, s.x, s.y) - s.r; if (d < nd) { nd = d; near = s; } }
  if (near && nd < 26) {
    const rx = (e.x - near.x), ry = (e.y - near.y), rl = Math.hypot(rx, ry) || 1;
    for (const sign of [1, -1]) {
      const tx = e.x + (-ry / rl) * sign * step, ty = e.y + (rx / rl) * sign * step;
      if ((tx - e.x) * dx + (ty - e.y) * dy > -step * step * 0.2 && !blocked(tx, ty, state)) {
        e.x = tx; e.y = ty; return;
      }
    }
  }
  for (const a of [0.55, -0.55, 1.1, -1.1]) {
    const ca = Math.cos(a), sa = Math.sin(a);
    const tx = e.x + dx * ca - dy * sa, ty = e.y + dx * sa + dy * ca;
    if (!blocked(tx, ty, state)) { e.x = tx; e.y = ty; return; }
  }
}

// One frame of explorer movement. input: {dx,dy,sprint}; state carries gifts.
export function stepPlayer(dt, input, state) {
  let { dx, dy } = input;
  if (dx === 0 && dy === 0 && player.target) {
    const d = dist(player.x, player.y, player.target.x, player.target.y);
    if (d < 14) player.target = null;
    else { dx = (player.target.x - player.x) / d; dy = (player.target.y - player.y) / d; }
  }
  const len = Math.hypot(dx, dy);
  player.moving = len > 0.01;
  const wantSprint = input.sprint && player.moving && !player.mounted;
  if (wantSprint && player.stamina > 0.02) player.stamina = Math.max(0, player.stamina - dt * 0.30);
  else player.stamina = Math.min(1, player.stamina + dt * (player.moving ? 0.10 : 0.22));
  const sprinting = wantSprint && player.stamina > 0.02;
  let speed = player.mounted ? 355 : sprinting ? 300 : 205;
  if (state.tailwind) speed *= 1.28;                       // Simba's gift
  if (state.wade && (inLake(player.x, player.y) || inRiver(player.x, player.y))) speed *= 0.72;
  player.speedNow = player.moving ? speed : 0;
  if (player.moving) {
    dx /= len; dy /= len;
    if (dx !== 0) player.face = dx > 0 ? 1 : -1;
    slide(player, player.x + dx * speed * dt, player.y + dy * speed * dt, state);
    player.walkPh += dt * (player.mounted ? 13 : sprinting ? 12 : 9);
    if (player.mounted) { mount.x = player.x; mount.y = player.y; mount.face = player.face; mount.legPh = player.walkPh; }
  }
  if (!player.mounted) { // Kito idles, pecking at imaginary gears
    mount.bob += dt * 2.2;
    if (dist(mount.x, mount.y, player.x, player.y) > 520) { mount.x = player.x + 60; mount.y = player.y + 30; }
  }
}

export function stepNpcs(dt, t) {
  for (const n of npcs) {
    n.wait -= dt;
    if (n.wait <= 0 && !n.moving) {
      const a = Math.sin(t * 0.37 + n.walkPh * 9) * 6.28;
      n.tx = n.hx + Math.cos(a) * 130; n.ty = n.hy + Math.sin(a) * 95;
      n.moving = true;
    }
    if (n.moving) {
      const d = dist(n.x, n.y, n.tx, n.ty);
      if (d < 8) { n.moving = false; n.wait = 2.5 + ((n.walkPh * 7) % 3); }
      else {
        n.x += (n.tx - n.x) / d * 52 * dt; n.y += (n.ty - n.y) / d * 52 * dt;
        n.face = n.tx > n.x ? 1 : -1; n.walkPh += dt * 7;
      }
    }
  }
}

export function stepWildlife(dt) {
  for (const w of wildlife) {
    const pd = dist(w.x, w.y, player.x, player.y);
    w.flee = pd < 170 ? 1 : Math.max(0, w.flee - dt * 0.5);
    w.wait -= dt;
    if (w.flee > 0) { w.tx = w.x + (w.x - player.x); w.ty = w.y + (w.y - player.y); w.moving = true; }
    else if (w.wait <= 0 && !w.moving) {
      w.tx = w.hx + Math.sin(w.ph * 13 + performance.now() * 0.00005) * 330;
      w.ty = w.hy + Math.cos(w.ph * 7 + performance.now() * 0.00004) * 230;
      w.moving = true;
    }
    if (w.moving) {
      const d = dist(w.x, w.y, w.tx, w.ty);
      const sp = w.flee > 0 ? 235 : 46;
      if (d < 10) { w.moving = false; w.wait = 3 + (w.ph % 4); }
      else {
        w.x += (w.tx - w.x) / d * sp * dt; w.y += (w.ty - w.y) / d * sp * dt;
        w.face = w.tx > w.x ? 1 : -1; w.ph += dt * (w.flee > 0 ? 14 : 5);
      }
    }
  }
  for (const b of birds) { b.x += b.sp * dt; b.ph += dt * 6; if (b.x > WORLD.w + 60) b.x = -60; }
}
