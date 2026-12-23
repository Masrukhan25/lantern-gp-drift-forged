// HUD + screens: ornate gold frame, big position counter, pinned minimap,
// forge-meter, item slot, labelled log strip, checklist chips, title and
// podium results. Dense by design — every panel earns its pixels.
import { VIEW_W, VIEW_H, LAPS, PALETTE, TAU, clamp, fmtTime, forgeTier } from './config.js';
import { roundedRect } from './render.js';
import { trackBounds } from './tracks.js';

const SERIF = 'Georgia, "Times New Roman", serif';

export function panel(ctx, x, y, w, h, fill = 'rgba(22,13,36,0.82)') {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundedRect(ctx, x + 4, y + 6, w, h, 16); ctx.fill();
  ctx.fillStyle = fill;
  roundedRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2.6;
  roundedRect(ctx, x, y, w, h, 16); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,122,0.35)';
  ctx.lineWidth = 1.2;
  roundedRect(ctx, x + 5, y + 5, w - 10, h - 10, 12); ctx.stroke();
}

export function ornateFrame(ctx) {
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, VIEW_W - 20, VIEW_H - 20);
  ctx.strokeStyle = 'rgba(255,217,122,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, VIEW_W - 44, VIEW_H - 44);
  for (const [cx, cy] of [[10, 10], [VIEW_W - 10, 10], [10, VIEW_H - 10], [VIEW_W - 10, VIEW_H - 10]]) {
    ctx.fillStyle = PALETTE.ember;
    ctx.beginPath(); ctx.arc(cx, cy, 13, 0, TAU); ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    ctx.beginPath(); ctx.arc(cx, cy, 6, 0, TAU); ctx.fill();
  }
}

function chip(ctx, x, y, text, color = PALETTE.gold) {
  ctx.font = `800 17px ${SERIF}`;
  const w = ctx.measureText(text).width + 30;
  ctx.fillStyle = 'rgba(22,13,36,0.85)';
  roundedRect(ctx, x, y, w, 34, 17); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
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
  // Checklist chips, numbered — the GP contract at a glance.
  const checks = [
    `1 DRIFT = FORGE`, `2 RELEASE = BOOST`, `3 FULL METER FORGES ITEM`, `4 FINISH 1ST`,
  ];
  let cx = VIEW_W - 36;
  ctx.font = `800 15px ${SERIF}`;
  for (let i = checks.length - 1; i >= 0; i--) {
    const w = ctx.measureText(checks[i]).width + 26;
    cx -= w;
    chip(ctx, cx, 34, checks[i], i === 2 ? PALETTE.ember : 'rgba(255,217,122,0.65)');
    cx -= 8;
  }
}

