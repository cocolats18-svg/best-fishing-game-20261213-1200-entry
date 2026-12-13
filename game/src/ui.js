// Everything drawn over the lake: the heads-up display (clock, creel,
// coins, gear), the title card, catch card, tackle shop, catch log and the
// end-of-day summary. Panels register click targets into state.buttons.

import { W, H, SPOTS, roundRect } from './world.js';
import { SPECIES, BAITS, RODS, LINES, drawFish } from './fish.js';

const INK = '#f3ead2', DIM = '#cdbf9d', GOLD = '#f0d48a', PANEL = 'rgba(16,34,30,.92)';

export function fmtHour(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
export function phaseName(hour) {
  if (hour < 8) return 'Dawn rise';
  if (hour < 11) return 'Morning';
  if (hour < 15) return 'Midday lull';
  if (hour < 18) return 'Afternoon';
  return 'Dusk bite';
}

function panel(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  ctx.fillStyle = PANEL; roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(240,212,138,.55)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  if (title) {
    ctx.fillStyle = GOLD; ctx.font = '700 27px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(title, x + w / 2, y + 42);
    ctx.strokeStyle = 'rgba(240,212,138,.35)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + 36, y + 58); ctx.lineTo(x + w - 36, y + 58); ctx.stroke();
  }
  ctx.restore();
}

function button(ctx, state, x, y, w, h, label, action, opts = {}) {
  const hover = state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  ctx.save();
  ctx.fillStyle = opts.disabled ? 'rgba(90,100,95,.5)' : hover ? '#3d7a68' : '#2a5a4e';
  roundRect(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = opts.gold ? GOLD : 'rgba(240,212,138,.4)'; ctx.lineWidth = opts.gold ? 2.2 : 1.3;
  roundRect(ctx, x, y, w, h, 9); ctx.stroke();
  ctx.fillStyle = opts.disabled ? '#9aa39c' : INK;
  ctx.font = `${opts.big ? '700 21px' : '600 16px'} Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  if (!opts.disabled) state.buttons.push({ x, y, w, h, action });
}

export function drawHUD(ctx, s) {
  ctx.save();
  // top-left: day clock with a little sun arc
  ctx.fillStyle = 'rgba(12,28,26,.78)'; roundRect(ctx, 18, 16, 252, 74, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(240,212,138,.4)'; ctx.lineWidth = 1.4; roundRect(ctx, 18, 16, 252, 74, 12); ctx.stroke();
  ctx.fillStyle = INK; ctx.font = '700 30px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(fmtHour(s.hour), 36, 52);
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = GOLD;
  ctx.fillText(`Day ${s.day} · ${phaseName(s.hour)}`, 36, 76);
  // day progress bar
  ctx.fillStyle = 'rgba(255,255,255,.16)'; roundRect(ctx, 150, 34, 102, 10, 5); ctx.fill();
  const p = Math.min(1, (s.hour - 6) / 14);
  const grad = ctx.createLinearGradient(150, 0, 252, 0);
  grad.addColorStop(0, '#f6c177'); grad.addColorStop(0.6, '#f9e29c'); grad.addColorStop(1, '#e8845c');
  ctx.fillStyle = grad; roundRect(ctx, 150, 34, Math.max(10, 102 * p), 10, 5); ctx.fill();
  ctx.fillStyle = '#fff3c8';
  ctx.beginPath(); ctx.arc(150 + 102 * p, 39, 6, 0, Math.PI * 2); ctx.fill();

  // top-right: creel, coins, best
  const creelValue = s.creel.reduce((a, c) => a + c.coins, 0);
  ctx.fillStyle = 'rgba(12,28,26,.78)'; roundRect(ctx, W - 300, 16, 282, 74, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(240,212,138,.4)'; roundRect(ctx, W - 300, 16, 282, 74, 12); ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = '700 21px Georgia, serif';
  ctx.fillText(`🎣 Caught ${s.dayCaught}`, W - 282, 46);
  ctx.fillStyle = GOLD;
  ctx.fillText(`🪙 ${s.coins}`, W - 138, 46);
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = DIM;
  ctx.fillText(`Creel ${s.creel.length} fish · worth ${creelValue} coins`, W - 282, 74);

  // bottom-left: spot + gear strip
  ctx.fillStyle = 'rgba(12,28,26,.78)'; roundRect(ctx, 18, H - 66, 470, 50, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(240,212,138,.35)'; roundRect(ctx, 18, H - 66, 470, 50, 12); ctx.stroke();
  ctx.fillStyle = GOLD; ctx.font = '700 18px Georgia, serif';
  ctx.fillText(`📍 ${SPOTS[s.spotIdx].name}`, 34, H - 34);
  ctx.fillStyle = DIM; ctx.font = '15px Georgia, serif';
  ctx.fillText(`${RODS[s.rodIdx].name} · ${BAITS.find(b => b.id === s.bait).name}  (Q bait · B shop · L log)`, 196, H - 34);

  // toast message, centre top
  if (s.toast && s.toastT > 0) {
    ctx.globalAlpha = Math.min(1, s.toastT);
    ctx.font = '700 24px Georgia, serif'; ctx.textAlign = 'center';
    const wdt = ctx.measureText(s.toast).width + 52;
    ctx.fillStyle = 'rgba(12,28,26,.85)'; roundRect(ctx, W / 2 - wdt / 2, 104, wdt, 46, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(240,212,138,.5)'; roundRect(ctx, W / 2 - wdt / 2, 104, wdt, 46, 12); ctx.stroke();
    ctx.fillStyle = INK; ctx.fillText(s.toast, W / 2, 135);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function drawCharge(ctx, s, x, y) {
  const p = s.charge;
  ctx.save();
  ctx.fillStyle = 'rgba(12,28,26,.85)'; roundRect(ctx, x - 110, y, 220, 40, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(240,212,138,.5)'; roundRect(ctx, x - 110, y, 220, 40, 10); ctx.stroke();
  ctx.fillStyle = DIM; ctx.font = '600 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('CAST POWER', x, y + 16);
  ctx.fillStyle = 'rgba(255,255,255,.15)'; roundRect(ctx, x - 96, y + 22, 192, 11, 5); ctx.fill();
  const grad = ctx.createLinearGradient(x - 96, 0, x + 96, 0);
  grad.addColorStop(0, '#7fc97f'); grad.addColorStop(0.7, '#f0d48a'); grad.addColorStop(1, '#e86a4e');
  ctx.fillStyle = grad; roundRect(ctx, x - 96, y + 22, Math.max(8, 192 * p), 11, 5); ctx.fill();
  ctx.restore();
}

export function drawFightMeters(ctx, s) {
  const f = s.fight; if (!f) return;
  const x = W / 2 - 230, y = 158, w = 460;
  ctx.save();
  ctx.fillStyle = 'rgba(12,28,26,.88)'; roundRect(ctx, x, y, w, 104, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(240,212,138,.55)'; ctx.lineWidth = 1.6; roundRect(ctx, x, y, w, 104, 14); ctx.stroke();
  ctx.fillStyle = GOLD; ctx.font = '700 19px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(f.surging ? '⚠ IT RUNS — EASE OFF!' : 'HOLD to reel · release to let it run', W / 2, y + 28);
  // tension bar
  ctx.textAlign = 'left'; ctx.fillStyle = DIM; ctx.font = '600 13px Georgia, serif';
  ctx.fillText('LINE TENSION', x + 22, y + 52);
  ctx.fillStyle = 'rgba(255,255,255,.14)'; roundRect(ctx, x + 22, y + 58, w - 44, 15, 7); ctx.fill();
  const tg = ctx.createLinearGradient(x + 22, 0, x + w - 22, 0);
  tg.addColorStop(0, '#7fc97f'); tg.addColorStop(0.62, '#f0d48a'); tg.addColorStop(0.85, '#e8845c'); tg.addColorStop(1, '#e84e4e');
  ctx.fillStyle = tg; roundRect(ctx, x + 22, y + 58, Math.max(8, (w - 44) * f.tension), 15, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.fillRect(x + 22 + (w - 44) * 0.82, y + 56, 2, 19);
  // distance + stamina
  ctx.fillStyle = DIM; ctx.fillText('FISH', x + 22, y + 94);
  ctx.fillStyle = 'rgba(255,255,255,.14)'; roundRect(ctx, x + 66, y + 83, 170, 11, 5); ctx.fill();
  ctx.fillStyle = '#7fc4d9'; roundRect(ctx, x + 66, y + 83, Math.max(6, 170 * (1 - f.dist / f.startDist)), 11, 5); ctx.fill();
  ctx.fillStyle = DIM; ctx.fillText('STAMINA', x + 252, y + 94);
  ctx.fillStyle = 'rgba(255,255,255,.14)'; roundRect(ctx, x + 326, y + 83, 112, 11, 5); ctx.fill();
  ctx.fillStyle = '#e89bb4'; roundRect(ctx, x + 326, y + 83, Math.max(0, 112 * f.stamina), 11, 5); ctx.fill();
  ctx.restore();
}

export function drawTitle(ctx, s) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,20,20,.22)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#fdf6dd'; ctx.font = '700 92px Georgia, serif';
  ctx.fillText('Misty Hollow', W / 2, 168);
  ctx.font = 'italic 30px Georgia, serif'; ctx.fillStyle = GOLD;
  ctx.fillText('— a day on Stillwater Lake —', W / 2, 214);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.font = '19px Georgia, serif'; ctx.fillStyle = INK;
  ctx.fillText('Four spots, ten species, one golden rumour. Fish dawn to dusk,', W / 2, 262);
  ctx.fillText('sell the creel, upgrade the tackle, come back tomorrow.', W / 2, 290);
  button(ctx, s, W / 2 - 150, 326, 300, 58, '🎣  Cast off', 'start', { big: true, gold: true });
  ctx.fillStyle = 'rgba(10,26,24,.72)'; roundRect(ctx, W / 2 - 330, 408, 660, 140, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(240,212,138,.35)'; ctx.lineWidth = 1.3; roundRect(ctx, W / 2 - 330, 408, 660, 140, 14); ctx.stroke();
  ctx.font = '16.5px Georgia, serif'; ctx.fillStyle = 'rgba(243,234,210,.95)';
  const lines = [
    'Hold SPACE / mouse to charge a cast, release to throw',
    'Wait for the bobber to plunge — then press fast to hook',
    'Hold to reel, ease off when it runs or the line will snap',
    '1–4 move spot · Q change bait · B shop · L log · P pause · M mute',
  ];
  lines.forEach((ln, i) => ctx.fillText(ln, W / 2, 440 + i * 30));
  ctx.restore();
}

export function drawCatchCard(ctx, s) {
  const c = s.lastCatch; if (!c) return;
  const sp = SPECIES.find(f => f.id === c.species);
  ctx.save();
  ctx.fillStyle = 'rgba(8,20,20,.45)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 280, 196, 560, 360, c.stars === 3 ? '★ A TROPHY! ★' : 'Caught!');
  ctx.save(); ctx.translate(W / 2, 356);
  drawFish(ctx, sp, 300, Math.sin(s.time * 6) * 0.5);
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = INK; ctx.font = '700 36px Georgia, serif';
  ctx.fillText(c.name, W / 2, 472);
  ctx.fillStyle = GOLD; ctx.font = '700 22px Georgia, serif';
  ctx.fillText(`${'★'.repeat(c.stars)}${'☆'.repeat(3 - c.stars)}   ${c.kg.toFixed(2)} kg · ${c.cm} cm · ${c.coins} coins`, W / 2, 504);
  ctx.fillStyle = DIM; ctx.font = 'italic 16.5px Georgia, serif';
  ctx.fillText(sp.blurb, W / 2, 532);
  button(ctx, s, W / 2 - 130, 584, 260, 50, 'Into the creel  →', 'dismiss-catch', { big: true, gold: true });
  ctx.restore();
}

function shopRow(ctx, s, x, y, item, owned, equipped, kind) {
  ctx.save();
  ctx.fillStyle = equipped ? 'rgba(240,212,138,.14)' : 'rgba(255,255,255,.045)';
  roundRect(ctx, x, y, 640, 44, 10); ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = INK; ctx.font = '700 18px Georgia, serif';
  ctx.fillText(item.name, x + 18, y + 20);
  ctx.fillStyle = DIM; ctx.font = '14.5px Georgia, serif';
  ctx.fillText(item.note, x + 18, y + 37);
  ctx.restore();
  if (equipped) button(ctx, s, x + 500, y + 5, 122, 34, '✓ In use', null, { disabled: true });
  else if (owned) button(ctx, s, x + 500, y + 5, 122, 34, 'Use this', `equip:${kind}:${item.id}`);
  else button(ctx, s, x + 500, y + 5, 122, 34, `🪙 ${item.price}`, `buy:${kind}:${item.id}`, { disabled: s.coins < item.price });
}

export function drawShop(ctx, s) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,20,20,.5)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 380, 52, 760, 700, '🛖 Old Wren’s Tackle Shed');
  ctx.textAlign = 'center'; ctx.fillStyle = GOLD; ctx.font = '700 20px Georgia, serif';
  const creelValue = s.creel.reduce((a, c) => a + c.coins, 0);
  ctx.fillText(`🪙 ${s.coins} coins    ·    creel: ${s.creel.length} fish worth ${creelValue}`, W / 2, 140);
  button(ctx, s, W / 2 - 210, 152, 420, 44, creelValue ? `Sell the whole creel  (+${creelValue})` : 'Creel is empty — go fish!',
    'sell-all', { big: true, gold: true, disabled: !creelValue });
  let y = 216;
  const section = (label) => {
    y += 7;
    ctx.fillStyle = GOLD; ctx.font = '700 16px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(label, W / 2 - 320, y + 4); y += 10;
  };
  section('RODS — longer casts, kinder tension');
  for (const r of RODS) { shopRow(ctx, s, W / 2 - 320, y, r, s.ownedRods.includes(r.id), RODS[s.rodIdx].id === r.id, 'rod'); y += 49; }
  section('LINE — how much bullying it forgives');
  for (const l of LINES) { shopRow(ctx, s, W / 2 - 320, y, l, s.ownedLines.includes(l.id), LINES[s.lineIdx].id === l.id, 'line'); y += 49; }
  // baits in a compact 2x2
  section('BAIT — who comes to look');
  BAITS.forEach((b, i) => {
    const bx = W / 2 - 320 + (i % 2) * 330, by = y + Math.floor(i / 2) * 49;
    ctx.save();
    ctx.fillStyle = s.bait === b.id ? 'rgba(240,212,138,.14)' : 'rgba(255,255,255,.045)';
    roundRect(ctx, bx, by, 310, 44, 10); ctx.fill();
    ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = '700 16.5px Georgia, serif';
    ctx.fillText(b.name, bx + 14, by + 19);
    ctx.fillStyle = DIM; ctx.font = '13px Georgia, serif';
    ctx.fillText(b.note, bx + 14, by + 36);
    ctx.restore();
    if (s.bait === b.id) button(ctx, s, bx + 216, by + 6, 82, 32, '✓ On', null, { disabled: true });
    else if (s.ownedBaits.includes(b.id)) button(ctx, s, bx + 216, by + 6, 82, 32, 'Tie on', `equip:bait:${b.id}`);
    else button(ctx, s, bx + 216, by + 6, 82, 32, `🪙 ${b.price}`, `buy:bait:${b.id}`, { disabled: s.coins < b.price });
  });
  button(ctx, s, W / 2 - 110, 700, 220, 42, 'Back to the water (B)', 'close-panel');
  ctx.restore();
}

export function drawLog(ctx, s) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,20,20,.5)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 400, 66, 800, 676, '📖 The Stillwater Log');
  ctx.textAlign = 'center'; ctx.fillStyle = DIM; ctx.font = '16px Georgia, serif';
  ctx.fillText(`Day ${s.day} · caught today ${s.dayCaught} · lifetime ${s.totalCaught} · best ${s.best ? `${s.best.name} ${s.best.kg.toFixed(2)} kg` : '—'}`, W / 2, 156);
  // species checklist with portraits
  SPECIES.forEach((sp, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = W / 2 - 372 + col * 386, y = 176 + row * 86;
    const rec = s.records[sp.id];
    ctx.fillStyle = rec ? 'rgba(240,212,138,.1)' : 'rgba(255,255,255,.04)';
    roundRect(ctx, x, y, 372, 78, 10); ctx.fill();
    ctx.save(); ctx.translate(x + 74, y + 40);
    drawFish(ctx, sp, 118, 0.15, rec ? 1 : 0.28);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.fillStyle = rec ? INK : '#8b978c'; ctx.font = '700 18px Georgia, serif';
    ctx.fillText(rec ? sp.name : '???', x + 148, y + 30);
    ctx.fillStyle = DIM; ctx.font = '14px Georgia, serif';
    ctx.fillText(rec ? `× ${rec.count} · best ${rec.bestKg.toFixed(2)} kg · ${rec.earned} coins` : hintFor(sp), x + 148, y + 54);
  });
  // today's creel
  const y0 = 618;
  ctx.fillStyle = GOLD; ctx.font = '700 16px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('TODAY’S CREEL', W / 2 - 372, y0);
  ctx.fillStyle = INK; ctx.font = '15.5px Georgia, serif';
  const txt = s.creel.length
    ? s.creel.map(c => `${c.name} ${c.kg.toFixed(1)}kg (${c.coins})`).join('  ·  ')
    : 'Empty so far — the lake is waiting.';
  wrapText(ctx, txt, W / 2 - 372, y0 + 26, 744, 22);
  button(ctx, s, W / 2 - 110, 684, 220, 44, 'Back to the water (L)', 'close-panel');
  ctx.restore();
}

function hintFor(sp) {
  const spot = SPOTS.find(x => x.id === sp.spots[0]).name;
  return `${spot}, ${fmtHour(sp.hours[0])}–${fmtHour(sp.hours[1])}`;
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { ctx.fillText(line, x, yy); line = ''; yy += lh; }
    line += w + ' ';
  }
  if (line) ctx.fillText(line, x, yy);
}

export function drawSummary(ctx, s) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,16,24,.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 340, 130, 680, 520, `🌙 Day ${s.day} on Stillwater`);
  const rows = [
    ['Fish caught', String(s.dayCaught)],
    ['Best of the day', s.dayBest ? `${s.dayBest.name} — ${s.dayBest.kg.toFixed(2)} kg` : '—'],
    ['Creel value', `${s.creel.reduce((a, c) => a + c.coins, 0)} coins (${s.creel.length} fish)`],
    ['Coins in pocket', `${s.coins}`],
    ['Species in the log', `${Object.keys(s.records).length} of ${SPECIES.length}`],
  ];
  ctx.font = '20px Georgia, serif';
  rows.forEach(([k, v], i) => {
    const y = 252 + i * 48;
    ctx.textAlign = 'left'; ctx.fillStyle = DIM; ctx.fillText(k, W / 2 - 280, y);
    ctx.textAlign = 'right'; ctx.fillStyle = INK; ctx.font = '700 21px Georgia, serif';
    ctx.fillText(v, W / 2 + 280, y); ctx.font = '20px Georgia, serif';
  });
  // today's fish as a little parade
  s.creel.slice(0, 9).forEach((c, i) => {
    ctx.save(); ctx.translate(W / 2 - 256 + i * 64, 520);
    drawFish(ctx, c.species, 58, Math.sin(s.time * 3 + i) * 0.4);
    ctx.restore();
  });
  button(ctx, s, W / 2 - 300, 566, 290, 54, '🛖 Sell & shop', 'summary-shop', { big: true });
  button(ctx, s, W / 2 + 10, 566, 290, 54, `☀ Start day ${s.day + 1}`, 'next-day', { big: true, gold: true });
  ctx.restore();
}

export function drawPaused(ctx, s) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,20,20,.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 240, 250, 480, 300, 'Paused');
  ctx.textAlign = 'center'; ctx.fillStyle = DIM; ctx.font = '16.5px Georgia, serif';
  ctx.fillText('The lake waits. It is good at that.', W / 2, 356);
  button(ctx, s, W / 2 - 150, 386, 300, 50, 'Keep fishing (P)', 'resume', { big: true, gold: true });
  button(ctx, s, W / 2 - 150, 450, 300, 50, 'Restart the day (R)', 'restart-day');
  ctx.restore();
}
