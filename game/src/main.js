// Misty Hollow — a day on Stillwater Lake.
// Game loop and rules: cast, wait, read the bite, fight the fish on line
// tension, fill the creel, sell at Old Wren's shed, fish again tomorrow.
// Scenery lives in world.js, species in fish.js, the angler in angler.js,
// panels in ui.js, and every sound is synthesised in audio.js.

import { W, H, SPOTS, drawSky, drawWater, drawSpotDressing } from './world.js';
import { SPECIES, BAITS, RODS, LINES, rollSpecies, rollCatch, drawFish } from './fish.js';
import { drawAngler, drawLine, drawBobber } from './angler.js';
import { LakeAudio } from './audio.js';
import { drawHUD, drawCharge, drawFightMeters, drawTitle, drawCatchCard,
         drawShop, drawLog, drawSummary, drawPaused } from './ui.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const audio = new LakeAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

// Small seeded RNG so screenshot staging (and curious players) can replay.
let seed = (parseInt(params.get('seed') || '7', 10) >>> 0) || 7;
const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

const s = {
  screen: 'title',            // title | fishing | summary
  panel: null,                // shop | log | null
  paused: false,
  phase: 'idle',              // idle | charging | flying | waiting | bite | fighting
  time: 0, hour: 6.4, day: 1,
  spotIdx: 0, bait: 'worm', rodIdx: 0, lineIdx: 0,
  ownedRods: ['willow'], ownedLines: ['twine'], ownedBaits: ['worm'],
  coins: 20, creel: [], dayCaught: 0, totalCaught: 0,
  best: null, dayBest: null, records: {}, lastCatch: null,
  charge: 0, chargeDir: 1, holding: false,
  bobber: null, fly: null, wait: null, fight: null,
  toast: '', toastT: 0, mouse: { x: 0, y: 0 }, buttons: [],
  particles: [], ripples: [], shadows: [], reelPhase: 0, clickCooldown: 0,
};
window.__misty = s;           // handy for play-testing in the console

function toast(msg, secs = 2.6) { s.toast = msg; s.toastT = secs; }
function spot() { return SPOTS[s.spotIdx]; }
function rod() { return RODS[s.rodIdx]; }
function line() { return LINES[s.lineIdx]; }

// Ambient fish shadows cruising under the surface, purely for life.
for (let i = 0; i < 7; i++) {
  s.shadows.push({
    x: 200 + rng() * 1000, y: 500 + rng() * 230, dir: rng() < 0.5 ? -1 : 1,
    speed: 14 + rng() * 26, len: 46 + rng() * 70,
    species: SPECIES[Math.floor(rng() * 6)].id, phase: rng() * 9,
  });
}

function splash(x, y, n = 16, power = 1) {
  for (let i = 0; i < n; i++) {
    s.particles.push({
      x, y, vx: (rng() - 0.5) * 190 * power, vy: -(60 + rng() * 190) * power,
      life: 0.45 + rng() * 0.4, r: 1.6 + rng() * 3,
    });
  }
  s.ripples.push({ x, y, r: 6, life: 1 });
}