export function drawPositionCounter(ctx, state) {
  const { player, order } = state;
  panel(ctx, 36, 92, 196, 168);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.goldHot;
  ctx.font = `900 96px ${SERIF}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.place), 118, 158);
  ctx.font = `900 30px ${SERIF}`;
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('/12', 188, 186);
  ctx.font = `800 16px ${SERIF}`;
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText(player.place === 1 ? '★ LEADING ★' : `CHASE ${order[player.place - 2]?.name ?? ''}`, 134, 228);
  // Mini standings under the counter.
  panel(ctx, 36, 272, 196, 216, 'rgba(22,13,36,0.72)');
  ctx.font = `900 16px ${SERIF}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('— STANDINGS —', 134, 294);
  order.slice(0, 8).forEach((k, i) => {
    const y = 322 + i * 21;
    ctx.fillStyle = k.player ? PALETTE.rose : k.racer.paint;
    ctx.beginPath(); ctx.arc(58, y - 5, 7, 0, TAU); ctx.fill();
    ctx.font = `${k.player ? '900' : '700'} 16px ${SERIF}`;
    ctx.fillStyle = k.player ? '#fff' : PALETTE.cream;
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}. ${k.name}`, 74, y);
    ctx.textAlign = 'center';
  });
}

export function drawMinimap(ctx, state) {
  const { track, karts, player } = state;
  const x = VIEW_W - 286, y = 92, w = 250, h = 250;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 16px ${SERIF}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(` ${track.def.place.toUpperCase()}`, x + w / 2, y + 22);
  const b = trackBounds(track);
  const scale = Math.min((w - 44) / b.w, (h - 66) / b.h);
  const ox = x + w / 2 - (b.minX + b.w / 2) * scale;
  const oy = y + h / 2 + 14 - (b.minY + b.h / 2) * scale;
  ctx.strokeStyle = 'rgba(255,243,214,0.9)';
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  track.samples.forEach((s, i) => {
    const px = ox + s.x * scale, py = oy + s.y * scale;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = track.def.accent;
  ctx.lineWidth = 3.4;
  ctx.stroke();
  for (const k of karts) {
    ctx.fillStyle = k.player ? '#fff' : k.racer.paint;
    ctx.beginPath();
    ctx.arc(ox + k.x * scale, oy + k.y * scale, k.player ? 7 : 5, 0, TAU);
    ctx.fill();
    if (k.player) {
      ctx.strokeStyle = PALETTE.rose; ctx.lineWidth = 3; ctx.stroke();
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
  // Meter bar with tier ticks and flame fill.
  const bx = x + 18, by = y + 44, bw = w - 36, bh = 24;
  ctx.fillStyle = 'rgba(255,243,214,0.14)';
  roundedRect(ctx, bx, by, bw, bh, 12); ctx.fill();
  const fillW = bw * clamp(player.forge, 0, 1);
  if (fillW > 4) {
    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    g.addColorStop(0, '#8d99ae'); g.addColorStop(0.4, '#ffb347');
    g.addColorStop(0.75, '#ff7a3c'); g.addColorStop(1, '#ffd97a');
    ctx.fillStyle = g;
    roundedRect(ctx, bx, by, fillW, bh, 12); ctx.fill();
    if (player.forge >= 0.98) {
      ctx.fillStyle = `rgba(255,248,225,${0.5 + Math.sin(time * 10) * 0.3})`;
      roundedRect(ctx, bx, by, fillW, bh, 12); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(255,243,214,0.55)'; ctx.lineWidth = 1.6;
  roundedRect(ctx, bx, by, bw, bh, 12); ctx.stroke();
  for (const t of [0.34, 0.67]) {
    ctx.beginPath();
    ctx.moveTo(bx + bw * t, by + 2); ctx.lineTo(bx + bw * t, by + bh - 2); ctx.stroke();
  }
  // Item slot.
  const iy = y + 82;
  ctx.fillStyle = 'rgba(255,243,214,0.10)';
  roundedRect(ctx, x + 18, iy, 52, 40, 10); ctx.fill();
  ctx.strokeStyle = player.itemForged ? PALETTE.goldHot : 'rgba(255,243,214,0.5)';
  ctx.lineWidth = player.itemForged ? 3.4 : 1.8;
  roundedRect(ctx, x + 18, iy, 52, 40, 10); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '26px serif';
  ctx.fillText(player.item ? player.item.icon : '·', x + 44, iy + 22);
  ctx.textAlign = 'left';
  ctx.font = `800 16px ${SERIF}`;
  ctx.fillStyle = player.item ? PALETTE.cream : 'rgba(255,243,214,0.55)';
  const label = player.item
    ? (player.itemForged ? `FORGED: ${player.item.forged}` : player.item.label)
    : 'no item — grab a ? box';
  ctx.fillText(label, x + 82, iy + 14);
  ctx.font = `700 13.5px ${SERIF}`;
  ctx.fillStyle = 'rgba(255,243,214,0.7)';
  ctx.fillText(player.item ? 'SPACE / click to fire' : 'drift full to forge it', x + 82, iy + 33);
}

export function drawSpeedometer(ctx, state) {
  const { player } = state;
  const cx = VIEW_W - 161, cy = VIEW_H - 128, r = 86;
  panel(ctx, cx - r - 14, cy - r - 14, (r + 14) * 2, (r + 14) * 2);
  const kmh = Math.round(Math.abs(player.speed) * 0.32);
  const frac = clamp(kmh / 240, 0, 1);
  ctx.lineWidth = 15;
  ctx.strokeStyle = 'rgba(255,243,214,0.16)';
  ctx.beginPath(); ctx.arc(cx, cy, r - 12, Math.PI * 0.78, Math.PI * 2.22); ctx.stroke();
  const g = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
  g.addColorStop(0, PALETTE.teal); g.addColorStop(0.6, PALETTE.gold); g.addColorStop(1, PALETTE.rose);
  ctx.strokeStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, r - 12, Math.PI * 0.78, Math.PI * (0.78 + 1.44 * frac)); ctx.stroke();
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI * (0.78 + 1.44 * (i / 6));
    ctx.fillStyle = PALETTE.cream;
    ctx.font = `800 14px ${SERIF}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(i * 40), cx + Math.cos(a) * (r - 34), cy + Math.sin(a) * (r - 34));
  }
  const na = Math.PI * (0.78 + 1.44 * frac);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * (r - 26), cy + Math.sin(na) * (r - 26));
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(cx, cy, 9, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `900 40px ${SERIF}`;
  ctx.fillText(String(kmh), cx, cy + 40);
  ctx.font = `800 14px ${SERIF}`;
  ctx.fillStyle = PALETTE.goldHot;
  ctx.fillText(player.boost > 0 ? '♨ BOOST!' : 'km/h', cx, cy + 66);
}

