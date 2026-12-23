// LANTERN GP: DRIFT-FORGED — shared tuning, palette and roster.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const LAPS = 3;
export const RACER_COUNT = 12;
export const TRACK_HALF = 150;          // half width of the racing ribbon, world px
export const KART_R = 21;

export const PALETTE = {
  ink: '#160d24', plum: '#241239', plum2: '#33194f',
  gold: '#f6c453', goldHot: '#ffd97a', ember: '#ff7a3c',
  lantern: '#ffb347', cream: '#fff3d6', paper: '#f7e8c3',
  teal: '#2ec4b6', rose: '#ef476f', sky: '#7bd3f7',
};

// 12 racers: name, kart paint, driver suit, scarf, home lantern colour,
// AI skill 0..1. Scarves stream in the slipstream (V2 visual pass).
export const RACERS = [
  { name: 'YOU · Sora',  paint: '#ef476f', suit: '#ffd166', scarf: '#ffd97a', glow: '#ffb347', skill: 1.00, player: true },
  { name: 'Mika',        paint: '#2ec4b6', suit: '#073b4c', scarf: '#ef476f', glow: '#7bd3f7', skill: 0.96 },
  { name: 'Rin',         paint: '#f6c453', suit: '#7f1d1d', scarf: '#2ec4b6', glow: '#ffd97a', skill: 0.94 },
  { name: 'Bimo',        paint: '#7c5cff', suit: '#e0e7ff', scarf: '#ffd97a', glow: '#b8a7ff', skill: 0.93 },
  { name: 'Ayu',         paint: '#ff7a3c', suit: '#431407', scarf: '#7bd3f7', glow: '#ffb347', skill: 0.92 },
  { name: 'Kenji',       paint: '#38b000', suit: '#fefae0', scarf: '#ef476f', glow: '#b7e4a8', skill: 0.91 },
  { name: 'Lala',        paint: '#ff5d8f', suit: '#590d22', scarf: '#2ec4b6', glow: '#ffc2d4', skill: 0.90 },
  { name: 'Damar',       paint: '#118ab2', suit: '#caf0f8', scarf: '#ffd97a', glow: '#7bd3f7', skill: 0.89 },
  { name: 'Nia',         paint: '#e0aaff', suit: '#3c096c', scarf: '#ff7a3c', glow: '#e0aaff', skill: 0.88 },
  { name: 'Raka',        paint: '#fb8500', suit: '#023047', scarf: '#2ec4b6', glow: '#ffb703', skill: 0.87 },
  { name: 'Sinta',       paint: '#06d6a0', suit: '#073b4c', scarf: '#ef476f', glow: '#a7f3d0', skill: 0.86 },
  { name: 'Galih',       paint: '#e63946', suit: '#f1faee', scarf: '#ffd97a', glow: '#ffb3ab', skill: 0.85 },
];

// The 9 forgeable power-ups. `forged` is the stronger form a full drift-meter
// hammer-blow produces; every item reads at a glance by icon + colour.
export const POWERUPS = [
  { id: 'rocket',  icon: '▲', label: 'Lantern Rocket',  color: '#ff7a3c', forged: 'Twin Rockets' },
  { id: 'oil',     icon: '●', label: 'Lamp Oil Slick',  color: '#8d6e63', forged: 'Oil Carpet' },
  { id: 'shield',  icon: '◆', label: 'Coin Shield',     color: '#f6c453', forged: 'Golden Aegis' },
  { id: 'magnet',  icon: '∩', label: 'Coin Magnet',     color: '#ef476f', forged: 'Grand Magnet' },
  { id: 'bolt',    icon: 'ϟ', label: 'Pocket Bolt',     color: '#7bd3f7', forged: 'Storm Bolt' },
  { id: 'flame',   icon: '♨', label: 'Forge Flame',     color: '#ff9e00', forged: 'Dragon Flame' },
  { id: 'wing',    icon: '»', label: 'Paper Wings',     color: '#caf0f8', forged: 'Sky Wings' },
  { id: 'bell',    icon: '♪', label: 'Temple Bell',     color: '#ffd97a', forged: 'Great Bell' },
  { id: 'star',    icon: '★', label: 'Lucky Star',      color: '#fff3d6', forged: 'Falling Star' },
];

export const FORGE_TIERS = [
  { at: 0.00, name: 'COLD',    color: '#8d99ae' },
  { at: 0.34, name: 'WARM',    color: '#ffb347' },
  { at: 0.67, name: 'HOT',     color: '#ff7a3c' },
  { at: 0.98, name: 'FORGED!', color: '#ffd97a' },
];

export function forgeTier(meter) {
  let tier = FORGE_TIERS[0];
  for (const t of FORGE_TIERS) if (meter >= t.at) tier = t;
  return tier;
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;

export function angleWrap(a) {
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
}

export function fmtTime(sec) {
  if (!isFinite(sec) || sec == null) return '--:--.-';
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

// Small deterministic RNG so screenshot scenes and item rolls are reproducible.
export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
