// Stillwater Lake scenery: a sky that travels from dawn to dusk, layered
// pine hills, animated water with sun glitter and ripples, and the four
// fishing spots the angler can stand at. Pure drawing — no game rules here.

export const W = 1280, H = 800;
export const HORIZON = 430;          // where sky meets water
export const WATER_TOP = 430;

// Each spot: where the angler stands, the cast lane, and its flavour text.
export const SPOTS = [
  { id:'dock',   name:'Old Dock',     x:250,  standY:512, castMin:430, castMax:1020, depth:'shallow', hint:'Panfish under the planks at first light.' },
  { id:'reeds',  name:'Reed Bed',     x:520,  standY:560, castMin:640, castMax:1180, depth:'cover',   hint:'Bass and pike hunt the reed edge.' },
  { id:'lilies', name:'Lily Hollow',  x:800,  standY:596, castMin:880, castMax:1240, depth:'cover',   hint:'Quiet pads. Carp, sunfish — and gold, some say.' },
  { id:'deep',   name:'Deep Channel', x:1060, standY:548, castMin:1080, castMax:1260, depth:'deep',    hint:'Cold and dark. Trout early, walleye at dusk.' },
];

// Sky keyframes through the day: [hour, top, mid, glow, water, waterDeep, sun]
const SKY = [
  [6,  '#3d5a80', '#c98a6b', '#f6c177', '#4a6b7d', '#2c4552', '#ffd9a0'],
  [8,  '#6fa8c9', '#bcd6dd', '#f7e3ae', '#5d8a9c', '#33586b', '#fff0c0'],
  [12, '#5ea9dd', '#a8d4e8', '#fdf3c8', '#4f93ad', '#2a5f78', '#fff7d6'],
  [16, '#6398c4', '#c2cdb4', '#f6d894', '#56879b', '#2e576c', '#ffe9ae'],
  [18.5,'#51648f', '#d98d63', '#f6a55c', '#4d6d84', '#2a4256', '#ffb066'],
  [20, '#2c3558', '#7a5570', '#e8845c', '#354e63', '#1d3040', '#ff9a5c'],
];

function hexRgb(colour) {
  if (colour.startsWith('rgb')) return colour.match(/\d+/g).slice(0, 3).map(Number);
  return [parseInt(colour.slice(1, 3), 16), parseInt(colour.slice(3, 5), 16), parseInt(colour.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}
export function skyAt(hour) {
  let i = 0;
  while (i < SKY.length - 2 && hour > SKY[i + 1][0]) i++;
  const a = SKY[i], b = SKY[i + 1];
  const t = Math.min(1, Math.max(0, (hour - a[0]) / (b[0] - a[0])));
  return { top: mix(a[1], b[1], t), mid: mix(a[2], b[2], t), glow: mix(a[3], b[3], t),
           water: mix(a[4], b[4], t), deep: mix(a[5], b[5], t), sun: mix(a[6], b[6], t) };
}

// Deterministic scatter so the shoreline looks the same every visit.
function scatter(seed, n) {
  const out = []; let s = seed;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < n; i++) out.push(rnd());
  return out;
}
const HILL_TREES = scatter(777, 220);
const SPARKLES = scatter(4242, 260);
const STARS = scatter(99, 140);

export function drawSky(ctx, hour, t) {
  const sky = skyAt(hour);
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
  g.addColorStop(0, sky.top); g.addColorStop(0.62, sky.mid); g.addColorStop(1, sky.glow);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HORIZON + 30);
  // stars fade in toward dusk
  const starA = Math.max(0, (hour - 18.6) / 1.4) * 0.85;
  if (starA > 0.02) {
    ctx.fillStyle = `rgba(255,250,230,${starA})`;
    for (let i = 0; i < 70; i++) {
      const x = STARS[i * 2] * W, y = STARS[i * 2 + 1] * 240;
      ctx.globalAlpha = starA * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i)));
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // sun travels an arc, sinking at dusk; a pale moon rises opposite
  const dayT = (hour - 6) / 14;
  const sunX = 140 + dayT * 1000;
  const sunY = HORIZON - 40 - Math.sin(Math.min(1, dayT) * Math.PI) * 265;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, sky.glow); halo.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.globalAlpha = 0.75; ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400); ctx.globalAlpha = 1;
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  if (hour > 18.2) {
    const mx = 1140 - (hour - 18.2) * 60, my = 150 - (hour - 18.2) * 26;
    ctx.fillStyle = 'rgba(240,238,220,.92)';
    ctx.beginPath(); ctx.arc(mx, my, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(mx + 9, my - 5, 18, 0, Math.PI * 2); ctx.fill();
  }
  // drifting clouds, lit from below by the glow colour
  ctx.fillStyle = 'rgba(255,252,244,.34)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 311 + t * (4 + i)) % (W + 320)) - 160;
    const cy = 48 + (i % 3) * 44 + Math.sin(i * 7) * 10;
    cloud(ctx, cx, cy, 34 + (i % 3) * 14);
  }
  drawHills(ctx, hour);
  return { sky, sunX, sunY };
}

