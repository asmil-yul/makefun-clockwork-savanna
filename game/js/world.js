// world.js — the savanna itself: regions, roads, river, lake, town, scatter,
// Sun-Gear hiding places and the three sleeping brass beasts. Pure data +
// geometry helpers; nothing here draws or listens to input.

export const WORLD = { w: 3600, h: 2400 };

// Deterministic scatter so every visit (and every screenshot) sees the same land.
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export const REGIONS = [
  { id: 'town',    name: 'Brasswater Town',  x: 700,  y: 1520, r: 430, tint: '#e8b96a', blurb: 'Home of the gear-keepers' },
  { id: 'wood',    name: 'Gearwood',         x: 920,  y: 590,  r: 470, tint: '#9db45c', blurb: 'Acacias grown around old axles' },
  { id: 'flats',   name: 'Mirror Flats',     x: 1980, y: 1760, r: 500, tint: '#e6cf8e', blurb: 'The lake that remembers the sky' },
  { id: 'heights', name: 'Giraffe Heights',  x: 2680, y: 620,  r: 500, tint: '#dfa75e', blurb: 'Where the tall one watches' },
  { id: 'plains',  name: 'Lionwind Plains',  x: 3050, y: 1680, r: 520, tint: '#eac078', blurb: 'Grass that runs with the wind' },
];

// The river runs south from the hills into Mirror Lake. One plank bridge crosses it.
export const RIVER = [
  [1560, -60], [1620, 320], [1540, 700], [1660, 1040], [1760, 1380], [1900, 1660],
];
export const BRIDGE = { x: 1660, y: 1040, w: 190, h: 74 };
export const LAKE = { x: 1980, y: 1900, rx: 430, ry: 250 };

// Dirt roads tying the five regions into one explorable loop, with spurs to each beast.
export const ROADS = [
  [[700, 1520], [760, 1180], [860, 880], [920, 590]],                       // town -> Gearwood
  [[700, 1520], [1080, 1560], [1420, 1640], [1720, 1720]],                 // town -> Mirror Flats
  [[920, 590], [1300, 560], [1660, 700], [1660, 1040]],                    // Gearwood -> bridge (west bank)
  [[1660, 1040], [2050, 920], [2400, 760], [2680, 620]],                   // bridge -> Giraffe Heights
  [[2680, 620], [2920, 1020], [3050, 1400], [3050, 1680]],                 // Heights -> Lionwind
  [[3050, 1680], [2620, 1800], [2260, 1820]],                              // Lionwind -> lake east shore
  [[700, 1520], [1120, 1300], [1460, 1140], [1660, 1040]],                 // town -> bridge shortcut
  [[1980, 1640], [2060, 1500]],                                            // flats -> elephant
  [[2680, 620], [2620, 520]],                                              // heights -> giraffe
  [[3050, 1680], [3120, 1560]],                                            // plains -> lion
];

// Town buildings: round huts with brass roofs around a well and market stalls.
export const BUILDINGS = [
  { x: 560, y: 1400, r: 62, roof: '#b5651d', label: 'Mayor’s Hut' },
  { x: 820, y: 1380, r: 54, roof: '#a0522d', label: 'Gear Shop' },
  { x: 500, y: 1620, r: 50, roof: '#cd853f', label: '' },
  { x: 880, y: 1620, r: 56, roof: '#b5651d', label: 'Ostrich Stable' },
  { x: 660, y: 1720, r: 48, roof: '#a0522d', label: '' },
  { x: 940, y: 1480, r: 44, roof: '#cd853f', label: '' },
  { x: 440, y: 1500, r: 42, roof: '#b5651d', label: '' },
  { x: 760, y: 1760, r: 40, roof: '#cd853f', label: '' },
];
export const WELL = { x: 700, y: 1520, r: 34 };
export const STALLS = [
  { x: 610, y: 1470, c: '#c0392b' }, { x: 790, y: 1470, c: '#2471a3' },
  { x: 610, y: 1580, c: '#229954' }, { x: 795, y: 1585, c: '#b7950b' },
];
export const LAMPS = [
  [700, 1440], [700, 1610], [580, 1520], [825, 1520], [920, 700], [1660, 980],
  [1980, 1620], [2620, 700], [3050, 1600], [1120, 1300], [2400, 760],
];
export const SIGNS = [
  { x: 1010, y: 1500, text: '→ Mirror Flats' }, { x: 800, y: 1120, text: '↑ Gearwood' },
  { x: 1520, y: 1080, text: 'Bridge → Giraffe Heights' }, { x: 2380, y: 1830, text: '→ Lionwind Plains' },
  { x: 2920, y: 1080, text: '↓ Lionwind' },
];

// Twelve Sun-Gears, hidden at landmarks worth the walk. Four wake each beast.
export const GEARS = [
  { x: 920, y: 430,  where: 'Gearwood heart' },      { x: 620, y: 760,  where: 'west acacias' },
  { x: 1250, y: 420, where: 'north rocks' },         { x: 1660, y: 900, where: 'river bend' },
  { x: 1450, y: 1900, where: 'south shore path' },   { x: 1980, y: 1560, where: 'lake north shore' },
  { x: 2380, y: 2050, where: 'salt pan' },           { x: 2680, y: 330, where: 'heights summit' },
  { x: 2320, y: 560, where: 'east hills' },          { x: 3050, y: 1980, where: 'plains south' },
  { x: 3320, y: 1400, where: 'far east rocks' },     { x: 420, y: 1080, where: 'old windmill ruin' },
];