export function drawLogStrip(ctx, state) {
  const x = 36, y = VIEW_H - 126, w = 760, h = 90;
  panel(ctx, x, y, w, h, 'rgba(22,13,36,0.74)');
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 15px ${SERIF}`;
  ctx.fillText(' RACE LOG', x + 16, y + 18);
  state.log.slice(-3).forEach((entry, i) => {
    ctx.font = `700 16.5px ${SERIF}`;
    ctx.fillStyle = entry.color;
    ctx.fillText(`▸ ${entry.text}`, x + 16, y + 42 + i * 19 - (state.log.length > 3 ? 0 : 0));
  });
  if (!state.log.length) {
    ctx.font = `700 16px ${SERIF}`;
    ctx.fillStyle = 'rgba(255,243,214,0.6)';
    ctx.fillText('▸ Lights out soon — drift the first corner to light the forge.', x + 16, y + 46);
  }
}

export function drawLapBanner(ctx, state, time) {
  if (!state.banner || time > state.bannerUntil) return;
  const scale = 1 + clamp(state.bannerUntil - time - 1.6, 0, 0.6) * 0.4;
  ctx.save();
  ctx.translate(VIEW_W / 2, 196);
  ctx.scale(scale, scale);
  ctx.font = `900 64px ${SERIF}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(22,13,36,0.92)';
  ctx.strokeText(state.banner, 0, 0);
  ctx.fillStyle = PALETTE.goldHot;
  ctx.fillText(state.banner, 0, 0);
  ctx.restore();
}

export function drawCountdown(ctx, state) {
  const n = Math.ceil(state.countdown);
  ctx.fillStyle = 'rgba(10,5,22,0.34)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 150px ${SERIF}`;
  ctx.lineWidth = 18;
  ctx.strokeStyle = 'rgba(22,13,36,0.95)';
  const text = state.countdown > 0.25 ? String(n) : 'GO!';
  ctx.strokeText(text, VIEW_W / 2, VIEW_H / 2 - 40);
  ctx.fillStyle = text === 'GO!' ? PALETTE.teal : PALETTE.goldHot;
  ctx.fillText(text, VIEW_W / 2, VIEW_H / 2 - 40);
  // Start lights.
  for (let i = 0; i < 3; i++) {
    const lit = state.countdown <= 3 - i;
    ctx.fillStyle = lit ? (state.countdown <= 0.25 ? '#2ec4b6' : '#ef476f') : 'rgba(255,243,214,0.22)';
    ctx.beginPath(); ctx.arc(VIEW_W / 2 + (i - 1) * 74, VIEW_H / 2 + 84, 27, 0, TAU); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3; ctx.stroke();
  }
}

