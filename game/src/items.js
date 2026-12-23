// Item boxes, the 9 power-ups and their forged forms. Items are comeback
// tools: the further back you run, the stronger the roll — and a full
// forge-meter hammers whatever you hold into its forged version.
import { POWERUPS, clamp } from './config.js';
import { spinKart } from './kart.js';

export function rollItem(place, rng) {
  // Leaders get defence, tail-enders get the storm. Weighted by place 1..12.
  const back = (place - 1) / 11;
  const table = [
    ['shield', 3 - back * 1.6], ['oil', 2.6 - back], ['coin-magnet', 0],
    ['magnet', 1.6], ['rocket', 1.2 + back * 2.6], ['flame', 1 + back * 1.8],
    ['bolt', 0.5 + back * 2.2], ['wing', 0.8 + back * 1.4],
    ['bell', 0.7 + back], ['star', 0.25 + back * 1.5],
  ].filter(([, w]) => w > 0);
  let total = 0;
  for (const [, w] of table) total += w;
  let roll = rng() * total;
  for (const [id, w] of table) {
    roll -= w;
    if (roll <= 0) return POWERUPS.find((p) => p.id === id);
  }
  return POWERUPS[0];
}

export function makeWorld() {
  return { projectiles: [], slicks: [], flames: [], particles: [], floaters: [] };
}

export function burst(world, x, y, color, n = 14, speed = 190) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    world.particles.push({
      x, y, vx: Math.cos(a) * speed * (0.4 + Math.random() * 0.8),
      vy: Math.sin(a) * speed * (0.4 + Math.random() * 0.8),
      life: 0.55 + Math.random() * 0.4, maxLife: 0.95, color, r: 3 + Math.random() * 4,
      glow: true,
    });
  }
  // White-hot core flash at the centre of every burst.
  world.particles.push({
    x, y, vx: 0, vy: 0, life: 0.3, maxLife: 0.3,
    color: '#fff8e1', r: 13, glow: true,
  });
}

export function floater(world, x, y, text, color = '#ffd97a') {
  world.floaters.push({ x, y, text, color, life: 1.5 });
}

// Fire the held item. `forged` doubles down: twin rockets, wider slicks,
// longer shields — the payoff for drifting a full meter before using it.
export function useItem(kart, world, karts, log) {
  if (!kart.item || kart.spin > 0) return;
  const item = kart.item;
  const forged = kart.itemForged;
  kart.item = null;
  kart.itemForged = false;
  const fx = Math.cos(kart.heading), fy = Math.sin(kart.heading);
  const name = forged ? item.forged : item.label;
  log(`${kart.name} fires ${name}`, item.color);

  switch (item.id) {
    case 'rocket': {
      const shots = forged ? [-0.16, 0.16] : [0];
      for (const spread of shots) {
        const a = kart.heading + spread;
        world.projectiles.push({
          kind: 'rocket', owner: kart, x: kart.x + fx * 34, y: kart.y + fy * 34,
          vx: Math.cos(a) * 760, vy: Math.sin(a) * 760, heading: a,
          life: 3.2, homing: forged ? 2.4 : 1.5,
        });
      }
      break;
    }
    case 'oil': {
      const drops = forged ? 5 : 1;
      for (let i = 0; i < drops; i++) {
        world.slicks.push({
          x: kart.x - fx * (46 + i * 58), y: kart.y - fy * (46 + i * 58),
          r: forged ? 46 : 36, life: 26, owner: kart, arm: 0.8,
        });
      }
      break;
    }
    case 'shield':
      kart.shield = forged ? 14 : 8;
      burst(world, kart.x, kart.y, '#f6c453', 18, 150);
      break;
    case 'magnet':
      kart.magnet = forged ? 12 : 7;
      break;
    case 'bolt': {
      // Pocket bolt zaps the kart directly ahead; storm bolt chains to three.
      const ahead = karts.filter((k) => k !== kart && !k.finished)
        .sort((a, b) => b.progress - a.progress)
        .filter((k) => k.progress > kart.progress);
      const targets = ahead.slice(-(forged ? 3 : 1));
      for (const t of targets) {
        if (spinKart(t, forged ? 1.25 : 0.95)) burst(world, t.x, t.y, '#7bd3f7', 20, 230);
        floater(world, t.x, t.y - 44, 'ϟ ZAPPED', '#7bd3f7');
      }
      break;
    }
    case 'flame':
      world.flames.push({ owner: kart, life: forged ? 2.6 : 1.7, forged });
      break;
    case 'wing':
      kart.wings = forged ? 9 : 5;
      kart.boost = Math.max(kart.boost, forged ? 1.6 : 0.9);
      break;
    case 'bell': {
      // Temple bell: a shockwave that shoves and slows nearby rivals.
      const radius = forged ? 430 : 290;
      burst(world, kart.x, kart.y, '#ffd97a', 30, 320);
      for (const k of karts) {
        if (k === kart) continue;
        const dx = k.x - kart.x, dy = k.y - kart.y;
        const d = Math.hypot(dx, dy);
        if (d < radius && d > 1) {
          k.vx += (dx / d) * 300; k.vy += (dy / d) * 300;
          if (forged) spinKart(k, 0.7);
        }
      }
      break;
    }
    case 'star':
      kart.star = forged ? 9 : 6;
      kart.boost = Math.max(kart.boost, 1.2);
      break;
  }
}

