// main.js — game loop, input, camera, day cycle and screenshot staging.
// Wires world/entities/quests/render/audio into one explorable savanna.

import { WORLD, BEASTS, GEARS, regionAt, dist } from './world.js';
import { player, mount, npcs, stepPlayer, stepNpcs, stepWildlife } from './entities.js';
import { state, collectGears, tryRepair, stepRace, markDiscovered, notePlayerPos, fmtTime } from './quests.js';
import { drawWorld, drawHUD, drawFullMap, drawTitle, drawPause, drawWin, VW, VH } from './render.js';
import { initAudio, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const c = canvas.getContext('2d');

function fit() {
  const s = Math.min(innerWidth / VW, innerHeight / VH);
  canvas.style.width = `${Math.floor(VW * s)}px`;
  canvas.style.height = `${Math.floor(VH * s)}px`;
}
addEventListener('resize', fit); fit();

const g = {
  mode: 'title',            // title | play | map | pause | win
  t: 0, tod: 0.36,          // time of day 0..1 (morning start)
  cam: { x: 2380, y: 640 }, zoom: 0.82,
  dark: 0, dusk: 0, dust: 0, wind: 1,
  dialog: null, toast: null, banner: null, prompt: null, shot: null,
  regionId: null, dustTimer: 26, stepTimer: 0,
};
const keys = new Set();
let interactQueued = false;

function toast(text) { g.toast = { text, t: 0 }; }
function say(name, text) { g.dialog = { name, text }; sfx.blip(); }

function startPlay() {
  if (g.mode !== 'title') return;
  g.mode = 'play';
  state.startedAt = performance.now();
  g.cam.x = player.x; g.cam.y = player.y; g.zoom = 0.95;
  toast('Welcome to Brasswater Town — Mayor Nia waits by the well (gold !).');
}

// --- interaction: talk, repair, ride ---------------------------------------
function nearestNpc() {
  let best = null, bd = 95;
  for (const n of npcs) { const d = dist(n.x, n.y, player.x, player.y); if (d < bd) { bd = d; best = n; } }
  return best;
}
function nearestBeast() {
  let best = null, bd = 1e9;
  for (const b of BEASTS) { const d = dist(b.x, b.y, player.x, player.y); if (d < b.r + 110 && d < bd) { bd = d; best = b; } }
  return best;
}
function interact() {
  if (g.dialog) { g.dialog = null; return; }
  const beast = nearestBeast();
  if (beast) {
    const res = tryRepair(player.x, player.y);
    if (res.kind === 'woke') {
      sfx.wake();
      say(beast.name, `${beast.gift} (${BEASTS.filter(b => state.awake[b.id]).length}/3 giants awake)`);
      if (state.won) setTimeout(() => { if (g.mode === 'play') { g.mode = 'win'; sfx.fanfare(); } }, 2600);
    } else if (res.kind === 'need') {
      sfx.denied();
      say(beast.name, `${beast.sleepLine} You carry ${state.gearsHeld} Sun-Gear${state.gearsHeld === 1 ? '' : 's'} — ${res.missing} more needed. Gears glint at landmarks; follow the compass tick.`);
    } else {
      say(beast.name, beast.gift);
    }
    return;
  }
  const npc = nearestNpc();
  if (npc) {
    if (npc.mayor && !state.metMayor) {
      state.metMayor = true;
      say('Mayor Nia', 'You came! The three brass giants have slept a hundred years, and the savanna forgot its songs. Twelve Sun-Gears hide at landmarks — four wake each giant. Tembo by the lake, Zuri on the heights, Simba on the windy plains. Take Kito the ostrich (F) when the road is long. Go on, gear-keeper!');
    } else say(npc.name, npc.line);
  }
}
function toggleMount() {
  if (player.mounted) {
    player.mounted = false;
    mount.x = player.x + 46; mount.y = player.y + 18; mount.face = player.face;
    toast('You hop down. Kito pecks at a pebble, satisfied.');
    sfx.mount();
  } else if (dist(mount.x, mount.y, player.x, player.y) < 110) {
    player.mounted = true; player.target = null;
    toast('Riding Kito — fast feet, brass heart. F to dismount.');
    sfx.mount();
  } else toast('Kito is too far away — whistle with your feet and walk closer.');
}

// --- input ------------------------------------------------------------------
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  initAudio();
  if (g.mode === 'title' && (k === 'enter' || k === ' ')) { startPlay(); return; }
  if (g.mode === 'win' && k === 'enter') { g.mode = 'play'; return; }
  if (k === 'm' && (g.mode === 'play' || g.mode === 'map')) { g.mode = g.mode === 'map' ? 'play' : 'map'; return; }
  if ((k === 'p' || k === 'escape') && (g.mode === 'play' || g.mode === 'pause' || g.mode === 'map')) {
    g.mode = g.mode === 'play' ? 'pause' : 'play'; return;
  }
  if (k === 'n') { toast(toggleMute() ? 'Sound off — the wind holds its breath.' : 'Sound on.'); return; }
  if (g.mode !== 'play') return;
  if (k === 'e') interactQueued = true;
  if (k === 'f') toggleMount();
  keys.add(k);
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', e => {
  initAudio();
  if (g.mode === 'title') { startPlay(); return; }
  if (g.mode === 'win') { g.mode = 'play'; return; }
  if (g.mode !== 'play') return;
  if (g.dialog) { g.dialog = null; return; }
  const r = canvas.getBoundingClientRect();
  const sx = (e.clientX - r.left) / r.width * VW, sy = (e.clientY - r.top) / r.height * VH;
  player.target = {
    x: Math.max(40, Math.min(WORLD.w - 40, g.cam.x + (sx - VW / 2) / g.zoom)),
    y: Math.max(40, Math.min(WORLD.h - 40, g.cam.y + (sy - VH / 2) / g.zoom)),
  };
});
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const maxZoom = state.awake.giraffe ? 1.5 : 1.35;
  g.zoom = Math.max(0.55, Math.min(maxZoom, g.zoom * (e.deltaY < 0 ? 1.09 : 0.92)));
}, { passive: false });

