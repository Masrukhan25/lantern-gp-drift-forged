// HUD + screens V2: wood-grain panels with brass rivets, lantern-cornered
// ornate frame, laurel position counter, pinned minimap with start flag,
// spark-throwing forge-meter, clock-detailed speedometer, labelled log
// strip, checklist chips, string-light title and trophy podium results.
import { VIEW_W, VIEW_H, LAPS, PALETTE, TAU, clamp, fmtTime, forgeTier, makeRng } from './config.js';
import { roundedRect } from './render.js';
import { trackBounds } from './tracks.js';

const SERIF = 'Georgia, "Times New Roman", serif';

// Wooden sign panel: plank grain, warm gradient, gold trim, corner rivets.
export function panel(ctx, x, y, w, h, fill = 'rgba(30,18,44,0.88)') {
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundedRect(ctx, x + 5, y + 7, w, h, 16); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(58,36,24,0.92)');
  g.addColorStop(0.14, fill);
  g.addColorStop(0.86, fill);
  g.addColorStop(1, 'rgba(42,24,16,0.92)');
  ctx.fillStyle = g;
  roundedRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.save();
  roundedRect(ctx, x, y, w, h, 16); ctx.clip();
  ctx.strokeStyle = 'rgba(255,217,122,0.07)';
  ctx.lineWidth = 2;
  const rng = makeRng(Math.floor(x + y));
  for (let i = 0; i < 7; i++) {
    const gy = y + 10 + rng() * (h - 20);
    ctx.beginPath();
    ctx.moveTo(x + 6, gy);
    ctx.bezierCurveTo(x + w * 0.3, gy + (rng() - 0.5) * 9, x + w * 0.7, gy + (rng() - 0.5) * 9, x + w - 6, gy);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2.8;
  roundedRect(ctx, x, y, w, h, 16); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,122,0.38)';
  ctx.lineWidth = 1.2;
  roundedRect(ctx, x + 5, y + 5, w - 10, h - 10, 12); ctx.stroke();
  for (const [rx, ry] of [[x + 13, y + 13], [x + w - 13, y + 13], [x + 13, y + h - 13], [x + w - 13, y + h - 13]]) {
    const rivet = ctx.createRadialGradient(rx - 1.5, ry - 1.5, 0.5, rx, ry, 5);
    rivet.addColorStop(0, '#fff3d6'); rivet.addColorStop(0.6, PALETTE.gold); rivet.addColorStop(1, '#8a5a00');
    ctx.fillStyle = rivet;
    ctx.beginPath(); ctx.arc(rx, ry, 4.6, 0, TAU); ctx.fill();
  }
}

