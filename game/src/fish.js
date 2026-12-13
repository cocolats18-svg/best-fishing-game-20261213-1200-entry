// The fish of Stillwater Lake: species table (where and when each bites, what
// it is worth) plus one vector portrait painter that dresses a shared body
// plan in each species' colours, stripes, spots and fins.

export const SPECIES = [
  { id:'bluegill', name:'Bluegill',        spots:['dock','lilies'],        hours:[6,19],  bait:['worm','corn'],    kg:[0.1,0.5],  coins:6,   fight:0.35, body:'#5b7fa6', belly:'#e8c96a', fin:'#33475e', mark:'earflap',   blurb:'A palm-sized panfish with a sunset belly.' },
  { id:'sunfish',  name:'Pumpkinseed',     spots:['lilies','reeds'],       hours:[7,18],  bait:['worm','corn'],    kg:[0.1,0.4],  coins:7,   fight:0.32, body:'#c97b3d', belly:'#f2d492', fin:'#7a4a22', mark:'speckle',   blurb:'Orange cheeks, turquoise squiggles, big opinions.' },
  { id:'perch',    name:'Yellow Perch',    spots:['dock','reeds','deep'],  hours:[6,17],  bait:['worm','spinner'], kg:[0.2,0.9],  coins:11,  fight:0.45, body:'#c9a83c', belly:'#f4e3ac', fin:'#b3542e', mark:'bars',      blurb:'Gold flanks, dark bars, always hungry at dawn.' },
  { id:'trout',    name:'Rainbow Trout',   spots:['deep','dock'],          hours:[6,11],  bait:['spinner','worm'], kg:[0.4,1.8],  coins:24,  fight:0.75, body:'#7d9b8a', belly:'#e9e4d2', fin:'#5c7263', mark:'rainbow',   blurb:'A pink ribbon down a silver-green flank.' },
  { id:'bass',     name:'Largemouth Bass', spots:['reeds','lilies'],       hours:[8,20],  bait:['spinner','worm'], kg:[0.6,3.2],  coins:32,  fight:0.95, body:'#5d7d45', belly:'#e6e8c8', fin:'#3e5630', mark:'jawline',   blurb:'The reeds’ landlord. Charges first, thinks later.' },
  { id:'walleye',  name:'Walleye',         spots:['deep'],                 hours:[16,20], bait:['glow','spinner'], kg:[0.8,3.6],  coins:40,  fight:0.85, body:'#8a7a4a', belly:'#ddd3a8', fin:'#5e522f', mark:'marble',    blurb:'Glass eyes that only open as the light fails.' },
  { id:'catfish',  name:'Channel Catfish', spots:['deep','dock'],          hours:[15,20], bait:['worm','corn'],    kg:[1.0,5.5],  coins:38,  fight:1.05, body:'#5a6470', belly:'#c9ccd2', fin:'#3c434c', mark:'whiskers',  blurb:'Whiskers first, questions never. Pure low-end pull.' },
  { id:'pike',     name:'Northern Pike',   spots:['reeds','deep'],         hours:[7,13],  bait:['spinner'],        kg:[1.2,6.0],  coins:55,  fight:1.25, body:'#6d7f3e', belly:'#e3e6bd', fin:'#47542a', mark:'beans',     blurb:'A green torpedo with a duckbill full of teeth.' },
  { id:'mooncarp', name:'Moon Carp',       spots:['lilies','deep'],        hours:[18,20], bait:['corn','glow'],    kg:[1.5,7.0],  coins:80,  fight:1.1,  body:'#a8b4c4', belly:'#f0ead8', fin:'#6d7c92', mark:'scales',    blurb:'Pale as pond-moonlight; rises only at dusk.' },
  { id:'koi',      name:'Golden Koi',      spots:['lilies','reeds','dock','deep'], hours:[6,20], bait:['corn'],   kg:[0.8,2.4],  coins:150, fight:0.9,  body:'#e8a83c', belly:'#fbe3ae', fin:'#c46a24', mark:'koipatch',  blurb:'Old Wren swears there is exactly one. She is wrong twice a year.' },
];

export const BAITS = [
  { id:'worm',    name:'Garden Worm',  price:0,  note:'Honest bait. Everything nibbles.' },
  { id:'corn',    name:'Sweet Corn',   price:25, note:'Panfish, carp — and rumours of gold.' },
  { id:'spinner', name:'Brass Spinner',price:45, note:'Flash for hunters: bass, pike, trout.' },
  { id:'glow',    name:'Glow Jig',     price:60, note:'Shines at dusk for walleye and moon carp.' },
];