// --- screenshot staging: ?shot=world|map|town|beast -------------------------
function stageShot(name) {
  g.shot = name; g.mode = 'play'; state.startedAt = performance.now() - 240000;
  state.metMayor = true;
  if (name === 'world') {           // cover: giraffe heights, road, HUD, minimap
    player.x = 2330; player.y = 830; player.face = 1; player.vx = 1; player.vy = -0.2;
    mount.x = 2252; mount.y = 884;
    state.gearsHeld = 3; state.gearsTotalFound = 3;
    [0, 1, 2].forEach(i => state.gearsTaken.add(i));
    g.tod = 0.68; g.zoom = 0.62; g.cam.x = 2550; g.cam.y = 560;
    for (let x = 400; x < 3200; x += 240) { markDiscovered(x, 800); markDiscovered(x, 1500); }
    markDiscovered(player.x, player.y);
  } else if (name === 'map') {      // full map, half the fog lifted
    player.x = 1660; player.y = 1040; player.vx = 1; player.vy = 0;
    state.gearsHeld = 2; state.gearsTotalFound = 6;
    [0, 1, 2, 3, 4, 5].forEach(i => state.gearsTaken.add(i));
    state.awake.elephant = true; state.wade = true;
    for (let x = 300; x < 3300; x += 240) for (const y of [450, 950, 1450, 1950]) markDiscovered(x, y);
    markDiscovered(1980, 1760); markDiscovered(700, 1520);
    g.tod = 0.42; g.zoom = 0.9; g.cam.x = player.x; g.cam.y = player.y; g.mode = 'map';
  } else if (name === 'town') {     // Brasswater alive: NPCs, stalls, dialog
    player.x = 648; player.y = 1432; player.face = 1; player.vx = 0.4; player.vy = -1;
    mount.x = 806; mount.y = 1646;
    const spots = [[716, 1438], [596, 1568], [812, 1560], [495, 1460], [905, 1420], [770, 1688], [612, 1668], [902, 1548]]; // Baraka/Zawadi clear of the hut/shop labels
    npcs.forEach((n, i) => { n.x = spots[i][0]; n.y = spots[i][1]; n.moving = false; });
    state.gearsHeld = 1; state.gearsTotalFound = 1; state.gearsTaken.add(11);
    g.tod = 0.40; g.zoom = 0.95; g.cam.x = 700; g.cam.y = 1500;
    markDiscovered(700, 1520);
    say('Mayor Nia', 'Twelve Sun-Gears hide at landmarks — four wake each giant. Tembo by the lake, Zuri on the heights, Simba on the windy plains. Take Kito (F) when the road is long!');
  } else if (name === 'beast') {    // Simba awake, windmill mane turning
    player.x = 2955; player.y = 1615; player.face = 1; player.vx = 1; player.vy = -0.3;
    player.mounted = true;
    state.awake.lion = true; state.tailwind = true;
    state.awake.elephant = true; state.wade = true;
    state.gearsHeld = 4; state.gearsTotalFound = 11;
    [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11].forEach(i => state.gearsTaken.add(i));
    g.tod = 0.72; g.zoom = 0.72; g.cam.x = 2620; g.cam.y = 1440; // Tembo and Simba both whole in frame
    for (let x = 500; x < 3300; x += 260) { markDiscovered(x, 1600); markDiscovered(x, 800); }
    toast('Simba is awake! His mane turns the wind — a tailwind hurries every step.');
    g.toast.t = 1.0;
  }
}
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) stageShot(shotParam);