export function drawTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(12,6,26,0.44)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // Hanging lantern row.
  for (let i = 0; i < 9; i++) {
    const x = 120 + i * 130;
    const sway = Math.sin(time * 1.6 + i) * 7;
    const colors = ['#ffb347', '#ef476f', '#2ec4b6', '#ffd97a'];
    ctx.strokeStyle = 'rgba(255,243,214,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 26); ctx.lineTo(x + sway, 74); ctx.stroke();
    const g = ctx.createRadialGradient(x + sway - 5, 92, 3, x + sway, 98, 30);
    g.addColorStop(0, '#fff8e1'); g.addColorStop(0.55, colors[i % 4]); g.addColorStop(1, '#8a3b12');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x + sway, 98, 24, 29, 0, 0, TAU); ctx.fill();
  }
  ctx.font = `900 92px ${SERIF}`;
  ctx.lineWidth = 16;
  ctx.strokeStyle = 'rgba(22,13,36,0.95)';
  ctx.strokeText('LANTERN GP', VIEW_W / 2, 196);
  const titleGrad = ctx.createLinearGradient(340, 150, 940, 240);
  titleGrad.addColorStop(0, '#ffd97a'); titleGrad.addColorStop(0.55, '#ffb347'); titleGrad.addColorStop(1, '#ef476f');
  ctx.fillStyle = titleGrad;
  ctx.fillText('LANTERN GP', VIEW_W / 2, 196);
  ctx.font = `900 44px ${SERIF}`;
  ctx.lineWidth = 9;
  ctx.strokeText('⚒ D R I F T - F O R G E D ⚒', VIEW_W / 2, 262);
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('⚒ D R I F T - F O R G E D ⚒', VIEW_W / 2, 262);
  ctx.font = `800 23px ${SERIF}`;
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText('6 TRACKS · 12 RACERS · 9 POWER-UPS · 3 LAPS', VIEW_W / 2, 308);

  panel(ctx, VIEW_W / 2 - 430, 342, 860, 196);
  ctx.font = `700 21px ${SERIF}`;
  ctx.fillStyle = PALETTE.cream;
  const lines = [
    'Drift corners to fill the FORGE-METER — release for boost.',
    'Hit a full meter and your held item is hammered FORGED: twin rockets,',
    'storm bolts, golden shields. 12 karts, items for comebacks, shortcuts',
    'on every circuit. Cross the finish first under the lanterns.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 378 + i * 30));
  ctx.font = `900 24px ${SERIF}`;
  ctx.fillStyle = PALETTE.goldHot;
  ctx.fillText('WASD / ←↑↓→ drive · SHIFT drift · SPACE fire item · 1–6 pick track', VIEW_W / 2, 512);

  const pulse = 0.72 + Math.sin(time * 4) * 0.28;
  ctx.font = `900 36px ${SERIF}`;
  ctx.fillStyle = `rgba(255,217,122,${pulse})`;
  ctx.fillText('▶  PRESS ENTER OR CLICK TO RACE  ◀', VIEW_W / 2, 596);
  ctx.font = `700 18px ${SERIF}`;
  ctx.fillStyle = 'rgba(255,243,214,0.85)';
  ctx.fillText(`Track ${state.trackIndex + 1}/6 — ${state.track.def.name} · ${state.track.def.blurb}`, VIEW_W / 2, 642);
}

