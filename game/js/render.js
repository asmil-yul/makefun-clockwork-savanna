// render.js — all drawing: golden savanna, brass beasts, town, HUD, minimap,
// full map, title / pause / win screens. Canvas 2D only, no image assets.

import {
  WORLD, REGIONS, ROADS, RIVER, LAKE, BRIDGE, BUILDINGS, STALLS, WELL, LAMPS, SIGNS,
  GEARS, BEASTS, RACE_RINGS, SCATTER, dist,
} from './world.js';
import { player, mount, npcs, wildlife, birds } from './entities.js';
import { state, objective, discoveryPct, fmtTime, CELL, CELLS_X, CELLS_Y } from './quests.js';

export const VW = 1280, VH = 720;
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", system-ui, sans-serif';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function shadow(c, x, y, rx, ry) {
  c.fillStyle = 'rgba(90,55,10,.28)';
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.29); c.fill();
}
export function drawGear(c, x, y, r, rot, fill = '#f1c40f', edge = '#9a7b0a') {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = fill; c.strokeStyle = edge; c.lineWidth = r * 0.14;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.283;
    c.rect(Math.cos(a) * r * 0.82 - r * 0.20, Math.sin(a) * r * 0.82 - r * 0.20, r * 0.4, r * 0.4);
  }
  c.fill();
  c.beginPath(); c.arc(0, 0, r * 0.88, 0, 6.29); c.fill(); c.stroke();
  c.fillStyle = edge; c.beginPath(); c.arc(0, 0, r * 0.34, 0, 6.29); c.fill();
  c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(-r * 0.3, -r * 0.3, r * 0.16, 0, 6.29); c.fill();
  c.restore();
}

// ---------------------------------------------------------------- terrain
function drawTerrain(c, g) {
  const grad = c.createLinearGradient(0, 0, 0, WORLD.h);
  grad.addColorStop(0, '#e9c46a'); grad.addColorStop(0.5, '#e3b95c'); grad.addColorStop(1, '#d9a84e');
  c.fillStyle = grad; c.fillRect(0, 0, WORLD.w, WORLD.h);
  for (const r of REGIONS) { // each region its own wash of colour
    const rg = c.createRadialGradient(r.x, r.y, 40, r.x, r.y, r.r * 1.25);
    rg.addColorStop(0, r.tint + 'cc'); rg.addColorStop(1, r.tint + '00');
    c.fillStyle = rg; c.beginPath(); c.arc(r.x, r.y, r.r * 1.25, 0, 6.29); c.fill();
  }
  // dry patches + salt pan
  c.fillStyle = 'rgba(255,244,200,.35)';
  c.beginPath(); c.ellipse(2380, 2050, 300, 150, 0.3, 0, 6.29); c.fill();
  c.fillStyle = 'rgba(160,110,40,.18)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 977) % WORLD.w, y = (i * 613) % WORLD.h;
    c.beginPath(); c.ellipse(x, y, 90 + (i % 5) * 40, 40 + (i % 3) * 22, i, 0, 6.29); c.fill();
  }
  // hills (north-east heights + north-west)
  for (const h of SCATTER.hills) {
    c.fillStyle = '#b98a4a';
    c.beginPath(); c.moveTo(h.x - h.s, h.y + h.s * 0.42); c.lineTo(h.x, h.y - h.s * 0.62); c.lineTo(h.x + h.s, h.y + h.s * 0.42); c.closePath(); c.fill();
    c.fillStyle = '#cfa15e';
    c.beginPath(); c.moveTo(h.x, h.y - h.s * 0.62); c.lineTo(h.x + h.s, h.y + h.s * 0.42); c.lineTo(h.x, h.y + h.s * 0.42); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,250,230,.85)';
    c.beginPath(); c.moveTo(h.x - h.s * 0.16, h.y - h.s * 0.44); c.lineTo(h.x, h.y - h.s * 0.62); c.lineTo(h.x + h.s * 0.16, h.y - h.s * 0.44); c.lineTo(h.x, h.y - h.s * 0.34); c.closePath(); c.fill();
  }
  // roads: wide packed earth, paler centre, wheel ruts
  for (const [w, col] of [[64, '#c99a55'], [48, '#dbb26e']]) {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const road of ROADS) {
      c.beginPath(); road.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
    }
  }
  c.strokeStyle = 'rgba(150,105,45,.55)'; c.lineWidth = 3; c.setLineDash([16, 22]);
  for (const road of ROADS) {
    c.beginPath(); road.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  }
  c.setLineDash([]);
  // river + lake
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = '#a97c3f'; c.lineWidth = 132;
  c.beginPath(); RIVER.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  const wg = c.createLinearGradient(1500, 0, 2100, 2000);
  wg.addColorStop(0, '#5db9d6'); wg.addColorStop(1, '#2e86ab');
  c.strokeStyle = wg; c.lineWidth = 108;
  c.beginPath(); RIVER.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  const lg = c.createRadialGradient(LAKE.x - 120, LAKE.y - 80, 60, LAKE.x, LAKE.y, LAKE.rx);
  lg.addColorStop(0, '#8fd8e8'); lg.addColorStop(0.6, '#4aa8c4'); lg.addColorStop(1, '#2e7ea6');
  c.fillStyle = '#a97c3f'; c.beginPath(); c.ellipse(LAKE.x, LAKE.y, LAKE.rx + 22, LAKE.ry + 20, 0, 0, 6.29); c.fill();
  c.fillStyle = lg; c.beginPath(); c.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, 6.29); c.fill();
  // moving sparkles on the water
  c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const x = LAKE.x + Math.sin(i * 2.4) * LAKE.rx * 0.78, y = LAKE.y + Math.cos(i * 1.7) * LAKE.ry * 0.72;
    const w = 16 + 10 * Math.sin(g.t * 2 + i * 1.3);
    c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + w, y); c.stroke();
  }
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1];
    for (let k = 1; k < 4; k++) {
      const x = ax + (bx - ax) * k / 4 + Math.sin(g.t * 1.6 + i + k) * 14, y = ay + (by - ay) * k / 4;
      c.beginPath(); c.moveTo(x - 18, y); c.lineTo(x + 18, y); c.stroke();
    }
  }
  // plank bridge
  c.save(); c.translate(BRIDGE.x, BRIDGE.y);
  c.fillStyle = '#8a5a2b'; c.fillRect(-BRIDGE.w / 2, -BRIDGE.h / 2, BRIDGE.w, BRIDGE.h);
  c.fillStyle = '#a06a33';
  for (let x = -BRIDGE.w / 2 + 4; x < BRIDGE.w / 2 - 8; x += 22) c.fillRect(x, -BRIDGE.h / 2 + 4, 16, BRIDGE.h - 8);
  c.fillStyle = '#6e451f';
  c.fillRect(-BRIDGE.w / 2, -BRIDGE.h / 2, BRIDGE.w, 9); c.fillRect(-BRIDGE.w / 2, BRIDGE.h / 2 - 9, BRIDGE.w, 9);
  c.restore();
  // old windmill ruin (a gear hides here)
  c.save(); c.translate(420, 1080);
  c.fillStyle = '#9c7a4d'; c.beginPath(); c.moveTo(-34, 60); c.lineTo(-20, -70); c.lineTo(20, -70); c.lineTo(34, 60); c.closePath(); c.fill();
  c.strokeStyle = '#7a5c33'; c.lineWidth = 7;
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + 0.5;
    c.beginPath(); c.moveTo(0, -78); c.lineTo(Math.cos(a) * 74, -78 + Math.sin(a) * 74); c.stroke();
  }
  c.fillStyle = '#5d4423'; c.beginPath(); c.arc(0, -78, 11, 0, 6.29); c.fill();
  c.restore();
}

function drawScatter(c, g, cam, halfW, halfH) {
  const vis = (x, y, m) => x > cam.x - halfW - m && x < cam.x + halfW + m && y > cam.y - halfH - m && y < cam.y + halfH + m;
  // grass tufts swaying
  c.strokeStyle = 'rgba(122,142,52,.85)'; c.lineWidth = 2.4; c.lineCap = 'round';
  c.beginPath();
  for (const t of SCATTER.grass) {
    if (!vis(t.x, t.y, 30)) continue;
    const sway = Math.sin(g.t * 2.1 + t.ph + t.x * 0.01) * 4 * (g.wind || 1);
    for (let b = -1; b <= 1; b++) {
      c.moveTo(t.x + b * 4, t.y);
      c.quadraticCurveTo(t.x + b * 6 + sway * 0.5, t.y - 11 * t.s, t.x + b * 8 + sway, t.y - 19 * t.s);
    }
  }
  c.stroke();
  for (const f of SCATTER.flowers) {
    if (!vis(f.x, f.y, 20)) continue;
    c.fillStyle = f.c; c.beginPath(); c.arc(f.x, f.y, 3.4, 0, 6.29); c.fill();
    c.fillStyle = '#fff8dc'; c.beginPath(); c.arc(f.x, f.y, 1.4, 0, 6.29); c.fill();
  }
  for (const r of SCATTER.rocks) {
    if (!vis(r.x, r.y, 90)) continue;
    shadow(c, r.x + 6, r.y + 8 * r.s, 26 * r.s, 9 * r.s);
    c.fillStyle = '#a08b6d'; c.strokeStyle = '#7d6a50'; c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < r.n; i++) {
      const a = r.a + i / r.n * 6.283, rad = (18 + ((i * 37) % 10)) * r.s;
      const x = r.x + Math.cos(a) * rad, y = r.y + Math.sin(a) * rad * 0.72 - 6 * r.s;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,246,220,.5)';
    c.beginPath(); c.ellipse(r.x - 6 * r.s, r.y - 12 * r.s, 11 * r.s, 6 * r.s, -0.4, 0, 6.29); c.fill();
  }
}