// --- main loop ---------------------------------------------------------------
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  g.t += dt;
  // day cycle: a full day every six minutes; title screen drifts over the heights
  if (g.mode !== 'pause' && !g.shot) g.tod = (g.tod + dt / 360) % 1;
  const sun = Math.sin((g.tod - 0.25) / 0.53 * Math.PI);       // 1 at noon-ish
  g.dark = Math.max(0, Math.min(1, (0.12 - sun) * 2.4));
  g.dusk = Math.max(0, 1 - Math.abs(sun - 0.22) * 4) * (g.tod > 0.5 ? 1 : 0.55);
  g.wind = state.tailwind ? 1.9 : 1;
  // occasional dust gust
  g.dustTimer -= dt;
  if (g.dustTimer < 0) { g.dustTimer = 38 + Math.random() * 30; g.dustTarget = 1; }
  if (g.dustTarget === 1 && g.dustTimer < 30) g.dustTarget = 0;
  g.dust += ((g.dustTarget || 0) - g.dust) * dt * 0.5;

  if (g.mode === 'title') {
    g.cam.x = 2450 + Math.sin(g.t * 0.07) * 260;
    g.cam.y = 600 + Math.cos(g.t * 0.05) * 90;
    g.zoom = 0.74;
    stepNpcs(dt, g.t); stepWildlife(dt);
  } else if (g.mode === 'play') {
    const input = {
      dx: (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0),
      dy: (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0),
      sprint: keys.has('shift'),
    };
    if (input.dx || input.dy) player.target = null;
    const px = player.x, py = player.y;
    if (!g.dialog) stepPlayer(dt, input, state);
    player.vx = dt > 0 ? (player.x - px) / dt : 0;
    player.vy = dt > 0 ? (player.y - py) / dt : 0;
    if (player.moving && !player.mounted) {
      g.stepTimer -= dt;
      if (g.stepTimer < 0) { g.stepTimer = 0.34; sfx.step(); }
    }
    if (!g.shot) { stepNpcs(dt, g.t); stepWildlife(dt); }
    notePlayerPos(player.x, player.y);
    markDiscovered(player.x, player.y);
    if (interactQueued) { interactQueued = false; interact(); }
    // pickups + race
    const got = collectGears(player.x, player.y);
    if (got >= 0) {
      sfx.gear();
      toast(`Sun-Gear found near ${GEARS[got].where}! Carrying ${state.gearsHeld} — ${state.gearsTotalFound}/12 discovered.`);
    }
    const race = stepRace(player.x, player.y, dt);
    if (race === 'start') { sfx.ring(); toast('Checkpoint race started — follow the golden rings!'); }
    else if (race === 'ring') sfx.ring();
    else if (race && race.kind === 'finish') {
      sfx.fanfare();
      toast(`Race finished in ${fmtTime(race.t)}! Best: ${fmtTime(race.best)}${race.t <= 90 ? ' — you beat Sefu’s 90 seconds!' : ''}`);
    }
    // region banner
    const region = regionAt(player.x, player.y);
    if (region && region.id !== g.regionId) {
      g.regionId = region.id;
      if (!g.shot) g.banner = { name: region.name, blurb: region.blurb, t: 0 };
    }
    // interact prompt
    const beast = nearestBeast(), npc = nearestNpc();
    g.prompt = beast
      ? (state.awake[beast.id] ? `E — greet ${beast.name.split(' the ')[0]}` : `E — repair ${beast.name.split(' the ')[0]} (${state.gearsHeld}/4 Sun-Gears)`)
      : npc ? `E — talk to ${npc.name}`
      : (!player.mounted && dist(mount.x, mount.y, player.x, player.y) < 110) ? 'F — ride Kito the wind-up ostrich'
      : null;
    // camera follows with a soft lead
    const lead = 0.22;
    const tx = player.x + player.vx * lead, ty = player.y + player.vy * lead;
    if (!g.shot) { // staged screenshot cameras hold still for the photograph
      g.cam.x += (tx - g.cam.x) * Math.min(1, dt * 4.2);
      g.cam.y += (ty - g.cam.y) * Math.min(1, dt * 4.2);
    }
  }
  if (g.banner && !g.shot) { g.banner.t += dt; if (g.banner.t > 3.4) g.banner = null; }
  if (g.toast && !g.shot) { g.toast.t += dt; if (g.toast.t > 4.2) g.toast = null; }
  // keep the camera inside the world where possible
  const halfW = VW / 2 / g.zoom, halfH = VH / 2 / g.zoom;
  g.cam.x = Math.max(Math.min(halfW, WORLD.w / 2), Math.min(WORLD.w - Math.min(halfW, WORLD.w / 2), g.cam.x));
  g.cam.y = Math.max(Math.min(halfH, WORLD.h / 2), Math.min(WORLD.h - Math.min(halfH, WORLD.h / 2), g.cam.y));

  drawWorld(c, g);
  if (g.mode === 'title') drawTitle(c, g);
  else if (g.mode === 'map') { drawFullMap(c, g); }
  else if (g.mode === 'pause') { drawHUD(c, g); drawPause(c); }
  else if (g.mode === 'win') { drawHUD(c, g); drawWin(c, g); }
  else drawHUD(c, g);
}
requestAnimationFrame(frame);
