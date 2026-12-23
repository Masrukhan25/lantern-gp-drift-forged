// Scene renderer V2: lantern-city night pushed to the maximum — themed
// decoration per circuit (market stalls + crowds, harbour junks, temple
// gates, mine crystals, paddy terraces, floating isles), wood-grain
// boardwalk with striped kerbs, volumetric lantern cones, god-ray shafts,
// scarf-fluttering drivers, headlight beams and additive forge sparks.
// All procedural canvas, no image assets, readable at contact-sheet size.
import { TRACK_HALF, PALETTE, TAU, clamp, makeRng } from './config.js';

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundedRect };

const LANTERN_COLORS = ['#ffb347', '#ff7a3c', '#ef476f', '#ffd97a', '#2ec4b6', '#e0aaff'];

// Pre-scatter decoration anchors around the ribbon once per track. Denser
// than V1 and typed by the circuit theme so every track reads differently.
export function scatterDecor(track) {
  const rng = makeRng(track.def.id.length * 7919 + 13);
  const items = [];
  for (let i = 0; i < track.samples.length; i += 7) {
    const s = track.samples[i];
    for (const side of [-1, 1]) {
      if (rng() < 0.3) continue;
      const off = side * (TRACK_HALF + 52 + rng() * 300);
      items.push({
        x: s.x + s.nx * off + (rng() - 0.5) * 70,
        y: s.y + s.ny * off + (rng() - 0.5) * 70,
        kind: rng(), scale: 0.75 + rng() * 1.0, hue: rng(),
        phase: rng() * TAU, side,
      });
    }
  }
  return items;
}

// ---- ground: a different surface story per circuit -----------------------
export function drawGround(ctx, track, cam, view) {
  const def = track.def;
  const base = ctx.createLinearGradient(0, 0, 0, view.h);
  base.addColorStop(0, def.ground2);
  base.addColorStop(0.55, def.ground);
  base.addColorStop(1, def.ground2);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, view.w, view.h);

  const px = -((cam.x * 0.92) % 128);
  const py = -((cam.y * 0.92) % 128);
  ctx.save();
  ctx.translate(px, py);
  if (def.decor === 'pier' || def.decor === 'sky') {
    // Water / cloud sea: drifting wave arcs catching lantern light.
    ctx.lineWidth = 3;
    for (let y = -128; y < view.h + 128; y += 46) {
      for (let x = -128; x < view.w + 128; x += 92) {
        const wob = Math.sin((x + y) * 0.02) * 7;
        ctx.strokeStyle = def.decor === 'sky' ? 'rgba(202,240,248,0.20)' : 'rgba(123,211,247,0.22)';
        ctx.beginPath();
        ctx.arc(x + wob, y, 30, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,217,122,0.13)';
        ctx.beginPath();
        ctx.arc(x + 44 - wob, y + 20, 20, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
    }
  } else if (def.decor === 'paddy') {
    // Mirror terraces: stepped bands with sky sheen.
    for (let y = -128, row = 0; y < view.h + 128; y += 64, row++) {
      ctx.fillStyle = row % 2 ? 'rgba(183,228,168,0.10)' : 'rgba(255,217,122,0.07)';
      ctx.fillRect(-128, y, view.w + 256, 30);
      ctx.strokeStyle = 'rgba(10,30,16,0.5)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-128, y + 32); ctx.lineTo(view.w + 128, y + 32); ctx.stroke();
    }
  } else if (def.decor === 'mine') {
    // Cracked rock with ember seams.
    const rng = makeRng(777);
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 90; i++) {
      const x = rng() * (view.w + 256) - 128, y = rng() * (view.h + 256) - 128;
      ctx.strokeStyle = i % 5 === 0 ? 'rgba(255,122,60,0.35)' : 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 90, y + (rng() - 0.5) * 60);
      ctx.lineTo(x + (rng() - 0.5) * 130, y + (rng() - 0.5) * 90);
      ctx.stroke();
    }
  } else {
    // Wooden decking / stone tiles drifting under the camera.
    ctx.strokeStyle = def.ground2;
    ctx.lineWidth = 26;
    for (let x = -128; x < view.w + 128; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, -128); ctx.lineTo(x, view.h + 128); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let y = -128; y < view.h + 128; y += 64) {
      ctx.beginPath(); ctx.moveTo(-128, y); ctx.lineTo(view.w + 128, y); ctx.stroke();
    }
    // Wood grain flecks.
    const rng = makeRng(31337);
    ctx.strokeStyle = 'rgba(255,243,214,0.07)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 70; i++) {
      const x = rng() * (view.w + 256) - 128, y = rng() * (view.h + 256) - 128;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26 + rng() * 40, y); ctx.stroke();
    }
  }
  ctx.restore();

  // Soft pools of lantern light breathing on the ground.
  const rng = makeRng(4242);
  for (let i = 0; i < 30; i++) {
    const gx = (((rng() * 4000 - cam.x * 0.85) % (view.w + 300)) + view.w + 300) % (view.w + 300) - 150;
    const gy = (((rng() * 4000 - cam.y * 0.85) % (view.h + 300)) + view.h + 300) % (view.h + 300) - 150;
    const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, 160);
    g.addColorStop(0, 'rgba(255,179,71,0.14)');
    g.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = g;
    ctx.fillRect(gx - 160, gy - 160, 320, 320);
  }
}