function cloud(ctx, x, y, r) {
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.5, r * 0.42, 0, 0, Math.PI * 2);
  ctx.ellipse(x - r * 0.7, y + r * 0.14, r * 0.9, r * 0.34, 0, 0, Math.PI * 2);
  ctx.ellipse(x + r * 0.75, y + r * 0.12, r * 0.95, r * 0.36, 0, 0, Math.PI * 2);
  ctx.ellipse(x + r * 0.1, y - r * 0.3, r * 0.85, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function pine(ctx, x, y, h, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(x - h * 0.03, y - h * 0.18, h * 0.06, h * 0.18);
  for (let i = 0; i < 3; i++) {
    const wdt = h * (0.42 - i * 0.1), yy = y - h * (0.14 + i * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - wdt / 2, yy); ctx.lineTo(x + wdt / 2, yy); ctx.lineTo(x, yy - h * 0.42);
    ctx.closePath(); ctx.fill();
  }
}

function drawHills(ctx, hour) {
  const dusk = Math.max(0, (hour - 17) / 3);
  const far = mix('#7d9a8c', '#3d4a63', dusk), near = mix('#4d7263', '#26384a', dusk);
  // far ridge
  ctx.fillStyle = far;
  ctx.beginPath(); ctx.moveTo(0, HORIZON);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, HORIZON - 96 - Math.sin(x * 0.004 + 1.7) * 46 - Math.sin(x * 0.011) * 14);
  ctx.lineTo(W, HORIZON); ctx.closePath(); ctx.fill();
  // near ridge with pines
  ctx.fillStyle = near;
  ctx.beginPath(); ctx.moveTo(0, HORIZON + 6);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, HORIZON - 34 - Math.sin(x * 0.005 + 4.2) * 30 - Math.sin(x * 0.017 + 2) * 8);
  ctx.lineTo(W, HORIZON + 6); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 74; i++) {
    const x = HILL_TREES[i * 3] * W;
    const baseY = HORIZON - 30 - Math.sin(x * 0.005 + 4.2) * 30 - Math.sin(x * 0.017 + 2) * 8 + 6;
    pine(ctx, x, baseY, 26 + HILL_TREES[i * 3 + 1] * 44, near);
  }
  // mist band at dawn and dusk
  const mist = Math.max(0, 1 - Math.abs(hour - 6.6) / 1.6) * 0.5 + Math.max(0, (hour - 18.8) / 1.2) * 0.35;
  if (mist > 0.02) {
    const g = ctx.createLinearGradient(0, HORIZON - 46, 0, HORIZON + 26);
    g.addColorStop(0, 'rgba(245,240,225,0)');
    g.addColorStop(0.6, `rgba(245,240,225,${mist})`);
    g.addColorStop(1, 'rgba(245,240,225,0)');
    ctx.fillStyle = g; ctx.fillRect(0, HORIZON - 46, W, 72);
  }
}

