// Scene renderer: lantern-city night, wooden boardwalk ribbon, volumetric
// light cones from paper lanterns, shaded karts with distinct paint. All
// procedural canvas — no image assets, reads at contact-sheet size.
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

// Pre-scatter decoration anchors around the ribbon once per track.
export function scatterDecor(track) {
  const rng = makeRng(track.def.id.length * 7919 + 13);
  const items = [];
  for (let i = 0; i < track.samples.length; i += 9) {
    const s = track.samples[i];
    for (const side of [-1, 1]) {
      if (rng() < 0.42) continue;
      const off = side * (TRACK_HALF + 55 + rng() * 260);
      items.push({
        x: s.x + s.nx * off + (rng() - 0.5) * 60,
        y: s.y + s.ny * off + (rng() - 0.5) * 60,
        kind: rng(), scale: 0.75 + rng() * 0.9, hue: rng(),
      });
    }
  }
  return items;
}

export function drawGround(ctx, track, cam, view) {
  const def = track.def;
  ctx.fillStyle = def.ground;
  ctx.fillRect(0, 0, view.w, view.h);
  // Wooden decking / terrace bands drifting under the camera for texture.
  ctx.save();
  ctx.translate(-cam.x * 0.92 % 128, -cam.y * 0.92 % 128);
  ctx.strokeStyle = def.ground2;
  ctx.lineWidth = 26;
  for (let x = -128; x < view.w + 128; x += 128) {
    ctx.beginPath(); ctx.moveTo(x, -128); ctx.lineTo(x, view.h + 128); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 3;
  for (let y = -128; y < view.h + 128; y += 64) {
    ctx.beginPath(); ctx.moveTo(-128, y); ctx.lineTo(view.w + 128, y); ctx.stroke();
  }
  ctx.restore();
  // Soft vignette pools of lantern light on the ground.
  const rng = makeRng(4242);
  for (let i = 0; i < 26; i++) {
    const gx = ((rng() * 4000 - cam.x * 0.85) % (view.w + 300) + view.w + 300) % (view.w + 300) - 150;
    const gy = ((rng() * 4000 - cam.y * 0.85) % (view.h + 300) + view.h + 300) % (view.h + 300) - 150;
    const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, 150);
    g.addColorStop(0, 'rgba(255,179,71,0.13)');
    g.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = g;
    ctx.fillRect(gx - 150, gy - 150, 300, 300);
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

export function drawTrack(ctx, track, cam, time) {
  const def = track.def;
  // Shoulder glow, kerb, boardwalk ribbon.
  ribbonPath(ctx, track, TRACK_HALF + 26, cam);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fill();
  ribbonPath(ctx, track, TRACK_HALF + 14, cam);
  ctx.fillStyle = def.edge;
  ctx.fill();
  ribbonPath(ctx, track, TRACK_HALF, cam);
  ctx.fillStyle = def.road;
  ctx.fill();
  // Wooden planks across the ribbon.
  ctx.save();
  ribbonPath(ctx, track, TRACK_HALF, cam);
  ctx.clip();
  ctx.strokeStyle = 'rgba(0,0,0,0.20)';
  ctx.lineWidth = 4;
  for (let i = 0; i < track.samples.length; i += 6) {
    const a = track.samples[i];
    ctx.beginPath();
    ctx.moveTo(a.x + a.nx * TRACK_HALF - cam.x, a.y + a.ny * TRACK_HALF - cam.y);
    ctx.lineTo(a.x - a.nx * TRACK_HALF - cam.x, a.y - a.ny * TRACK_HALF - cam.y);
    ctx.stroke();
  }
  // Centre dashed guide line in lantern gold.
  ctx.strokeStyle = 'rgba(255,217,122,0.55)';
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
  // Chequered start/finish gantry line.
  const s0 = track.samples[0];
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
}

function drawLanternPost(ctx, x, y, scale, color, time, phase) {
  const flicker = 0.86 + Math.sin(time * 7 + phase) * 0.14;
  // Volumetric cone of light.
  const cone = ctx.createRadialGradient(x, y - 34 * scale, 2, x, y - 10 * scale, 120 * scale);
  cone.addColorStop(0, `rgba(255,196,86,${0.34 * flicker})`);
  cone.addColorStop(1, 'rgba(255,196,86,0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(x, y - 40 * scale);
  ctx.lineTo(x - 78 * scale, y + 46 * scale);
  ctx.lineTo(x + 78 * scale, y + 46 * scale);
  ctx.closePath();
  ctx.fill();
  // Post + hanging paper lantern.
  ctx.strokeStyle = '#3a2418';
  ctx.lineWidth = 5 * scale;
  ctx.beginPath(); ctx.moveTo(x, y + 18 * scale); ctx.lineTo(x, y - 52 * scale); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 52 * scale); ctx.lineTo(x + 20 * scale, y - 52 * scale); ctx.stroke();
  const lx = x + 20 * scale, ly = y - 36 * scale;
  const body = ctx.createRadialGradient(lx - 4 * scale, ly - 5 * scale, 2, lx, ly, 17 * scale);
  body.addColorStop(0, '#fff3d6');
  body.addColorStop(0.55, color);
  body.addColorStop(1, '#b3541e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(lx, ly, 14 * scale, 17 * scale, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,10,0.55)';
  ctx.lineWidth = 1.6 * scale;
  for (const k of [-0.55, 0, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(lx, ly, Math.abs(14 * scale * Math.cos(k * 1.4)) + 1, 17 * scale, 0, 0, TAU);
    ctx.stroke();
  }
}

function drawDecor(ctx, track, decor, cam, view, time) {
  const def = track.def;
  for (const d of decor) {
    const x = d.x - cam.x, y = d.y - cam.y;
    if (x < -180 || y < -180 || x > view.w + 180 || y > view.h + 180) continue;
    if (d.kind < 0.52) {
      const colors = ['#ffb347', '#ff7a3c', '#ef476f', '#ffd97a', '#2ec4b6'];
      drawLanternPost(ctx, x, y, d.scale, colors[Math.floor(d.hue * colors.length)], time, d.x * 0.01);
    } else if (d.kind < 0.78) {
      // Market stall / shrine hut with striped awning + warm window.
      const w = 92 * d.scale, h = 66 * d.scale;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      roundedRect(ctx, x - w / 2 + 6, y - h / 2 + 10, w, h, 10); ctx.fill();
      ctx.fillStyle = '#4a2c1a';
      roundedRect(ctx, x - w / 2, y - h / 2, w, h, 10); ctx.fill();
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 ? def.accent : '#fff3d6';
        ctx.fillRect(x - w / 2 + (w / 6) * i, y - h / 2, w / 6, 16 * d.scale);
      }
      ctx.fillStyle = 'rgba(255,196,86,0.92)';
      roundedRect(ctx, x - w * 0.28, y - h * 0.08, w * 0.56, h * 0.34, 6); ctx.fill();
      ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, y - h * 0.08); ctx.lineTo(x, y + h * 0.26); ctx.stroke();
    } else {
      // Pine / bamboo cluster with rim light.
      for (let i = 0; i < 3; i++) {
        const px = x + (i - 1) * 26 * d.scale, py = y + (i % 2) * 14 * d.scale;
        ctx.fillStyle = '#123524';
        ctx.beginPath(); ctx.arc(px, py, 30 * d.scale, 0, TAU); ctx.fill();
        ctx.fillStyle = '#1d5c3a';
        ctx.beginPath(); ctx.arc(px - 7 * d.scale, py - 8 * d.scale, 21 * d.scale, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,217,122,0.8)';
        ctx.beginPath(); ctx.arc(px - 12 * d.scale, py - 14 * d.scale, 4 * d.scale, 0, TAU); ctx.fill();
      }
    }
  }
}

export function drawCoinsAndBoxes(ctx, coins, boxes, cam, time) {
  for (const c of coins) {
    if (c.taken) continue;
    const x = c.x - cam.x, y = c.y - cam.y;
    if (x < -40 || y < -40 || x > 1320 || y > 760) continue;
    const sq = Math.abs(Math.cos(time * 3.4 + c.spin));
    ctx.save();
    ctx.translate(x, y + Math.sin(time * 2.6 + c.spin) * 3);
    ctx.scale(0.25 + sq * 0.75, 1);
    const g = ctx.createRadialGradient(-4, -5, 2, 0, 0, 15);
    g.addColorStop(0, '#fff3d6'); g.addColorStop(0.6, '#f6c453'); g.addColorStop(1, '#b8860b');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#8a5a00';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('¥', 0, 1);
    ctx.restore();
  }
  for (const b of boxes) {
    const x = b.x - cam.x, y = b.y - cam.y;
    if (x < -60 || y < -60 || x > 1340 || y > 780) continue;
    const bob = Math.sin(time * 2.8 + b.x * 0.01) * 5;
    const ready = b.taken <= 0;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(Math.sin(time * 1.7 + b.y * 0.01) * 0.14);
    ctx.globalAlpha = ready ? 1 : 0.28;
    const g = ctx.createLinearGradient(-24, -24, 24, 24);
    g.addColorStop(0, '#7bd3f7'); g.addColorStop(0.5, '#e0aaff'); g.addColorStop(1, '#ef476f');
    ctx.fillStyle = g;
    roundedRect(ctx, -25, -25, 50, 50, 11); ctx.fill();
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.fillStyle = '#160d24';
    ctx.font = '900 34px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 2);
    ctx.restore();
  }
}

export function drawKart(ctx, kart, cam, time) {
  const x = kart.x - cam.x, y = kart.y - cam.y;
  const r = kart.racer;
  // Ground shadow + lantern glow pool.
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath(); ctx.ellipse(x + 5, y + 12, 30, 17, kart.heading, 0, TAU); ctx.fill();
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 74);
  glow.addColorStop(0, 'rgba(255,179,71,0.20)');
  glow.addColorStop(1, 'rgba(255,179,71,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 74, 0, TAU); ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(kart.heading);
  const sq = 1 - kart.squash * 0.14;
  ctx.scale(2 - sq > 1.14 ? 1.14 : 1 / sq, sq);
  // Drift smoke handled by particles; boost flame here.
  if (kart.boost > 0) {
    const flick = 26 + Math.sin(time * 42 + kart.index) * 9;
    const fg = ctx.createLinearGradient(-26, 0, -26 - flick - 34, 0);
    fg.addColorStop(0, '#fff3d6'); fg.addColorStop(0.4, '#ffb347'); fg.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-24, -11); ctx.lineTo(-26 - flick - 36, 0); ctx.lineTo(-24, 11);
    ctx.closePath(); ctx.fill();
  }
  // Wheels with spinning spokes.
  for (const [wx, wy] of [[17, -19], [17, 19], [-17, -20], [-17, 20]]) {
    ctx.fillStyle = '#17121f';
    roundedRect(ctx, wx - 10, wy - 7, 20, 14, 6); ctx.fill();
    ctx.strokeStyle = '#4a4360'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(wx + Math.cos(kart.wheelSpin) * 6, wy + Math.sin(kart.wheelSpin) * 4);
    ctx.lineTo(wx - Math.cos(kart.wheelSpin) * 6, wy - Math.sin(kart.wheelSpin) * 4);
    ctx.stroke();
  }
  // Body: shaded paint, darker tail, bright nose, gold trim.
  const body = ctx.createLinearGradient(-28, -20, 30, 20);
  body.addColorStop(0, r.paint);
  body.addColorStop(0.55, r.paint);
  body.addColorStop(1, '#ffffff');
  ctx.fillStyle = body;
  roundedRect(ctx, -29, -19, 60, 38, 15); ctx.fill();
  ctx.strokeStyle = 'rgba(10,6,20,0.65)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  roundedRect(ctx, -29, -19, 17, 38, 12); ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(-4, -19, 5, 38);
  // Nose lantern — every kart carries its own light.
  const nose = ctx.createRadialGradient(31, 0, 1, 31, 0, 13);
  nose.addColorStop(0, '#fff8e1'); nose.addColorStop(0.6, r.glow); nose.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = nose;
  ctx.beginPath(); ctx.arc(31, 0, 13, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.ellipse(30, 0, 6, 8, 0, 0, TAU); ctx.fill();
  // Driver: suit torso, shaded helmet with visor stripe.
  ctx.fillStyle = r.suit;
  ctx.beginPath(); ctx.arc(-6, 0, 13, 0, TAU); ctx.fill();
  const helm = ctx.createRadialGradient(-3, -6, 2, -2, 0, 15);
  helm.addColorStop(0, '#ffffff'); helm.addColorStop(0.45, r.paint); helm.addColorStop(1, '#241239');
  ctx.fillStyle = helm;
  ctx.beginPath(); ctx.arc(-2, 0, 13.5, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(10,6,20,0.6)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#160d24';
  roundedRect(ctx, 3, -9, 9, 18, 4); ctx.fill();
  ctx.fillStyle = 'rgba(123,211,247,0.85)';
  roundedRect(ctx, 5, -7, 4, 14, 2); ctx.fill();
  // Paper wings when active.
  if (kart.wings > 0) {
    ctx.fillStyle = 'rgba(202,240,248,0.88)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-8, side * 14);
      ctx.quadraticCurveTo(-30, side * 52, -52, side * 58);
      ctx.quadraticCurveTo(-34, side * 26, -14, side * 20);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();

  // Shield / star auras + name plate.
  if (kart.shield > 0 || kart.star > 0) {
    ctx.strokeStyle = kart.star > 0 ? 'rgba(255,243,214,0.95)' : 'rgba(246,196,83,0.9)';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 9]);
    ctx.lineDashOffset = -time * 46;
    ctx.beginPath(); ctx.arc(x, y, 42 + Math.sin(time * 6) * 3, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.font = '700 14px Georgia, serif';
  ctx.textAlign = 'center';
  const label = `${kart.place}. ${kart.name}`;
  const w = ctx.measureText(label).width + 16;
  ctx.fillStyle = kart.player ? 'rgba(239,71,111,0.92)' : 'rgba(22,13,36,0.78)';
  roundedRect(ctx, x - w / 2, y - 62, w, 22, 11); ctx.fill();
  ctx.strokeStyle = kart.player ? '#ffd97a' : 'rgba(255,243,214,0.4)';
  ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y - 50);
}

export function drawWorldFx(ctx, world, cam, time) {
  for (const s of world.slicks) {
    const x = s.x - cam.x, y = s.y - cam.y;
    ctx.fillStyle = 'rgba(24,16,10,0.82)';
    ctx.beginPath(); ctx.ellipse(x, y, s.r, s.r * 0.72, 0.4, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,196,86,0.28)';
    ctx.beginPath(); ctx.ellipse(x - s.r * 0.3, y - s.r * 0.25, s.r * 0.42, s.r * 0.2, 0.4, 0, TAU); ctx.fill();
  }
  for (const p of world.projectiles) {
    const x = p.x - cam.x, y = p.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.heading);
    ctx.fillStyle = '#ef476f';
    roundedRect(ctx, -16, -8, 34, 16, 8); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.moveTo(18, -8); ctx.lineTo(30, 0); ctx.lineTo(18, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.ellipse(-2, 0, 7, 10, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  for (const p of world.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x - cam.x, p.y - cam.y, p.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = '900 21px Georgia, serif';
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(22,13,36,0.9)';
    ctx.strokeText(f.text, f.x - cam.x, f.y - cam.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
  }
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, state, view) {
  const { track, decor, time } = state;
  // Zoom out a touch so the pack, item rows and lanterns share the frame.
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
  // Night grade: deep plum edges, warm centre.
  const vg = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.34, view.w / 2, view.h / 2, view.h * 0.95);
  vg.addColorStop(0, 'rgba(22,13,36,0)');
  vg.addColorStop(1, 'rgba(10,5,22,0.52)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, view.w, view.h);
}