function ribbonPath(ctx, track, half, cam) {
  const s = track.samples;
  ctx.beginPath();
  for (let i = 0; i <= s.length; i++) {
    const a = s[i % s.length];
    const x = a.x + a.nx * half - cam.x, y = a.y + a.ny * half - cam.y;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  for (let i = s.length; i >= 0; i--) {
    const a = s[i % s.length];
    ctx.lineTo(a.x - a.nx * half - cam.x, a.y - a.ny * half - cam.y);
  }
  ctx.closePath();
}

// ---- track ribbon: striped kerbs, plank grain, edge lanterns, gantry ----
export function drawTrack(ctx, track, cam, time) {
  const def = track.def;
  ribbonPath(ctx, track, TRACK_HALF + 30, cam);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fill();
  // Kerb base in circuit edge colour, then alternating cream stripes.
  ribbonPath(ctx, track, TRACK_HALF + 16, cam);
  ctx.fillStyle = def.edge;
  ctx.fill();
  ctx.save();
  ribbonPath(ctx, track, TRACK_HALF + 16, cam);
  ctx.clip();
  for (let i = 0; i < track.samples.length; i += 8) {
    if ((i / 8) % 2) continue;
    const a = track.samples[i], b = track.samples[(i + 8) % track.samples.length];
    ctx.fillStyle = 'rgba(255,243,214,0.85)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(a.x + a.nx * side * (TRACK_HALF + 2) - cam.x, a.y + a.ny * side * (TRACK_HALF + 2) - cam.y);
      ctx.lineTo(b.x + b.nx * side * (TRACK_HALF + 2) - cam.x, b.y + b.ny * side * (TRACK_HALF + 2) - cam.y);
      ctx.lineTo(b.x + b.nx * side * (TRACK_HALF + 16) - cam.x, b.y + b.ny * side * (TRACK_HALF + 16) - cam.y);
      ctx.lineTo(a.x + a.nx * side * (TRACK_HALF + 16) - cam.x, a.y + a.ny * side * (TRACK_HALF + 16) - cam.y);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();

  ribbonPath(ctx, track, TRACK_HALF, cam);
  const roadGrad = ctx.createLinearGradient(0, 0, 900, 900);
  roadGrad.addColorStop(0, def.road);
  roadGrad.addColorStop(1, def.ground2);
  ctx.fillStyle = roadGrad;
  ctx.fill();

  ctx.save();
  ribbonPath(ctx, track, TRACK_HALF, cam);
  ctx.clip();
  // Planks across the ribbon with grain + nail heads.
  for (let i = 0; i < track.samples.length; i += 6) {
    const a = track.samples[i];
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(a.x + a.nx * TRACK_HALF - cam.x, a.y + a.ny * TRACK_HALF - cam.y);
    ctx.lineTo(a.x - a.nx * TRACK_HALF - cam.x, a.y - a.ny * TRACK_HALF - cam.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,243,214,0.08)';
    ctx.lineWidth = 2;
    const gOff = Math.sin(i * 1.7) * 60;
    ctx.beginPath();
    ctx.moveTo(a.x + a.nx * (TRACK_HALF - 18) + a.tx * gOff - cam.x, a.y + a.ny * (TRACK_HALF - 18) + a.ty * gOff - cam.y);
    ctx.lineTo(a.x - a.nx * (TRACK_HALF - 18) + a.tx * gOff - cam.x, a.y - a.ny * (TRACK_HALF - 18) + a.ty * gOff - cam.y);
    ctx.stroke();
    if (i % 18 === 0) {
      ctx.fillStyle = 'rgba(20,12,8,0.7)';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(a.x + a.nx * side * (TRACK_HALF - 24) - cam.x, a.y + a.ny * side * (TRACK_HALF - 24) - cam.y, 3.4, 0, TAU);
        ctx.fill();
      }
    }
  }
  // Racing-line sheen + centre dashed guide in lantern gold.
  ctx.strokeStyle = 'rgba(255,243,214,0.10)';
  ctx.lineWidth = 120;
  ctx.beginPath();
  for (let i = 0; i <= track.samples.length; i += 4) {
    const a = track.samples[i % track.samples.length];
    const x = a.x - cam.x, y = a.y - cam.y;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,122,0.6)';
  ctx.lineWidth = 7;
  ctx.setLineDash([34, 30]);
  ctx.lineDashOffset = -time * 60;
  ctx.beginPath();
  for (let i = 0; i <= track.samples.length; i += 3) {
    const a = track.samples[i % track.samples.length];
    const x = a.x - cam.x, y = a.y - cam.y;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Edge lantern dots studding both kerbs, flickering in sequence.
  for (let i = 0; i < track.samples.length; i += 12) {
    const a = track.samples[i];
    for (const side of [-1, 1]) {
      const x = a.x + a.nx * side * (TRACK_HALF + 24) - cam.x;
      const y = a.y + a.ny * side * (TRACK_HALF + 24) - cam.y;
      if (x < -30 || y < -30 || x > 1630 || y > 930) continue;
      const flick = 0.7 + Math.sin(time * 5 + i * 0.4 + side) * 0.3;
      ctx.fillStyle = `rgba(255,196,86,${0.55 * flick})`;
      ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath(); ctx.arc(x, y, 3.6, 0, TAU); ctx.fill();
    }
  }

  drawStartGantry(ctx, track, cam, time);
}

function drawStartGantry(ctx, track, cam, time) {
  const s0 = track.samples[0];
  // Chequered line.
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 12; c++) {
      const off = -TRACK_HALF + (c + 0.5) * (TRACK_HALF * 2 / 12);
      const back = (r - 1) * 26;
      ctx.fillStyle = (r + c) % 2 ? '#160d24' : '#fff3d6';
      ctx.save();
      ctx.translate(s0.x + s0.nx * off + s0.tx * back - cam.x, s0.y + s0.ny * off + s0.ty * back - cam.y);
      ctx.rotate(Math.atan2(s0.ty, s0.tx));
      ctx.fillRect(-13, -13, 26, 26);
      ctx.restore();
    }
  }
  // Timber gantry arch with hanging lanterns + banner.
  const ang = Math.atan2(s0.ty, s0.tx);
  ctx.save();
  ctx.translate(s0.x - cam.x, s0.y - cam.y);
  ctx.rotate(ang);
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#3a2418';
    roundedRect(ctx, -14, side * (TRACK_HALF + 34) - 14, 28, 28, 6); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2.4; ctx.stroke();
  }
  ctx.fillStyle = '#4a2c1a';
  roundedRect(ctx, -17, -(TRACK_HALF + 40), 34, (TRACK_HALF + 40) * 2, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3; ctx.stroke();
  // Wood grain on the beam.
  ctx.strokeStyle = 'rgba(255,243,214,0.16)'; ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath(); ctx.moveTo(i * 4, -(TRACK_HALF + 30)); ctx.lineTo(i * 4, TRACK_HALF + 30); ctx.stroke();
  }
  ctx.save();
  ctx.rotate(Math.PI / 2);
  ctx.font = '900 30px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.goldHot;
  ctx.fillText('✦ LANTERN GP ✦', 0, 0);
  ctx.restore();
  for (let i = -4; i <= 4; i++) {
    const ly = i * 42;
    const sway = Math.sin(time * 2.2 + i * 1.3) * 4;
    ctx.strokeStyle = 'rgba(255,243,214,0.6)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(17, ly); ctx.lineTo(30 + sway, ly); ctx.stroke();
    const g = ctx.createRadialGradient(38 + sway, ly, 2, 38 + sway, ly, 17);
    g.addColorStop(0, '#fff8e1');
    g.addColorStop(0.55, LANTERN_COLORS[Math.abs(i) % LANTERN_COLORS.length]);
    g.addColorStop(1, '#8a3b12');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(38 + sway, ly, 12, 15, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ---- decoration pieces ----------------------------------------------------
function drawLanternPost(ctx, x, y, scale, color, time, phase) {
  const flicker = 0.86 + Math.sin(time * 7 + phase) * 0.14;
  const cone = ctx.createRadialGradient(x, y - 34 * scale, 2, x, y - 10 * scale, 130 * scale);
  cone.addColorStop(0, `rgba(255,196,86,${0.36 * flicker})`);
  cone.addColorStop(1, 'rgba(255,196,86,0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(x, y - 44 * scale);
  ctx.lineTo(x - 84 * scale, y + 50 * scale);
  ctx.lineTo(x + 84 * scale, y + 50 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(x + 6 * scale, y + 20 * scale, 26 * scale, 9 * scale, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#3a2418';
  ctx.lineWidth = 5.5 * scale;
  ctx.beginPath(); ctx.moveTo(x, y + 18 * scale); ctx.lineTo(x, y - 54 * scale); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 54 * scale); ctx.lineTo(x + 21 * scale, y - 54 * scale); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,122,0.75)';
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath(); ctx.moveTo(x, y - 44 * scale); ctx.lineTo(x + 21 * scale, y - 54 * scale); ctx.stroke();
  const lx = x + 21 * scale, ly = y - 37 * scale;
  const body = ctx.createRadialGradient(lx - 4 * scale, ly - 5 * scale, 2, lx, ly, 18 * scale);
  body.addColorStop(0, '#fff8e1');
  body.addColorStop(0.55, color);
  body.addColorStop(1, '#b3541e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(lx, ly, 14.5 * scale, 17.5 * scale, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,10,0.55)';
  ctx.lineWidth = 1.6 * scale;
  for (const k of [-0.55, 0, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(lx, ly, Math.abs(14.5 * scale * Math.cos(k * 1.4)) + 1, 17.5 * scale, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a3b12';
  ctx.fillRect(lx - 6 * scale, ly - 20 * scale, 12 * scale, 4 * scale);
  // Tassel.
  ctx.strokeStyle = color; ctx.lineWidth = 2.2 * scale;
  ctx.beginPath();
  ctx.moveTo(lx, ly + 17 * scale);
  ctx.quadraticCurveTo(lx + Math.sin(time * 3 + phase) * 5 * scale, ly + 26 * scale, lx, ly + 33 * scale);
  ctx.stroke();
}

function drawCrowd(ctx, x, y, scale, time, phase) {
  const skins = ['#f2c49b', '#d99e6a', '#a9713f', '#f7d7b5'];
  const clothes = ['#ef476f', '#2ec4b6', '#f6c453', '#7c5cff', '#ff7a3c', '#38b000'];
  for (let i = 0; i < 5; i++) {
    const cx = x + (i - 2) * 17 * scale;
    const bob = Math.abs(Math.sin(time * 5 + phase + i * 1.4)) * 5 * scale;
    ctx.fillStyle = clothes[(i + Math.floor(phase)) % clothes.length];
    roundedRect(ctx, cx - 7 * scale, y - bob, 14 * scale, 17 * scale, 6 * scale); ctx.fill();
    ctx.fillStyle = skins[i % skins.length];
    ctx.beginPath(); ctx.arc(cx, y - 8 * scale - bob, 7.5 * scale, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(22,13,36,0.85)';
    ctx.beginPath(); ctx.arc(cx, y - 11 * scale - bob, 7.5 * scale, Math.PI, TAU); ctx.fill();
    // Waving arm.
    ctx.strokeStyle = skins[i % skins.length];
    ctx.lineWidth = 3.4 * scale;
    const wave = Math.sin(time * 7 + phase + i * 2) * 6 * scale;
    ctx.beginPath();
    ctx.moveTo(cx + 6 * scale, y + 3 * scale - bob);
    ctx.lineTo(cx + 13 * scale, y - 8 * scale - bob + wave);
    ctx.stroke();
  }
}

function drawStall(ctx, x, y, scale, accent, time, phase) {
  const w = 98 * scale, h = 70 * scale;
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  roundedRect(ctx, x - w / 2 + 7, y - h / 2 + 11, w, h, 10); ctx.fill();
  const wall = ctx.createLinearGradient(x, y - h / 2, x, y + h / 2);
  wall.addColorStop(0, '#5c3a20'); wall.addColorStop(1, '#3a2418');
  ctx.fillStyle = wall;
  roundedRect(ctx, x - w / 2, y - h / 2, w, h, 10); ctx.fill();
  // Wood planks on the walls.
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + (w / 5) * i, y - h / 2 + 18 * scale);
    ctx.lineTo(x - w / 2 + (w / 5) * i, y + h / 2);
    ctx.stroke();
  }
  // Striped awning with scalloped edge.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? accent : '#fff3d6';
    ctx.fillRect(x - w / 2 + (w / 6) * i, y - h / 2, w / 6, 17 * scale);
    ctx.beginPath();
    ctx.arc(x - w / 2 + (w / 6) * (i + 0.5), y - h / 2 + 17 * scale, w / 12, 0, Math.PI);
    ctx.fill();
  }
  // Warm window, goods silhouettes, hanging sign lantern.
  const win = ctx.createRadialGradient(x, y + h * 0.1, 4, x, y + h * 0.1, w * 0.42);
  win.addColorStop(0, '#ffe9b0'); win.addColorStop(1, 'rgba(255,160,60,0.85)');
  ctx.fillStyle = win;
  roundedRect(ctx, x - w * 0.3, y - h * 0.04, w * 0.6, h * 0.38, 6); ctx.fill();
  ctx.fillStyle = 'rgba(90,40,10,0.8)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(x - w * 0.2 + i * w * 0.13, y + h * 0.24, 6 * scale, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y - h * 0.04); ctx.lineTo(x, y + h * 0.34); ctx.stroke();
  drawLanternPost(ctx, x + w * 0.62, y + h * 0.3, scale * 0.8, accent, time, phase);
}

function drawTree(ctx, x, y, scale, time, phase) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(x + 8 * scale, y + 16 * scale, 42 * scale, 13 * scale, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 7 * scale;
  ctx.beginPath(); ctx.moveTo(x, y + 16 * scale); ctx.lineTo(x, y - 12 * scale); ctx.stroke();
  const sway = Math.sin(time * 1.3 + phase) * 2.4 * scale;
  for (let i = 0; i < 4; i++) {
    const px = x + (i - 1.5) * 24 * scale + sway, py = y - 14 * scale + (i % 2) * 13 * scale;
    const g = ctx.createRadialGradient(px - 8 * scale, py - 10 * scale, 4, px, py, 32 * scale);
    g.addColorStop(0, '#2a7a4a'); g.addColorStop(0.6, '#1d5c3a'); g.addColorStop(1, '#0e2e1c');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(px, py, 30 * scale, 0, TAU); ctx.fill();
  }
  // Lantern fruit glinting in the canopy.
  for (let i = 0; i < 5; i++) {
    const fx = x + Math.sin(phase + i * 2.4) * 34 * scale + sway;
    const fy = y - 18 * scale + Math.cos(phase + i * 1.9) * 16 * scale;
    ctx.fillStyle = LANTERN_COLORS[i % LANTERN_COLORS.length];
    ctx.beginPath(); ctx.ellipse(fx, fy, 5 * scale, 6.5 * scale, 0, 0, TAU); ctx.fill();
  }
}

function drawJunk(ctx, x, y, scale, time, phase) {
  const bob = Math.sin(time * 1.5 + phase) * 4 * scale;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.sin(time * 0.9 + phase) * 0.05);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(6 * scale, 26 * scale, 58 * scale, 12 * scale, 0, 0, TAU); ctx.fill();
  // Hull with plank lines.
  const hull = ctx.createLinearGradient(0, -6 * scale, 0, 26 * scale);
  hull.addColorStop(0, '#6b4423'); hull.addColorStop(1, '#3a2418');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-58 * scale, -4 * scale);
  ctx.quadraticCurveTo(0, 30 * scale, 58 * scale, -4 * scale);
  ctx.lineTo(46 * scale, -14 * scale);
  ctx.lineTo(-46 * scale, -14 * scale);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-50 * scale, (2 + i * 7) * scale);
    ctx.quadraticCurveTo(0, (20 + i * 5) * scale, 50 * scale, (2 + i * 7) * scale);
    ctx.stroke();
  }
  // Mast + ribbed sail.
  ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 4 * scale;
  ctx.beginPath(); ctx.moveTo(0, -12 * scale); ctx.lineTo(0, -86 * scale); ctx.stroke();
  const sail = ctx.createLinearGradient(-40 * scale, 0, 34 * scale, 0);
  sail.addColorStop(0, '#c94f30'); sail.addColorStop(0.55, '#ef476f'); sail.addColorStop(1, '#8a2a4a');
  ctx.fillStyle = sail;
  ctx.beginPath();
  ctx.moveTo(3 * scale, -84 * scale);
  ctx.quadraticCurveTo(46 * scale, -52 * scale, 34 * scale, -16 * scale);
  ctx.lineTo(3 * scale, -16 * scale);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,10,20,0.55)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(3 * scale, (-84 + i * 17) * scale);
    ctx.quadraticCurveTo(40 * scale, (-62 + i * 15) * scale, 34 * scale, (-16 - (3 - i) * 4) * scale);
    ctx.stroke();
  }
  ctx.restore();
  drawLanternPost(ctx, x - 52 * scale, y + 6 * scale, scale * 0.75, '#ffd97a', time, phase);
}