function startCast() {
  if (s.phase !== 'idle') return;
  s.phase = 'charging'; s.charge = 0; s.chargeDir = 1;
}
function releaseCast() {
  if (s.phase !== 'charging') return;
  const sp = spot();
  const reach = Math.min(1, s.charge * rod().cast);
  const tx = sp.castMin + (sp.castMax - sp.castMin) * reach;
  const ty = 648 - reach * 118 + (s.spotIdx === 3 ? -14 : 0);
  s.fly = { t: 0, dur: 0.55 + reach * 0.45, x0: sp.x + 150, y0: sp.standY - 150, x1: tx, y1: ty, reach };
  s.phase = 'flying';
  audio.cast();
}
function landBobber() {
  const f = s.fly; s.fly = null;
  s.bobber = { x: f.x1, y: f.y1, dip: 0, reach: f.reach };
  s.phase = 'waiting';
  splash(f.x1, f.y1, 12, 0.7);
  audio.plop();
  scheduleBite();
}
function scheduleBite() {
  // A fish is chosen now; it will inspect, nibble, then commit.
  const species = rollSpecies(rng, spot().id, s.hour, s.bait);
  s.wait = {
    species, t: 0, arrive: 1.6 + rng() * 3.4,
    nibbles: 1 + Math.floor(rng() * 3), nibbleAt: 0, state: 'approach',
    shadowX: s.bobber.x + (rng() < 0.5 ? -260 : 260), biteWindow: 0,
  };
  s.wait.nibbleAt = s.wait.arrive;
}
function scareFish(msg) {
  s.wait = null; s.phase = 'idle'; s.bobber = null;
  toast(msg); audio.escape();
}
function hookFish() {
  const species = s.wait.species;
  const dist = 34 + s.bobber.reach * 52;
  s.fight = {
    species, dist, startDist: dist, tension: 0.42, stamina: 1,
    surging: false, surgeT: 1.2 + rng() * 1.6, slackT: 0,
    x: s.bobber.x, y: s.bobber.y, leap: 0, strainT: 0,
  };
  s.wait = null; s.phase = 'fighting';
  splash(s.bobber.x, s.bobber.y, 26, 1.2);
  audio.hook(); audio.splash();
  toast(`Hooked! Something ${species.fight > 1 ? 'heavy' : 'lively'}…`, 1.8);
}
function landFish() {
  const c = rollCatch(rng, s.fight.species);
  s.lastCatch = c; s.creel.push(c);
  s.dayCaught++; s.totalCaught++;
  if (!s.best || c.kg > s.best.kg) s.best = c;
  if (!s.dayBest || c.kg > s.dayBest.kg) s.dayBest = c;
  const rec = s.records[c.species] || { count: 0, bestKg: 0, earned: 0 };
  rec.count++; rec.bestKg = Math.max(rec.bestKg, c.kg); rec.earned += c.coins;
  s.records[c.species] = rec;
  splash(s.fight.x, s.fight.y, 34, 1.4);
  s.fight = null; s.bobber = null; s.phase = 'idle';
  s.screen = 'catch';
  audio.caught(c.stars);
}
function loseFish(msg, snapped) {
  if (s.fight) splash(s.fight.x, s.fight.y, 22, 1);
  s.fight = null; s.bobber = null; s.phase = 'idle';
  toast(msg, 3);
  if (snapped) audio.snap(); else audio.escape();
}

function press() {
  audio.wake();
  if (s.screen === 'title') { s.screen = 'fishing'; toast('Dawn on Stillwater. Hold to cast!', 3); return; }
  if (s.screen !== 'fishing' || s.panel || s.paused) return;
  if (s.phase === 'idle') startCast();
  else if (s.phase === 'waiting') {
    if (s.wait && s.wait.state === 'nibble') scareFish('Too soon — you spooked it!');
    else toast('Patience… watch the bobber.', 1.4);
  } else if (s.phase === 'bite') hookFish();
}
function release() {
  if (s.phase === 'charging') releaseCast();
}

function doAction(action) {
  audio.wake(); audio.uiClick();
  if (!action) return;
  if (action === 'start') { s.screen = 'fishing'; toast('Dawn on Stillwater. Hold to cast!', 3); }
  else if (action === 'dismiss-catch') { s.screen = s.hour >= 20 ? 'summary' : 'fishing'; }
  else if (action === 'close-panel') s.panel = null;
  else if (action === 'resume') s.paused = false;
  else if (action === 'restart-day') restartDay();
  else if (action === 'next-day') {
    s.day++; s.hour = 6.15; s.dayCaught = 0; s.dayBest = null;
    s.screen = 'fishing'; s.panel = null; toast(`Day ${s.day} — first light.`, 3);
  } else if (action === 'summary-shop') { s.screen = 'fishing'; s.panel = 'shop'; }
  else if (action === 'sell-all') {
    const value = s.creel.reduce((a, c) => a + c.coins, 0);
    if (value) { s.coins += value; s.creel = []; audio.coin(); toast(`Sold for ${value} coins. Wren approves.`, 3); }
  } else if (action.startsWith('buy:') || action.startsWith('equip:')) {
    const [, kind, id] = action.split(':');
    const table = kind === 'rod' ? RODS : kind === 'line' ? LINES : BAITS;
    const owned = kind === 'rod' ? s.ownedRods : kind === 'line' ? s.ownedLines : s.ownedBaits;
    const item = table.find(i => i.id === id);
    if (action.startsWith('buy:')) {
      if (s.coins < item.price) { audio.denied(); return; }
      s.coins -= item.price; owned.push(id); audio.coin();
      toast(`${item.name} — yours.`, 2.4);
    }
    if (kind === 'rod') s.rodIdx = RODS.findIndex(r => r.id === id);
    else if (kind === 'line') s.lineIdx = LINES.findIndex(l => l.id === id);
    else s.bait = id;
  }
}
function restartDay() {
  s.hour = 6.15; s.dayCaught = 0; s.dayBest = null; s.creel = [];
  s.phase = 'idle'; s.bobber = null; s.fight = null; s.wait = null;
  s.paused = false; s.panel = null; s.screen = 'fishing';
  toast('A fresh morning, same lake.', 2.6);
}