function cornerLantern(ctx, x, y, color, time, phase) {
  const sway = Math.sin(time * 1.9 + phase) * 3;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(x + sway, y, 2, x + sway, y, 46);
  halo.addColorStop(0, 'rgba(255,196,86,0.45)');
  halo.addColorStop(1, 'rgba(255,196,86,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(x + sway, y, 46, 0, TAU); ctx.fill();
  ctx.restore();
  const body = ctx.createRadialGradient(x + sway - 4, y - 5, 2, x + sway, y, 19);
  body.addColorStop(0, '#fff8e1'); body.addColorStop(0.55, color); body.addColorStop(1, '#8a3b12');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(x + sway, y, 15, 18, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,10,0.6)'; ctx.lineWidth = 1.6;
  for (const k of [-0.55, 0, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(x + sway, y, Math.abs(15 * Math.cos(k * 1.4)) + 1, 18, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.strokeStyle = color; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + sway, y + 18);
  ctx.quadraticCurveTo(x + sway + Math.sin(time * 3 + phase) * 4, y + 27, x + sway, y + 34);
  ctx.stroke();
}

export function ornateFrame(ctx, time = 0) {
  const grad = ctx.createLinearGradient(0, 0, VIEW_W, VIEW_H);
  grad.addColorStop(0, '#8a5a00');
  grad.addColorStop(0.25, PALETTE.gold);
  grad.addColorStop(0.5, '#fff3d6');
  grad.addColorStop(0.75, PALETTE.gold);
  grad.addColorStop(1, '#8a5a00');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, VIEW_W - 20, VIEW_H - 20);
  ctx.strokeStyle = 'rgba(255,217,122,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, VIEW_W - 44, VIEW_H - 44);
  // Rivets marching along the frame.
  ctx.fillStyle = PALETTE.goldHot;
  for (let x = 70; x < VIEW_W - 40; x += 92) {
    ctx.beginPath(); ctx.arc(x, 10, 3.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x, VIEW_H - 10, 3.2, 0, TAU); ctx.fill();
  }
  for (let y = 70; y < VIEW_H - 40; y += 92) {
    ctx.beginPath(); ctx.arc(10, y, 3.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(VIEW_W - 10, y, 3.2, 0, TAU); ctx.fill();
  }
  cornerLantern(ctx, 26, 30, '#ffb347', time, 0);
  cornerLantern(ctx, VIEW_W - 26, 30, '#ef476f', time, 2);
  cornerLantern(ctx, 26, VIEW_H - 44, '#2ec4b6', time, 4);
  cornerLantern(ctx, VIEW_W - 26, VIEW_H - 44, '#ffd97a', time, 6);
}

function chip(ctx, x, y, text, color = PALETTE.gold) {
  ctx.font = `800 17px ${SERIF}`;
  const w = ctx.measureText(text).width + 32;
  const g = ctx.createLinearGradient(x, y, x, y + 34);
  g.addColorStop(0, 'rgba(58,36,24,0.92)');
  g.addColorStop(0.3, 'rgba(22,13,36,0.88)');
  g.addColorStop(1, 'rgba(22,13,36,0.88)');
  ctx.fillStyle = g;
  roundedRect(ctx, x, y, w, 34, 17); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x + 13, y + 17, 3.4, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w - 13, y + 17, 3.4, 0, TAU); ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 18);
  return w;
}

export function drawTopBar(ctx, state) {
  const { track, player, raceTime } = state;
  let x = 36;
  x += chip(ctx, x, 34, `✦ ${track.def.name}`) + 10;
  x += chip(ctx, x, 34, `LAP ${Math.min(player.lap, LAPS)}/${LAPS}`, PALETTE.teal) + 10;
  chip(ctx, x, 34, `◆ ${player.coins} · ${fmtTime(raceTime)}`, PALETTE.goldHot);
  const checks = [
    '1 DRIFT=FORGE', '2 RELEASE=BOOST', '3 FULL=FORGE ITEM', '4 FINISH 1ST',
  ];
  let cx = VIEW_W - 36;
  ctx.font = `800 15px ${SERIF}`;
  for (let i = checks.length - 1; i >= 0; i--) {
    const w = ctx.measureText(checks[i]).width + 28;
    cx -= w;
    chip(ctx, cx, 34, checks[i], i === 2 ? PALETTE.ember : 'rgba(255,217,122,0.65)');
    cx -= 8;
  }
}

function laurel(ctx, cx, cy, side) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(side, 1);
  for (let i = 0; i < 7; i++) {
    const a = -0.5 + i * 0.34;
    const lx = Math.sin(a) * 52, ly = -Math.cos(a) * 58 + 18;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(a + 0.7);
    const leaf = ctx.createLinearGradient(0, -14, 0, 14);
    leaf.addColorStop(0, '#b7e4a8'); leaf.addColorStop(1, '#2a7a4a');
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.quadraticCurveTo(8, 0, 0, 15);
    ctx.quadraticCurveTo(-8, 0, 0, -15);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawPositionCounter(ctx, state) {
  const { player, order } = state;
  panel(ctx, 36, 92, 196, 168);
  laurel(ctx, 62, 168, -1);
  laurel(ctx, 206, 168, 1);
  ctx.textAlign = 'center';
  const numGrad = ctx.createLinearGradient(0, 108, 0, 208);
  numGrad.addColorStop(0, '#fff8e1');
  numGrad.addColorStop(0.55, PALETTE.goldHot);
  numGrad.addColorStop(1, '#c98f2e');
  ctx.fillStyle = numGrad;
  ctx.font = `900 96px ${SERIF}`;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255,179,71,0.55)';
  ctx.shadowBlur = 18;
  ctx.fillText(String(player.place), 118, 158);
  ctx.shadowBlur = 0;
  ctx.font = `900 30px ${SERIF}`;
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('/12', 188, 186);
  ctx.font = `800 16px ${SERIF}`;
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText(player.place === 1 ? '★ LEADING ★' : `CHASE ${order[player.place - 2]?.name ?? ''}`, 134, 232);
  // Standings with paint chips and gap bars.
  panel(ctx, 36, 272, 196, 216, 'rgba(22,13,36,0.78)');
  ctx.font = `900 16px ${SERIF}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('— STANDINGS —', 134, 294);
  const leader = order[0]?.progress ?? 0;
  order.slice(0, 8).forEach((k, i) => {
    const y = 322 + i * 21;
    if (k.player) {
      ctx.fillStyle = 'rgba(239,71,111,0.28)';
      roundedRect(ctx, 44, y - 14, 180, 20, 9); ctx.fill();
    }
    const dot = ctx.createRadialGradient(55, y - 8, 1, 58, y - 5, 8);
    dot.addColorStop(0, '#ffffff'); dot.addColorStop(0.5, k.player ? PALETTE.rose : k.racer.paint);
    dot.addColorStop(1, '#241239');
    ctx.fillStyle = dot;
    ctx.beginPath(); ctx.arc(58, y - 5, 7.5, 0, TAU); ctx.fill();
    ctx.font = `${k.player ? '900' : '700'} 16px ${SERIF}`;
    ctx.fillStyle = k.player ? '#fff' : PALETTE.cream;
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}. ${k.name}`, 74, y);
    const gap = clamp(1 - (leader - k.progress) / 2600, 0.08, 1);
    ctx.fillStyle = 'rgba(255,243,214,0.16)';
    roundedRect(ctx, 168, y - 9, 52, 7, 3.5); ctx.fill();
    ctx.fillStyle = k.player ? PALETTE.rose : PALETTE.gold;
    roundedRect(ctx, 168, y - 9, 52 * gap, 7, 3.5); ctx.fill();
    ctx.textAlign = 'center';
  });
}

