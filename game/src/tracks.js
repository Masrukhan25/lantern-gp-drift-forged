// Six lantern-city circuits. Each is a closed Catmull-Rom loop through hand
// placed gates; the sampler bakes centreline points, tangents and arc length
// once, and every other system (AI, laps, minimap, off-track) reads that bake.
import { TAU, clamp } from './config.js';

export const TRACKS = [
  {
    id: 'night-market', name: 'Night Market Loop', place: 'Pasar Malam',
    blurb: 'Stalls, steam and paper lanterns — learn the drift here.',
    ground: '#2a1845', ground2: '#341e55', road: '#4a3566', edge: '#f6c453',
    accent: '#ff7a3c', decor: 'stalls', shortcut: 'Cut the spice alley',
    points: [[0,-1500],[900,-1350],[1500,-700],[1250,150],[1650,850],[900,1400],[0,1200],[-850,1500],[-1550,800],[-1250,-100],[-1600,-850],[-800,-1400]],
  },
  {
    id: 'harbour', name: 'Harbour Lantern Pier', place: 'Dermaga',
    blurb: 'Wet planks, moored junks and a lighthouse hairpin.',
    ground: '#12303e', ground2: '#17404f', road: '#37586b', edge: '#7bd3f7',
    accent: '#2ec4b6', decor: 'pier', shortcut: 'Ride the loading ramp',
    points: [[0,-1600],[1100,-1200],[900,-300],[1550,350],[1100,1150],[150,900],[-450,1550],[-1400,1050],[-1050,100],[-1650,-650],[-950,-1300]],
  },
  {
    id: 'temple-hill', name: 'Temple Hill Climb', place: 'Kuil Bukit',
    blurb: 'Stone lanterns, bell towers and a switchback summit.',
    ground: '#2e2118', ground2: '#3a2a1c', road: '#5c4633', edge: '#ffd97a',
    accent: '#e0aaff', decor: 'temple', shortcut: 'Thread the bell gate',
    points: [[0,-1700],[800,-1500],[1450,-900],[1000,-150],[1500,600],[750,950],[950,1600],[0,1300],[-900,1650],[-1450,750],[-950,0],[-1500,-800],[-750,-1450]],
  },
  {
    id: 'mine-tunnel', name: 'Ember Mine Tunnel', place: 'Terowongan Tambang',
    blurb: 'Forge-fire tunnels; the walls glow where you drift.',
    ground: '#1c1210', ground2: '#261815', road: '#453029', edge: '#ff7a3c',
    accent: '#ff9e00', decor: 'mine', shortcut: 'Blast the side shaft',
    points: [[0,-1450],[950,-1250],[1350,-450],[850,250],[1400,950],[500,1350],[-350,1000],[-1250,1400],[-1550,450],[-1000,-350],[-1450,-1050],[-650,-1350]],
  },
  {
    id: 'dawn-paddy', name: 'Dawn Paddy Terraces', place: 'Sawah Fajar',
    blurb: 'Mirror terraces at first light, widest corners in the GP.',
    ground: '#17351f', ground2: '#1e4529', road: '#476b4a', edge: '#b7e4a8',
    accent: '#ffd97a', decor: 'paddy', shortcut: 'Skim the irrigation bank',
    points: [[0,-1550],[1050,-1100],[1500,-250],[1050,550],[1600,1200],[650,1550],[-250,1150],[-1150,1500],[-1600,650],[-1100,-250],[-1550,-1000],[-700,-1450]],
  },
  {
    id: 'floating-city', name: 'Floating City Final', place: 'Kota Apung',
    blurb: 'The championship final above the clouds. No guardrails.',
    ground: '#1b1440', ground2: '#251b57', road: '#41357a', edge: '#e0aaff',
    accent: '#ef476f', decor: 'sky', shortcut: 'Leap the cloud bridge',
    points: [[0,-1750],[900,-1550],[1600,-950],[1150,-100],[1700,700],[950,1250],[1100,1700],[0,1400],[-1000,1750],[-1600,850],[-1050,50],[-1650,-900],[-850,-1550]],
  },
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Bake a track: ~720 centreline samples with tangent, normal and cumulative
// distance, plus item-box rows and lantern posts derived from the bake.
export function bakeTrack(def) {
  const pts = def.points;
  const n = pts.length;
  const per = 60;
  const samples = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < per; j++) {
      const [x, y] = catmull(p0, p1, p2, p3, j / per);
      samples.push({ x, y, tx: 0, ty: 0, nx: 0, ny: 0, dist: 0, curve: 0 });
    }
  }
  let total = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i], b = samples[(i + 1) % samples.length];
    a.dist = total;
    total += Math.hypot(b.x - a.x, b.y - a.y);
  }
  for (let i = 0; i < samples.length; i++) {
    const prev = samples[(i - 2 + samples.length) % samples.length];
    const next = samples[(i + 2) % samples.length];
    const a = samples[i];
    const dx = next.x - prev.x, dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    a.tx = dx / len; a.ty = dy / len;
    a.nx = -a.ty; a.ny = a.tx;
    const p2 = samples[(i - 6 + samples.length) % samples.length];
    const n2 = samples[(i + 6) % samples.length];
    a.curve = Math.abs(Math.atan2(n2.y - a.y, n2.x - a.x) - Math.atan2(a.y - p2.y, a.x - p2.x));
    if (a.curve > Math.PI) a.curve = TAU - a.curve;
  }
  return { def, samples, length: total };
}

