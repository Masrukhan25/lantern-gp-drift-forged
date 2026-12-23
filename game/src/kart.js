// Kart physics + AI. Arcade model: velocity splits into forward/lateral
// parts; grip kills lateral slide unless drifting, which is exactly the
// state that fills the forge-meter — drift with intent, release to boost.
import { TRACK_HALF, KART_R, clamp, angleWrap } from './config.js';
import { nearestSample, sampleAt, curveBrake } from './tracks.js';

export function makeKart(racer, slot, index) {
  return {
    index, racer, name: racer.name, player: !!racer.player,
    x: slot.x, y: slot.y, heading: slot.heading,
    vx: 0, vy: 0, speed: 0,
    lap: 1, progress: slot.dist - 100000, raceDist: slot.dist, lastDist: slot.dist,
    sampleIndex: 0, lateral: 0, offTrack: false,
    drifting: false, driftDir: 0, driftTime: 0, longestDrift: 0,
    forge: 0, boost: 0, spin: 0, shield: 0, magnet: 0, wings: 0, star: 0,
    item: null, itemForged: false, coins: 0,
    finished: false, finishTime: 0, lapStart: 0, lapTimes: [], bestLap: Infinity,
    aiOffset: (index % 5 - 2) * 34, aiWobble: index * 1.37,
    wheelSpin: 0, squash: 0, place: index + 1,
  };
}

const TOP_SPEED = 560;        // world px / s on the racing line
const ACCEL = 430;
const BRAKE = 620;
const REVERSE = 150;

export function stepKart(kart, input, track, dt, raceTime) {
  const fx = Math.cos(kart.heading), fy = Math.sin(kart.heading);
  let fwd = kart.vx * fx + kart.vy * fy;
  let lat = kart.vx * -fy + kart.vy * fx;

  const near = nearestSample(track, kart.x, kart.y, kart.sampleIndex);
  kart.sampleIndex = near.index;
  kart.lateral = near.lateral;
  kart.offTrack = Math.abs(near.lateral) > TRACK_HALF && kart.wings <= 0;

  // Race distance unwraps the centreline distance across laps.
  let delta = near.sample.dist - kart.lastDist;
  if (delta < -track.length / 2) delta += track.length;
  if (delta > track.length / 2) delta -= track.length;
  kart.raceDist += delta;
  kart.lastDist = near.sample.dist;
  kart.progress = kart.raceDist + (kart.lap - 1) * track.length;

  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.heading += dt * 11 * (kart.spin > 0.45 ? 1 : 0.4);
    fwd *= Math.pow(0.12, dt);
    lat *= Math.pow(0.12, dt);
  } else {
    const boosting = kart.boost > 0;
    if (boosting) kart.boost -= dt;
    const top = TOP_SPEED * (boosting ? 1.42 : 1) * (kart.star > 0 ? 1.18 : 1)
      * (kart.offTrack ? 0.52 : 1) * (kart.player ? 1 : kart.racer.skill + 0.055);
    if (input.throttle) fwd += ACCEL * dt * (boosting ? 1.5 : 1);
    if (input.brake) fwd -= (fwd > 12 ? BRAKE : ACCEL * 0.55) * dt;
    fwd -= fwd * (input.throttle ? 0.22 : 0.85) * dt;      // drag / coast
    fwd = clamp(fwd, -REVERSE, top + (boosting ? 60 : 0));

    // Steering bites harder at speed; drifting widens the arc and slides.
    const steerAuthority = clamp(Math.abs(fwd) / 240, 0, 1) * (fwd < 0 ? -1 : 1);
    const wantDrift = input.drift && Math.abs(fwd) > 210 && input.steer !== 0;
    if (wantDrift && !kart.drifting) {
      kart.drifting = true;
      kart.driftDir = Math.sign(input.steer);
      kart.driftTime = 0;
    }
    if (kart.drifting) {
      kart.driftTime += dt;
      kart.longestDrift = Math.max(kart.longestDrift, kart.driftTime);
      kart.forge = clamp(kart.forge + dt * 0.42, 0, 1);   // the forge fills
      kart.heading += kart.driftDir * 2.05 * steerAuthority * dt;
      if (!input.drift || Math.abs(fwd) < 150) releaseDrift(kart);
    } else {
      kart.heading += input.steer * 2.35 * steerAuthority * dt;
      kart.forge = clamp(kart.forge - dt * 0.05, 0, 1);   // cools slowly
    }
    const grip = kart.drifting ? 2.1 : 9.5;
    lat *= Math.exp(-grip * dt);
    if (kart.drifting) lat += kart.driftDir * Math.abs(fwd) * 0.55 * dt * 2.2;
  }

  for (const key of ['shield', 'magnet', 'wings', 'star']) {
    if (kart[key] > 0) kart[key] -= dt;
  }

  const nfx = Math.cos(kart.heading), nfy = Math.sin(kart.heading);
  kart.vx = nfx * fwd + -nfy * lat;
  kart.vy = nfy * fwd + nfx * lat;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.speed = fwd;
  kart.wheelSpin += fwd * dt * 0.05;
  kart.squash = Math.max(0, kart.squash - dt * 3);
  return near;
}