export function drawMinimap(ctx, state, time = 0) {
  const { track, karts, player } = state;
  const x = VIEW_W - 286, y = 92, w = 250, h = 250;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 16px ${SERIF}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`✦ ${track.def.place.toUpperCase()} ✦`, x + w / 2, y + 22);
  const b = trackBounds(track);
  const scale = Math.min((w - 48) / b.w, (h - 84) / b.h);
  const ox = x + w / 2 - (b.minX + b.w / 2) * scale;
  const oy = y + h / 2 + 4 - (b.minY + b.h / 2) * scale;
  // Ribbon with dark casing, cream face, accent centreline.
  const trace = () => {
    ctx.beginPath();
    track.samples.forEach((s, i) => {
      const px = ox + s.x * scale, py = oy + s.y * scale;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
  };
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(10,5,22,0.85)';
  ctx.lineWidth = 13;
  trace(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,243,214,0.92)';
  ctx.lineWidth = 9;
  trace(); ctx.stroke();
  ctx.strokeStyle = track.def.accent;
  ctx.lineWidth = 3.4;
  ctx.setLineDash([7, 6]);
  ctx.lineDashOffset = -time * 22;
  trace(); ctx.stroke();
  ctx.setLineDash([]);
  // Start/finish flag.
  const s0 = track.samples[0];
  const fx = ox + s0.x * scale, fy = oy + s0.y * scale;
  ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 20); ctx.stroke();
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = (r + c) % 2 ? '#160d24' : '#fff3d6';
      ctx.fillRect(fx + c * 6, fy - 20 + r * 6, 6, 6);
    }
  }
  for (const k of karts) {
    const kx = ox + k.x * scale, ky = oy + k.y * scale;
    if (k.player) {
      const pulse = 10 + Math.sin(time * 6) * 3.4;
      ctx.strokeStyle = 'rgba(239,71,111,0.75)';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(kx, ky, pulse, 0, TAU); ctx.stroke();
    }
    const dot = ctx.createRadialGradient(kx - 2, ky - 2, 0.5, kx, ky, 7);
    dot.addColorStop(0, '#ffffff');
    dot.addColorStop(0.55, k.player ? PALETTE.rose : k.racer.paint);
    dot.addColorStop(1, '#241239');
    ctx.fillStyle = dot;
    ctx.beginPath(); ctx.arc(kx, ky, k.player ? 7 : 5, 0, TAU); ctx.fill();
    if (k.player) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2; ctx.stroke();
    }
  }
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `700 14px ${SERIF}`;
  ctx.fillText(`shortcut: ${track.def.shortcut}`, x + w / 2, y + h - 18);
}