function drawTree(c, t, g) {
  const s = t.s;
  shadow(c, t.x + 16 * s, t.y + 8 * s, 52 * s, 15 * s);
  c.strokeStyle = '#6e4a24'; c.lineCap = 'round';
  c.lineWidth = 11 * s;
  c.beginPath(); c.moveTo(t.x, t.y); c.quadraticCurveTo(t.x + t.lean * 60, t.y - 34 * s, t.x + t.lean * 90, t.y - 58 * s); c.stroke();
  c.lineWidth = 6 * s;
  for (const dx of [-38, -14, 16, 40]) {
    c.beginPath(); c.moveTo(t.x + t.lean * 80, t.y - 52 * s);
    c.quadraticCurveTo(t.x + dx * 0.7 * s, t.y - 76 * s, t.x + dx * s, t.y - 84 * s); c.stroke();
  }
  const sway = Math.sin(g.t * 1.4 + t.x * 0.02) * 2.5;
  const greens = ['#6b8e3a', '#7ba047', '#5d7f33'];
  for (let i = 0; i < 3; i++) {
    c.fillStyle = greens[(i + (t.hue * 3 | 0)) % 3];
    c.beginPath();
    c.ellipse(t.x + sway + (i - 1) * 27 * s, t.y - (88 + (i % 2) * 9) * s, (45 - i * 6) * s, 16 * s, 0, 0, 6.29);
    c.fill();
  }
  c.fillStyle = 'rgba(255,240,180,.28)';
  c.beginPath(); c.ellipse(t.x + sway - 16 * s, t.y - 98 * s, 34 * s, 10 * s, 0, 0, 6.29); c.fill();
}

// ---------------------------------------------------------------- town
function drawTown(c, g) {
  // plaza
  c.fillStyle = 'rgba(219,178,110,.9)';
  c.beginPath(); c.ellipse(700, 1520, 300, 215, 0, 0, 6.29); c.fill();
  c.strokeStyle = 'rgba(160,115,55,.5)'; c.lineWidth = 3;
  for (const r of [90, 160, 235]) { c.beginPath(); c.ellipse(700, 1520, r * 1.28, r * 0.92, 0, 0, 6.29); c.stroke(); }
  // fences
  c.strokeStyle = '#8a5a2b'; c.lineWidth = 5; c.lineCap = 'round';
  for (const [x1, y1, x2, y2] of [[420, 1330, 980, 1330], [420, 1330, 420, 1700], [980, 1330, 980, 1700]]) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    const n = Math.floor(dist(x1, y1, x2, y2) / 56);
    for (let i = 0; i <= n; i++) {
      const x = x1 + (x2 - x1) * i / n, y = y1 + (y2 - y1) * i / n;
      c.beginPath(); c.moveTo(x, y - 13); c.lineTo(x, y + 9); c.stroke();
    }
  }
  for (const s of STALLS) {
    shadow(c, s.x + 5, s.y + 26, 46, 12);
    c.fillStyle = '#8a5a2b'; c.fillRect(s.x - 38, s.y, 76, 30);
    c.fillStyle = '#c98d4b'; c.fillRect(s.x - 38, s.y, 76, 9);
    for (let i = 0; i < 6; i++) { // striped canopy
      c.fillStyle = i % 2 ? '#f7ead2' : s.c;
      c.beginPath();
      c.moveTo(s.x - 46 + i * 15.4, s.y - 6); c.lineTo(s.x - 38 + i * 15.4, s.y - 34);
      c.lineTo(s.x - 23 + i * 15.4, s.y - 34); c.lineTo(s.x - 30 + i * 15.4, s.y - 6);
      c.closePath(); c.fill();
    }
    c.fillStyle = '#e67e22';
    for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(s.x - 26 + i * 13, s.y + 16, 6, 0, 6.29); c.fill(); }
  }
  for (const b of BUILDINGS) {
    shadow(c, b.x + 12, b.y + b.r * 0.72, b.r * 1.06, b.r * 0.3);
    c.fillStyle = '#e8d3a8'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 6.29); c.fill();
    c.strokeStyle = '#b98d54'; c.lineWidth = 3; c.stroke();
    const rg = c.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.42, 8, b.x, b.y - b.r * 0.18, b.r * 1.15);
    rg.addColorStop(0, '#e0a458'); rg.addColorStop(0.55, b.roof); rg.addColorStop(1, '#7c4a16');
    c.fillStyle = rg;
    c.beginPath(); c.arc(b.x, b.y - b.r * 0.16, b.r * 1.04, 0, 6.29); c.fill();
    c.strokeStyle = 'rgba(90,55,15,.55)'; c.lineWidth = 2.5;
    for (const f of [0.38, 0.66, 0.9]) { c.beginPath(); c.arc(b.x, b.y - b.r * 0.16, b.r * 1.04 * f, 0, 6.29); c.stroke(); }
    drawGear(c, b.x, b.y - b.r * 0.16, 11, g.t * 0.4 + b.x, '#d4a017', '#8a6508');
    c.fillStyle = '#5d3a14'; rr(c, b.x - 11, b.y + b.r * 0.42, 22, 30, 9); c.fill();
    c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(b.x + b.r * 0.52, b.y + b.r * 0.3, 7, 0, 6.29); c.fill();
    c.strokeStyle = '#8a5a2b'; c.lineWidth = 2.5; c.stroke();
  }
  // well with crank + bucket
  shadow(c, WELL.x + 6, WELL.y + 22, 44, 12);
  c.fillStyle = '#a08b6d'; c.beginPath(); c.arc(WELL.x, WELL.y, WELL.r, 0, 6.29); c.fill();
  c.fillStyle = '#2e7ea6'; c.beginPath(); c.arc(WELL.x, WELL.y, WELL.r - 10, 0, 6.29); c.fill();
  c.strokeStyle = '#6e4a24'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(WELL.x - 36, WELL.y + 8); c.lineTo(WELL.x - 36, WELL.y - 52);
  c.moveTo(WELL.x + 36, WELL.y + 8); c.lineTo(WELL.x + 36, WELL.y - 52);
  c.moveTo(WELL.x - 42, WELL.y - 52); c.lineTo(WELL.x + 42, WELL.y - 52); c.stroke();
  c.fillStyle = '#b5651d';
  c.beginPath(); c.moveTo(WELL.x - 50, WELL.y - 52); c.lineTo(WELL.x, WELL.y - 84); c.lineTo(WELL.x + 50, WELL.y - 52); c.closePath(); c.fill();
  drawGear(c, WELL.x + 46, WELL.y - 52, 10, g.t * 0.8);
  // lamps + signposts
  for (const [x, y] of LAMPS) {
    c.strokeStyle = '#5d4423'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 44); c.stroke();
    c.fillStyle = g.dark > 0.25 ? '#ffd76a' : '#c9b48a';
    c.beginPath(); c.arc(x, y - 50, 8, 0, 6.29); c.fill();
    c.strokeStyle = '#5d4423'; c.lineWidth = 2; c.stroke();
    if (g.dark > 0.25) {
      const lg2 = c.createRadialGradient(x, y - 50, 4, x, y - 50, 95);
      lg2.addColorStop(0, `rgba(255,200,80,${0.4 * g.dark})`); lg2.addColorStop(1, 'rgba(255,200,80,0)');
      c.fillStyle = lg2; c.beginPath(); c.arc(x, y - 50, 95, 0, 6.29); c.fill();
    }
  }
  c.font = `600 14px ${SANS}`; c.textAlign = 'center';
  for (const s of SIGNS) {
    c.strokeStyle = '#6e4a24'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(s.x, s.y + 16); c.lineTo(s.x, s.y - 26); c.stroke();
    const w = c.measureText(s.text).width + 20;
    c.fillStyle = '#a06a33'; rr(c, s.x - w / 2, s.y - 52, w, 27, 5); c.fill();
    c.strokeStyle = '#6e451f'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#fff3d6'; c.fillText(s.text, s.x, s.y - 33);
  }
  for (const b of BUILDINGS) if (b.label) { // pill labels on top, readable over stalls/lamps
    c.font = `600 15px ${SANS}`; c.textAlign = 'center';
    const w = c.measureText(b.label).width + 20;
    c.fillStyle = 'rgba(43,28,10,.78)'; rr(c, b.x - w / 2, b.y + b.r + 7, w, 24, 11); c.fill();
    c.strokeStyle = 'rgba(236,194,106,.85)'; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = '#ffeec4'; c.fillText(b.label, b.x, b.y + b.r + 24);
  }
}

// ---------------------------------------------------------------- beasts
const BRASS = '#c9973f', BRASS_D = '#8a6508', BRASS_L = '#ecc26a', IRON = '#6d5a43';
function plate(c, x, y, rx, ry, col = BRASS) {
  c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.29); c.fill();
  c.strokeStyle = BRASS_D; c.lineWidth = 2.5; c.stroke();
  c.fillStyle = BRASS_D;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.283;
    c.beginPath(); c.arc(x + Math.cos(a) * rx * 0.84, y + Math.sin(a) * ry * 0.84, 2.6, 0, 6.29); c.fill();
  }
}
function eye(c, x, y, awake, r = 7) {
  c.fillStyle = awake ? '#ffe27a' : '#4a3a22';
  c.beginPath(); c.arc(x, y, r, 0, 6.29); c.fill();
  c.strokeStyle = BRASS_D; c.lineWidth = 2; c.stroke();
  if (awake) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.32, 0, 6.29); c.fill(); }
}
function zzz(c, x, y, t) {
  c.fillStyle = 'rgba(70,50,90,.75)'; c.textAlign = 'center';
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.35 + i / 3) % 1;
    c.font = `bold ${16 + p * 20}px ${SERIF}`;
    c.globalAlpha = 1 - p;
    c.fillText('z', x + Math.sin(p * 6) * 10 + p * 26, y - p * 64);
  }
  c.globalAlpha = 1;
}