export const RODS = [
  { id:'willow', name:'Willow Switch', price:0,   cast:0.82, grace:1.0,  note:'Cut from the bank. Bends like a rumour.' },
  { id:'cane',   name:'Split-Cane Rod',price:70,  cast:1.0,  grace:1.25, note:'Longer casts, kinder on the line.' },
  { id:'carbon', name:'Carbon Pro',    price:160, cast:1.18, grace:1.55, note:'Feather-light, stubborn under load.' },
];

export const LINES = [
  { id:'twine', name:'Cotton Twine',  price:0,   hold:1.0,  note:'Snaps if you bully it.' },
  { id:'mono',  name:'Mono 8 lb',     price:40,  hold:1.3,  note:'A little stretch, a lot of forgiveness.' },
  { id:'braid', name:'Braided 20 lb', price:110, hold:1.65, note:'For pike with plans.' },
];

// Pick the fish that takes the bait: spot, hour and bait all vote, rarity
// is baked into the weights (koi barely vote at all).
export function rollSpecies(rng, spotId, hour, baitId) {
  const pool = [];
  for (const s of SPECIES) {
    if (!s.spots.includes(spotId)) continue;
    if (hour < s.hours[0] || hour > s.hours[1]) continue;
    let w = 10 - s.coins / 18;
    if (s.bait.includes(baitId)) w *= 2.6; else w *= 0.35;
    if (s.id === 'koi') w = baitId === 'corn' ? 0.55 : 0.05;
    if (w > 0) pool.push([s, w]);
  }
  if (!pool.length) pool.push([SPECIES[0], 1]);
  let total = 0; for (const [, w] of pool) total += w;
  let r = rng() * total;
  for (const [s, w] of pool) { r -= w; if (r <= 0) return s; }
  return pool[pool.length - 1][0];
}

export function rollCatch(rng, species) {
  const t = Math.pow(rng(), 1.6);                    // big ones are rare
  const kg = species.kg[0] + t * (species.kg[1] - species.kg[0]);
  const cm = Math.round(14 + Math.cbrt(kg) * 26);
  const coins = Math.max(2, Math.round(species.coins * (0.45 + kg / species.kg[1])));
  const stars = kg > species.kg[1] * 0.82 ? 3 : kg > species.kg[1] * 0.55 ? 2 : 1;
  return { species: species.id, name: species.name, kg: +kg.toFixed(2), cm, coins, stars };
}

// Draw one fish centred at (0,0), nose pointing +x, `len` long. `bend`
// curves the spine (swimming / thrashing), `alpha` for underwater shadows.
export function drawFish(ctx, species, len, bend = 0, alpha = 1) {
  const s = typeof species === 'string' ? SPECIES.find(f => f.id === species) : species;
  const h = len * 0.265;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.rotate(bend * 0.12);
  // tail fin, wagging with the bend
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.quadraticCurveTo(-len * 0.62, -h * 0.85 + bend * len * 0.1, -len * 0.66, -h * 0.95 + bend * len * 0.12);
  ctx.quadraticCurveTo(-len * 0.55, bend * len * 0.08, -len * 0.66, h * 0.95 + bend * len * 0.12);
  ctx.quadraticCurveTo(-len * 0.62, h * 0.85 + bend * len * 0.1, -len * 0.38, 0);
  ctx.fill();
  // body: a plump teardrop
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, s.body); grad.addColorStop(0.55, s.body); grad.addColorStop(1, s.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.32, -h * 0.95, -len * 0.1, -h * 1.02, -len * 0.42, -h * 0.28);
  ctx.bezierCurveTo(-len * 0.48, 0, -len * 0.48, 0, -len * 0.42, h * 0.28);
  ctx.bezierCurveTo(-len * 0.1, h * 1.02, len * 0.32, h * 0.95, len * 0.5, 0);
  ctx.fill();
  ctx.save(); ctx.clip();
  paintMarks(ctx, s, len, h);
  ctx.restore();
  // dorsal + pectoral fins
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.08, -h * 0.8);
  ctx.quadraticCurveTo(len * 0.08, -h * 1.28, len * 0.28, -h * 0.7);
  ctx.quadraticCurveTo(len * 0.08, -h * 0.6, -len * 0.08, -h * 0.8);
  ctx.fill();
  ctx.globalAlpha = alpha * 0.85;
  ctx.beginPath();
  ctx.ellipse(len * 0.15, h * 0.4, len * 0.1, h * 0.24, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = alpha;
  // gill curve, eye, mouth
  ctx.strokeStyle = 'rgba(20,30,25,.35)'; ctx.lineWidth = Math.max(1, len * 0.016);
  ctx.beginPath(); ctx.arc(len * 0.22, 0, h * 0.72, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#10181a';
  ctx.beginPath(); ctx.arc(len * 0.34, -h * 0.22, Math.max(1.6, len * 0.035), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.beginPath(); ctx.arc(len * 0.355, -h * 0.27, Math.max(0.7, len * 0.013), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,25,.5)';
  ctx.beginPath(); ctx.arc(len * 0.47, h * 0.08, len * 0.055, 0.4, 2.4); ctx.stroke();
  if (s.mark === 'whiskers') {
    ctx.strokeStyle = 'rgba(230,235,240,.8)'; ctx.lineWidth = Math.max(1, len * 0.012);
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.48, h * 0.1);
      ctx.quadraticCurveTo(len * 0.62, h * 0.1 + d * h * 0.3, len * 0.58, h * 0.1 + d * h * 0.62); ctx.stroke();
    }
  }
  ctx.restore();
}