export function drawForgeAndItem(ctx, state, time) {
  const { player } = state;
  const x = VIEW_W - 286, y = 358, w = 250;
  panel(ctx, x, y, w, 132);
  const tier = forgeTier(player.forge);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 17px ${SERIF}`;
  ctx.fillText('⚒ FORGE', x + 18, y + 24);
  ctx.textAlign = 'right';
  ctx.fillStyle = tier.color;
  ctx.font = `900 17px ${SERIF}`;
  ctx.fillText(tier.name, x + w - 18, y + 24);
  const bx = x + 18, by = y + 44, bw = w - 36, bh = 24;
  // Anvil groove with heat shimmer.
  ctx.fillStyle = 'rgba(10,5,22,0.75)';
  roundedRect(ctx, bx - 3, by - 3, bw + 6, bh + 6, 14); ctx.fill();
  ctx.fillStyle = 'rgba(255,243,214,0.13)';
  roundedRect(ctx, bx, by, bw, bh, 12); ctx.fill();
  const fillW = bw * clamp(player.forge, 0, 1);
  if (fillW > 4) {
    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    g.addColorStop(0, '#8d99ae'); g.addColorStop(0.4, '#ffb347');
    g.addColorStop(0.75, '#ff7a3c'); g.addColorStop(1, '#ffd97a');
    ctx.fillStyle = g;
    roundedRect(ctx, bx, by, fillW, bh, 12); ctx.fill();
    // Molten top edge + rising sparks at the fill front.
    ctx.fillStyle = 'rgba(255,248,225,0.75)';
    roundedRect(ctx, bx + 3, by + 3, Math.max(0, fillW - 6), 5, 2.5); ctx.fill();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      const sx = bx + fillW - ((time * 60 + i * 23) % Math.max(20, fillW));
      const sy = by + 4 + ((i * 37 + Math.floor(time * 9) * 13) % 16);
      ctx.fillStyle = `rgba(255,217,122,${0.5 + Math.sin(time * 12 + i) * 0.4})`;
      ctx.beginPath(); ctx.arc(sx, sy, 2.1, 0, TAU); ctx.fill();
    }
    ctx.restore();
    if (player.forge >= 0.98) {
      ctx.fillStyle = `rgba(255,248,225,${0.45 + Math.sin(time * 10) * 0.3})`;
      roundedRect(ctx, bx, by, fillW, bh, 12); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(255,243,214,0.55)'; ctx.lineWidth = 1.6;
  roundedRect(ctx, bx, by, bw, bh, 12); ctx.stroke();
  for (const t of [0.34, 0.67]) {
    ctx.beginPath();
    ctx.moveTo(bx + bw * t, by + 2); ctx.lineTo(bx + bw * t, by + bh - 2); ctx.stroke();
    ctx.fillStyle = PALETTE.goldHot;
    ctx.beginPath();
    ctx.moveTo(bx + bw * t, by - 8);
    ctx.lineTo(bx + bw * t + 5, by - 2);
    ctx.lineTo(bx + bw * t - 5, by - 2);
    ctx.closePath(); ctx.fill();
  }
  // Item slot with forged halo.
  const iy = y + 82;
  if (player.itemForged) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(x + 44, iy + 20, 4, x + 44, iy + 20, 52);
    halo.addColorStop(0, 'rgba(255,217,122,0.5)');
    halo.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(x + 44, iy + 20, 52, 0, TAU); ctx.fill();
    ctx.restore();
  }
  const slotG = ctx.createLinearGradient(x + 18, iy, x + 70, iy + 40);
  slotG.addColorStop(0, 'rgba(255,243,214,0.18)');
  slotG.addColorStop(1, 'rgba(255,243,214,0.05)');
  ctx.fillStyle = slotG;
  roundedRect(ctx, x + 18, iy, 52, 40, 10); ctx.fill();
  ctx.strokeStyle = player.itemForged ? PALETTE.goldHot : 'rgba(255,243,214,0.5)';
  ctx.lineWidth = player.itemForged ? 3.6 : 1.8;
  roundedRect(ctx, x + 18, iy, 52, 40, 10); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '27px serif';
  ctx.fillStyle = player.item ? player.item.color : PALETTE.cream;
  ctx.fillText(player.item ? player.item.icon : '·', x + 44, iy + 22);
  ctx.textAlign = 'left';
  ctx.fillStyle = player.item ? PALETTE.cream : 'rgba(255,243,214,0.55)';
  const label = player.item
    ? (player.itemForged ? `FORGED: ${player.item.forged}` : player.item.label)
    : 'no item — grab a ? box';
  // Shrink to fit the panel — long forged names must never overflow.
  let labelSize = 16;
  ctx.font = `800 ${labelSize}px ${SERIF}`;
  while (ctx.measureText(label).width > w - 96 && labelSize > 11) {
    labelSize -= 1;
    ctx.font = `800 ${labelSize}px ${SERIF}`;
  }
  ctx.fillText(label, x + 82, iy + 14);
  ctx.font = `700 13.5px ${SERIF}`;
  ctx.fillStyle = 'rgba(255,243,214,0.72)';
  ctx.fillText(player.item ? 'SPACE / click to fire' : 'drift full to forge it', x + 82, iy + 33);
}

// Clock-detailed speedometer: minute ticks, engraved numerals, tailed
// needle, jewel hub — Sensei's clock formula on the dashboard.
export function drawSpeedometer(ctx, state) {
  const { player } = state;
  const cx = VIEW_W - 161, cy = VIEW_H - 128, r = 86;
  panel(ctx, cx - r - 14, cy - r - 14, (r + 14) * 2, (r + 14) * 2);
  const kmh = Math.round(Math.abs(player.speed) * 0.32);
  const frac = clamp(kmh / 240, 0, 1);
  // Brass bezel + ivory clock face.
  const bezel = ctx.createRadialGradient(cx - 24, cy - 30, 8, cx, cy, r + 4);
  bezel.addColorStop(0, '#fff3d6');
  bezel.addColorStop(0.55, PALETTE.gold);
  bezel.addColorStop(1, '#7a5410');
  ctx.fillStyle = bezel;
  ctx.beginPath(); ctx.arc(cx, cy, r - 2, 0, TAU); ctx.fill();
  const face = ctx.createRadialGradient(cx - 18, cy - 22, 6, cx, cy, r - 12);
  face.addColorStop(0, '#3a2456');
  face.addColorStop(0.7, '#241239');
  face.addColorStop(1, '#160d24');
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(cx, cy, r - 12, 0, TAU); ctx.fill();
  // Minute ticks around the full dial.
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU;
    const major = i % 5 === 0;
    ctx.strokeStyle = major ? 'rgba(255,217,122,0.9)' : 'rgba(255,243,214,0.35)';
    ctx.lineWidth = major ? 2.6 : 1.2;
    const r1 = r - (major ? 24 : 19), r2 = r - 14;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    ctx.stroke();
  }
  // Speed arc + numerals.
  ctx.lineWidth = 13;
  ctx.strokeStyle = 'rgba(255,243,214,0.14)';
  ctx.beginPath(); ctx.arc(cx, cy, r - 30, Math.PI * 0.78, Math.PI * 2.22); ctx.stroke();
  const g = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
  g.addColorStop(0, PALETTE.teal); g.addColorStop(0.6, PALETTE.gold); g.addColorStop(1, PALETTE.rose);
  ctx.strokeStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, r - 30, Math.PI * 0.78, Math.PI * (0.78 + 1.44 * frac)); ctx.stroke();
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI * (0.78 + 1.44 * (i / 6));
    ctx.fillStyle = i >= 5 ? PALETTE.rose : PALETTE.cream;
    ctx.font = `800 13px ${SERIF}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(i * 40), cx + Math.cos(a) * (r - 46), cy + Math.sin(a) * (r - 46));
  }
  // Tailed needle + jewel hub.
  const na = Math.PI * (0.78 + 1.44 * frac);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(na) * 20, cy - Math.sin(na) * 20);
  ctx.lineTo(cx + Math.cos(na) * (r - 40), cy + Math.sin(na) * (r - 40));
  ctx.stroke();
  ctx.lineCap = 'butt';
  const hub = ctx.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, 11);
  hub.addColorStop(0, '#fff8e1'); hub.addColorStop(0.55, PALETTE.rose); hub.addColorStop(1, '#7a1e3f');
  ctx.fillStyle = hub;
  ctx.beginPath(); ctx.arc(cx, cy, 10, 0, TAU); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2.2; ctx.stroke();
  // Digital readout on a brass plaque.
  ctx.fillStyle = 'rgba(10,5,22,0.72)';
  roundedRect(ctx, cx - 46, cy + 22, 92, 50, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(246,196,83,0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `900 36px ${SERIF}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(kmh), cx, cy + 42);
  ctx.font = `800 13px ${SERIF}`;
  ctx.fillStyle = player.boost > 0 ? PALETTE.ember : PALETTE.goldHot;
  ctx.fillText(player.boost > 0 ? '♨ BOOST!' : 'km/h', cx, cy + 64);
}

export function drawLogStrip(ctx, state) {
  const x = 36, y = VIEW_H - 126, w = 760, h = 90;
  panel(ctx, x, y, w, h, 'rgba(22,13,36,0.78)');
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 15px ${SERIF}`;
  ctx.fillText('✦ RACE LOG', x + 16, y + 18);
  ctx.strokeStyle = 'rgba(246,196,83,0.4)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x + 118, y + 18); ctx.lineTo(x + w - 18, y + 18); ctx.stroke();
  state.log.slice(-3).forEach((entry, i, arr) => {
    ctx.globalAlpha = 0.45 + 0.55 * ((i + 1) / arr.length);
    ctx.font = `700 16.5px ${SERIF}`;
    ctx.fillStyle = entry.color;
    ctx.fillText(`▸ ${entry.text}`, x + 16, y + 42 + i * 19);
  });
  ctx.globalAlpha = 1;
  if (!state.log.length) {
    ctx.font = `700 16px ${SERIF}`;
    ctx.fillStyle = 'rgba(255,243,214,0.62)';
    ctx.fillText('▸ Lights out soon — drift the first corner to light the forge.', x + 16, y + 46);
  }
}

export function drawLapBanner(ctx, state, time) {
  if (!state.banner || time > state.bannerUntil) return;
  const scale = 1 + clamp(state.bannerUntil - time - 1.6, 0, 0.6) * 0.4;
  ctx.save();
  ctx.translate(VIEW_W / 2, 196);
  ctx.scale(scale, scale);
  // Ribbon tails behind the banner text.
  ctx.fillStyle = 'rgba(138,30,63,0.92)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 240, -26);
    ctx.lineTo(side * 330, -14);
    ctx.lineTo(side * 312, 0);
    ctx.lineTo(side * 330, 14);
    ctx.lineTo(side * 240, 26);
    ctx.closePath(); ctx.fill();
  }
  const ribbon = ctx.createLinearGradient(-260, 0, 260, 0);
  ribbon.addColorStop(0, '#8a1e3f');
  ribbon.addColorStop(0.5, PALETTE.rose);
  ribbon.addColorStop(1, '#8a1e3f');
  ctx.fillStyle = ribbon;
  roundedRect(ctx, -262, -38, 524, 76, 18); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = `900 52px ${SERIF}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 9;
  ctx.strokeStyle = 'rgba(22,13,36,0.9)';
  ctx.strokeText(state.banner, 0, 2);
  ctx.fillStyle = PALETTE.goldHot;
  ctx.fillText(state.banner, 0, 2);
  ctx.restore();
}

export function drawCountdown(ctx, state) {
  const n = Math.ceil(state.countdown);
  ctx.fillStyle = 'rgba(10,5,22,0.36)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const text = state.countdown > 0.25 ? String(n) : 'GO!';
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2 - 40, 10, VIEW_W / 2, VIEW_H / 2 - 40, 230);
  halo.addColorStop(0, text === 'GO!' ? 'rgba(46,196,182,0.4)' : 'rgba(255,196,86,0.4)');
  halo.addColorStop(1, 'rgba(255,196,86,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(VIEW_W / 2, VIEW_H / 2 - 40, 230, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.font = `900 160px ${SERIF}`;
  ctx.lineWidth = 19;
  ctx.strokeStyle = 'rgba(22,13,36,0.95)';
  ctx.strokeText(text, VIEW_W / 2, VIEW_H / 2 - 40);
  const grad = ctx.createLinearGradient(0, VIEW_H / 2 - 130, 0, VIEW_H / 2 + 50);
  if (text === 'GO!') { grad.addColorStop(0, '#caf0f8'); grad.addColorStop(1, PALETTE.teal); }
  else { grad.addColorStop(0, '#fff8e1'); grad.addColorStop(0.6, PALETTE.goldHot); grad.addColorStop(1, PALETTE.ember); }
  ctx.fillStyle = grad;
  ctx.fillText(text, VIEW_W / 2, VIEW_H / 2 - 40);
  // Gantry light housing.
  panel(ctx, VIEW_W / 2 - 150, VIEW_H / 2 + 44, 300, 86);
  for (let i = 0; i < 3; i++) {
    const lit = state.countdown <= 3 - i;
    const lx = VIEW_W / 2 + (i - 1) * 82, ly = VIEW_H / 2 + 87;
    if (lit) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 52);
      lg.addColorStop(0, state.countdown <= 0.25 ? 'rgba(46,196,182,0.55)' : 'rgba(239,71,111,0.55)');
      lg.addColorStop(1, 'rgba(239,71,111,0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(lx, ly, 52, 0, TAU); ctx.fill();
      ctx.restore();
    }
    const bulb = ctx.createRadialGradient(lx - 8, ly - 9, 3, lx, ly, 28);
    if (lit) {
      bulb.addColorStop(0, '#ffffff');
      bulb.addColorStop(0.45, state.countdown <= 0.25 ? '#2ec4b6' : '#ef476f');
      bulb.addColorStop(1, '#4a0e24');
    } else {
      bulb.addColorStop(0, 'rgba(255,243,214,0.35)');
      bulb.addColorStop(1, 'rgba(22,13,36,0.9)');
    }
    ctx.fillStyle = bulb;
    ctx.beginPath(); ctx.arc(lx, ly, 27, 0, TAU); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3.2; ctx.stroke();
  }
}

function miniKart(ctx, x, y, paint, glow, scale, time, phase) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 6 + phase) * 2.4);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(3, 13, 30, 10, 0, 0, TAU); ctx.fill();
  for (const [wx, wy] of [[16, -16], [16, 16], [-16, -17], [-16, 17]]) {
    ctx.fillStyle = '#120e1a';
    roundedRect(ctx, wx - 9, wy - 6, 18, 12, 5); ctx.fill();
  }
  const body = ctx.createLinearGradient(-26, -16, 28, 16);
  body.addColorStop(0, paint); body.addColorStop(0.8, '#ffffff'); body.addColorStop(1, paint);
  ctx.fillStyle = body;
  roundedRect(ctx, -27, -17, 56, 34, 13); ctx.fill();
  ctx.strokeStyle = 'rgba(10,6,20,0.65)'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(-3, -17, 4.6, 34);
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.ellipse(29, 0, 6, 8, 0, 0, TAU); ctx.fill();
  const helm = ctx.createRadialGradient(-4, -5, 2, -2, 0, 13);
  helm.addColorStop(0, '#ffffff'); helm.addColorStop(0.5, paint); helm.addColorStop(1, '#241239');
  ctx.fillStyle = helm;
  ctx.beginPath(); ctx.arc(-2, 0, 12, 0, TAU); ctx.fill();
  ctx.fillStyle = '#160d24';
  roundedRect(ctx, 3, -8, 8, 16, 4); ctx.fill();
  ctx.restore();
}

export function drawTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(12,6,26,0.46)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // Catenary string lights with hanging lanterns across the top.
  const colors = ['#ffb347', '#ef476f', '#2ec4b6', '#ffd97a', '#e0aaff'];
  for (let strand = 0; strand < 2; strand++) {
    const yBase = 30 + strand * 34;
    ctx.strokeStyle = 'rgba(255,243,214,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, yBase);
    ctx.quadraticCurveTo(VIEW_W / 2, yBase + 74, VIEW_W - 40, yBase);
    ctx.stroke();
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const lx = (1 - t) * (1 - t) * 40 + 2 * (1 - t) * t * (VIEW_W / 2) + t * t * (VIEW_W - 40);
      const ly = (1 - t) * (1 - t) * yBase + 2 * (1 - t) * t * (yBase + 74) + t * t * yBase;
      const sway = Math.sin(time * 1.7 + i * 1.3 + strand * 2) * 5;
      ctx.strokeStyle = 'rgba(255,243,214,0.5)';
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + sway, ly + 16); ctx.stroke();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const halo = ctx.createRadialGradient(lx + sway, ly + 32, 2, lx + sway, ly + 32, 40);
      halo.addColorStop(0, 'rgba(255,196,86,0.4)');
      halo.addColorStop(1, 'rgba(255,196,86,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(lx + sway, ly + 32, 40, 0, TAU); ctx.fill();
      ctx.restore();
      const g = ctx.createRadialGradient(lx + sway - 5, ly + 26, 3, lx + sway, ly + 32, 26);
      g.addColorStop(0, '#fff8e1');
      g.addColorStop(0.55, colors[(i + strand * 2) % colors.length]);
      g.addColorStop(1, '#8a3b12');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(lx + sway, ly + 32, 17, 21, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(90,40,10,0.55)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(lx + sway, ly + 32, 8, 21, 0, 0, TAU); ctx.stroke();
    }
  }
  ctx.font = `900 96px ${SERIF}`;
  ctx.lineWidth = 17;
  ctx.strokeStyle = 'rgba(22,13,36,0.96)';
  ctx.strokeText('LANTERN GP', VIEW_W / 2, 202);
  const titleGrad = ctx.createLinearGradient(320, 150, 960, 250);
  titleGrad.addColorStop(0, '#ffd97a');
  titleGrad.addColorStop(0.45, '#ffb347');
  titleGrad.addColorStop(0.75, '#ff7a3c');
  titleGrad.addColorStop(1, '#ef476f');
  ctx.fillStyle = titleGrad;
  ctx.shadowColor = 'rgba(255,140,60,0.65)';
  ctx.shadowBlur = 26;
  ctx.fillText('LANTERN GP', VIEW_W / 2, 202);
  ctx.shadowBlur = 0;
  ctx.font = `900 45px ${SERIF}`;
  ctx.lineWidth = 9;
  ctx.strokeText('⚒ D R I F T - F O R G E D ⚒', VIEW_W / 2, 268);
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('⚒ D R I F T - F O R G E D ⚒', VIEW_W / 2, 268);
  ctx.font = `800 23px ${SERIF}`;
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText('6 TRACKS · 12 RACERS · 9 POWER-UPS · 3 LAPS', VIEW_W / 2, 312);

  panel(ctx, VIEW_W / 2 - 430, 340, 860, 188);
  ctx.font = `700 21px ${SERIF}`;
  ctx.fillStyle = PALETTE.cream;
  const lines = [
    'Drift corners to fill the FORGE-METER — release for boost.',
    'Hit a full meter and your held item is hammered FORGED: twin rockets,',
    'storm bolts, golden shields. 12 karts, items for comebacks, shortcuts',
    'on every circuit. Cross the finish first under the lanterns.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 374 + i * 30));
  ctx.font = `900 24px ${SERIF}`;
  ctx.fillStyle = PALETTE.goldHot;
  ctx.fillText('WASD / ←↑↓→ drive · SHIFT drift · SPACE fire item · 1–6 pick track', VIEW_W / 2, 502);

  // Starting-grid parade of mini karts under the sign.
  const paints = ['#ef476f', '#2ec4b6', '#f6c453', '#7c5cff', '#ff7a3c', '#38b000', '#ff5d8f', '#118ab2'];
  paints.forEach((paint, i) => {
    miniKart(ctx, 196 + i * 128, 566, paint, colors[i % colors.length], 1.05, time, i * 1.4);
  });
  const pulse = 0.74 + Math.sin(time * 4) * 0.26;
  ctx.font = `900 35px ${SERIF}`;
  ctx.fillStyle = `rgba(255,217,122,${pulse})`;
  ctx.fillText('▶  PRESS ENTER OR CLICK TO RACE  ◀', VIEW_W / 2, 632);
  ctx.font = `700 18px ${SERIF}`;
  ctx.fillStyle = 'rgba(255,243,214,0.88)';
  ctx.fillText(`Track ${state.trackIndex + 1}/6 — ${state.track.def.name} · ${state.track.def.blurb}`, VIEW_W / 2, 674);
}

function drawTrophy(ctx, x, y, scale, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(0, -30, 4, 0, -30, 95);
  halo.addColorStop(0, 'rgba(255,217,122,0.5)');
  halo.addColorStop(1, 'rgba(255,217,122,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(0, -30, 95, 0, TAU); ctx.fill();
  ctx.restore();
  const gold = ctx.createLinearGradient(-44, -70, 44, 30);
  gold.addColorStop(0, '#fff3d6');
  gold.addColorStop(0.4, PALETTE.gold);
  gold.addColorStop(0.75, '#c98f2e');
  gold.addColorStop(1, '#7a5410');
  // Handles.
  ctx.strokeStyle = gold;
  ctx.lineWidth = 9;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * 46, -44, 22, side < 0 ? Math.PI * 0.5 : Math.PI * 1.5, side < 0 ? Math.PI * 1.5 : Math.PI * 0.5, side > 0);
    ctx.stroke();
  }
  // Cup bowl with lantern emblem.
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(-44, -72);
  ctx.lineTo(44, -72);
  ctx.quadraticCurveTo(42, -6, 12, 4);
  ctx.lineTo(-12, 4);
  ctx.quadraticCurveTo(-42, -6, -44, -72);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a5410'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = '#ef476f';
  ctx.beginPath(); ctx.ellipse(0, -40, 14, 17, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(90,10,30,0.6)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.ellipse(0, -40, 7, 17, 0, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#fff8e1';
  ctx.beginPath(); ctx.ellipse(-4, -47, 4.5, 7, -0.4, 0, TAU); ctx.fill();
  // Stem + wooden base with plaque.
  ctx.fillStyle = gold;
  ctx.fillRect(-8, 4, 16, 20);
  const base = ctx.createLinearGradient(0, 24, 0, 48);
  base.addColorStop(0, '#6b4423'); base.addColorStop(1, '#3a2418');
  ctx.fillStyle = base;
  roundedRect(ctx, -40, 24, 80, 24, 6); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = PALETTE.goldHot;
  ctx.font = `900 15px ${SERIF}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★ GP ★', 0, 37);
  // Sparkles.
  for (let i = 0; i < 6; i++) {
    const a = time * 1.6 + i * TAU / 6;
    const sx = Math.cos(a) * 62, sy = -40 + Math.sin(a) * 44;
    ctx.strokeStyle = `rgba(255,248,225,${0.5 + Math.sin(time * 5 + i) * 0.4})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx - 7, sy); ctx.lineTo(sx + 7, sy);
    ctx.moveTo(sx, sy - 7); ctx.lineTo(sx, sy + 7);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawResults(ctx, state, time = 0) {
  const { order, player } = state;
  ctx.fillStyle = 'rgba(12,6,26,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Confetti rain.
  const rng = makeRng(60606);
  const confetti = ['#ef476f', '#f6c453', '#2ec4b6', '#7bd3f7', '#e0aaff', '#ffd97a'];
  for (let i = 0; i < 90; i++) {
    const seedX = rng() * VIEW_W, seedY = rng() * VIEW_H, sp = 36 + rng() * 70;
    const cx = (seedX + Math.sin(time * 2 + i) * 18 + VIEW_W) % VIEW_W;
    const cy = (seedY + time * sp) % VIEW_H;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * (2 + (i % 5)) + i);
    ctx.fillStyle = confetti[i % confetti.length];
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-5, -2.6, 10, 5.2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 62px ${SERIF}`;
  ctx.lineWidth = 13;
  ctx.strokeStyle = 'rgba(22,13,36,0.96)';
  const headline = player.place === 1 ? '★ CHAMPION OF THE LANTERNS!' : `FINISHED ${player.place}${['st', 'nd', 'rd'][player.place - 1] || 'th'} OF 12`;
  ctx.strokeText(headline, VIEW_W / 2, 92);
  const headGrad = ctx.createLinearGradient(300, 60, 980, 124);
  headGrad.addColorStop(0, '#fff8e1');
  headGrad.addColorStop(0.55, PALETTE.goldHot);
  headGrad.addColorStop(1, PALETTE.ember);
  ctx.fillStyle = headGrad;
  ctx.fillText(headline, VIEW_W / 2, 92);

  drawTrophy(ctx, VIEW_W / 2, 196, 0.92, time);

  const podium = [
    { kart: order[1], x: VIEW_W / 2 - 262, h: 118, medal: '☆', ribbon: '#8d99ae' },
    { kart: order[0], x: VIEW_W / 2, h: 164, medal: '★', ribbon: PALETTE.gold },
    { kart: order[2], x: VIEW_W / 2 + 262, h: 88, medal: '☆', ribbon: '#c98f4e' },
  ];
  for (const p of podium) {
    if (!p.kart) continue;
    const baseY = 462;
    const bob = Math.abs(Math.sin(time * 4 + p.kart.place * 1.6)) * 6;
    miniKart(ctx, p.x, baseY - p.h - 34 - bob, p.kart.racer.paint, p.kart.racer.glow, 1.25, time, p.kart.place * 2);
    // Medal on ribbon.
    ctx.strokeStyle = p.ribbon; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(p.x - 12, baseY - p.h - 96 - bob);
    ctx.lineTo(p.x, baseY - p.h - 72 - bob);
    ctx.lineTo(p.x + 12, baseY - p.h - 96 - bob);
    ctx.stroke();
    const medal = ctx.createRadialGradient(p.x - 4, baseY - p.h - 66 - bob, 2, p.x, baseY - p.h - 62 - bob, 17);
    medal.addColorStop(0, '#fff8e1'); medal.addColorStop(0.6, p.ribbon); medal.addColorStop(1, '#5c3a10');
    ctx.fillStyle = medal;
    ctx.beginPath(); ctx.arc(p.x, baseY - p.h - 62 - bob, 16, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#7a5410'; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '17px serif';
    ctx.fillStyle = '#5c3a10';
    ctx.fillText(p.medal, p.x, baseY - p.h - 61 - bob);
    ctx.font = `900 23px ${SERIF}`;
    ctx.fillStyle = '#fff';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(22,13,36,0.9)';
    ctx.strokeText(p.kart.name, p.x, baseY - p.h - 112 - bob);
    ctx.fillText(p.kart.name, p.x, baseY - p.h - 112 - bob);
    // Wooden podium block with grain + carved number.
    const grad = ctx.createLinearGradient(p.x - 95, baseY - p.h, p.x + 95, baseY);
    grad.addColorStop(0, '#8a5a2b'); grad.addColorStop(0.5, '#c98f4e'); grad.addColorStop(1, '#7a4a21');
    ctx.fillStyle = grad;
    roundedRect(ctx, p.x - 95, baseY - p.h, 190, p.h, 10); ctx.fill();
    ctx.save();
    roundedRect(ctx, p.x - 95, baseY - p.h, 190, p.h, 10); ctx.clip();
    ctx.strokeStyle = 'rgba(58,36,24,0.5)'; ctx.lineWidth = 2.4;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(p.x - 95 + i * 38, baseY - p.h);
      ctx.lineTo(p.x - 95 + i * 38, baseY);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,243,214,0.16)';
    for (let i = 0; i < 6; i++) {
      const gy = baseY - p.h + 12 + i * (p.h - 20) / 6;
      ctx.beginPath();
      ctx.moveTo(p.x - 88, gy);
      ctx.bezierCurveTo(p.x - 30, gy + 4, p.x + 30, gy - 4, p.x + 88, gy);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2.8;
    roundedRect(ctx, p.x - 95, baseY - p.h, 190, p.h, 10); ctx.stroke();
    ctx.fillStyle = 'rgba(58,36,24,0.85)';
    ctx.font = `900 56px ${SERIF}`;
    ctx.fillText(String(p.kart.place), p.x, baseY - p.h / 2 + 3);
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(String(p.kart.place), p.x, baseY - p.h / 2);
  }

  panel(ctx, 120, 482, 620, 192);
  ctx.textAlign = 'left';
  ctx.font = `900 18px ${SERIF}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('✦ FINAL CLASSIFICATION', 146, 508);
  order.forEach((k, i) => {
    const col = i < 6 ? 0 : 1;
    const row = i % 6;
    const x = 146 + col * 300, y = 538 + row * 23;
    if (k.player) {
      ctx.fillStyle = 'rgba(239,71,111,0.3)';
      roundedRect(ctx, x - 8, y - 14, 282, 21, 9); ctx.fill();
    }
    const dot = ctx.createRadialGradient(x + 5, y - 8, 1, x + 8, y - 5, 8);
    dot.addColorStop(0, '#ffffff'); dot.addColorStop(0.55, k.racer.paint); dot.addColorStop(1, '#241239');
    ctx.fillStyle = dot;
    ctx.beginPath(); ctx.arc(x + 8, y - 5, 7.5, 0, TAU); ctx.fill();
    ctx.font = `${k.player ? '900' : '700'} 17px ${SERIF}`;
    ctx.fillStyle = k.player ? '#fff' : PALETTE.cream;
    ctx.fillText(`${i + 1}. ${k.name}  ${k.finished ? fmtTime(k.finishTime) : ''}`, x + 24, y);
  });
  panel(ctx, 772, 482, 388, 192);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 18px ${SERIF}`;
  ctx.fillText('✦ YOUR RACE CARD', 798, 508);
  ctx.font = `700 19px ${SERIF}`;
  ctx.fillStyle = PALETTE.cream;
  const card = [
    `◷ Best lap: ${fmtTime(player.bestLap)}`,
    `⚒ Longest drift: ${player.longestDrift.toFixed(1)}s`,
    `◆ Coins gathered: ${player.coins}`,
    `✦ Track: ${state.track.def.name}`,
  ];
  card.forEach((line, i) => ctx.fillText(line, 798, 544 + i * 30));
  ctx.textAlign = 'center';
  ctx.font = `900 24px ${SERIF}`;
  ctx.fillStyle = PALETTE.goldHot;
  ctx.fillText('ENTER — next track · R — rematch', VIEW_W / 2, VIEW_H - 30);
}

export function drawHud(ctx, state, time) {
  drawTopBar(ctx, state);
  drawPositionCounter(ctx, state);
  drawMinimap(ctx, state, time);
  drawForgeAndItem(ctx, state, time);
  drawSpeedometer(ctx, state);
  drawLogStrip(ctx, state);
  drawLapBanner(ctx, state, time);
  ornateFrame(ctx, time);
}