function drawGiraffe(c, b, g) {
  const awake = state.awake.giraffe, bob = awake ? Math.sin(g.t * 1.1) * 4 : 0;
  shadow(c, b.x + 30, b.y + 96, 150, 30);
  c.lineCap = 'round';
  for (const [lx, ph] of [[-78, 0], [-40, 2], [56, 1], [88, 3]]) { // piston legs
    c.strokeStyle = IRON; c.lineWidth = 23;
    c.beginPath(); c.moveTo(b.x + lx, b.y + 14); c.lineTo(b.x + lx + (awake ? Math.sin(g.t * 1.6 + ph) * 5 : 0), b.y + 92); c.stroke();
    c.strokeStyle = BRASS; c.lineWidth = 13;
    c.beginPath(); c.moveTo(b.x + lx, b.y + 42); c.lineTo(b.x + lx, b.y + 90); c.stroke();
    c.fillStyle = BRASS_D; c.beginPath(); c.ellipse(b.x + lx, b.y + 96, 15, 7, 0, 0, 6.29); c.fill();
  }
  // tail with gear tuft
  c.strokeStyle = BRASS_D; c.lineWidth = 6;
  c.beginPath(); c.moveTo(b.x - 104, b.y - 26);
  c.quadraticCurveTo(b.x - 140, b.y + 20, b.x - 128 + Math.sin(g.t * 2) * 8, b.y + 56); c.stroke();
  drawGear(c, b.x - 128 + Math.sin(g.t * 2) * 8, b.y + 64, 13, g.t * (awake ? 2.4 : 0.2));
  // hull shaped like a giraffe: low rump, back sloping up to a high shoulder
  const hull = () => {
    c.beginPath();
    c.moveTo(b.x - 100, b.y - 44 + bob);
    c.quadraticCurveTo(b.x - 40, b.y - 66 + bob, b.x + 34, b.y - 84 + bob);   // sloping back
    c.quadraticCurveTo(b.x + 92, b.y - 92 + bob, b.x + 106, b.y - 38 + bob);  // shoulder + chest
    c.quadraticCurveTo(b.x + 110, b.y + 12 + bob, b.x + 72, b.y + 34 + bob);
    c.quadraticCurveTo(b.x - 10, b.y + 50 + bob, b.x - 72, b.y + 36 + bob);   // belly
    c.quadraticCurveTo(b.x - 112, b.y + 8 + bob, b.x - 100, b.y - 44 + bob);  // rump
    c.closePath();
  };
  const hg = c.createLinearGradient(b.x, b.y - 96 + bob, b.x, b.y + 52 + bob);
  hg.addColorStop(0, '#eec877'); hg.addColorStop(0.55, BRASS); hg.addColorStop(1, '#9a6f24');
  hull(); c.fillStyle = hg; c.fill();
  c.save(); hull(); c.clip();                                   // riveted spots stay on the hull
  for (const [sx, sy, rx, ry, col] of [[-58, -34, 34, 24, BRASS_L], [8, -52, 28, 19, '#b9832f'],
      [-14, 2, 36, 24, '#b9832f'], [58, -18, 26, 20, BRASS_L], [-82, 8, 24, 18, '#b9832f'], [30, 22, 24, 15, BRASS_L]]) {
    plate(c, b.x + sx, b.y + sy + bob, rx, ry, col);
  }
  c.fillStyle = 'rgba(255,240,190,.32)';
  c.beginPath(); c.ellipse(b.x - 8, b.y - 62 + bob, 72, 20, -0.14, 0, 6.29); c.fill();
  c.restore();
  hull(); c.strokeStyle = BRASS_D; c.lineWidth = 3; c.stroke();
  drawGear(c, b.x + 66, b.y - 34 + bob, 24, g.t * (awake ? 1.8 : 0.05));
  drawGear(c, b.x - 78, b.y - 2 + bob, 17, -g.t * (awake ? 2.6 : 0.05), '#d4a017');
  // the tower neck: one solid tapered column rising out of the shoulder,
  // ringed and spotted, so it reads as part of the animal at a glance
  const nx = b.x + 66, ny = b.y - 58 + bob;
  const hx = nx + 88 + (awake ? Math.sin(g.t * 0.5) * 10 : 8), hy = ny - 228;
  const neckPt = t => { // quadratic centreline, shoulder -> head
    const cx = nx + 30, cy = ny - 118, ex = hx - 14, ey = hy + 30, u = 1 - t;
    return [u * u * nx + 2 * u * t * cx + t * t * ex, u * u * ny + 2 * u * t * cy + t * t * ey];
  };
  const neckPath = () => {
    const left = [], right = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, [x, y] = neckPt(t), [x2, y2] = neckPt(Math.min(1, t + 0.02));
      const dx = x2 - x, dy = y2 - y, len = Math.hypot(dx, dy) || 1, w = 30 - t * 12;
      left.push([x - dy / len * w, y + dx / len * w]);
      right.push([x + dy / len * w, y - dx / len * w]);
    }
    c.beginPath();
    left.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    right.reverse().forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
    return left;
  };
  const backEdge = neckPath();
  const ng = c.createLinearGradient(nx - 30, ny, hx + 20, hy);
  ng.addColorStop(0, BRASS); ng.addColorStop(0.6, '#e2b45e'); ng.addColorStop(1, BRASS_L);
  c.fillStyle = ng; c.fill();
  c.save(); neckPath(); c.clip();
  for (let i = 1; i <= 6; i++) {                                // brass rings across the neck
    const t = i / 7, [x, y] = neckPt(t);
    c.strokeStyle = 'rgba(120,82,20,.65)'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(x - 34, y + 12); c.lineTo(x + 34, y - 12); c.stroke();
  }
  for (const [t, off, r] of [[0.18, -8, 13], [0.38, 9, 11], [0.55, -7, 12], [0.72, 7, 10], [0.88, -5, 9]]) {
    const [x, y] = neckPt(t); plate(c, x + off, y, r, r * 0.78, '#b9832f');
  }
  c.restore();
  neckPath(); c.strokeStyle = BRASS_D; c.lineWidth = 3; c.stroke();
  // dark mane scallops down the back of the neck
  c.fillStyle = '#7c4a16';
  for (let i = 1; i < backEdge.length - 1; i++) {
    const [x, y] = backEdge[i];
    c.beginPath(); c.ellipse(x - 3, y, 8, 13, 0.35, 0, 6.29); c.fill();
  }
  // head: big enough to read from the cover shot — skull, muzzle, ears, ossicones
  c.save(); c.translate(hx + 10, hy + 2); c.rotate(awake ? Math.sin(g.t * 0.5) * 0.06 : 0.16);
  plate(c, -30, -22, 17, 9, BRASS);                             // far ear
  c.fillStyle = '#e8a0a0'; c.beginPath(); c.ellipse(-32, -22, 9, 4.5, -0.5, 0, 6.29); c.fill();
  plate(c, 0, 0, 57, 35, BRASS_L);                              // skull
  plate(c, -18, 12, 24, 16, '#b9832f');                         // cheek spot
  plate(c, 50, 12, 33, 21, BRASS);                              // muzzle
  c.fillStyle = '#fff3d6'; c.beginPath(); c.ellipse(56, 24, 22, 10, 0.1, 0, 6.29); c.fill();
  c.fillStyle = BRASS_D;
  c.beginPath(); c.arc(68, 4, 5, 0, 6.29); c.arc(70, 16, 5, 0, 6.29); c.fill(); // nostrils
  c.strokeStyle = '#8a4a2b'; c.lineWidth = 3.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(76, 24); c.quadraticCurveTo(62, 32, 48, 28); c.stroke(); // mouth
  for (const dx of [-20, 10]) {                                 // ossicone lamps
    c.strokeStyle = BRASS_D; c.lineWidth = 8;
    c.beginPath(); c.moveTo(dx, -26); c.lineTo(dx - 4, -58); c.stroke();
    c.fillStyle = awake ? '#ffd76a' : '#a08a5c';
    c.beginPath(); c.arc(dx - 4, -66, 12, 0, 6.29); c.fill();
    c.strokeStyle = BRASS_D; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.8)';
    c.beginPath(); c.arc(dx - 8, -70, 3.5, 0, 6.29); c.fill();
  }
  c.fillStyle = '#7c4a16';                                      // forelock tuft
  c.beginPath(); c.ellipse(-5, -34, 15, 8, -0.15, 0, 6.29); c.fill();
  plate(c, -44, -8, 19, 10, BRASS);                             // near ear
  c.fillStyle = '#e8a0a0'; c.beginPath(); c.ellipse(-46, -8, 10, 5, -0.55, 0, 6.29); c.fill();
  eye(c, 18, -9, awake, 11);
  if (awake) { // lighthouse beam sweeping the heights
    const a = Math.sin(g.t * 0.45) * 0.7 + 0.35;
    const bg = c.createLinearGradient(18, -9, 18 + Math.cos(a) * 420, -9 + Math.sin(a) * 420);
    bg.addColorStop(0, 'rgba(255,230,140,.34)'); bg.addColorStop(1, 'rgba(255,230,140,0)');
    c.fillStyle = bg;
    c.beginPath(); c.moveTo(18, -9);
    c.lineTo(18 + Math.cos(a - 0.13) * 430, -9 + Math.sin(a - 0.13) * 430);
    c.lineTo(18 + Math.cos(a + 0.13) * 430, -9 + Math.sin(a + 0.13) * 430);
    c.closePath(); c.fill();
  }
  c.restore();
  if (!awake) zzz(c, hx + 92, hy - 44, g.t);
}