function paintMarks(ctx, s, len, h) {
  ctx.save();
  if (s.mark === 'bars') {
    ctx.fillStyle = 'rgba(60,50,20,.55)';
    for (let i = 0; i < 5; i++) ctx.fillRect(len * (0.22 - i * 0.15), -h, len * 0.055, h * 2);
  } else if (s.mark === 'rainbow') {
    const g = ctx.createLinearGradient(-len / 2, 0, len / 2, 0);
    g.addColorStop(0, 'rgba(220,90,110,0)'); g.addColorStop(0.5, 'rgba(226,84,110,.75)'); g.addColorStop(1, 'rgba(220,90,110,0)');
    ctx.fillStyle = g; ctx.fillRect(-len / 2, -h * 0.28, len, h * 0.5);
    speckle(ctx, len, h, 'rgba(40,60,50,.5)', 46, 0.014);
  } else if (s.mark === 'speckle' || s.mark === 'marble') {
    speckle(ctx, len, h, s.mark === 'speckle' ? 'rgba(64,180,190,.65)' : 'rgba(240,235,200,.4)', 60, 0.016);
  } else if (s.mark === 'beans') {
    ctx.fillStyle = 'rgba(232,238,190,.75)';
    for (let i = 0; i < 22; i++) {
      const x = -len * 0.42 + (i % 8) * len * 0.115, y = -h * 0.6 + Math.floor(i / 8) * h * 0.55;
      ctx.beginPath(); ctx.ellipse(x, y, len * 0.028, h * 0.11, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (s.mark === 'jawline') {
    ctx.strokeStyle = 'rgba(35,55,30,.65)'; ctx.lineWidth = h * 0.22;
    ctx.beginPath(); ctx.moveTo(-len * 0.44, h * 0.05); ctx.quadraticCurveTo(0, h * 0.3, len * 0.4, h * 0.12); ctx.stroke();
    speckle(ctx, len, h, 'rgba(35,55,30,.35)', 34, 0.02);
  } else if (s.mark === 'earflap') {
    ctx.fillStyle = '#1d2c3d';
    ctx.beginPath(); ctx.ellipse(len * 0.2, -h * 0.1, len * 0.07, h * 0.42, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(30,50,70,.35)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(len * (0.05 - i * 0.11), -h); ctx.lineTo(len * (0.05 - i * 0.11), h); ctx.stroke(); }
  } else if (s.mark === 'scales') {
    ctx.strokeStyle = 'rgba(90,110,140,.45)'; ctx.lineWidth = 1.3;
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) {
      ctx.beginPath(); ctx.arc(-len * 0.4 + i * len * 0.1 + (r % 2) * len * 0.05, -h * 0.6 + r * h * 0.4, len * 0.055, 0.15, Math.PI - 0.15); ctx.stroke();
    }
  } else if (s.mark === 'koipatch') {
    ctx.fillStyle = 'rgba(255,248,225,.85)';
    for (const [x, y, r] of [[0.18,-0.3,0.16],[-0.12,0.25,0.2],[-0.34,-0.2,0.12],[0.36,0.3,0.1]]) {
      ctx.beginPath(); ctx.ellipse(len * x, h * y, len * r, h * r * 1.5, 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function speckle(ctx, len, h, colour, n, size) {
  ctx.fillStyle = colour;
  let seed = 12345;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.arc(-len * 0.44 + rnd() * len * 0.88, -h * 0.85 + rnd() * h * 1.5, len * size * (0.6 + rnd()), 0, Math.PI * 2);
    ctx.fill();
  }
}