// ---------- input ----------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('mousemove', e => { s.mouse = canvasPos(e); });
canvas.addEventListener('mousedown', e => {
  s.mouse = canvasPos(e);
  const hit = [...s.buttons].reverse().find(b =>
    s.mouse.x >= b.x && s.mouse.x <= b.x + b.w && s.mouse.y >= b.y && s.mouse.y <= b.y + b.h);
  if (hit) { doAction(hit.action); s.clickCooldown = 0.25; return; }
  // clicking a spot sign walks there
  if (s.screen === 'fishing' && !s.panel && s.phase === 'idle') {
    const idx = SPOTS.findIndex(sp => Math.abs(s.mouse.x - (sp.x - 79)) < 46 && Math.abs(s.mouse.y - (sp.standY + 69)) < 30);
    if (idx >= 0 && idx !== s.spotIdx) { moveSpot(idx); return; }
  }
  s.holding = true; press();
});
window.addEventListener('mouseup', () => { if (s.holding) { s.holding = false; release(); } });

function moveSpot(idx) {
  s.spotIdx = idx; audio.uiClick();
  toast(`${spot().name} — ${spot().hint}`, 3);
}
window.addEventListener('keydown', e => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); s.holding = true; press(); }
  else if (k === 'enter') {
    if (s.screen === 'title') doAction('start');
    else if (s.screen === 'catch') doAction('dismiss-catch');
  }
  else if (k >= '1' && k <= '4') { if (s.screen === 'fishing' && s.phase === 'idle' && !s.panel) moveSpot(+k - 1); }
  else if (k === 'q') {
    const owned = BAITS.filter(b => s.ownedBaits.includes(b.id));
    const i = owned.findIndex(b => b.id === s.bait);
    s.bait = owned[(i + 1) % owned.length].id;
    toast(`Bait: ${owned[(i + 1) % owned.length].name}`, 1.6); audio.uiClick();
  }
  else if (k === 'b') { if (s.screen === 'fishing' || s.screen === 'summary') { s.screen = 'fishing'; s.panel = s.panel === 'shop' ? null : 'shop'; audio.wake(); } }
  else if (k === 'l') { if (s.screen === 'fishing') s.panel = s.panel === 'log' ? null : 'log'; }
  else if (k === 'p' || k === 'escape') { if (s.panel) s.panel = null; else if (s.screen === 'fishing') s.paused = !s.paused; }
  else if (k === 'm') { audio.wake(); toast(audio.toggleMute() ? 'Muted.' : 'Sound on.', 1.4); }
  else if (k === 'r') { if (s.paused) restartDay(); }
});
window.addEventListener('keyup', e => {
  if (e.key === ' ') { s.holding = false; release(); }
});

