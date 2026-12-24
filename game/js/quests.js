// quests.js — the repair chain: meet the Mayor, gather twelve Sun-Gears,
// wake Tembo, Zuri and Simba in any order you can reach them, then celebrate.
// Also the optional checkpoint race and the discovery ledger.

import { BEASTS, GEARS, RACE_RINGS, WORLD, dist } from './world.js';

export const state = {
  metMayor: false,
  gearsHeld: 0, gearsTaken: new Set(), gearsTotalFound: 0,
  awake: { elephant: false, giraffe: false, lion: false },
  wade: false,        // Tembo's gift
  fullMap: false,     // Zuri's gift
  tailwind: false,    // Simba's gift
  won: false, startedAt: 0, finishedAt: 0,
  race: { active: false, next: 0, t: 0, best: null },
  discovered: new Set(),
};

export const CELL = 300;
export const CELLS_X = Math.ceil(WORLD.w / CELL), CELLS_Y = Math.ceil(WORLD.h / CELL);
export function markDiscovered(x, y) {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const cx = Math.floor(x / CELL) + dx, cy = Math.floor(y / CELL) + dy;
    if (cx >= 0 && cy >= 0 && cx < CELLS_X && cy < CELLS_Y) state.discovered.add(cy * CELLS_X + cx);
  }
}
export function discoveryPct() {
  if (state.fullMap) return 100;
  return Math.round(100 * state.discovered.size / (CELLS_X * CELLS_Y));
}

// The current objective, its marker position, and the tracker line for the HUD.
export function objective() {
  if (!state.metMayor)
    return { title: 'Meet Mayor Nia', detail: 'She waits by the well in Brasswater Town. Press E to talk.', x: 700, y: 1450 };
  const sleeping = BEASTS.filter(b => !state.awake[b.id]);
  if (sleeping.length === 0)
    return { title: 'The savanna sings again', detail: 'All three giants are awake. Explore, race, enjoy the evening.', x: null, y: null };
  if (state.gearsHeld >= 4) {
    const b = sleeping[0];
    return { title: `Wake ${b.name.split(' the ')[0]}`, detail: `You carry ${state.gearsHeld} Sun-Gears. Stand close and press E.`, x: b.x, y: b.y };
  }
  // Point at the nearest gear still hiding.
  let best = null, bd = 1e18;
  GEARS.forEach((g, i) => { if (!state.gearsTaken.has(i)) { const d = dist(lastX, lastY, g.x, g.y); if (d < bd) { bd = d; best = g; } } });
  const next = sleeping[0].name.split(' the ')[0];
  return {
    title: `Find Sun-Gears for ${next} (${state.gearsHeld}/4)`,
    detail: best ? `A gear glints near ${best.where}. Twelve hide at landmarks across the savanna.` : 'Every gear is found.',
    x: best ? best.x : null, y: best ? best.y : null,
  };
}
let lastX = 700, lastY = 1600;
export function notePlayerPos(x, y) { lastX = x; lastY = y; }

// Touch a gear to pocket it. Returns the gear index collected, or -1.
export function collectGears(x, y) {
  for (let i = 0; i < GEARS.length; i++) {
    if (!state.gearsTaken.has(i) && dist(x, y, GEARS[i].x, GEARS[i].y) < 42) {
      state.gearsTaken.add(i); state.gearsHeld++; state.gearsTotalFound++;
      return i;
    }
  }
  return -1;
}

// Try to wake the beast the player stands beside. Returns a result string.
export function tryRepair(x, y) {
  for (const b of BEASTS) {
    if (dist(x, y, b.x, b.y) > b.r + 95) continue;
    if (state.awake[b.id]) return { beast: b, kind: 'awake' };
    if (state.gearsHeld < 4) return { beast: b, kind: 'need', missing: 4 - state.gearsHeld };
    state.gearsHeld -= 4;
    state.awake[b.id] = true;
    if (b.id === 'elephant') state.wade = true;
    if (b.id === 'giraffe') state.fullMap = true;
    if (b.id === 'lion') state.tailwind = true;
    if (BEASTS.every(k => state.awake[k.id])) { state.won = true; state.finishedAt = performance.now(); }
    return { beast: b, kind: 'woke' };
  }
  return null;
}

// Checkpoint race: touch rings in order; touching ring 0 starts the clock.
export function stepRace(x, y, dt) {
  const r = state.race;
  if (r.active) r.t += dt;
  const ring = RACE_RINGS[r.next];
  if (dist(x, y, ring[0], ring[1]) > 58) return null;
  if (!r.active && r.next === 0) { r.active = true; r.t = 0; r.next = 1; return 'start'; }
  if (r.active) {
    r.next++;
    if (r.next >= RACE_RINGS.length) {
      r.active = false; r.next = 0;
      const t = r.t;
      if (r.best === null || t < r.best) r.best = t;
      return { kind: 'finish', t, best: r.best };
    }
    return 'ring';
  }
  return null;
}

export function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
