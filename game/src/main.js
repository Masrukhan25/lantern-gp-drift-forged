// LANTERN GP: DRIFT-FORGED — race director. Title → countdown → 3 laps
// against 11 AI → podium. Drift fills the forge-meter; release to boost;
// a full meter forges your item. Keyboard + mouse, fully offline.
import { VIEW_W, VIEW_H, LAPS, RACERS, clamp, makeRng } from './config.js';
import { TRACKS, bakeTrack, itemBoxRows, coinArc, gridSlot } from './tracks.js';
import { makeKart, stepKart, aiInput, kartCollisions, rankKarts } from './kart.js';
import { makeWorld, rollItem, useItem, stepWorld, burst, floater } from './items.js';
import { drawScene, scatterDecor } from './render.js';
import { drawHud, drawTitle, drawCountdown, drawResults, ornateFrame, drawTopBar as drawTopBarOnly } from './hud.js';
import { GameAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const shotScene = params.get('shot');           // deterministic screenshot scenes
const audio = new GameAudio();
const rng = makeRng(20261223);

const state = {
  phase: 'title',            // title | countdown | race | results
  trackIndex: 0,
  track: null, decor: [], karts: [], player: null, order: [],
  boxes: [], coins: [], world: makeWorld(),
  cam: { x: 0, y: 0 }, time: 0, raceTime: 0, countdown: 0,
  log: [], banner: '', bannerUntil: 0, lastCount: 4,
};

function log(text, color = '#fff3d6') {
  state.log.push({ text, color });
  if (state.log.length > 24) state.log.shift();
}

function banner(text, seconds = 2.2) {
  state.banner = text;
  state.bannerUntil = state.time + seconds;
}

function setupRace(trackIndex) {
  state.trackIndex = ((trackIndex % TRACKS.length) + TRACKS.length) % TRACKS.length;
  state.track = bakeTrack(TRACKS[state.trackIndex]);
  state.decor = scatterDecor(state.track);
  state.boxes = itemBoxRows(state.track);
  state.coins = coinArc(state.track);
  state.world = makeWorld();
  state.log = [];
  state.raceTime = 0;
  // Player starts mid-grid; the field is shuffled around them.
  const gridOrder = [3, 1, 2, 0, 4, 5, 6, 7, 8, 9, 10, 11];
  state.karts = gridOrder.map((racerIdx, place) =>
    makeKart(RACERS[racerIdx], gridSlot(state.track, place), racerIdx));
  state.player = state.karts.find((k) => k.player);
  state.order = rankKarts(state.karts);
  updateCamera(1);
}

function updateCamera(snap = 0) {
  const p = state.player;
  const lookX = p.x + Math.cos(p.heading) * 130 - VIEW_W / 2;
  const lookY = p.y + Math.sin(p.heading) * 130 - VIEW_H / 2;
  if (snap) { state.cam.x = lookX; state.cam.y = lookY; return; }
  state.cam.x += (lookX - state.cam.x) * 0.08;
  state.cam.y += (lookY - state.cam.y) * 0.08;
}

const keys = {};
let mouseFire = false;
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  audio.ensure();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyM') audio.muted = !audio.muted;
  if (state.phase === 'title') {
    if (e.code.startsWith('Digit')) {
      const n = Number(e.code.slice(5));
      if (n >= 1 && n <= 6) setupRace(n - 1);
    }
    if (e.code === 'Enter' || e.code === 'Space') startCountdown();
  } else if (state.phase === 'results') {
    if (e.code === 'Enter') { setupRace(state.trackIndex + 1); startCountdown(); }
    if (e.code === 'KeyR') { setupRace(state.trackIndex); startCountdown(); }
  } else if (state.phase === 'race' && e.code === 'KeyR') {
    setupRace(state.trackIndex);
    startCountdown();
  }
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
canvas.addEventListener('pointerdown', () => {
  audio.ensure();
  if (state.phase === 'title') startCountdown();
  else if (state.phase === 'results') { setupRace(state.trackIndex + 1); startCountdown(); }
  else mouseFire = true;
});
addEventListener('pointerup', () => { mouseFire = false; });

function startCountdown() {
  state.phase = 'countdown';
  state.countdown = 3.4;
  state.lastCount = 4;
  log(`⚑ ${state.track.def.name} — 3 laps, 12 karts. Drift to forge!`, '#ffd97a');
}

function playerInput() {
  return {
    throttle: !!(keys.KeyW || keys.ArrowUp),
    brake: !!(keys.KeyS || keys.ArrowDown),
    steer: (keys.KeyA || keys.ArrowLeft ? -1 : 0) + (keys.KeyD || keys.ArrowRight ? 1 : 0),
    drift: !!(keys.ShiftLeft || keys.ShiftRight || keys.KeyK),
    useItem: !!(keys.Space || keys.KeyJ || mouseFire),
  };
}

function checkPickups(kart) {
  for (const box of state.boxes) {
    if (box.taken > 0 || kart.item) continue;
    if ((kart.x - box.x) ** 2 + (kart.y - box.y) ** 2 < 46 * 46) {
      box.taken = 6;
      kart.item = rollItem(kart.place, rng);
      kart.itemForged = false;
      if (kart.player) {
        audio.itemBox();
        floater(state.world, kart.x, kart.y - 52, `${kart.item.icon} ${kart.item.label}`, kart.item.color);
        log(`You picked up ${kart.item.icon} ${kart.item.label} — drift full to forge it`, kart.item.color);
      }
    }
  }
  for (const coin of state.coins) {
    if (coin.taken) continue;
    const dx = kart.x - coin.x, dy = kart.y - coin.y;
    const d2 = dx * dx + dy * dy;
    if (kart.magnet > 0 && d2 < 260 * 260 && d2 > 1) {
      const d = Math.sqrt(d2);
      coin.x -= (dx / d) * 7;
      coin.y -= (dy / d) * 7;
    }
    if (d2 < 40 * 40) {
      coin.taken = true;
      kart.coins += 1;
      kart.boost = Math.max(kart.boost, 0.22);      // coins feed a mini-boost
      if (kart.player) {
        audio.coin();
        if (kart.coins % 10 === 0) log(`◆ ${kart.coins} coins — the lanterns approve`, '#f6c453');
      }
    }
  }
}

function checkLap(kart) {
  const lapDist = kart.raceDist;
  const expected = kart.lap * state.track.length;
  if (lapDist >= expected && !kart.finished) {
    const lapTime = state.raceTime - kart.lapStart;
    kart.lapTimes.push(lapTime);
    if (lapTime > 8) kart.bestLap = Math.min(kart.bestLap, lapTime);
    kart.lapStart = state.raceTime;
    kart.lap += 1;
    if (kart.lap > LAPS) {
      kart.finished = true;
      kart.finishTime = state.raceTime;
      if (kart.player) finishRace();
      else log(`${kart.name} finishes ${kart.place}${['st', 'nd', 'rd'][kart.place - 1] || 'th'}`, kart.racer.paint);
    } else if (kart.player) {
      banner(kart.lap === LAPS ? '⚑ FINAL LAP!' : `LAP ${kart.lap}/${LAPS}`);
      audio.lap();
      log(`Lap ${kart.lap - 1} done in ${lapTime.toFixed(1)}s — ${kart.place}${['st', 'nd', 'rd'][kart.place - 1] || 'th'} place`, '#2ec4b6');
    }
  }
}

function finishRace() {
  state.phase = 'results';
  state.order = rankKarts(state.karts);
  audio.fanfare();
  burst(state.world, state.player.x, state.player.y, '#ffd97a', 46, 340);
  burst(state.world, state.player.x, state.player.y, '#ef476f', 34, 260);
}

let aiItemTimers = new Map();
function stepRace(dt) {
  state.raceTime += dt;
  const leader = Math.max(...state.karts.map((k) => k.progress));
  for (const kart of state.karts) {
    let input;
    if (kart.player) {
      input = playerInput();
      if (input.useItem && kart.item) {
        useItem(kart, state.world, state.karts, log);
        if (kart.item === null) audio.boost();
        mouseFire = false;
      }
    } else {
      input = aiInput(kart, state.track, state.raceTime, leader);
      // AI fires items on a personal timer, preferring forged shots.
      const t = (aiItemTimers.get(kart.index) ?? 2 + kart.index) - dt;
      aiItemTimers.set(kart.index, t);
      if (kart.item && t <= 0 && kart.spin <= 0) {
        useItem(kart, state.world, state.karts, log);
        aiItemTimers.set(kart.index, 3.5 + rng() * 5);
      }
    }
    const wasDrifting = kart.drifting;
    stepKart(kart, input, state.track, dt, state.raceTime);
    if (kart.player && wasDrifting && !kart.drifting && kart.boost > 0.4) audio.boost();
    if (kart.justForged) {
      kart.justForged = false;
      if (kart.player) {
        audio.forge();
        banner('⚒ ITEM FORGED!');
        log(`Forge-meter full — ${kart.item.forged} ready!`, '#ffd97a');
      }
    }
    if (kart.drifting) {
      // Two-layer drift FX: tyre smoke rolling off the rear wheels plus
      // lantern-fire sparks that heat up with the forge-meter.
      const bx = kart.x - Math.cos(kart.heading) * 24;
      const by = kart.y - Math.sin(kart.heading) * 24;
      if (Math.random() < 0.85) {
        state.world.particles.push({
          x: bx + (Math.random() - 0.5) * 22, y: by + (Math.random() - 0.5) * 22,
          vx: -kart.vx * 0.12 + (Math.random() - 0.5) * 70,
          vy: -kart.vy * 0.12 + (Math.random() - 0.5) * 70,
          life: 0.65, maxLife: 0.65,
          color: kart.forge > 0.8 ? '#ffe9b0' : '#cfd8dc',
          r: 5 + kart.forge * 5,
        });
      }
      for (let s = 0; s < 2; s++) {
        if (Math.random() < 0.35 + kart.forge * 0.6) {
          state.world.particles.push({
            x: bx, y: by,
            vx: -kart.vx * 0.3 + (Math.random() - 0.5) * 190,
            vy: -kart.vy * 0.3 + (Math.random() - 0.5) * 190,
            life: 0.42, maxLife: 0.42, glow: true,
            color: kart.forge > 0.8 ? '#ffd97a' : kart.forge > 0.45 ? '#ffb347' : '#ff7a3c',
            r: 2.6 + kart.forge * 3.4,
          });
        }
      }
    }
    if (kart.boost > 0 && Math.random() < 0.9) {
      // Boost trail: ember streamers off the exhausts.
      state.world.particles.push({
        x: kart.x - Math.cos(kart.heading) * 36, y: kart.y - Math.sin(kart.heading) * 36,
        vx: -kart.vx * 0.42 + (Math.random() - 0.5) * 80,
        vy: -kart.vy * 0.42 + (Math.random() - 0.5) * 80,
        life: 0.4, maxLife: 0.4, glow: true,
        color: Math.random() < 0.5 ? '#ffb347' : '#ffd97a',
        r: 3.6,
      });
    }
    checkPickups(kart);
    checkLap(kart);
  }
  for (const box of state.boxes) if (box.taken > 0) box.taken -= dt;
  kartCollisions(state.karts);
  stepWorld(state.world, state.karts, dt, log);
  state.order = rankKarts(state.karts);
  updateCamera();
  const p = state.player;
  audio.engine(clamp(Math.abs(p.speed) / 620, 0, 1), p.drifting, p.boost > 0);
  // Everyone home (or player done + grace) ends the show.
  if (state.phase === 'race' && state.karts.every((k) => k.finished)) finishRace();
}

function draw() {
  const view = { w: VIEW_W, h: VIEW_H };
  drawScene(ctx, state, view);
  if (state.phase === 'title') {
    drawTopBarOnly(ctx, state);
    drawTitle(ctx, state, state.time);
    ornateFrame(ctx, state.time);
  } else if (state.phase === 'countdown') {
    drawHud(ctx, state, state.time);
    drawCountdown(ctx, state);
  } else if (state.phase === 'results') {
    drawTopBarOnly(ctx, state);
    drawResults(ctx, state, state.time);
    ornateFrame(ctx, state.time);
  } else {
    drawHud(ctx, state, state.time);
  }
}

// Deterministic scenes for the maker's screenshots: real game state, posed
// by simulating the race with an autopilot, then rendering one frame.
function poseShot(scene) {
  setupRace(scene === 'results' ? 5 : 0);
  state.phase = 'race';
  const simSeconds = { cover: 26, grid: 0, race: 41, results: 95 }[scene] ?? 20;
  const dt = 1 / 30;
  for (let t = 0; t < simSeconds; t += dt) {
    // Autopilot the player with the AI brain so the pack races honestly.
    const leader = Math.max(...state.karts.map((k) => k.progress));
    for (const kart of state.karts) {
      const input = aiInput(kart, state.track, state.raceTime, leader);
      if (kart.player) {
        // Hero autopilot for screenshots: braver lines, drift-boosts often.
        input.throttle = true;
        input.brake = false;
        input.drift = input.drift || (t % 6 > 4.6 && Math.abs(kart.speed) > 320 && Math.abs(input.steer) > 0.25);
        if (t % 9 > 8.7) kart.boost = Math.max(kart.boost, 0.8);
      }
      stepKart(kart, input, state.track, dt, state.raceTime);
      checkPickups(kart);
      checkLap(kart);
      if (state.phase === 'results') break;
    }
    kartCollisions(state.karts);
    stepWorld(state.world, state.karts, dt, log);
    state.raceTime += dt;
    state.time += dt;
    if (state.phase === 'results') break;
  }
  state.order = rankKarts(state.karts);
  if (scene === 'cover') {
    state.phase = 'title';
    state.player.forge = 0.86;
    state.player.item = { id: 'rocket', icon: '▲', label: 'Lantern Rocket', color: '#ff7a3c', forged: 'Twin Rockets' };
    log('You picked up ▲ Lantern Rocket — drift full to forge it', '#ff7a3c');
    log('Mika fires ◆ Coin Shield', '#f6c453');
    log('Lap 1 done in 38.4s — 3rd place', '#2ec4b6');
  }
  if (scene === 'grid') {
    setupRace(0);
    state.phase = 'countdown';
    state.countdown = 2.4;
    log('⚑ Night Market Loop — 3 laps, 12 karts. Drift to forge!', '#ffd97a');
  }
  if (scene === 'race') {
    state.phase = 'race';
    state.player.forge = 1;
    state.player.item = { id: 'rocket', icon: '▲', label: 'Lantern Rocket', color: '#ff7a3c', forged: 'Twin Rockets' };
    state.player.itemForged = true;
    state.player.boost = 1.4;
    banner('⚒ ITEM FORGED!', 2.0);
    log("Rin's rocket spins Bimo", '#ff7a3c');
    log('Forge-meter full — Twin Rockets ready!', '#ffd97a');
  }
  if (scene === 'results') {
    for (const k of state.karts) {
      if (!k.finished) { k.finished = true; k.finishTime = state.raceTime + k.place * 1.7; }
    }
    state.player.bestLap = Math.min(state.player.bestLap, 36.8);
    state.player.longestDrift = Math.max(state.player.longestDrift, 4.6);
    state.order = rankKarts(state.karts);
    state.phase = 'results';
  }
  updateCamera(1);
  draw();
  document.title = `shot-ready-${scene}`;
}

setupRace(0);
if (shotScene) {
  poseShot(shotScene);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    state.time += dt;
    if (state.phase === 'countdown') {
      state.countdown -= dt;
      const n = Math.ceil(state.countdown);
      if (n !== state.lastCount && n >= 0) { state.lastCount = n; audio.count(n === 0); }
      if (state.countdown <= 0) {
        state.phase = 'race';
        banner('GO! ✦', 1.4);
        log('Lights out! First corner: hold SHIFT to drift', '#2ec4b6');
      }
      updateCamera();
    } else if (state.phase === 'race') {
      stepRace(dt);
    } else if (state.phase === 'title') {
      // Slow orbit over the grid behind the title.
      const p = state.player;
      state.cam.x = p.x - VIEW_W / 2 + Math.sin(state.time * 0.24) * 190;
      state.cam.y = p.y - VIEW_H / 2 + Math.cos(state.time * 0.19) * 130;
      stepWorld(state.world, state.karts, dt, log);
    } else if (state.phase === 'results') {
      stepWorld(state.world, state.karts, dt, log);
      if (Math.random() < 0.08) {
        burst(state.world,
          state.player.x + (Math.random() - 0.5) * 700,
          state.player.y + (Math.random() - 0.5) * 420,
          ['#ffd97a', '#ef476f', '#2ec4b6', '#7bd3f7'][Math.floor(Math.random() * 4)], 22, 240);
      }
    }
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