function drawElephant(c, b, g) {
  const awake = state.awake.elephant, bob = awake ? Math.sin(g.t * 1.4) * 3 : 0;
  shadow(c, b.x + 26, b.y + 104, 168, 34);
  c.lineCap = 'round';
  for (const lx of [-88, -44, 56, 98]) {
    c.fillStyle = IRON; rr(c, b.x + lx - 17, b.y + 26, 34, 72, 9); c.fill();
    c.fillStyle = BRASS; rr(c, b.x + lx - 17, b.y + 66, 34, 14, 5); c.fill();
    c.fillStyle = BRASS_D; c.beginPath(); c.ellipse(b.x + lx, b.y + 102, 21, 8, 0, 0, 6.29); c.fill();
  }
  // water-tank hull with riveted bands + gauge
  const tg = c.createLinearGradient(b.x, b.y - 96, b.x, b.y + 60);
  tg.addColorStop(0, '#e8bc66'); tg.addColorStop(0.5, BRASS); tg.addColorStop(1, '#9a6f24');
  c.fillStyle = tg; c.beginPath(); c.ellipse(b.x, b.y - 18 + bob, 138, 82, 0, 0, 6.29); c.fill();
  c.strokeStyle = BRASS_D; c.lineWidth = 3; c.stroke();
  for (const dx of [-84, -28, 30, 86]) {
    c.strokeStyle = 'rgba(120,82,20,.75)'; c.lineWidth = 9;
    c.beginPath(); c.ellipse(b.x + dx, b.y - 18 + bob, 16, 76 - Math.abs(dx) * 0.32, 0, 0, 6.29); c.stroke();
  }
  c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(b.x - 8, b.y - 44 + bob, 21, 0, 6.29); c.fill();
  c.strokeStyle = BRASS_D; c.lineWidth = 3; c.stroke();
  const na = awake ? -0.7 + Math.sin(g.t * 2) * 0.25 : 2.2;
  c.strokeStyle = '#c0392b'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(b.x - 8, b.y - 44 + bob); c.lineTo(b.x - 8 + Math.cos(na) * 15, b.y - 44 + bob + Math.sin(na) * 15); c.stroke();
  drawGear(c, b.x - 96, b.y - 52 + bob, 22, g.t * (awake ? 2 : 0.05));
  // chimney puffs when awake
  c.fillStyle = IRON; rr(c, b.x - 52, b.y - 128 + bob, 26, 44, 6); c.fill();
  c.fillStyle = BRASS_D; rr(c, b.x - 58, b.y - 138 + bob, 38, 14, 5); c.fill();
  if (awake) for (let i = 0; i < 4; i++) {
    const p = (g.t * 0.4 + i / 4) % 1;
    c.fillStyle = `rgba(255,252,244,${0.55 * (1 - p)})`;
    c.beginPath(); c.arc(b.x - 39 + p * 34, b.y - 148 + bob - p * 74, 10 + p * 17, 0, 6.29); c.fill();
  }
  // head, ear plate, trunk pipe, tusks
  plate(c, b.x + 128, b.y - 34 + bob, 56, 60, BRASS_L);
  plate(c, b.x + 96, b.y - 30 + bob, 34, 46, '#b9832f');
  eye(c, b.x + 140, b.y - 52 + bob, awake, 8);
  c.strokeStyle = '#f3e2b3'; c.lineWidth = 10;
  c.beginPath(); c.moveTo(b.x + 162, b.y + 6 + bob); c.quadraticCurveTo(b.x + 196, b.y + 22 + bob, b.x + 202, b.y - 8 + bob); c.stroke();
  const sway = awake ? Math.sin(g.t * 1.7) * 14 : 0;
  c.strokeStyle = BRASS; c.lineWidth = 27;
  c.beginPath(); c.moveTo(b.x + 168, b.y - 16 + bob);
  c.quadraticCurveTo(b.x + 214, b.y + 34 + bob, b.x + 196 + sway, b.y + 88 + bob); c.stroke();
  c.strokeStyle = BRASS_D; c.lineWidth = 4;
  for (let i = 1; i < 5; i++) {
    const t = i / 5, x = b.x + 168 + (196 + sway - 168) * t + Math.sin(t * 3.1) * 26, y = b.y - 16 + 104 * t + bob;
    c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + 14, y); c.stroke();
  }
  if (awake) { // joyful spray arc
    c.strokeStyle = 'rgba(140,220,245,.85)'; c.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.moveTo(b.x + 196 + sway, b.y + 88 + bob);
      c.quadraticCurveTo(b.x + 280 + i * 26, b.y - 30 - i * 22, b.x + 340 + i * 44, b.y + 96);
      c.stroke();
    }
    c.fillStyle = 'rgba(190,240,255,.9)';
    for (let i = 0; i < 16; i++) {
      const p = (g.t * 0.9 + i / 16) % 1;
      c.beginPath(); c.arc(b.x + 196 + sway + p * 220, b.y + 88 - Math.sin(p * 3.14) * 150 + p * 20, 3.4, 0, 6.29); c.fill();
    }
  }
  // tail
  c.strokeStyle = BRASS_D; c.lineWidth = 6;
  c.beginPath(); c.moveTo(b.x - 134, b.y - 30 + bob);
  c.quadraticCurveTo(b.x - 162, b.y + 20, b.x - 150 + Math.sin(g.t * 2.4) * 7, b.y + 56); c.stroke();
  if (!awake) zzz(c, b.x + 190, b.y - 110, g.t);
}

function drawLion(c, b, g) {
  const awake = state.awake.lion, bob = awake ? Math.sin(g.t * 1.8) * 3 : 0;
  shadow(c, b.x + 24, b.y + 92, 158, 30);
  c.lineCap = 'round';
  for (const [lx, ph] of [[-78, 0], [-40, 2], [58, 1], [92, 3]]) {
    c.strokeStyle = IRON; c.lineWidth = 19;
    c.beginPath(); c.moveTo(b.x + lx, b.y + 16); c.lineTo(b.x + lx + (awake ? Math.sin(g.t * 2 + ph) * 4 : 0), b.y + 84); c.stroke();
    c.fillStyle = BRASS; c.beginPath(); c.ellipse(b.x + lx + 6, b.y + 90, 19, 9, 0, 0, 6.29); c.fill();
    c.strokeStyle = BRASS_D; c.lineWidth = 2.5; c.stroke();
  }
  // tail with gear tuft
  c.strokeStyle = BRASS_D; c.lineWidth = 7;
  c.beginPath(); c.moveTo(b.x - 112, b.y - 26 + bob);
  c.quadraticCurveTo(b.x - 158, b.y - 62 + bob, b.x - 146 + Math.sin(g.t * 2.2) * 9, b.y - 104 + bob); c.stroke();
  drawGear(c, b.x - 146 + Math.sin(g.t * 2.2) * 9, b.y - 112 + bob, 15, g.t * (awake ? 3 : 0.2));
  plate(c, b.x, b.y - 16 + bob, 118, 60);
  plate(c, b.x - 52, b.y - 30 + bob, 38, 28, BRASS_L);
  drawGear(c, b.x + 30, b.y - 2 + bob, 24, -g.t * (awake ? 2.2 : 0.05), '#d4a017');
  // windmill mane: eight sail blades around the face
  const mx = b.x + 118, my = b.y - 58 + bob;
  const rot = awake ? g.t * 1.5 : 0.4;
  for (let i = 0; i < 8; i++) {
    const a = rot + i / 8 * 6.283;
    c.save(); c.translate(mx, my); c.rotate(a);
    const bg = c.createLinearGradient(0, 0, 0, -128);
    bg.addColorStop(0, '#d98e2b'); bg.addColorStop(1, '#f4b942');
    c.fillStyle = bg; c.strokeStyle = '#9a5f10'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(-13, -34); c.lineTo(17, -44); c.lineTo(26, -126); c.lineTo(-4, -118); c.closePath();
    c.fill(); c.stroke();
    c.restore();
  }
  plate(c, mx, my, 52, 52, BRASS_L);                              // face
  c.fillStyle = '#fff3d6'; c.beginPath(); c.ellipse(mx + 8, my + 24, 26, 17, 0, 0, 6.29); c.fill();
  c.fillStyle = '#8a4a2b'; c.beginPath(); c.ellipse(mx + 10, my + 12, 10, 7, 0, 0, 6.29); c.fill();
  c.strokeStyle = '#8a4a2b'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(mx + 10, my + 19); c.quadraticCurveTo(mx + 2, my + 30, mx - 8, my + 27);
  c.moveTo(mx + 10, my + 19); c.quadraticCurveTo(mx + 18, my + 30, mx + 28, my + 27); c.stroke();
  eye(c, mx - 18, my - 12, awake, 7.5); eye(c, mx + 26, my - 12, awake, 7.5);
  for (const dx of [-38, 42]) { // round ears
    c.fillStyle = BRASS; c.beginPath(); c.arc(mx + dx, my - 40, 14, 0, 6.29); c.fill();
    c.strokeStyle = BRASS_D; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#e8a0a0'; c.beginPath(); c.arc(mx + dx, my - 40, 7, 0, 6.29); c.fill();
  }
  if (awake) { // wind streaks pouring off the mane
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const y = my - 90 + i * 36, off = (g.t * 340 + i * 130) % 460;
      c.beginPath(); c.moveTo(mx + 70 + off, y + Math.sin(g.t * 3 + i) * 6);
      c.lineTo(mx + 150 + off, y + Math.sin(g.t * 3 + i) * 6); c.stroke();
    }
  } else zzz(c, mx + 84, my - 96, g.t);
}