// Nearest centreline sample to a world point, searching around a hint index
// first (karts move continuously) and falling back to a coarse full scan.
export function nearestSample(track, x, y, hint = 0) {
  const s = track.samples;
  let best = hint % s.length, bestD = Infinity;
  for (let k = -40; k <= 40; k++) {
    const i = (hint + k + s.length) % s.length;
    const d = (s[i].x - x) ** 2 + (s[i].y - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  if (bestD > 700 * 700) {
    for (let i = 0; i < s.length; i += 4) {
      const d = (s[i].x - x) ** 2 + (s[i].y - y) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
  }
  const a = s[best];
  const lateral = (x - a.x) * a.nx + (y - a.y) * a.ny;
  return { index: best, sample: a, lateral, dist: Math.sqrt(bestD) };
}

export function sampleAt(track, dist) {
  const s = track.samples;
  const d = ((dist % track.length) + track.length) % track.length;
  let lo = 0, hi = s.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (s[mid].dist <= d) lo = mid; else hi = mid - 1;
  }
  return { index: lo, sample: s[lo] };
}

// Item boxes sit in rows of four across the ribbon, six rows per lap.
export function itemBoxRows(track) {
  const rows = [];
  for (let r = 0; r < 6; r++) {
    const { sample } = sampleAt(track, track.length * (0.08 + r / 6));
    for (const off of [-105, -35, 35, 105]) {
      rows.push({ x: sample.x + sample.nx * off, y: sample.y + sample.ny * off, taken: 0 });
    }
  }
  return rows;
}

// Coins arc through corners to reward the racing line.
export function coinArc(track) {
  const coins = [];
  for (let i = 0; i < 90; i++) {
    const { sample } = sampleAt(track, (track.length * i) / 90 + 300);
    const off = Math.sin(i * 0.9) * 85;
    coins.push({ x: sample.x + sample.nx * off, y: sample.y + sample.ny * off, taken: false, spin: i * 0.7 });
  }
  return coins;
}

export function gridSlot(track, place) {
  // Two columns behind the start line, staggered like a real GP grid.
  const row = Math.floor(place / 2);
  const col = place % 2 === 0 ? -62 : 62;
  const back = 90 + row * 105;
  const { sample } = sampleAt(track, track.length - back);
  return {
    x: sample.x + sample.nx * col,
    y: sample.y + sample.ny * col,
    heading: Math.atan2(sample.ty, sample.tx),
    dist: track.length - back,
  };
}

export function trackBounds(track) {
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const s of track.samples) {
    minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x);
    minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y);
  }
  return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY };
}

export const curveBrake = (curve) => clamp(1 - curve * 1.15, 0.42, 1);