export function stepWorld(world, karts, dt, log) {
  for (const p of world.projectiles) {
    p.life -= dt;
    // Homing: steer toward the nearest rival ahead of the owner.
    let target = null, best = 1e12;
    for (const k of karts) {
      if (k === p.owner || k.finished) continue;
      const d = (k.x - p.x) ** 2 + (k.y - p.y) ** 2;
      if (d < best) { best = d; target = k; }
    }
    if (target && best < 900 * 900) {
      const want = Math.atan2(target.y - p.y, target.x - p.x);
      let diff = want - p.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.heading += clamp(diff, -p.homing * dt, p.homing * dt);
      const sp = Math.hypot(p.vx, p.vy);
      p.vx = Math.cos(p.heading) * sp;
      p.vy = Math.sin(p.heading) * sp;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (Math.random() < 0.9) {
      world.particles.push({
        x: p.x - Math.cos(p.heading) * 18, y: p.y - Math.sin(p.heading) * 18,
        vx: -p.vx * 0.1 + (Math.random() - 0.5) * 60,
        vy: -p.vy * 0.1 + (Math.random() - 0.5) * 60,
        life: 0.45, maxLife: 0.45, glow: true,
        color: Math.random() < 0.5 ? '#ffb347' : '#ffd97a', r: 4.6,
      });
    }
    for (const k of karts) {
      if (k === p.owner || k.finished || p.life <= 0) continue;
      if ((k.x - p.x) ** 2 + (k.y - p.y) ** 2 < 38 * 38) {
        p.life = 0;
        if (spinKart(k, 1.05)) {
          burst(world, k.x, k.y, '#ff7a3c', 24, 260);
          floater(world, k.x, k.y - 46, '✸ HIT!', '#ff7a3c');
          log(`${p.owner.name}'s rocket spins ${k.name}`, '#ff7a3c');
        } else {
          floater(world, k.x, k.y - 46, '◆ BLOCKED', '#f6c453');
        }
      }
    }
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0);

  for (const s of world.slicks) {
    s.life -= dt;
    if (s.arm > 0) s.arm -= dt;
    for (const k of karts) {
      if (s.arm > 0 && k === s.owner) continue;
      if ((k.x - s.x) ** 2 + (k.y - s.y) ** 2 < s.r * s.r && Math.abs(k.speed) > 120) {
        if (spinKart(k, 0.85)) {
          floater(world, k.x, k.y - 44, '● SLIP!', '#c9a227');
          s.life = 0;
        }
      }
    }
  }
  world.slicks = world.slicks.filter((s) => s.life > 0);

  for (const f of world.flames) {
    f.life -= dt;
    const o = f.owner;
    const fx = Math.cos(o.heading), fy = Math.sin(o.heading);
    const reach = f.forged ? 190 : 140;
    for (let i = 0; i < 3; i++) {
      const t = Math.random();
      world.particles.push({
        x: o.x - fx * (30 + t * reach) + (Math.random() - 0.5) * 26,
        y: o.y - fy * (30 + t * reach) + (Math.random() - 0.5) * 26,
        vx: -fx * 160, vy: -fy * 160, life: 0.38, maxLife: 0.38,
        color: t < 0.4 ? '#ffd97a' : '#ff7a3c', r: 7 - t * 3,
      });
    }
    for (const k of karts) {
      if (k === o) continue;
      const dx = k.x - o.x, dy = k.y - o.y;
      const behind = -(dx * fx + dy * fy);
      const side = Math.abs(dx * -fy + dy * fx);
      if (behind > 20 && behind < reach && side < 44) spinKart(k, 0.8);
    }
  }
  world.flames = world.flames.filter((f) => f.life > 0);

  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= Math.exp(-2.2 * dt); p.vy *= Math.exp(-2.2 * dt);
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floaters) { f.life -= dt; f.y -= dt * 34; }
  world.floaters = world.floaters.filter((f) => f.life > 0);
}