function drawTempleGate(ctx, x, y, scale, accent, time, phase) {
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath(); ctx.ellipse(x + 8 * scale, y + 30 * scale, 62 * scale, 14 * scale, 0, 0, TAU); ctx.fill();
  for (const side of [-1, 1]) {
    const px = x + side * 40 * scale;
    const pillar = ctx.createLinearGradient(px - 9 * scale, 0, px + 9 * scale, 0);
    pillar.addColorStop(0, '#7a2a1e'); pillar.addColorStop(0.5, '#c94f30'); pillar.addColorStop(1, '#5c1e14');
    ctx.fillStyle = pillar;
    roundedRect(ctx, px - 9 * scale, y - 58 * scale, 18 * scale, 88 * scale, 6 * scale); ctx.fill();
    ctx.fillStyle = '#3a2418';
    roundedRect(ctx, px - 13 * scale, y + 24 * scale, 26 * scale, 10 * scale, 4 * scale); ctx.fill();
  }
  // Double curved roof beams.
  for (const [ry, rw, rh] of [[-72, 118, 17], [-48, 96, 13]]) {
    const beam = ctx.createLinearGradient(x - rw * scale / 2, 0, x + rw * scale / 2, 0);
    beam.addColorStop(0, '#2a1608'); beam.addColorStop(0.5, '#5c3a20'); beam.addColorStop(1, '#2a1608');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x - rw * scale / 2, y + (ry + 8) * scale);
    ctx.quadraticCurveTo(x, y + (ry - 9) * scale, x + rw * scale / 2, y + (ry + 8) * scale);
    ctx.lineTo(x + rw * scale / 2 - 8 * scale, y + (ry + rh) * scale);
    ctx.quadraticCurveTo(x, y + (ry + rh - 12) * scale, x - rw * scale / 2 + 8 * scale, y + (ry + rh) * scale);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 1.8; ctx.stroke();
  }
  // Bell + lanterns under the gate.
  const sway = Math.sin(time * 1.8 + phase) * 3 * scale;
  ctx.fillStyle = '#c98f2e';
  ctx.beginPath();
  ctx.moveTo(x - 13 * scale + sway, y - 26 * scale);
  ctx.quadraticCurveTo(x + sway, y - 44 * scale, x + 13 * scale + sway, y - 26 * scale);
  ctx.lineTo(x + 16 * scale + sway, y - 12 * scale);
  ctx.lineTo(x - 16 * scale + sway, y - 12 * scale);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a5410'; ctx.lineWidth = 2; ctx.stroke();
  drawLanternPost(ctx, x - 66 * scale, y + 26 * scale, scale * 0.85, accent, time, phase);
  drawLanternPost(ctx, x + 66 * scale, y + 26 * scale, scale * 0.85, '#ffd97a', time, phase + 2);
}