export function drawResults(ctx, state) {
  const { order, player } = state;
  ctx.fillStyle = 'rgba(12,6,26,0.58)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 64px ${SERIF}`;
  ctx.lineWidth = 13;
  ctx.strokeStyle = 'rgba(22,13,36,0.95)';
  const headline = player.place === 1 ? '★ CHAMPION OF THE LANTERNS!' : `FINISHED ${player.place}${['st', 'nd', 'rd'][player.place - 1] || 'th'} OF 12`;
  ctx.strokeText(headline, VIEW_W / 2, 104);
  ctx.fillStyle = PALETTE.goldHot;
  ctx.fillText(headline, VIEW_W / 2, 104);

  // Podium blocks for the top three.
  const podium = [
    { kart: order[1], x: VIEW_W / 2 - 250, h: 128, medal: '☆' },
    { kart: order[0], x: VIEW_W / 2, h: 176, medal: '★' },
    { kart: order[2], x: VIEW_W / 2 + 250, h: 96, medal: '☆' },
  ];
  for (const p of podium) {
    if (!p.kart) continue;
    const baseY = 452;
    ctx.fillStyle = p.kart.racer.paint;
    ctx.beginPath(); ctx.arc(p.x, baseY - p.h - 58, 34, 0, TAU); ctx.fill();
    ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.font = '34px serif';
    ctx.fillText(p.medal, p.x, baseY - p.h - 112);
    ctx.font = `900 23px ${SERIF}`;
    ctx.fillStyle = '#fff';
    ctx.fillText(p.kart.name, p.x, baseY - p.h - 18);
    const grad = ctx.createLinearGradient(p.x - 95, baseY - p.h, p.x + 95, baseY);
    grad.addColorStop(0, '#8a5a2b'); grad.addColorStop(0.5, '#c98f4e'); grad.addColorStop(1, '#7a4a21');
    ctx.fillStyle = grad;
    roundedRect(ctx, p.x - 95, baseY - p.h, 190, p.h, 10); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = PALETTE.cream;
    ctx.font = `900 54px ${SERIF}`;
    ctx.fillText(String(p.kart.place), p.x, baseY - p.h / 2);
  }

  // Full classification + your race card.
  panel(ctx, 120, 478, 620, 196);
  ctx.textAlign = 'left';
  ctx.font = `900 18px ${SERIF}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('FINAL CLASSIFICATION', 146, 504);
  order.forEach((k, i) => {
    const col = i < 6 ? 0 : 1;
    const row = i % 6;
    const x = 146 + col * 300, y = 534 + row * 23;
    ctx.fillStyle = k.racer.paint;
    ctx.beginPath(); ctx.arc(x + 8, y - 5, 7, 0, TAU); ctx.fill();
    ctx.font = `${k.player ? '900' : '700'} 17px ${SERIF}`;
    ctx.fillStyle = k.player ? '#fff' : PALETTE.cream;
    ctx.fillText(`${i + 1}. ${k.name}  ${k.finished ? fmtTime(k.finishTime) : ''}`, x + 24, y);
  });
  panel(ctx, 772, 478, 388, 196);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `900 18px ${SERIF}`;
  ctx.fillText('YOUR RACE CARD', 798, 504);
  ctx.font = `700 19px ${SERIF}`;
  ctx.fillStyle = PALETTE.cream;
  const card = [
    ` Best lap: ${fmtTime(player.bestLap)}`,
    `⚒ Longest drift: ${player.longestDrift.toFixed(1)}s`,
    `◆ Coins gathered: ${player.coins}`,
    `✦ Track: ${state.track.def.name}`,
  ];
  card.forEach((line, i) => ctx.fillText(line, 798, 540 + i * 30));
  ctx.textAlign = 'center';
  ctx.font = `900 24px ${SERIF}`;
  ctx.fillStyle = PALETTE.goldHot;
  ctx.fillText('ENTER — next track · R — rematch', VIEW_W / 2, VIEW_H - 30);
}

export function drawHud(ctx, state, time) {
  drawTopBar(ctx, state);
  drawPositionCounter(ctx, state);
  drawMinimap(ctx, state);
  drawForgeAndItem(ctx, state, time);
  drawSpeedometer(ctx, state);
  drawLogStrip(ctx, state);
  drawLapBanner(ctx, state, time);
  ornateFrame(ctx);
}