// ---------------------------------------------------------------- creatures
function drawPerson(c, x, y, face, walkPh, moving, robe, skin = '#8d5524', hat = null) {
  shadow(c, x + 4, y + 26, 17, 6);
  const bob = moving ? Math.abs(Math.sin(walkPh)) * 4 : Math.sin(walkPh * 0.4) * 1.2;
  const step = moving ? Math.sin(walkPh) * 11 : 0;
  c.strokeStyle = '#4a3520'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y + 6 - bob); c.lineTo(x + step, y + 26);
  c.moveTo(x, y + 6 - bob); c.lineTo(x - step, y + 26); c.stroke();
  c.fillStyle = robe;
  c.beginPath(); c.moveTo(x - 13, y + 14 - bob); c.quadraticCurveTo(x - 15, y - 18 - bob, x, y - 22 - bob);
  c.quadraticCurveTo(x + 15, y - 18 - bob, x + 13, y + 14 - bob); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = skin; c.lineWidth = 6;
  const swing = moving ? Math.sin(walkPh) * 9 : 2;
  c.beginPath(); c.moveTo(x - 11, y - 12 - bob); c.lineTo(x - 16, y + 4 - bob + swing * 0.4);
  c.moveTo(x + 11, y - 12 - bob); c.lineTo(x + 16, y + 4 - bob - swing * 0.4); c.stroke();
  c.fillStyle = skin; c.beginPath(); c.arc(x, y - 32 - bob, 11, 0, 6.29); c.fill();
  c.fillStyle = '#2b1c10';
  c.beginPath(); c.arc(x + face * 4, y - 33 - bob, 1.9, 0, 6.29); c.fill();
  if (hat === 'explorer') {
    c.fillStyle = '#c9a35c'; c.beginPath(); c.ellipse(x, y - 40 - bob, 19, 6, 0, 0, 6.29); c.fill();
    c.fillStyle = '#a97f3d'; rr(c, x - 11, y - 54 - bob, 22, 15, 6); c.fill();
    c.fillStyle = '#8e44ad'; c.fillRect(x - 11, y - 44 - bob, 22, 5);
  } else if (hat) {
    c.fillStyle = hat; c.beginPath(); c.arc(x, y - 36 - bob, 12, 3.14, 6.29); c.fill();
    c.fillRect(x - 12, y - 38 - bob, 24, 5);
  }
}

function drawOstrich(c, x, y, face, legPh, moving, rider) {
  shadow(c, x + 8, y + 44, 44, 11);
  c.save(); c.translate(x, y); c.scale(face, 1); c.lineCap = 'round';
  const step = moving ? Math.sin(legPh) * 22 : 0, lift = moving ? Math.abs(Math.cos(legPh)) * 13 : 0;
  c.strokeStyle = '#c98d5f'; c.lineWidth = 7;
  c.beginPath(); c.moveTo(-4, 16); c.lineTo(-4 + step, 46 - lift);
  c.moveTo(10, 16); c.lineTo(10 - step, 46 - (moving ? Math.abs(Math.sin(legPh)) * 13 : 0)); c.stroke();
  c.strokeStyle = BRASS_D; c.lineWidth = 4;
  c.beginPath(); c.moveTo(-4 + step, 46 - lift); c.lineTo(6 + step, 46 - lift);
  c.moveTo(10 - step, 46); c.lineTo(20 - step, 46); c.stroke();
  const bob = moving ? Math.abs(Math.sin(legPh)) * 5 : Math.sin(performance.now() * 0.002) * 2;
  plate(c, 0, -2 - bob, 46, 30, '#7a6a58');                       // riveted body
  plate(c, -14, -10 - bob, 26, 18, '#8d7c66');
  drawGear(c, 16, 2 - bob, 13, legPh * 0.7, '#d4a017');
  c.fillStyle = '#5d4c3a';                                        // tail feathers
  for (let i = 0; i < 3; i++) {
    c.beginPath(); c.ellipse(-48, -14 - bob + i * 9, 20, 7, -0.5 + i * 0.28, 0, 6.29); c.fill();
  }
  c.strokeStyle = '#c98d5f'; c.lineWidth = 11;                    // long neck
  c.beginPath(); c.moveTo(36, -16 - bob);
  c.quadraticCurveTo(56, -52 - bob, 50, -84 - bob); c.stroke();
  c.fillStyle = '#d9a066'; c.beginPath(); c.ellipse(56, -90 - bob, 15, 11, 0.25, 0, 6.29); c.fill();
  c.fillStyle = '#e8b93c';                                        // beak
  c.beginPath(); c.moveTo(68, -94 - bob); c.lineTo(90, -88 - bob); c.lineTo(68, -82 - bob); c.closePath(); c.fill();
  c.fillStyle = '#2b1c10'; c.beginPath(); c.arc(58, -94 - bob, 3.4, 0, 6.29); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(59, -95 - bob, 1.3, 0, 6.29); c.fill();
  c.fillStyle = '#c0392b'; rr(c, -18, -38 - bob, 38, 13, 6); c.fill(); // saddle
  c.restore();
  if (rider) drawPerson(c, x, y - 58, face, legPh, false, '#2471a3', '#8d5524', 'explorer');
}

function drawWildlife(c, w) {
  shadow(c, w.x + 5, w.y + 24, 34, 9);
  c.save(); c.translate(w.x, w.y); c.scale(w.face, 1); c.lineCap = 'round';
  const run = w.moving, step = run ? Math.sin(w.ph) * 13 : 0;
  c.strokeStyle = w.kind === 'zebra' ? '#e8e4da' : '#c98d5f'; c.lineWidth = 6;
  for (const [lx, s] of [[-20, step], [-12, -step], [16, -step], [24, step]]) {
    c.beginPath(); c.moveTo(lx, 8); c.lineTo(lx + s, 30); c.stroke();
  }
  if (w.kind === 'zebra') {
    c.fillStyle = '#f2eee4'; c.beginPath(); c.ellipse(0, -4, 36, 19, 0, 0, 6.29); c.fill();
    c.strokeStyle = '#333'; c.lineWidth = 5;
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 13, -21); c.quadraticCurveTo(i * 13 + 4, -4, i * 13, 13); c.stroke(); }
    c.strokeStyle = '#f2eee4'; c.lineWidth = 13;
    c.beginPath(); c.moveTo(28, -12); c.lineTo(46, -34); c.stroke();
    c.strokeStyle = '#333'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(30, -20); c.lineTo(44, -38); c.stroke();
    c.fillStyle = '#f2eee4'; c.beginPath(); c.ellipse(52, -36, 14, 9, 0.5, 0, 6.29); c.fill();
    c.fillStyle = '#555'; c.beginPath(); c.ellipse(62, -30, 7, 6, 0.5, 0, 6.29); c.fill();
  } else {
    c.fillStyle = '#d9a066'; c.beginPath(); c.ellipse(0, -4, 30, 16, 0, 0, 6.29); c.fill();
    c.fillStyle = '#fff6e8'; c.beginPath(); c.ellipse(2, 4, 24, 9, 0, 0, 6.29); c.fill();
    c.strokeStyle = '#d9a066'; c.lineWidth = 10;
    c.beginPath(); c.moveTo(22, -10); c.lineTo(38, -32); c.stroke();
    c.fillStyle = '#d9a066'; c.beginPath(); c.ellipse(44, -35, 12, 8, 0.4, 0, 6.29); c.fill();
    c.strokeStyle = '#7a5c33'; c.lineWidth = 3.5;
    c.beginPath(); c.moveTo(40, -42); c.quadraticCurveTo(34, -62, 26, -68);
    c.moveTo(46, -42); c.quadraticCurveTo(44, -64, 38, -72); c.stroke();
  }
  c.restore();
}