// ---------- update ----------
function update(dt) {
  s.time += dt;
  if (s.toastT > 0) s.toastT -= dt;
  if (s.clickCooldown > 0) s.clickCooldown -= dt;
  for (const p of s.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
  s.particles = s.particles.filter(p => p.life > 0);
  for (const r of s.ripples) { r.r += 46 * dt; r.life -= dt * 0.8; }
  s.ripples = s.ripples.filter(r => r.life > 0);
  for (const f of s.shadows) {
    f.x += f.dir * f.speed * dt;
    if (f.x < 60) f.dir = 1; if (f.x > W - 60) f.dir = -1;
  }
  const frozen = s.paused || s.panel || s.screen !== 'fishing';
  if (frozen) return;
  s.hour += dt / 52;                       // a day lasts about twelve minutes
  if (s.hour >= 20 && s.phase === 'idle') {
    s.hour = 20; s.screen = 'summary'; audio.dayEnd();
    return;
  }

  if (s.phase === 'charging') {
    s.charge += s.chargeDir * dt * 0.95;
    if (s.charge >= 1) { s.charge = 1; s.chargeDir = -1; }
    if (s.charge <= 0) { s.charge = 0; s.chargeDir = 1; }
  } else if (s.phase === 'flying') {
    s.fly.t += dt;
    if (s.fly.t >= s.fly.dur) landBobber();
  } else if (s.phase === 'waiting' && s.wait) {
    const w = s.wait; w.t += dt;
    w.shadowX += (s.bobber.x - w.shadowX) * Math.min(1, dt * 0.55);
    s.bobber.dip *= Math.pow(0.02, dt);
    if (w.state === 'approach' && w.t >= w.nibbleAt) {
      w.state = 'nibble'; w.t = 0;
      s.bobber.dip = 5; splash(s.bobber.x, s.bobber.y, 4, 0.35); audio.nibble();
    } else if (w.state === 'nibble' && w.t > 0.85) {
      w.nibbles--; w.t = 0;
      if (w.nibbles <= 0) {
        s.phase = 'bite'; w.biteWindow = 0.95;
        s.bobber.dip = 15; splash(s.bobber.x, s.bobber.y, 14, 0.8); audio.bite();
      } else {
        s.bobber.dip = 6; splash(s.bobber.x, s.bobber.y, 5, 0.4); audio.nibble();
      }
    }
  } else if (s.phase === 'bite' && s.wait) {
    s.wait.biteWindow -= dt;
    s.bobber.dip = 13 + Math.sin(s.time * 26) * 3;
    if (s.wait.biteWindow <= 0) scareFish('It spat the bait. Gone…');
  } else if (s.phase === 'fighting' && s.fight) {
    updateFight(dt);
  }
}

function updateFight(dt) {
  const f = s.fight, sp = f.species;
  f.surgeT -= dt;
  if (f.surgeT <= 0) {
    f.surging = !f.surging;
    f.surgeT = f.surging ? 0.9 + rng() * 1.1 : 1.3 + rng() * 1.8;
    if (f.surging) { splash(f.x, f.y, 18, 1); audio.splash(); }
  }
  const reeling = s.holding;
  if (reeling) {
    s.reelPhase += dt * 2.4;
    if (Math.floor(s.reelPhase * 4) !== Math.floor((s.reelPhase - dt * 2.4) * 4)) audio.reelClick();
    const pull = (15 - sp.fight * 4.5) * (1.25 - f.stamina * 0.55);
    f.dist -= pull * dt * (f.surging ? 0.25 : 1);
    f.stamina = Math.max(0, f.stamina - dt * (f.surging ? 0.05 : 0.11));
  } else {
    f.dist += dt * (f.surging ? 7.5 * sp.fight : 1.6);
    f.stamina = Math.min(1, f.stamina + dt * 0.028);
  }
  f.dist = Math.min(f.startDist + 14, f.dist);
  // tension chases a target set by what both ends of the line are doing
  let target = 0.16;
  if (reeling) target += 0.34 + sp.fight * 0.14 + f.stamina * 0.12;
  if (f.surging) target += reeling ? 0.34 : 0.17;
  const rate = target > f.tension ? 1.5 : 2.4;
  f.tension += (target - f.tension) * Math.min(1, dt * rate / (rod().grace * 0.72));
  f.tension = Math.max(0, Math.min(1.05, f.tension));
  if (f.tension > 0.74) {
    f.strainT -= dt;
    if (f.strainT <= 0) { audio.strain(f.tension); f.strainT = 0.16; }
  }
  if (f.tension >= 1 / line().hold * 1.0 && f.tension > 0.97) return loseFish('SNAP! The line gave up. Ease off on the runs!', true);
  if (f.tension < 0.1 && !reeling) { f.slackT += dt; if (f.slackT > 3.2) return loseFish('Too much slack — it shook the hook free.'); }
  else f.slackT = Math.max(0, f.slackT - dt * 2);
  // fish position: distance mapped onto the water, leaping when it surges
  const sp2 = spot();
  f.x = Math.min(W - 70, sp2.x + 120 + f.dist * 7.2);
  f.y = 640 - (f.dist / (f.startDist + 14)) * 105;
  f.leap = f.surging ? Math.abs(Math.sin(s.time * 5.2)) : Math.max(0, f.leap - dt * 2);
  if (rng() < dt * 2.2) splash(f.x, f.y, 6, 0.6);
  if (f.dist <= 3.5) landFish();
}

// ---------- draw ----------
function pose() {
  const base = { angle: -0.62, bend: 0.08, len: 196, lean: 0, reel: 0 };
  if (s.phase === 'charging') { base.angle = -0.62 - s.charge * 0.75; base.bend = s.charge * 0.55; base.lean = -s.charge * 0.5; }
  else if (s.phase === 'flying') { base.angle = -0.25; base.bend = 0.3; base.lean = 0.7; }
  else if (s.phase === 'waiting' || s.phase === 'bite') { base.angle = -0.5; base.bend = s.phase === 'bite' ? 0.5 : 0.16; }
  else if (s.phase === 'fighting' && s.fight) {
    base.angle = -0.78; base.bend = 0.25 + s.fight.tension * 0.75;
    base.lean = -s.fight.tension * 0.55; base.reel = s.holding ? s.reelPhase : 0;
  }
  if (s.screen === 'title') { base.angle = -0.55; base.bend = 0.34; }
  return base;
}

function draw() {
  s.buttons = [];
  const { sunX } = drawSky(ctx, s.hour, s.time);
  drawWater(ctx, s.hour, s.time, sunX);
  // cruising shadows under the surface
  for (const f of s.shadows) {
    ctx.save(); ctx.translate(f.x, f.y + Math.sin(s.time * 1.3 + f.phase) * 5);
    ctx.scale(f.dir, 0.62);
    drawFish(ctx, f.species, f.len, Math.sin(s.time * 3.4 + f.phase) * 0.6, 0.3);
    ctx.restore();
  }
  // the inspecting fish, clearer as it closes on the bobber
  if ((s.phase === 'waiting' || s.phase === 'bite') && s.wait && s.bobber) {
    const w = s.wait;
    ctx.save(); ctx.translate(w.shadowX, s.bobber.y + 34);
    ctx.scale(w.shadowX < s.bobber.x ? 1 : -1, 0.66);
    drawFish(ctx, w.species, 92 + w.species.fight * 46, Math.sin(s.time * 4.2) * 0.7, 0.55);
    ctx.restore();
  }
  drawSpotDressing(ctx, s.time, spot().id);
  // ripples
  for (const r of s.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.4 * r.life})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  }
  const sp = spot();
  const { tip } = drawAngler(ctx, sp.x, sp.standY, pose(), s.time);
  // line + bobber / lure / hooked fish
  if (s.phase === 'flying' && s.fly) {
    const f = s.fly, p = Math.min(1, f.t / f.dur);
    const lx = f.x0 + (f.x1 - f.x0) * p;
    const ly = f.y0 + (f.y1 - f.y0) * p - Math.sin(p * Math.PI) * 190;
    drawLine(ctx, tip, { x: lx, y: ly }, 0.25, s.time);
    drawBobber(ctx, lx, ly, 0, s.bait === 'glow');
  } else if (s.bobber && s.phase !== 'fighting') {
    const bobY = s.bobber.y + Math.sin(s.time * 2.1) * 2.2;
    drawLine(ctx, tip, { x: s.bobber.x, y: bobY - 12 }, s.phase === 'bite' ? 0.85 : 0.3, s.time);
    drawBobber(ctx, s.bobber.x, bobY, s.bobber.dip, s.bait === 'glow');
    if (s.phase === 'bite') {
      ctx.save();
      ctx.font = '700 52px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd94e'; ctx.strokeStyle = 'rgba(90,40,0,.8)'; ctx.lineWidth = 6;
      const yy = bobY - 58 + Math.sin(s.time * 18) * 4;
      ctx.strokeText('!', s.bobber.x, yy); ctx.fillText('!', s.bobber.x, yy);
      ctx.restore();
    }
  } else if (s.phase === 'fighting' && s.fight) {
    const f = s.fight;
    const fy = f.y - f.leap * 74;
    drawLine(ctx, tip, { x: f.x + 34, y: fy - 6 }, f.tension, s.time);
    ctx.save(); ctx.translate(f.x, fy);
    ctx.rotate(-0.5 + f.leap * 0.55 + Math.sin(s.time * 9) * 0.14);
    ctx.scale(-1, 1);
    drawFish(ctx, f.species, 96 + f.species.fight * 54, Math.sin(s.time * 11) * 0.85);
    ctx.restore();
    // spray at the surface under the fish
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath(); ctx.ellipse(f.x, f.y + 4, 44, 8, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (s.screen === 'title') {
    // a leaping trout and a cast line dress the cover scene
    const lx = 1072, ly = 596 - Math.abs(Math.sin(s.time * 1.15)) * 128;
    drawLine(ctx, tip, { x: 852, y: 596 }, 0.35, s.time);
    drawBobber(ctx, 852, 608 + Math.sin(s.time * 2) * 2, 0, false);
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(-0.7 + Math.abs(Math.sin(s.time * 1.15)) * 1.1); ctx.scale(-1, 1);
    drawFish(ctx, 'trout', 132, Math.sin(s.time * 8) * 0.7);
    ctx.restore();
    splashlessRipple(852, 614);
  }
  // splash droplets
  ctx.fillStyle = 'rgba(240,250,255,.85)';
  for (const p of s.particles) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
  // cast target ring while charging
  if (s.phase === 'charging') {
    const reach = Math.min(1, s.charge * rod().cast);
    const tx = sp.castMin + (sp.castMax - sp.castMin) * reach;
    const ty = 648 - reach * 118;
    ctx.strokeStyle = 'rgba(255,224,140,.85)'; ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.ellipse(tx, ty, 34, 11, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    drawCharge(ctx, s, sp.x + 90, sp.standY - 252);
  }
  if (s.screen !== 'title') drawHUD(ctx, s);
  if (s.phase === 'fighting') drawFightMeters(ctx, s);
  if (s.screen === 'title') drawTitle(ctx, s);
  if (s.screen === 'catch') drawCatchCard(ctx, s);
  if (s.screen === 'summary') drawSummary(ctx, s);
  if (s.panel === 'shop') drawShop(ctx, s);
  if (s.panel === 'log') drawLog(ctx, s);
  if (s.paused) drawPaused(ctx, s);
}
function splashlessRipple(x, y) {
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
  const r = 18 + (s.time * 26) % 30;
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
}

// ---------- screenshot staging (?shot=start|play|end) ----------
function stageShot(name) {
  const bass = SPECIES.find(f => f.id === 'bass');
  if (name === 'start') {
    s.screen = 'title'; s.hour = 6.7; s.spotIdx = 0; s.time = 3.2;
  } else if (name === 'play') {
    s.screen = 'fishing'; s.hour = 17.35; s.spotIdx = 1; s.time = 8.4;
    s.dayCaught = 7; s.totalCaught = 19; s.coins = 86; s.bait = 'spinner';
    s.ownedBaits = ['worm', 'corn', 'spinner']; s.rodIdx = 1; s.ownedRods = ['willow', 'cane'];
    s.creel = [
      { species: 'perch', name: 'Yellow Perch', kg: 0.62, cm: 31, coins: 12, stars: 2 },
      { species: 'bluegill', name: 'Bluegill', kg: 0.31, cm: 22, coins: 6, stars: 1 },
      { species: 'trout', name: 'Rainbow Trout', kg: 1.24, cm: 44, coins: 26, stars: 2 },
    ];
    s.phase = 'fighting'; s.holding = true; s.reelPhase = 0.3;
    s.bobber = { x: 1010, y: 566, dip: 0, reach: 0.8 };
    s.fight = { species: bass, dist: 38, startDist: 72, tension: 0.68, stamina: 0.46,
                surging: false, surgeT: 9, slackT: 0, x: 990, y: 580, leap: 0.85, strainT: 9 };
    toast('Hooked! A largemouth bass!', 9);
    for (let i = 0; i < 3; i++) s.ripples.push({ x: 990 + i * 26 - 26, y: 592, r: 22 + i * 20, life: 0.9 });
  } else if (name === 'end') {
    s.screen = 'fishing'; s.panel = 'shop'; s.hour = 19.15; s.spotIdx = 2; s.time = 5.1;
    s.day = 3; s.dayCaught = 9; s.totalCaught = 31; s.coins = 132; s.bait = 'corn';
    s.ownedBaits = ['worm', 'corn', 'spinner']; s.rodIdx = 1; s.ownedRods = ['willow', 'cane'];
    s.lineIdx = 1; s.ownedLines = ['twine', 'mono'];
    s.creel = [
      { species: 'bass', name: 'Largemouth Bass', kg: 2.1, cm: 52, coins: 34, stars: 2 },
      { species: 'perch', name: 'Yellow Perch', kg: 0.62, cm: 31, coins: 12, stars: 2 },
      { species: 'mooncarp', name: 'Moon Carp', kg: 3.4, cm: 63, coins: 74, stars: 2 },
      { species: 'sunfish', name: 'Pumpkinseed', kg: 0.28, cm: 21, coins: 7, stars: 1 },
      { species: 'catfish', name: 'Channel Catfish', kg: 2.8, cm: 58, coins: 36, stars: 2 },
      { species: 'bluegill', name: 'Bluegill', kg: 0.31, cm: 22, coins: 6, stars: 1 },
    ];
  }
}
if (shot) { document.body.classList.add('shot'); stageShot(shot); }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt); else { s.time += dt * 0.25; if (s.toastT > 0) s.toastT -= dt * 0.25; }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