function drawCrystal(ctx, x, y, scale, time, phase) {
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  ctx.beginPath(); ctx.ellipse(x + 6 * scale, y + 18 * scale, 44 * scale, 12 * scale, 0, 0, TAU); ctx.fill();
  const shards = [[0, -62, 17], [-30, -38, 12], [30, -44, 13], [-14, -26, 9], [16, -22, 8]];
  for (const [ox, top, w] of shards) {
    const pulse = 0.75 + Math.sin(time * 2.6 + phase + ox) * 0.25;
    const g = ctx.createLinearGradient(x + ox * scale, y + top * scale, x + ox * scale, y + 18 * scale);
    g.addColorStop(0, `rgba(255,217,122,${pulse})`);
    g.addColorStop(0.5, '#ff7a3c');
    g.addColorStop(1, '#7a2a10');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x + ox * scale, y + top * scale);
    ctx.lineTo(x + (ox + w) * scale, y + 18 * scale);
    ctx.lineTo(x + (ox - w) * scale, y + 18 * scale);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,243,214,0.6)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + ox * scale, y + top * scale);
    ctx.lineTo(x + (ox - w * 0.3) * scale, y + 18 * scale);
    ctx.stroke();
  }
  const glow = ctx.createRadialGradient(x, y - 20 * scale, 4, x, y - 20 * scale, 80 * scale);
  glow.addColorStop(0, 'rgba(255,140,50,0.30)');
  glow.addColorStop(1, 'rgba(255,140,50,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y - 20 * scale, 80 * scale, 0, TAU); ctx.fill();
}