// ---------------------------------------------------------------- world pass
export function drawWorld(c, g) {
  const halfW = VW / 2 / g.zoom, halfH = VH / 2 / g.zoom;
  c.save();
  c.translate(VW / 2, VH / 2); c.scale(g.zoom, g.zoom); c.translate(-g.cam.x, -g.cam.y);
  drawTerrain(c, g);
  drawScatter(c, g, g.cam, halfW, halfH);
  drawTown(c, g);
  // race rings
  RACE_RINGS.forEach(([x, y], i) => {
    const active = state.race.active && state.race.next === i;
    const start = !state.race.active && i === 0;
    c.strokeStyle = active ? '#ffd76a' : start ? '#7bed9f' : 'rgba(212,160,23,.55)';
    c.lineWidth = active || start ? 7 : 4;
    c.beginPath(); c.ellipse(x, y, 46, 20, 0, 0, 6.29); c.stroke();
    if (active || start) {
      c.fillStyle = active ? '#ffd76a' : '#7bed9f';
      c.font = `bold 17px ${SANS}`; c.textAlign = 'center';
      c.fillText(start ? 'RACE START' : `${i}/${RACE_RINGS.length - 1}`, x, y - 34 + Math.sin(g.t * 3) * 4);
    }
  });
  // Sun-Gears glinting at landmarks
  GEARS.forEach((gear, i) => {
    if (state.gearsTaken.has(i)) return;
    const bobY = Math.sin(g.t * 2.4 + i * 1.7) * 7;
    const glow = c.createRadialGradient(gear.x, gear.y - 26 + bobY, 4, gear.x, gear.y - 26 + bobY, 58);
    glow.addColorStop(0, 'rgba(255,220,90,.55)'); glow.addColorStop(1, 'rgba(255,220,90,0)');
    c.fillStyle = glow; c.beginPath(); c.arc(gear.x, gear.y - 26 + bobY, 58, 0, 6.29); c.fill();
    shadow(c, gear.x, gear.y + 12, 20, 6);
    drawGear(c, gear.x, gear.y - 26 + bobY, 21, g.t * 1.6 + i);
    c.fillStyle = 'rgba(255,255,255,.95)';
    const sx = gear.x + Math.cos(g.t * 3 + i) * 30, sy = gear.y - 26 + bobY + Math.sin(g.t * 3.7 + i) * 22;
    c.beginPath(); c.arc(sx, sy, 3, 0, 6.29); c.fill();
  });
  // depth-sorted actors: trees, beasts, animals, people
  const actors = [];
  for (const t of SCATTER.trees)
    if (Math.abs(t.x - g.cam.x) < halfW + 120 && Math.abs(t.y - g.cam.y) < halfH + 160)
      actors.push({ y: t.y, f: () => drawTree(c, t, g) });
  for (const b of BEASTS) actors.push({ y: b.y + 60, f: () => {
    if (b.id === 'giraffe') drawGiraffe(c, b, g);
    else if (b.id === 'elephant') drawElephant(c, b, g);
    else drawLion(c, b, g);
  } });
  for (const w of wildlife) actors.push({ y: w.y, f: () => drawWildlife(c, w) });
  for (const n of npcs) actors.push({ y: n.y, f: () => {
    drawPerson(c, n.x, n.y, n.face, n.walkPh, n.moving, n.color, '#8d5524', n.mayor ? '#8e44ad' : null);
    if (n.mayor && !state.metMayor) {
      c.fillStyle = '#ffd76a'; c.strokeStyle = '#8a6508'; c.lineWidth = 2;
      c.beginPath(); c.arc(n.x, n.y - 86 + Math.sin(g.t * 3.4) * 5, 15, 0, 6.29); c.fill(); c.stroke();
      c.fillStyle = '#5d3a14'; c.font = `bold 21px ${SANS}`; c.textAlign = 'center';
      c.fillText('!', n.x, n.y - 79 + Math.sin(g.t * 3.4) * 5);
    }
    if (dist(n.x, n.y, player.x, player.y) < 190 || g.shot === 'town') {
      c.font = `600 14px ${SANS}`; c.textAlign = 'center';
      const w = c.measureText(n.name).width + 16;
      c.fillStyle = 'rgba(40,26,8,.72)'; rr(c, n.x - w / 2, n.y - 72, w, 21, 9); c.fill();
      c.fillStyle = '#ffeec4'; c.fillText(n.name, n.x, n.y - 57);
    }
  } });
  if (!player.mounted) actors.push({ y: mount.y, f: () =>
    drawOstrich(c, mount.x, mount.y, mount.face, mount.legPh, false, false) });
  actors.push({ y: player.y + 2, f: () => {
    if (player.mounted) drawOstrich(c, player.x, player.y, player.face, player.walkPh, player.moving, true);
    else {
      drawPerson(c, player.x, player.y, player.face, player.walkPh, player.moving, '#2471a3', '#8d5524', 'explorer');
      c.fillStyle = '#a0522d'; rr(c, player.x - player.face * 17 - 7, player.y - 20, 14, 20, 5); c.fill(); // backpack
      drawGear(c, player.x - player.face * 17, player.y - 10, 6, g.t * 2);
    }
  } });
  actors.sort((a, b) => a.y - b.y).forEach(a => a.f());
  for (const b of BEASTS) { // name labels above trees/actors, never covered
    c.font = `bold 17px ${SERIF}`; c.textAlign = 'center';
    const label = `${b.name}${state.awake[b.id] ? ' · awake' : ' · asleep'}`;
    const w = c.measureText(label).width + 26;
    c.fillStyle = 'rgba(43,28,10,.78)'; rr(c, b.x - w / 2, b.y + 118, w, 29, 13); c.fill();
    c.strokeStyle = 'rgba(236,194,106,.85)'; c.lineWidth = 1.8; c.stroke();
    c.fillStyle = '#ffeec4'; c.fillText(label, b.x, b.y + 138);
  }
  // objective beacon
  const obj = objective();
  if (obj.x !== null && g.mode === 'play') {
    const bobY = Math.sin(g.t * 3) * 8;
    c.fillStyle = '#ffd76a'; c.strokeStyle = '#8a6508'; c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(obj.x, obj.y - 78 + bobY); c.lineTo(obj.x - 15, obj.y - 112 + bobY); c.lineTo(obj.x + 15, obj.y - 112 + bobY);
    c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(255,215,106,.8)'; c.lineWidth = 4;
    c.beginPath(); c.ellipse(obj.x, obj.y, 44 + Math.sin(g.t * 3) * 7, 18, 0, 0, 6.29); c.stroke();
  }
  // birds overhead
  c.strokeStyle = 'rgba(60,40,20,.8)'; c.lineWidth = 3; c.lineCap = 'round';
  for (const b of birds) {
    const flap = Math.sin(b.ph) * 7;
    c.beginPath();
    c.moveTo(b.x - 15, b.y - flap); c.quadraticCurveTo(b.x - 5, b.y + 3, b.x, b.y);
    c.quadraticCurveTo(b.x + 5, b.y + 3, b.x + 15, b.y - flap); c.stroke();
  }
  c.restore();
  // time-of-day wash + dust
  if (g.dark > 0.02) { c.fillStyle = `rgba(24,20,64,${g.dark * 0.42})`; c.fillRect(0, 0, VW, VH); }
  if (g.dusk > 0.02) { c.fillStyle = `rgba(255,120,40,${g.dusk * 0.16})`; c.fillRect(0, 0, VW, VH); }
  if (g.dust > 0.02) {
    c.fillStyle = `rgba(222,184,110,${g.dust * 0.20})`; c.fillRect(0, 0, VW, VH);
    c.fillStyle = 'rgba(240,210,150,.75)';
    for (let i = 0; i < 70; i++) {
      const x = ((i * 173 + g.t * 420) % (VW + 80)) - 40, y = (i * 97) % VH + Math.sin(g.t * 2 + i) * 14;
      c.beginPath(); c.arc(x, y, 2.2, 0, 6.29); c.fill();
    }
  }
  if (g.dark > 0.45) { // stars
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 90; i++) {
      const x = (i * 331) % VW, y = (i * 197) % (VH * 0.55);
      c.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(g.t + i));
      c.fillRect(x, y, 2, 2);
    }
    c.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- maps