export function drawWater(ctx, hour, t, sunX) {
  const sky = skyAt(hour);
  const g = ctx.createLinearGradient(0, WATER_TOP, 0, H);
  g.addColorStop(0, sky.water); g.addColorStop(0.35, mix(sky.water, sky.deep, 0.55)); g.addColorStop(1, sky.deep);
  ctx.fillStyle = g; ctx.fillRect(0, WATER_TOP, W, H - WATER_TOP);
  // sun glitter path
  for (let i = 0; i < 130; i++) {
    const r1 = SPARKLES[i * 2], r2 = SPARKLES[i * 2 + 1];
    const y = WATER_TOP + 8 + r2 * (H - WATER_TOP - 30);
    const spread = 26 + (y - WATER_TOP) * 0.55;
    const x = sunX + (r1 - 0.5) * 2 * spread + Math.sin(t * 1.6 + i * 2.4) * 7;
    const tw = 0.25 + 0.75 * Math.abs(Math.sin(t * 2.2 + i * 1.7));
    ctx.fillStyle = `rgba(255,232,170,${0.34 * tw})`;
    ctx.fillRect(x, y, 7 + r1 * 16 * (0.4 + (y - WATER_TOP) / 400), 2);
  }
  // gentle wave strokes
  ctx.strokeStyle = 'rgba(255,255,255,.13)'; ctx.lineWidth = 1.6;
  for (let row = 0; row < 9; row++) {
    const y = WATER_TOP + 26 + row * 40;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.02 + t * 1.4 + row * 1.9) * 2.4;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

// Foreground set dressing per spot: dock planks, reeds, lily pads, rocks,
// plus the little wooden sign that names each spot.
export function drawSpotDressing(ctx, t, activeId) {
  // grassy banks the angler can stand on at each spot
  for (const spot of SPOTS) {
    if (spot.id === 'dock') continue;
    ctx.fillStyle = '#4c6b54';
    ctx.beginPath(); ctx.ellipse(spot.x + 6, spot.standY + 11, 74, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5d7f60';
    ctx.beginPath(); ctx.ellipse(spot.x + 2, spot.standY + 6, 64, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7ba06f'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 12; i++) {
      const gx = spot.x - 70 + i * 13, sway = Math.sin(t * 1.5 + i * 2.1) * 3;
      ctx.beginPath(); ctx.moveTo(gx, spot.standY + 8);
      ctx.quadraticCurveTo(gx + sway, spot.standY - 6, gx + sway * 1.6, spot.standY - 14 - (i % 3) * 4); ctx.stroke();
    }
  }
  drawDock(ctx);
  drawReeds(ctx, t, 560, 640, 26);
  drawReeds(ctx, t, 660, 668, 18);
  drawLilies(ctx, t);
  drawRocks(ctx);
  drawReeds(ctx, t, 90, 700, 14);
  for (const spot of SPOTS) drawSign(ctx, spot, spot.id === activeId);
}

function drawDock(ctx) {
  ctx.fillStyle = '#5d4630';
  for (const px of [120, 210, 300]) ctx.fillRect(px, 500, 14, 92);
  ctx.fillStyle = '#7a5c3d';
  ctx.beginPath();
  ctx.moveTo(58, 512); ctx.lineTo(392, 492); ctx.lineTo(404, 512); ctx.lineTo(70, 534);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,26,14,.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = 92 + i * 36;
    ctx.beginPath(); ctx.moveTo(x, 510 - i * 2.2); ctx.lineTo(x + 8, 531 - i * 2.2); ctx.stroke();
  }
  // bucket + lantern on the dock
  ctx.fillStyle = '#8a4a38';
  ctx.beginPath(); ctx.moveTo(330, 470); ctx.lineTo(362, 470); ctx.lineTo(357, 496); ctx.lineTo(335, 496); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5e3226'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(346, 470, 15, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#3a3f45'; ctx.fillRect(96, 462, 16, 26);
  ctx.fillStyle = 'rgba(255,196,96,.9)'; ctx.fillRect(100, 468, 8, 13);
}

function drawReeds(ctx, t, cx, baseY, n) {
  for (let i = 0; i < n; i++) {
    const x = cx + (i - n / 2) * 13 + Math.sin(i * 12.9) * 7;
    const h = 92 + ((i * 37) % 60);
    const sway = Math.sin(t * 1.2 + i * 0.9) * 6;
    ctx.strokeStyle = i % 3 ? '#4d7350' : '#67855a';
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.4, baseY - h * 0.6, x + sway, baseY - h);
    ctx.stroke();
    if (i % 4 === 0) {  // cattail head
      ctx.fillStyle = '#6d4a2c';
      ctx.beginPath(); ctx.ellipse(x + sway, baseY - h + 12, 4.5, 15, sway * 0.01, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawLilies(ctx, t) {
  const pads = [[880, 660, 34], [950, 700, 44], [1040, 664, 30], [900, 736, 40], [1010, 740, 48], [1120, 706, 34], [790, 700, 28]];
  for (let i = 0; i < pads.length; i++) {
    const [x, y, r] = pads[i];
    const bob = Math.sin(t * 1.1 + i * 1.7) * 2;
    ctx.fillStyle = i % 2 ? '#4d7d4f' : '#5d8f57';
    ctx.beginPath();
    ctx.moveTo(x, y + bob);
    ctx.arc(x, y + bob, r, 0.5 + i, Math.PI * 2 - 0.5 + i);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,60,35,.4)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y + bob, r * 0.62, 0.6 + i, Math.PI * 2 - 0.6 + i); ctx.stroke();
  }
  // two lotus blooms
  for (const [x, y] of [[952, 692], [1014, 730]]) {
    ctx.fillStyle = '#e89bb4';
    for (let p = -2; p <= 2; p++) {
      ctx.beginPath();
      ctx.ellipse(x + p * 7, y - 6 + Math.abs(p) * 3, 6, 12, p * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f6d36b';
    ctx.beginPath(); ctx.arc(x, y - 4, 4.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawRocks(ctx) {
  ctx.fillStyle = '#6b7280';
  for (const [x, y, r] of [[1120, 620, 42], [1186, 646, 30], [1064, 652, 24], [150, 726, 36], [220, 748, 26]]) {
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.quadraticCurveTo(x - r * 0.7, y - r * 0.75, x - r * 0.1, y - r * 0.8);
    ctx.quadraticCurveTo(x + r * 0.7, y - r * 0.7, x + r, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - r * 0.5, r * 0.4, r * 0.18, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6b7280';
  }
}

function drawSign(ctx, spot, active) {
  const x = spot.x - 126, y = spot.standY + 66;
  ctx.fillStyle = '#5d4630'; ctx.fillRect(x + 42, y + 16, 7, 34);
  ctx.fillStyle = active ? '#8a6a42' : '#6d5436';
  roundRect(ctx, x, y - 14, 92, 34, 5); ctx.fill();
  ctx.strokeStyle = active ? '#f0d48a' : 'rgba(0,0,0,.35)'; ctx.lineWidth = active ? 2.4 : 1.4;
  roundRect(ctx, x, y - 14, 92, 34, 5); ctx.stroke();
  ctx.fillStyle = active ? '#fff3d0' : '#d9c9a4';
  ctx.font = '600 12px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(spot.name.replace('Old ', '').replace(' Bed', 's').replace(' Hollow', ''), x + 46, y + 1);
  ctx.font = '11px Georgia, serif'; ctx.fillStyle = 'rgba(240,225,190,.75)';
  ctx.fillText(String(SPOTS.indexOf(spot) + 1), x + 46, y + 15);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
