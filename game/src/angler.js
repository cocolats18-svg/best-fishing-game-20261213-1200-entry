// Wren the angler and her rod: a hand-drawn figure in a yellow rain hat and
// teal coat, whose rod bends with cast charge and line tension, and whose
// arms follow the rod through idle, casting, waiting and fighting poses.

export function rodTip(x, y, pose) {
  // pose: {angle, bend, len} — angle from horizontal, bend 0..1 pulls tip down
  const len = pose.len || 190;
  const a = pose.angle;
  return {
    x: x + Math.cos(a) * len,
    y: y + Math.sin(a) * len + (pose.bend || 0) * 64,
  };
}

export function drawAngler(ctx, x, y, pose, t) {
  // y = feet. pose: {angle, bend, reel (0..1 crank phase), lean, sitting}
  const bob = Math.sin(t * 1.6) * 1.6;
  const hipY = y - 62 + bob, shoulderY = y - 108 + bob;
  const lean = pose.lean || 0;
  const shX = x + lean * 16;
  ctx.save();
  // soft shadow / reflection smudge
  ctx.fillStyle = 'rgba(10,25,30,.28)';
  ctx.beginPath(); ctx.ellipse(x + 6, y + 8, 44, 9, 0, 0, Math.PI * 2); ctx.fill();
  // legs: waders and boots
  ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 14, y - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6, hipY); ctx.lineTo(x + 20, y - 6); ctx.stroke();
  ctx.fillStyle = '#33302a';
  ctx.fillRect(x - 26, y - 10, 26, 10);
  ctx.fillRect(x + 12, y - 10, 28, 10);
  // coat: teal, flaring to the hips
  const coat = ctx.createLinearGradient(x, shoulderY, x, hipY + 18);
  coat.addColorStop(0, '#2e7d78'); coat.addColorStop(1, '#1f5a56');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(shX - 17, shoulderY);
  ctx.quadraticCurveTo(shX - 24, hipY - 6, shX - 20, hipY + 20);
  ctx.lineTo(shX + 22, hipY + 20);
  ctx.quadraticCurveTo(shX + 24, hipY - 10, shX + 17, shoulderY);
  ctx.quadraticCurveTo(shX, shoulderY - 9, shX - 17, shoulderY);
  ctx.fill();
  // scarf + pocket detail
  ctx.fillStyle = '#d96f4e';
  ctx.beginPath(); ctx.ellipse(shX + 2, shoulderY + 4, 15, 7, 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.fillRect(shX + 4, hipY - 2, 15, 13);
  // head, hair bun, yellow sou'wester hat
  const headX = shX + 4 + lean * 6, headY = shoulderY - 24;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(headX, headY, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d3a26';
  ctx.beginPath(); ctx.arc(headX - 13, headY - 4, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath(); ctx.arc(headX + 8, headY - 1, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,40,.7)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(headX + 7, headY + 5, 5, 0.2, 1.7); ctx.stroke();
  ctx.fillStyle = '#e9b93c';
  ctx.beginPath(); ctx.ellipse(headX, headY - 11, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(headX - 1, headY - 12, 15, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c9962a'; ctx.fillRect(headX - 16, headY - 15, 30, 5);

  // rod: grip at hands, blank curving toward the tip under bend
  const gripX = shX + 26, gripY = shoulderY + 34;
  const tip = rodTip(gripX, gripY, pose);
  const midX = gripX + (tip.x - gripX) * 0.5;
  const midY = gripY + (tip.y - gripY) * 0.5 - 14 + (pose.bend || 0) * 30;
  // arms to the grip (front arm cranks when reeling)
  const crank = pose.reel ? Math.sin(pose.reel * Math.PI * 2) * 7 : 0;
  ctx.strokeStyle = '#25665f'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(shX + 12, shoulderY + 12);
  ctx.quadraticCurveTo(shX + 30, shoulderY + 30, gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shX + 8, shoulderY + 16);
  ctx.quadraticCurveTo(shX + 26, shoulderY + 44, gripX - 6, gripY + 16 + crank); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 6, gripY + 16 + crank, 5.5, 0, Math.PI * 2); ctx.fill();
  // reel spool
  ctx.fillStyle = '#8a8f96';
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 13, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#565b61';
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 13, 3.4, 0, Math.PI * 2); ctx.fill();
  // cork handle then tapered blank
  ctx.strokeStyle = '#b98a5a'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(gripX - 16, gripY + 9); ctx.lineTo(gripX + 12, gripY - 3); ctx.stroke();
  ctx.strokeStyle = '#3d4a42'; ctx.lineWidth = 4.2;
  ctx.beginPath(); ctx.moveTo(gripX + 8, gripY - 2);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,240,230,.55)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(gripX + 10, gripY - 4);
  ctx.quadraticCurveTo(midX, midY - 2, tip.x, tip.y); ctx.stroke();
  // line guides
  ctx.fillStyle = '#c9ced4';
  for (const f of [0.35, 0.6, 0.85, 1]) {
    const gx = (1 - f) * (1 - f) * (gripX + 8) + 2 * (1 - f) * f * midX + f * f * tip.x;
    const gy = (1 - f) * (1 - f) * (gripY - 2) + 2 * (1 - f) * f * midY + f * f * tip.y;
    ctx.beginPath(); ctx.arc(gx, gy + 3, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  return { tip, gripX, gripY };
}

// The line from rod tip to bobber/fish, sagging when slack, bar-taut and
// trembling when the tension is high.
export function drawLine(ctx, tip, end, tension, t) {
  const dist = Math.hypot(end.x - tip.x, end.y - tip.y);
  const sag = Math.max(0, (1 - tension) * dist * 0.16);
  const tremble = tension > 0.72 ? Math.sin(t * 55) * (tension - 0.72) * 9 : 0;
  ctx.save();
  ctx.strokeStyle = tension > 0.8 ? 'rgba(255,214,150,.95)' : 'rgba(245,248,240,.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, (tip.y + end.y) / 2 + sag + tremble, end.x, end.y);
  ctx.stroke();
  ctx.restore();
}

export function drawBobber(ctx, x, y, dip, glow) {
  ctx.save();
  ctx.translate(x, y + dip);
  if (glow) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    g.addColorStop(0, 'rgba(160,255,190,.75)'); g.addColorStop(1, 'rgba(160,255,190,0)');
    ctx.fillStyle = g; ctx.fillRect(-32, -32, 64, 64);
  }
  ctx.fillStyle = '#f4f1e6';
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-1.6, -17, 3.2, 10);
  ctx.fillStyle = '#f6d36b';
  ctx.beginPath(); ctx.arc(0, -18, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