function drawMapFeatures(c, x0, y0, w, h, labels) {
  const X = wx => x0 + wx / WORLD.w * w, Y = wy => y0 + wy / WORLD.h * h;
  c.fillStyle = '#e9cf96'; rr(c, x0, y0, w, h, 10); c.fill();
  for (const r of REGIONS) {
    c.fillStyle = r.tint + '88';
    c.beginPath(); c.arc(X(r.x), Y(r.y), r.r * 0.82 / WORLD.w * w, 0, 6.29); c.fill();
  }
  if (labels) { // woodland + high ground texture so the map matches the land
    c.fillStyle = 'rgba(90,120,50,.55)';
    for (const t of SCATTER.trees) { c.beginPath(); c.arc(X(t.x), Y(t.y), 3.2, 0, 6.29); c.fill(); }
    c.fillStyle = 'rgba(150,105,55,.8)';
    for (const hh of SCATTER.hills) {
      c.beginPath(); c.moveTo(X(hh.x) - 11, Y(hh.y) + 7); c.lineTo(X(hh.x), Y(hh.y) - 11); c.lineTo(X(hh.x) + 11, Y(hh.y) + 7); c.closePath(); c.fill();
    }
  }
  c.strokeStyle = '#c99a55'; c.lineWidth = Math.max(2, w / 220); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const road of ROADS) {
    c.beginPath(); road.forEach(([x, y], i) => i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))); c.stroke();
  }
  c.strokeStyle = '#3d97bd'; c.lineWidth = Math.max(3, w / 130);
  c.beginPath(); RIVER.forEach(([x, y], i) => i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))); c.stroke();
  c.fillStyle = '#4aa8c4';
  c.beginPath(); c.ellipse(X(LAKE.x), Y(LAKE.y), LAKE.rx / WORLD.w * w, LAKE.ry / WORLD.h * h, 0, 0, 6.29); c.fill();
  c.fillStyle = '#8a5a2b';
  c.fillRect(X(BRIDGE.x) - 7, Y(BRIDGE.y) - 3, 14, 6);
  for (const b of BUILDINGS) { c.fillStyle = '#b5651d'; c.beginPath(); c.arc(X(b.x), Y(b.y), Math.max(2.5, w / 300), 0, 6.29); c.fill(); }
  // fog of undiscovered cells (Zuri lifts it all)
  if (!state.fullMap) {
    c.fillStyle = 'rgba(84,66,42,.55)';
    const cw = w / CELLS_X, ch = h / CELLS_Y;
    for (let cy = 0; cy < CELLS_Y; cy++) for (let cx = 0; cx < CELLS_X; cx++)
      if (!state.discovered.has(cy * CELLS_X + cx)) c.fillRect(x0 + cx * cw, y0 + cy * ch, cw + 1, ch + 1);
  }
  GEARS.forEach((gear, i) => {
    if (state.gearsTaken.has(i)) return;
    if (!state.fullMap && !state.discovered.has(Math.floor(gear.y / CELL) * CELLS_X + Math.floor(gear.x / CELL))) return;
    drawGear(c, X(gear.x), Y(gear.y), Math.max(5, w / 130), 0.4);
  });
  for (const b of BEASTS) {
    const s = Math.max(9, w / 62);
    c.fillStyle = state.awake[b.id] ? '#27ae60' : '#7f8c8d';
    c.strokeStyle = '#fff6d8'; c.lineWidth = 2;
    c.beginPath(); c.arc(X(b.x), Y(b.y), s * 0.62, 0, 6.29); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.font = `bold ${s}px ${SERIF}`; c.textAlign = 'center';
    c.fillText(b.id[0].toUpperCase(), X(b.x), Y(b.y) + s * 0.36);
  }
  const obj = objective();
  if (obj.x !== null) {
    c.fillStyle = '#e74c3c'; c.strokeStyle = '#fff'; c.lineWidth = 2;
    c.beginPath(); c.arc(X(obj.x), Y(obj.y), Math.max(5, w / 140), 0, 6.29); c.fill(); c.stroke();
  }
  // player arrow
  c.save(); c.translate(X(player.x), Y(player.y)); c.rotate(Math.atan2(player.vy, player.vx) || 0);
  c.fillStyle = '#2471a3'; c.strokeStyle = '#fff'; c.lineWidth = 2;
  const s = Math.max(7, w / 90);
  c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * 0.7, -s * 0.6); c.lineTo(-s * 0.7, s * 0.6); c.closePath();
  c.fill(); c.stroke(); c.restore();
  if (labels) {
    c.textAlign = 'center';
    for (const r of REGIONS) {
      c.font = `bold ${Math.max(14, w / 46)}px ${SERIF}`;
      c.fillStyle = 'rgba(255,246,216,.9)';
      const tw = c.measureText(r.name).width + 18;
      const ly = r.id === 'flats' ? Y(r.y) - 62 : Y(r.y) + 16;
      rr(c, X(r.x) - tw / 2, ly, tw, 27, 8); c.fill();
      c.fillStyle = '#5d3a14'; c.fillText(r.name, X(r.x), ly + 20);
    }
    c.font = `italic 14px ${SERIF}`; c.fillStyle = '#1a5a78';
    c.fillText('Mirror Lake', X(LAKE.x), Y(LAKE.y) + 26);
  }
  return { X, Y };
}

// ---------------------------------------------------------------- HUD
export function drawHUD(c, g) {
  const obj = objective();
  // quest tracker (top-left)
  c.fillStyle = 'rgba(43,28,10,.82)'; rr(c, 18, 16, 372, 104, 14); c.fill();
  c.strokeStyle = 'rgba(236,194,106,.8)'; c.lineWidth = 2; c.stroke();
  drawGear(c, 48, 44, 15, g.t * 1.2);
  c.textAlign = 'left'; c.fillStyle = '#ffd76a';
  c.font = `bold 19px ${SERIF}`; c.fillText(obj.title, 74, 50);
  c.fillStyle = '#f3e2b3'; c.font = `14.5px ${SANS}`;
  wrapText(c, obj.detail, 36, 76, 340, 19);
  // compass strip (top-centre)
  const cx = VW / 2, cy = 34;
  c.fillStyle = 'rgba(43,28,10,.72)'; rr(c, cx - 170, 14, 340, 40, 20); c.fill();
  c.strokeStyle = 'rgba(236,194,106,.7)'; c.lineWidth = 1.6; c.stroke();
  const heading = Math.atan2(player.vy, player.vx);
  c.font = `bold 15px ${SANS}`; c.textAlign = 'center';
  for (const [label, ang] of [['E', 0], ['SE', 0.785], ['S', 1.571], ['SW', 2.356], ['W', 3.142], ['NW', -2.356], ['N', -1.571], ['NE', -0.785]]) {
    let d = ang - heading;
    while (d > 3.142) d -= 6.283; while (d < -3.142) d += 6.283;
    if (Math.abs(d) > 1.35) continue;
    c.fillStyle = label === 'N' ? '#ff8a7a' : '#f3e2b3';
    c.fillText(label, cx + d * 118, cy + 5);
  }
  if (obj.x !== null) { // objective tick on the compass
    let d = Math.atan2(obj.y - player.y, obj.x - player.x) - heading;
    while (d > 3.142) d -= 6.283; while (d < -3.142) d += 6.283;
    const tx = cx + Math.max(-1.35, Math.min(1.35, d)) * 118;
    c.fillStyle = '#ffd76a';
    c.beginPath(); c.moveTo(tx, 18); c.lineTo(tx - 7, 8); c.lineTo(tx + 7, 8); c.closePath(); c.fill();
  }
  // minimap (top-right) + counters
  const mw = 252, mh = 168, mx = VW - mw - 18, my = 16;
  c.save(); rr(c, mx, my, mw, mh, 12); c.clip();
  drawMapFeatures(c, mx, my, mw, mh, false);
  c.restore();
  c.strokeStyle = 'rgba(236,194,106,.9)'; c.lineWidth = 2.5; rr(c, mx, my, mw, mh, 12); c.stroke();
  c.fillStyle = 'rgba(43,28,10,.82)'; rr(c, mx, my + mh + 8, mw, 46, 12); c.fill();
  c.strokeStyle = 'rgba(236,194,106,.7)'; c.lineWidth = 1.6; c.stroke();
  drawGear(c, mx + 26, my + mh + 31, 13, g.t * 1.6);
  c.textAlign = 'left'; c.fillStyle = '#ffeec4'; c.font = `bold 17px ${SANS}`;
  c.fillText(`${state.gearsHeld} held · ${state.gearsTotalFound}/12`, mx + 48, my + mh + 37);
  BEASTS.forEach((b, i) => {
    const x = mx + mw - 84 + i * 30, y = my + mh + 31;
    c.fillStyle = state.awake[b.id] ? '#27ae60' : 'rgba(255,255,255,.22)';
    c.beginPath(); c.arc(x, y, 12, 0, 6.29); c.fill();
    c.fillStyle = '#fff'; c.font = `bold 13px ${SERIF}`; c.textAlign = 'center';
    c.fillText(b.id[0].toUpperCase(), x, y + 4.5);
  });
  // stamina + mount + clock (bottom-left)
  c.fillStyle = 'rgba(43,28,10,.78)'; rr(c, 18, VH - 96, 252, 78, 13); c.fill();
  c.strokeStyle = 'rgba(236,194,106,.65)'; c.lineWidth = 1.6; c.stroke();
  c.textAlign = 'left'; c.fillStyle = '#f3e2b3'; c.font = `bold 13.5px ${SANS}`;
  c.fillText(player.mounted ? 'Riding Kito (F to dismount)' : 'Stamina (Shift to sprint)', 34, VH - 70);
  c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, 34, VH - 60, 220, 13, 6); c.fill();
  c.fillStyle = player.stamina > 0.25 ? '#7bed9f' : '#e74c3c';
  rr(c, 34, VH - 60, 220 * player.stamina, 13, 6); c.fill();
  const hour = Math.floor(g.tod * 24), min = Math.floor((g.tod * 24 - hour) * 60);
  c.fillStyle = '#ffeec4'; c.font = `14px ${SANS}`;
  c.fillText(`${g.tod > 0.25 && g.tod < 0.78 ? '☀' : '☾'} ${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')} · discovered ${discoveryPct()}%`, 34, VH - 30);
  // controls hint (bottom-right)
  c.fillStyle = 'rgba(43,28,10,.72)'; rr(c, VW - 438, VH - 52, 420, 36, 11); c.fill();
  c.fillStyle = '#f3e2b3'; c.font = `13.5px ${SANS}`; c.textAlign = 'center';
  c.fillText('WASD move · Shift sprint · E talk/repair · F ride · M map', VW - 228, VH - 29);
  // race timer
  if (state.race.active) {
    c.fillStyle = 'rgba(43,28,10,.85)'; rr(c, VW / 2 - 130, 66, 260, 44, 12); c.fill();
    c.strokeStyle = '#ffd76a'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#ffd76a'; c.font = `bold 21px ${SANS}`; c.textAlign = 'center';
    c.fillText(`⏱ ${fmtTime(state.race.t)} · ring ${state.race.next}/${RACE_RINGS.length - 1}`, VW / 2, 95);
  }
  // region banner
  if (g.banner) {
    const a = Math.min(1, g.banner.t / 0.4, (3.4 - g.banner.t) / 0.6);
    c.globalAlpha = Math.max(0, a);
    c.textAlign = 'center';
    c.fillStyle = 'rgba(43,28,10,.78)'; rr(c, VW / 2 - 260, 118, 520, 84, 16); c.fill();
    c.strokeStyle = 'rgba(236,194,106,.9)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#ffd76a'; c.font = `bold 34px ${SERIF}`;
    c.fillText(g.banner.name, VW / 2, 158);
    c.fillStyle = '#f3e2b3'; c.font = `italic 16px ${SERIF}`;
    c.fillText(g.banner.blurb, VW / 2, 184);
    c.globalAlpha = 1;
  }
  // interact prompt
  if (g.prompt && !g.dialog) {
    c.font = `bold 16px ${SANS}`;
    const w = c.measureText(g.prompt).width + 44;
    c.fillStyle = 'rgba(43,28,10,.88)'; rr(c, VW / 2 - w / 2, VH - 118, w, 40, 12); c.fill();
    c.strokeStyle = '#ffd76a'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#ffeec4'; c.textAlign = 'center';
    c.fillText(g.prompt, VW / 2, VH - 92);
  }
  // dialog box
  if (g.dialog) {
    c.fillStyle = 'rgba(36,23,8,.94)'; rr(c, VW / 2 - 430, VH - 168, 860, 128, 16); c.fill();
    c.strokeStyle = '#ecc26a'; c.lineWidth = 2.5; c.stroke();
    c.textAlign = 'left'; c.fillStyle = '#ffd76a'; c.font = `bold 20px ${SERIF}`;
    c.fillText(g.dialog.name, VW / 2 - 398, VH - 132);
    c.fillStyle = '#fdf3da'; c.font = `18px ${SANS}`;
    wrapText(c, g.dialog.text, VW / 2 - 398, VH - 102, 796, 25);
    c.fillStyle = '#c9b48a'; c.font = `13px ${SANS}`; c.textAlign = 'right';
    c.fillText('E / click to continue', VW / 2 + 398, VH - 54);
  }
  // toast
  if (g.toast) {
    const a = Math.min(1, g.toast.t / 0.3, (4.2 - g.toast.t) / 0.6);
    c.globalAlpha = Math.max(0, a);
    c.font = `bold 17px ${SANS}`;
    const w = Math.min(900, c.measureText(g.toast.text).width + 56);
    c.fillStyle = 'rgba(36,23,8,.9)'; rr(c, VW / 2 - w / 2, 214, w, 46, 13); c.fill();
    c.strokeStyle = '#7bed9f'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#eaffea'; c.textAlign = 'center';
    c.fillText(g.toast.text, VW / 2, 243);
    c.globalAlpha = 1;
  }
}