function drawIsle(ctx, x, y, scale, accent, time, phase) {
  const bob = Math.sin(time * 1.1 + phase) * 5 * scale;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(10 * scale, 58 * scale, 52 * scale, 11 * scale, 0, 0, TAU); ctx.fill();
  // Floating rock cone with strata.
  const rock = ctx.createLinearGradient(0, -14 * scale, 0, 52 * scale);
  rock.addColorStop(0, '#4a3a6e'); rock.addColorStop(1, '#1b1440');
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(-56 * scale, -12 * scale);
  ctx.lineTo(56 * scale, -12 * scale);
  ctx.lineTo(10 * scale, 52 * scale);
  ctx.lineTo(-16 * scale, 40 * scale);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(224,170,255,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo((-44 + i * 12) * scale, (2 + i * 13) * scale);
    ctx.lineTo((44 - i * 12) * scale, (2 + i * 13) * scale);
    ctx.stroke();
  }
  // Grassy cap + tiny pagoda.
  ctx.fillStyle = '#2a7a4a';
  ctx.beginPath(); ctx.ellipse(0, -14 * scale, 58 * scale, 15 * scale, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  roundedRect(ctx, -15 * scale, -44 * scale, 30 * scale, 30 * scale, 4 * scale); ctx.fill();
  for (const [ry, rw] of [[-46, 46], [-62, 34]]) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-rw * scale / 2, ry * scale);
    ctx.quadraticCurveTo(0, (ry - 13) * scale, rw * scale / 2, ry * scale);
    ctx.lineTo(rw * scale / 2 - 6 * scale, (ry + 8) * scale);
    ctx.lineTo(-rw * scale / 2 + 6 * scale, (ry + 8) * scale);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,196,86,0.95)';
  roundedRect(ctx, -7 * scale, -36 * scale, 14 * scale, 16 * scale, 3 * scale); ctx.fill();
  ctx.restore();
  drawLanternPost(ctx, x + 48 * scale, y + bob, scale * 0.8, accent, time, phase);
}

function drawDecor(ctx, track, decor, cam, view, time) {
  const def = track.def;
  // String lights sagging between neighbouring lantern posts.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i + 2 < decor.length; i += 3) {
    const a = decor[i], b = decor[i + 2];
    if (a.kind >= 0.5 || b.kind >= 0.5) continue;
    const ax = a.x - cam.x, ay = a.y - cam.y - 54 * a.scale;
    const bx = b.x - cam.x, by = b.y - cam.y - 54 * b.scale;
    if (Math.hypot(bx - ax, by - ay) > 620) continue;
    if (ax < -200 || ay < -200 || ax > view.w + 200 || ay > view.h + 200) continue;
    ctx.strokeStyle = 'rgba(255,217,122,0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + 56, bx, by);
    ctx.stroke();
    for (let k = 1; k < 8; k++) {
      const t = k / 8;
      const lx = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * ((ax + bx) / 2) + t * t * bx;
      const ly = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * (Math.max(ay, by) + 56) + t * t * by;
      ctx.fillStyle = LANTERN_COLORS[(i + k) % LANTERN_COLORS.length];
      ctx.beginPath(); ctx.ellipse(lx, ly + 8, 5.5, 7, 0, 0, TAU); ctx.fill();
    }
  }
  ctx.restore();

  for (const d of decor) {
    const x = d.x - cam.x, y = d.y - cam.y;
    if (x < -220 || y < -220 || x > view.w + 220 || y > view.h + 220) continue;
    const color = LANTERN_COLORS[Math.floor(d.hue * LANTERN_COLORS.length)];
    if (d.kind < 0.44) {
      drawLanternPost(ctx, x, y, d.scale, color, time, d.phase);
      if (d.kind < 0.16) drawCrowd(ctx, x + 34 * d.scale, y + 26 * d.scale, d.scale * 0.9, time, d.phase);
    } else if (d.kind < 0.72) {
      // Themed hero piece per circuit.
      if (def.decor === 'pier') drawJunk(ctx, x, y, d.scale, time, d.phase);
      else if (def.decor === 'temple') drawTempleGate(ctx, x, y, d.scale, def.accent, time, d.phase);
      else if (def.decor === 'mine') drawCrystal(ctx, x, y, d.scale, time, d.phase);
      else if (def.decor === 'sky') drawIsle(ctx, x, y, d.scale, def.accent, time, d.phase);
      else drawStall(ctx, x, y, d.scale, def.accent, time, d.phase);
    } else if (d.kind < 0.88) {
      drawTree(ctx, x, y, d.scale, time, d.phase);
    } else {
      drawStall(ctx, x, y, d.scale * 0.9, color, time, d.phase);
      drawCrowd(ctx, x, y + 52 * d.scale, d.scale * 0.85, time, d.phase + 3);
    }
  }
}