// Releasing a drift spends the forge-meter: boost length scales with heat,
// and a full meter also forges the held item into its stronger form.
export function releaseDrift(kart) {
  const heat = kart.forge;
  kart.drifting = false;
  if (heat > 0.3) kart.boost = Math.max(kart.boost, 0.45 + heat * 1.5);
  if (heat >= 0.98 && kart.item && !kart.itemForged) {
    kart.itemForged = true;
    kart.justForged = true;
  }
  kart.forge = heat >= 0.98 ? 0.25 : heat * 0.35;
  kart.driftTime = 0;
}

export function spinKart(kart, seconds = 0.95) {
  if (kart.shield > 0 || kart.star > 0) { kart.shield = 0; return false; }
  kart.spin = Math.max(kart.spin, seconds);
  kart.drifting = false;
  kart.boost = 0;
  kart.squash = 1;
  return true;
}

// AI: aim at a lookahead point on the centreline with a personal offset,
// brake for curvature, drift the fast corners, rubber-band fairly.
export function aiInput(kart, track, raceTime, leaderProgress) {
  const lookDist = 260 + Math.abs(kart.speed) * 0.55;
  const { sample } = sampleAt(track, kart.lastDist + lookDist);
  const wobble = Math.sin(raceTime * 0.7 + kart.aiWobble) * 26;
  const tx = sample.x + sample.nx * (kart.aiOffset + wobble);
  const ty = sample.y + sample.ny * (kart.aiOffset + wobble);
  const want = Math.atan2(ty - kart.y, tx - kart.x);
  const diff = angleWrap(want - kart.heading);
  const steer = clamp(diff * 2.4, -1, 1);

  const ahead = sampleAt(track, kart.lastDist + 520).sample;
  const cornerSpeed = TOP_SPEED * curveBrake(ahead.curve) * kart.racer.skill;
  const gap = leaderProgress - kart.progress;
  const rubber = clamp(1 + gap / 9000, 0.94, 1.07);       // fair catch-up
  const target = cornerSpeed * rubber;
  const throttle = kart.speed < target + 40;
  const brake = kart.speed > target + 130;
  const drift = Math.abs(diff) > 0.42 && kart.speed > 330 && ahead.curve > 0.16;
  return { throttle, brake, steer, drift, useItem: false };
}

export function kartCollisions(karts) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      const min = KART_R * 2.05;
      if (d2 > min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const push = (min - d) / 2;
      const ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push;
      b.x += ux * push; b.y += uy * push;
      const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
      if (rel < 0) {
        const impulse = -rel * 0.42;
        a.vx -= ux * impulse; a.vy -= uy * impulse;
        b.vx += ux * impulse; b.vy += uy * impulse;
        a.squash = Math.max(a.squash, 0.5);
        b.squash = Math.max(b.squash, 0.5);
        if (a.star > 0 && b.star <= 0) spinKart(b, 0.8);
        if (b.star > 0 && a.star <= 0) spinKart(a, 0.8);
      }
    }
  }
}

export function rankKarts(karts) {
  const order = [...karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  order.forEach((k, i) => { k.place = i + 1; });
  return order;
}