function wrapText(c, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (c.measureText(line + w).width > maxW && line) { c.fillText(line, x, yy); line = ''; yy += lh; }
    line += w + ' ';
  }
  if (line) c.fillText(line, x, yy);
  return yy;
}

// ---------------------------------------------------------------- screens
export function drawFullMap(c, g) {
  c.fillStyle = 'rgba(26,17,6,.78)'; c.fillRect(0, 0, VW, VH);
  const w = 1020, h = 548, x = (VW - w) / 2, y = 72;
  c.fillStyle = '#f3e2b3'; rr(c, x - 14, y - 14, w + 28, h + 28, 18); c.fill();
  c.strokeStyle = '#8a6508'; c.lineWidth = 3; c.stroke();
  c.save(); rr(c, x, y, w, h, 10); c.clip();
  drawMapFeatures(c, x, y, w, h, true);
  c.restore();
  c.textAlign = 'center'; c.fillStyle = '#5d3a14'; c.font = `bold 26px ${SERIF}`;
  c.fillText('The Clockwork Savanna', VW / 2, 40);
  c.font = `15px ${SANS}`; c.fillStyle = '#7a5c33';
  c.fillText(`Discovered ${discoveryPct()}% · gold gears still hide at landmarks · red dot is your objective · M / Esc to close`, VW / 2, VH - 18);
}

export function drawTitle(c, g) {
  const grad = c.createLinearGradient(0, 0, 0, VH);
  grad.addColorStop(0, 'rgba(30,18,4,.18)'); grad.addColorStop(0.55, 'rgba(30,18,4,.34)'); grad.addColorStop(1, 'rgba(24,14,3,.88)');
  c.fillStyle = grad; c.fillRect(0, 0, VW, VH);
  c.textAlign = 'center';
  drawGear(c, VW / 2, 118, 34, g.t * 0.7);
  c.fillStyle = '#fff3d6'; c.font = `bold 76px ${SERIF}`;
  c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 18; c.shadowOffsetY = 4;
  c.fillText('THE CLOCKWORK SAVANNA', VW / 2, 222);
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.fillStyle = '#ffd76a'; c.font = `italic 23px ${SERIF}`;
  c.fillText('Three brass giants sleep under a golden sky. Twelve Sun-Gears will wake them.', VW / 2, 262);
  c.fillStyle = 'rgba(36,23,8,.86)'; rr(c, VW / 2 - 430, 452, 860, 148, 16); c.fill();
  c.strokeStyle = 'rgba(236,194,106,.85)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#fdf3da'; c.font = `17.5px ${SANS}`;
  const lines = [
    'Explore five regions on foot or on Kito the wind-up ostrich. Talk to the townsfolk (E),',
    'follow roads and the compass to glinting gears, and feed four to each sleeping giant:',
    'Tembo the elephant, Zuri the tower giraffe, and Simba the windmill lion.',
  ];
  lines.forEach((l, i) => c.fillText(l, VW / 2, 492 + i * 27));
  c.fillStyle = '#c9b48a'; c.font = `15px ${SANS}`;
  c.fillText('WASD / arrows / click — move    Shift — sprint    F — ride    M — map    P — pause    N — sound', VW / 2, 582);
  if (Math.sin(g.t * 3.2) > -0.25) {
    c.fillStyle = '#ffd76a'; c.font = `bold 26px ${SERIF}`;
    c.fillText('Press Enter or click to explore', VW / 2, 664);
  }
}

export function drawPause(c) {
  c.fillStyle = 'rgba(26,17,6,.66)'; c.fillRect(0, 0, VW, VH);
  c.fillStyle = 'rgba(36,23,8,.95)'; rr(c, VW / 2 - 300, VH / 2 - 190, 600, 380, 18); c.fill();
  c.strokeStyle = '#ecc26a'; c.lineWidth = 2.5; c.stroke();
  c.textAlign = 'center'; c.fillStyle = '#ffd76a'; c.font = `bold 40px ${SERIF}`;
  c.fillText('Paused', VW / 2, VH / 2 - 122);
  c.fillStyle = '#fdf3da'; c.font = `17px ${SANS}`;
  const rows = [
    ['Move', 'WASD / arrow keys / click a destination'],
    ['Sprint', 'Hold Shift (drains stamina)'],
    ['Talk / repair', 'E beside a person or a sleeping giant'],
    ['Ride Kito', 'F beside the ostrich'],
    ['Map', 'M — fog lifts as you explore (Zuri lifts it all)'],
    ['Zoom', 'Mouse wheel'],
    ['Sound', 'N toggles the wind and chimes'],
    ['Goal', '12 Sun-Gears → wake Tembo, Zuri and Simba'],
  ];
  rows.forEach(([k, v], i) => {
    c.textAlign = 'right'; c.fillStyle = '#ffd76a'; c.font = `bold 16px ${SANS}`;
    c.fillText(k, VW / 2 - 24, VH / 2 - 72 + i * 32);
    c.textAlign = 'left'; c.fillStyle = '#fdf3da'; c.font = `16px ${SANS}`;
    c.fillText(v, VW / 2 + 4, VH / 2 - 72 + i * 32);
  });
  c.textAlign = 'center'; c.fillStyle = '#c9b48a'; c.font = `15px ${SANS}`;
  c.fillText('P / Esc to keep exploring', VW / 2, VH / 2 + 158);
}

export function drawWin(c, g) {
  c.fillStyle = 'rgba(26,17,6,.55)'; c.fillRect(0, 0, VW, VH);
  for (let i = 0; i < 60; i++) { // golden confetti gears
    const x = (i * 211 + Math.sin(g.t + i) * 30) % VW;
    const y = ((i * 137 + g.t * 90) % (VH + 60)) - 30;
    drawGear(c, x, y, 9 + (i % 4) * 3, g.t * 2 + i);
  }
  c.fillStyle = 'rgba(36,23,8,.95)'; rr(c, VW / 2 - 420, VH / 2 - 210, 840, 420, 20); c.fill();
  c.strokeStyle = '#ffd76a'; c.lineWidth = 3; c.stroke();
  c.textAlign = 'center';
  drawGear(c, VW / 2, VH / 2 - 148, 30, g.t * 1.4);
  c.fillStyle = '#ffd76a'; c.font = `bold 46px ${SERIF}`;
  c.fillText('THE SAVANNA SINGS AGAIN', VW / 2, VH / 2 - 84);
  c.fillStyle = '#fdf3da'; c.font = `19px ${SANS}`;
  wrapText(c, 'Tembo sprays the lake, Zuri watches every road, and Simba’s mane turns the evening wind. Brasswater will tell this story for a hundred years.', VW / 2 - 360, VH / 2 - 38, 720, 28);
  const secs = Math.max(1, (state.finishedAt - state.startedAt) / 1000);
  c.font = `bold 20px ${SANS}`; c.fillStyle = '#ffeec4';
  c.fillText(`Time ${fmtTime(secs)}   ·   Sun-Gears ${state.gearsTotalFound}/12   ·   Discovered ${discoveryPct()}%`, VW / 2, VH / 2 + 66);
  c.fillText(state.race.best ? `Best checkpoint race ${fmtTime(state.race.best)}` : 'The checkpoint race south of town still awaits a champion.', VW / 2, VH / 2 + 102);
  if (Math.sin(g.t * 3.2) > -0.25) {
    c.fillStyle = '#ffd76a'; c.font = `bold 22px ${SERIF}`;
    c.fillText('Press Enter to keep exploring your savanna', VW / 2, VH / 2 + 162);
  }
}