// ---- pickups ---------------------------------------------------------------
export function drawCoinsAndBoxes(ctx, coins, boxes, cam, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const c of coins) {
    if (c.taken) continue;
    const x = c.x - cam.x, y = c.y - cam.y;
    if (x < -40 || y < -40 || x > 1640 || y > 940) continue;
    const halo = ctx.createRadialGradient(x, y, 2, x, y, 30);
    halo.addColorStop(0, 'rgba(246,196,83,0.4)');
    halo.addColorStop(1, 'rgba(246,196,83,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(x, y, 30, 0, TAU); ctx.fill();
  }
  ctx.restore();
  for (const c of coins) {
    if (c.taken) continue;
    const x = c.x - cam.x, y = c.y - cam.y;
    if (x < -40 || y < -40 || x > 1640 || y > 940) continue;
    const sq = Math.abs(Math.cos(time * 3.4 + c.spin));
    ctx.save();
    ctx.translate(x, y + Math.sin(time * 2.6 + c.spin) * 3);
    ctx.scale(0.25 + sq * 0.75, 1);
    const g = ctx.createRadialGradient(-4, -5, 2, 0, 0, 15);
    g.addColorStop(0, '#fff8e1'); g.addColorStop(0.55, '#f6c453'); g.addColorStop(1, '#b8860b');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,248,225,0.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#8a5a00';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('¥', 0, 1);
    ctx.restore();
    // Sparkle cross.
    const tw = 0.5 + Math.sin(time * 6 + c.spin * 3) * 0.5;
    ctx.strokeStyle = `rgba(255,248,225,${tw})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 9, y - 14); ctx.lineTo(x + 9, y - 14);
    ctx.moveTo(x, y - 23); ctx.lineTo(x, y - 5);
    ctx.stroke();
  }
  for (const b of boxes) {
    const x = b.x - cam.x, y = b.y - cam.y;
    if (x < -60 || y < -60 || x > 1660 || y > 960) continue;
    const bob = Math.sin(time * 2.8 + b.x * 0.01) * 5;
    const ready = b.taken <= 0;
    if (ready) {
      const halo = ctx.createRadialGradient(x, y + bob, 4, x, y + bob, 58);
      halo.addColorStop(0, 'rgba(224,170,255,0.42)');
      halo.addColorStop(1, 'rgba(224,170,255,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(x, y + bob, 58, 0, TAU); ctx.fill();
      // Orbiting sparkles.
      for (let i = 0; i < 3; i++) {
        const a = time * 2.4 + i * TAU / 3 + b.x * 0.01;
        ctx.fillStyle = '#fff3d6';
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 40, y + bob + Math.sin(a) * 26, 3.4, 0, TAU);
        ctx.fill();
      }
    }
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(Math.sin(time * 1.7 + b.y * 0.01) * 0.14);
    ctx.globalAlpha = ready ? 1 : 0.28;
    const g = ctx.createLinearGradient(-24, -24, 24, 24);
    g.addColorStop(0, '#7bd3f7'); g.addColorStop(0.5, '#e0aaff'); g.addColorStop(1, '#ef476f');
    ctx.fillStyle = g;
    roundedRect(ctx, -25, -25, 50, 50, 11); ctx.fill();
    // Facet lines for a cut-gem look.
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-25, -8); ctx.lineTo(25, -8);
    ctx.moveTo(-8, -25); ctx.lineTo(-8, 25);
    ctx.moveTo(10, -25); ctx.lineTo(10, 25);
    ctx.stroke();
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 3.5;
    roundedRect(ctx, -25, -25, 50, 50, 11); ctx.stroke();
    ctx.fillStyle = '#160d24';
    ctx.font = '900 34px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 2);
    ctx.restore();
  }
}

// ---- karts: shaded body, scarf, arms, number roundel, drift lean ---------
export function drawKart(ctx, kart, cam, time) {
  const x = kart.x - cam.x, y = kart.y - cam.y;
  const r = kart.racer;
  // Contact shadow + lantern glow pool.
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(x + 6, y + 13, 32, 18, kart.heading, 0, TAU); ctx.fill();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 82);
  glow.addColorStop(0, 'rgba(255,179,71,0.22)');
  glow.addColorStop(1, 'rgba(255,179,71,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 82, 0, TAU); ctx.fill();
  // Headlight beam thrown ahead of the nose lantern.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(kart.heading);
  const beam = ctx.createLinearGradient(30, 0, 190, 0);
  beam.addColorStop(0, 'rgba(255,224,150,0.30)');
  beam.addColorStop(1, 'rgba(255,224,150,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(30, -9);
  ctx.lineTo(195, -52);
  ctx.lineTo(195, 52);
  ctx.lineTo(30, 9);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();

  ctx.save();
  ctx.translate(x, y);
  // Drift lean: body rolls into the slide, scarf streams behind.
  const lean = kart.drifting ? kart.driftDir * 0.16 : clamp(kart.lateral * 0.0004, -0.06, 0.06);
  ctx.rotate(kart.heading + lean);
  const sq = 1 - kart.squash * 0.14;
  ctx.scale(2 - sq > 1.14 ? 1.14 : 1 / sq, sq);

  // Scarf fluttering in the slipstream (behind everything).
  const speedF = clamp(Math.abs(kart.speed) / 560, 0.15, 1.25);
  ctx.strokeStyle = r.scarf || r.glow;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.lineWidth = 7 - i * 1.8;
    ctx.globalAlpha = 0.95 - i * 0.22;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    const wave = Math.sin(time * 14 + kart.index * 2 + i * 1.6) * 7 * speedF;
    ctx.quadraticCurveTo(
      -30 - 16 * speedF, wave * 0.6 + (kart.drifting ? kart.driftDir * 9 : 0),
      -44 - 34 * speedF - i * 7, wave + (kart.drifting ? kart.driftDir * 15 : 0),
    );
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineCap = 'butt';

  // Boost flame with inner core.
  if (kart.boost > 0) {
    const flick = 30 + Math.sin(time * 42 + kart.index) * 10;
    const fg = ctx.createLinearGradient(-26, 0, -26 - flick - 40, 0);
    fg.addColorStop(0, '#fff8e1'); fg.addColorStop(0.35, '#ffb347');
    fg.addColorStop(0.75, '#ff7a3c'); fg.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-24, -12); ctx.lineTo(-28 - flick - 42, 0); ctx.lineTo(-24, 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(123,211,247,0.85)';
    ctx.beginPath();
    ctx.moveTo(-24, -6); ctx.lineTo(-44 - flick * 0.5, 0); ctx.lineTo(-24, 6);
    ctx.closePath(); ctx.fill();
  }

  // Wheels: tyre, rim, spinning spokes, mudguard arc.
  for (const [wx, wy] of [[17, -19], [17, 19], [-17, -20], [-17, 20]]) {
    ctx.fillStyle = '#120e1a';
    roundedRect(ctx, wx - 11, wy - 7.5, 22, 15, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,243,214,0.25)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#4a4360';
    ctx.beginPath(); ctx.arc(wx, wy, 5.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 2.2;
    for (let s = 0; s < 3; s++) {
      const a = kart.wheelSpin + s * TAU / 3;
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(a) * 6.5, wy + Math.sin(a) * 4.6);
      ctx.lineTo(wx - Math.cos(a) * 6.5, wy - Math.sin(a) * 4.6);
      ctx.stroke();
    }
    ctx.strokeStyle = r.paint; ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(wx, wy, 12.5, wy < 0 ? Math.PI * 0.95 : Math.PI * 0.05, wy < 0 ? Math.PI * 1.95 : Math.PI * 1.05, wy > 0);
    ctx.stroke();
  }

  // Exhaust pipes.
  ctx.fillStyle = '#8d99ae';
  for (const side of [-1, 1]) {
    roundedRect(ctx, -34, side * 10 - 3.4, 10, 6.8, 3); ctx.fill();
    ctx.fillStyle = '#2a2f3a';
    ctx.beginPath(); ctx.ellipse(-34, side * 10, 2.6, 3.4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8d99ae';
  }

  // Body: two-tone shaded paint, panel lines, gold spine, number roundel.
  const body = ctx.createLinearGradient(-28, -20, 30, 20);
  body.addColorStop(0, r.paint);
  body.addColorStop(0.5, r.paint);
  body.addColorStop(0.82, '#ffffff');
  body.addColorStop(1, r.paint);
  ctx.fillStyle = body;
  roundedRect(ctx, -29, -19, 60, 38, 15); ctx.fill();
  ctx.strokeStyle = 'rgba(10,6,20,0.7)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  roundedRect(ctx, -29, -19, 17, 38, 12); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  roundedRect(ctx, 14, -17, 15, 34, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(10,6,20,0.35)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-12, -18); ctx.lineTo(-12, 18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -18); ctx.lineTo(12, 18); ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(-4, -19, 5, 38);
  // Rear wing on struts.
  ctx.fillStyle = 'rgba(10,6,20,0.55)';
  ctx.fillRect(-30, -4, 5, 8);
  const wing = ctx.createLinearGradient(0, -24, 0, 24);
  wing.addColorStop(0, r.paint); wing.addColorStop(0.5, '#ffffff'); wing.addColorStop(1, r.paint);
  ctx.fillStyle = wing;
  roundedRect(ctx, -36, -24, 9, 48, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(10,6,20,0.6)'; ctx.lineWidth = 2.2; ctx.stroke();
  // Number roundel on the nose deck.
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.arc(20, 0, 9.5, 0, TAU); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = '#160d24';
  ctx.font = '900 13px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.index + 1), 20, 0.5);

  // Nose lantern — every kart carries its own light.
  const nose = ctx.createRadialGradient(32, 0, 1, 32, 0, 15);
  nose.addColorStop(0, '#fff8e1'); nose.addColorStop(0.6, r.glow); nose.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = nose;
  ctx.beginPath(); ctx.arc(32, 0, 15, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.ellipse(31, 0, 6.5, 8.5, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(138,59,18,0.7)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.ellipse(31, 0, 3.4, 8.5, 0, 0, TAU); ctx.stroke();

  // Driver: suit torso with belt, arms to the wheel, shaded helmet.
  ctx.fillStyle = r.suit;
  ctx.beginPath(); ctx.arc(-6, 0, 13.5, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(10,6,20,0.45)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(-10, -3, 7, 6);
  ctx.strokeStyle = r.suit;
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-4, side * 9);
    ctx.quadraticCurveTo(4, side * 13, 9, side * 6);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  // Steering wheel.
  ctx.strokeStyle = '#241239'; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.ellipse(10, 0, 4.6, 9, 0, 0, TAU); ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(10, 0, 2.6, 0, TAU); ctx.fill();
  // Helmet: shell gradient, centre stripe, visor with sky shine.
  const helm = ctx.createRadialGradient(-3, -6, 2, -2, 0, 15);
  helm.addColorStop(0, '#ffffff'); helm.addColorStop(0.45, r.paint); helm.addColorStop(1, '#241239');
  ctx.fillStyle = helm;
  ctx.beginPath(); ctx.arc(-2, 0, 13.5, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(10,6,20,0.65)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.arc(-2, 0, 13.5, 0, TAU); ctx.clip();
  ctx.fillStyle = r.scarf || PALETTE.gold;
  ctx.fillRect(-16, -3.4, 28, 6.8);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(-7, -7, 6, 3.4, -0.6, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#160d24';
  roundedRect(ctx, 3, -9, 9, 18, 4); ctx.fill();
  const visor = ctx.createLinearGradient(4, -8, 11, 8);
  visor.addColorStop(0, 'rgba(202,240,248,0.95)');
  visor.addColorStop(0.55, 'rgba(123,211,247,0.75)');
  visor.addColorStop(1, 'rgba(36,18,57,0.9)');
  ctx.fillStyle = visor;
  roundedRect(ctx, 5, -7, 4.6, 14, 2); ctx.fill();

  // Paper wings when active, feathered.
  if (kart.wings > 0) {
    for (const side of [-1, 1]) {
      for (let f = 0; f < 3; f++) {
        ctx.fillStyle = `rgba(202,240,248,${0.9 - f * 0.18})`;
        ctx.beginPath();
        ctx.moveTo(-8 - f * 4, side * (13 + f * 3));
        ctx.quadraticCurveTo(-32 - f * 6, side * (50 + f * 5), -56 - f * 8, side * (56 + f * 4));
        ctx.quadraticCurveTo(-36 - f * 5, side * (24 + f * 4), -14 - f * 4, side * (19 + f * 3));
        ctx.closePath(); ctx.fill();
      }
    }
  }
  ctx.restore();

  // Shield / star auras + name plate with place medallion.
  if (kart.shield > 0 || kart.star > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const aura = ctx.createRadialGradient(x, y, 26, x, y, 52);
    aura.addColorStop(0, kart.star > 0 ? 'rgba(255,243,214,0.28)' : 'rgba(246,196,83,0.26)');
    aura.addColorStop(1, 'rgba(246,196,83,0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(x, y, 52, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = kart.star > 0 ? 'rgba(255,243,214,0.95)' : 'rgba(246,196,83,0.9)';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 9]);
    ctx.lineDashOffset = -time * 46;
    ctx.beginPath(); ctx.arc(x, y, 43 + Math.sin(time * 6) * 3, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.font = '700 14px Georgia, serif';
  ctx.textAlign = 'center';
  const label = kart.name;
  const w = ctx.measureText(label).width + 34;
  ctx.fillStyle = kart.player ? 'rgba(239,71,111,0.94)' : 'rgba(22,13,36,0.8)';
  roundedRect(ctx, x - w / 2, y - 64, w, 23, 11.5); ctx.fill();
  ctx.strokeStyle = kart.player ? '#ffd97a' : 'rgba(255,243,214,0.45)';
  ctx.lineWidth = 1.7; ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(x - w / 2 + 13, y - 52.5, 9, 0, TAU); ctx.fill();
  ctx.fillStyle = '#160d24';
  ctx.font = '900 12px Georgia, serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.place), x - w / 2 + 13, y - 52);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText(label, x + 9, y - 52);
}

// ---- world effects ---------------------------------------------------------
export function drawWorldFx(ctx, world, cam, time) {
  for (const s of world.slicks) {
    const x = s.x - cam.x, y = s.y - cam.y;
    ctx.fillStyle = 'rgba(24,16,10,0.85)';
    ctx.beginPath(); ctx.ellipse(x, y, s.r, s.r * 0.72, 0.4, 0, TAU); ctx.fill();
    // Rainbow oil sheen.
    const sheen = ctx.createLinearGradient(x - s.r, y, x + s.r, y);
    sheen.addColorStop(0, 'rgba(239,71,111,0.30)');
    sheen.addColorStop(0.35, 'rgba(246,196,83,0.32)');
    sheen.addColorStop(0.65, 'rgba(46,196,182,0.30)');
    sheen.addColorStop(1, 'rgba(123,211,247,0.30)');
    ctx.fillStyle = sheen;
    ctx.beginPath(); ctx.ellipse(x - s.r * 0.18, y - s.r * 0.16, s.r * 0.62, s.r * 0.4, 0.4, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,248,225,0.5)';
    ctx.beginPath(); ctx.ellipse(x - s.r * 0.34, y - s.r * 0.3, s.r * 0.2, s.r * 0.09, 0.4, 0, TAU); ctx.fill();
  }
  for (const p of world.projectiles) {
    const x = p.x - cam.x, y = p.y - cam.y;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(x, y, 2, x, y, 44);
    halo.addColorStop(0, 'rgba(255,140,60,0.5)');
    halo.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(x, y, 44, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.heading);
    // Flame tail.
    const tail = ctx.createLinearGradient(-16, 0, -58, 0);
    tail.addColorStop(0, '#ffd97a'); tail.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(-14, -7); ctx.lineTo(-58 - Math.sin(time * 40) * 8, 0); ctx.lineTo(-14, 7);
    ctx.closePath(); ctx.fill();
    // Lantern-rocket body with fins.
    ctx.fillStyle = '#c94f30';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-14, side * 6);
      ctx.lineTo(-24, side * 16);
      ctx.lineTo(-8, side * 8);
      ctx.closePath(); ctx.fill();
    }
    const bodyG = ctx.createLinearGradient(0, -9, 0, 9);
    bodyG.addColorStop(0, '#ff8fab'); bodyG.addColorStop(0.5, '#ef476f'); bodyG.addColorStop(1, '#8a1e3f');
    ctx.fillStyle = bodyG;
    roundedRect(ctx, -16, -8.5, 34, 17, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(60,10,25,0.6)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.moveTo(18, -8.5); ctx.lineTo(32, 0); ctx.lineTo(18, 8.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.ellipse(-2, 0, 7.5, 10.5, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(138,59,18,0.7)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(-2, 0, 3.6, 10.5, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  // Particles: smoke normal, sparks additive.
  for (const p of world.particles) {
    const a = clamp(p.life / p.maxLife, 0, 1);
    if (p.glow) continue;
    ctx.globalAlpha = a * 0.75;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x - cam.x, p.y - cam.y, p.r * (1.6 - a * 0.6), 0, TAU); ctx.fill();
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of world.particles) {
    if (!p.glow) continue;
    const a = clamp(p.life / p.maxLife, 0, 1);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x - cam.x, p.y - cam.y, p.r, 0, TAU); ctx.fill();
    ctx.globalAlpha = a * 0.35;
    ctx.beginPath(); ctx.arc(p.x - cam.x, p.y - cam.y, p.r * 2.4, 0, TAU); ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.font = '900 21px Georgia, serif';
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    const pop = 1 + clamp(f.life - 1.25, 0, 0.25) * 1.6;
    ctx.save();
    ctx.translate(f.x - cam.x, f.y - cam.y);
    ctx.scale(pop, pop);
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(22,13,36,0.92)';
    ctx.strokeText(f.text, 0, 0);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, 0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// ---- full scene -------------------------------------------------------------
export function drawScene(ctx, state, view) {
  const { track, decor, time } = state;
  const zoom = 0.8;
  const cam = {
    x: state.cam.x + view.w / 2 - view.w / (2 * zoom),
    y: state.cam.y + view.h / 2 - view.h / (2 * zoom),
  };
  const wide = { w: view.w / zoom, h: view.h / zoom };
  ctx.save();
  ctx.scale(zoom, zoom);
  drawGround(ctx, track, cam, wide);
  drawTrack(ctx, track, cam, time);
  drawDecor(ctx, track, decor, cam, wide, time);
  drawCoinsAndBoxes(ctx, state.coins, state.boxes, cam, time);
  drawWorldFx(ctx, state.world, cam, time);
  const sorted = [...state.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) drawKart(ctx, kart, cam, time);
  ctx.restore();

  // God-ray shafts slanting through the lantern smoke.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const baseX = ((i * 420 + time * 14) % (view.w + 500)) - 250;
    const shaft = ctx.createLinearGradient(baseX, 0, baseX + 260, view.h);
    shaft.addColorStop(0, 'rgba(255,217,122,0.10)');
    shaft.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(baseX, -20);
    ctx.lineTo(baseX + 130, -20);
    ctx.lineTo(baseX + 330, view.h + 20);
    ctx.lineTo(baseX + 150, view.h + 20);
    ctx.closePath(); ctx.fill();
  }
  // Drifting embers / fireflies in the foreground air.
  const rng = makeRng(90210);
  for (let i = 0; i < 42; i++) {
    const seedX = rng() * view.w, seedY = rng() * view.h, sp = 12 + rng() * 30;
    const ex = (seedX + time * sp) % view.w;
    const ey = (seedY + Math.sin(time * 0.9 + i * 1.7) * 22 + view.h) % view.h;
    const tw = 0.35 + Math.abs(Math.sin(time * 2.2 + i * 2.3)) * 0.65;
    ctx.fillStyle = `rgba(255,217,122,${0.5 * tw})`;
    ctx.beginPath(); ctx.arc(ex, ey, 2.2, 0, TAU); ctx.fill();
  }
  ctx.restore();

  // Night grade: deep plum edges, warm centre.
  const vg = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.34, view.w / 2, view.h / 2, view.h * 0.95);
  vg.addColorStop(0, 'rgba(22,13,36,0)');
  vg.addColorStop(1, 'rgba(10,5,22,0.52)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, view.w, view.h);
}