// The three brass giants. Each sleeps until fed four Sun-Gears, then grants a gift.
export const BEASTS = [
  { id: 'elephant', name: 'Tembo the Water-Tank Elephant', x: 2110, y: 1460, r: 120,
    gift: 'Tembo sprays the shallows solid — you can wade the lake and river anywhere.',
    sleepLine: 'A mountain that breathes through pipes. Its tank is dry, its gears are gone.' },
  { id: 'giraffe', name: 'Zuri the Tower Giraffe', x: 2620, y: 470, r: 110,
    gift: 'Zuri lifts her head above the hills — the whole savanna is mapped, fog and all.',
    sleepLine: 'Her neck is a lighthouse that forgot the sea. Four Sun-Gears would wake her.' },
  { id: 'lion', name: 'Simba the Windmill Lion', x: 3140, y: 1520, r: 115,
    gift: 'Simba’s mane catches the wind — a tailwind now hurries every step you take.',
    sleepLine: 'His mane is a windmill at rest. The plains feel too quiet without him.' },
];

// Optional checkpoint race: a loop of brass rings around the southern road.
export const RACE_RINGS = [
  [980, 1520], [1420, 1640], [1980, 1580], [2620, 1800], [3050, 1680], [2400, 760], [1660, 1040], [1120, 1300],
];

// --- geometry helpers -------------------------------------------------------
export function dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return dist(px, py, ax + t * dx, ay + t * dy);
}

export function onRoad(x, y) {
  for (const road of ROADS)
    for (let i = 0; i < road.length - 1; i++)
      if (distToSegment(x, y, road[i][0], road[i][1], road[i + 1][0], road[i + 1][1]) < 46) return true;
  return false;
}

export function inRiver(x, y) {
  for (let i = 0; i < RIVER.length - 1; i++)
    if (distToSegment(x, y, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]) < 58) return true;
  return false;
}
export function inLake(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  return dx * dx + dy * dy < 1;
}
export function onBridge(x, y) {
  return Math.abs(x - BRIDGE.x) < BRIDGE.w / 2 && Math.abs(y - BRIDGE.y) < BRIDGE.h / 2;
}
export function regionAt(x, y) {
  let best = null, bd = 1e9;
  for (const r of REGIONS) { const d = dist(x, y, r.x, r.y); if (d < r.r && d < bd) { bd = d; best = r; } }
  return best;
}

// --- seeded scatter: trees, rocks, grass, flowers, hills --------------------
function scatter() {
  const rand = rng(20261224);
  const trees = [], rocks = [], grass = [], flowers = [], hills = [];
  let guard = 0;
  while (trees.length < 195 && guard++ < 6000) {
    const x = 80 + rand() * (WORLD.w - 160), y = 80 + rand() * (WORLD.h - 160);
    const woodBias = dist(x, y, 920, 590) < 520 ? 0.85 : 0.30;   // Gearwood is dense
    if (rand() > woodBias) continue;
    if (onRoad(x, y) || inRiver(x, y) || inLake(x, y)) continue;
    if (BUILDINGS.some(b => dist(x, y, b.x, b.y) < b.r + 46)) continue;
    if (dist(x, y, 700, 1520) < 350) continue; // keep the town plaza clear
    if (BEASTS.some(b => dist(x, y, b.x, b.y) < b.r + 70)) continue;
    trees.push({ x, y, s: 0.75 + rand() * 0.8, hue: rand(), lean: (rand() - 0.5) * 0.14 });
  }
  guard = 0;
  while (rocks.length < 130 && guard++ < 4000) {
    const x = 60 + rand() * (WORLD.w - 120), y = 60 + rand() * (WORLD.h - 120);
    if (onRoad(x, y) || inLake(x, y) || inRiver(x, y)) continue;
    if (BUILDINGS.some(b => dist(x, y, b.x, b.y) < b.r + 30)) continue;
    rocks.push({ x, y, s: 0.5 + rand() * 1.5, a: rand() * Math.PI * 2, n: 5 + (rand() * 3 | 0) });
  }
  for (let i = 0; i < 1500; i++) {
    const x = rand() * WORLD.w, y = rand() * WORLD.h;
    if (inLake(x, y) || inRiver(x, y)) continue;
    grass.push({ x, y, s: 0.6 + rand() * 0.9, ph: rand() * 6.28 });
  }
  for (let i = 0; i < 260; i++) {
    const x = rand() * WORLD.w, y = rand() * WORLD.h;
    if (inLake(x, y) || inRiver(x, y) || onRoad(x, y)) continue;
    flowers.push({ x, y, c: ['#e74c3c', '#f39c12', '#ecf0f1', '#af7ac5'][rand() * 4 | 0] });
  }
  // Rocky high ground in the north-east and far north-west corners.
  for (let i = 0; i < 26; i++)
    hills.push({ x: 2250 + rand() * 1300, y: 60 + rand() * 420, s: 90 + rand() * 170 });
  for (let i = 0; i < 12; i++)
    hills.push({ x: 60 + rand() * 700, y: 60 + rand() * 300, s: 80 + rand() * 140 });
  return { trees, rocks, grass, flowers, hills };
}
export const SCATTER = scatter();

// Solid things the explorer walks around (small radius = forgiving).
export const SOLIDS = [
  ...BUILDINGS.map(b => ({ x: b.x, y: b.y, r: b.r * 0.82 })),
  { x: WELL.x, y: WELL.y, r: WELL.r },
  ...SCATTER.trees.map(t => ({ x: t.x, y: t.y, r: 13 * t.s })),
  ...SCATTER.rocks.filter(r => r.s > 1.1).map(r => ({ x: r.x, y: r.y, r: 20 * r.s })),
  ...BEASTS.map(b => ({ x: b.x, y: b.y + 30, r: b.r * 0.62 })),
];
