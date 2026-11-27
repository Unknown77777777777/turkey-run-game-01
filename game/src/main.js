// main.js — game loop, state machine, scoring, wiring.
// One job: own the shared state G and drive update -> render each frame.
import { CFG, PLAYER_X_FRAC, mulberry32 } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createPlayer, updatePlayer } from './player.js';
import { createWorld, updateWorld, biomeIndex } from './world.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const pauseBtn = document.getElementById('pauseBtn');
const muteBtn = document.getElementById('muteBtn');
const tapLeft = document.getElementById('tapLeft');
const tapRight = document.getElementById('tapRight');

function loadBest() {
  try { return Number(localStorage.getItem('turkeyRunBest') || 0) || 0; }
  catch { return 0; }
}

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1) || 1;

const G = {
  W: 0, H: 0, scale: 1, groundY: 0,
  state: 'title',           // title | running | paused | caught | escaped
  prevState: 'title',
  time: 0,
  scroll: 0,                // px scrolled (parallax)
  distancePx: 0,
  meters: 0,
  score: 0,
  best: loadBest(),
  newBest: false,
  feathers: 0,
  rage: 0,
  dashT: 0,
  combo: 1,
  hearts: CFG.maxHearts,
  speed: CFG.baseSpeed,
  shake: 0,
  flash: 0,
  banner: null,
  popups: [],
  particles: [],
  buttons: [],              // clickable canvas buttons (set by render overlays)
  rng: mulberry32(seed),
  player: createPlayer(),
  world: createWorld(),
  audio: createAudio(),
  input: null,
  escapedShown: false,
};

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  G.W = window.innerWidth;
  G.H = window.innerHeight;
  canvas.width = Math.round(G.W * dpr);
  canvas.height = Math.round(G.H * dpr);
  canvas.style.width = `${G.W}px`;
  canvas.style.height = `${G.H}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  G.scale = Math.max(0.55, Math.min(1.4, G.H / 720));
  G.groundY = Math.round(G.H * 0.78);
  G.player.x = Math.round(G.W * PLAYER_X_FRAC);
  if (G.player.grounded) G.player.y = G.groundY;
}
window.addEventListener('resize', resize);
resize();

function resetRun() {
  G.state = 'running';
  G.score = 0;
  G.feathers = 0;
  G.rage = 0;
  G.dashT = 0;
  G.combo = 1;
  G.hearts = CFG.maxHearts;
  G.meters = 0;
  G.distancePx = 0;
  G.scroll = 0;
  G.speed = CFG.baseSpeed;
  G.newBest = false;
  G.escapedShown = false;
  G.shake = 0; G.flash = 0;
  G.banner = null;
  G.popups = [];
  G.particles = [];
  G.buttons = [];
  G.player = createPlayer();
  G.player.x = Math.round(G.W * PLAYER_X_FRAC);
  G.player.y = G.groundY;
  G.world = createWorld();
  G.rng = mulberry32(seed + Math.floor(Math.random() * 100000));
}

function startGame() {
  G.audio.unlock();
  G.audio.click();
  resetRun();
}

function togglePause() {
  if (G.state === 'running') { G.state = 'paused'; G.audio.click(); }
  else if (G.state === 'paused') { G.state = 'running'; G.audio.click(); }
}

function toggleMute() {
  const m = G.audio.toggleMute();
  muteBtn.textContent = m ? '🔇' : '🔊';
  muteBtn.setAttribute('aria-label', m ? 'Unmute' : 'Mute');
}

G.input = createInput(canvas, {
  onJumpPress() {
    G.audio.unlock();
    if (G.state === 'title') startGame();
    else if (G.state === 'caught' || G.state === 'escaped') { /* buttons handle it */ }
  },
  onSlidePress() { G.audio.unlock(); },
  onRetry() {
    if (G.state === 'caught' || G.state === 'escaped') startGame();
  },
  onPause: togglePause,
  onMute: toggleMute,
  onConfirm() {
    if (G.state === 'title') startGame();
    else if (G.state === 'caught' || G.state === 'escaped') startGame();
  },
});

pauseBtn.addEventListener('click', () => { G.audio.unlock(); togglePause(); });
muteBtn.addEventListener('click', () => { G.audio.unlock(); toggleMute(); });
tapLeft.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  G.audio.unlock();
  if (G.state === 'title') startGame();
  else { G.input.slideHeld = true; G.input.slidePressed = true; }
});
tapRight.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  G.audio.unlock();
  if (G.state === 'title') startGame();
  else { G.input.jumpQueued = true; G.input.jumpBufferT = 120; }
});

// Canvas overlay buttons (Retry / Keep Running / Play Again / Title).
canvas.addEventListener('click', (e) => {
  if (G.state !== 'caught' && G.state !== 'escaped') return;
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left, y = e.clientY - rect.top;
  for (const b of G.buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      if (b.label.includes('TITLE')) {
        G.state = 'title';
        G.audio.click();
      } else if (b.label.includes('KEEP RUNNING')) {
        G.state = 'running';
        G.audio.click();
      } else {
        startGame();
      }
      return;
    }
  }
});

// --- Screenshot staging (?shot=…&seed=…) ---
const shotName = params.get('shot');
let shotApplied = null;
if (shotName) {
  shotApplied = applyShot(G, shotName);
  if (shotApplied) {
    if (shotName === 'mobile') document.body.classList.add('shot-touch');
    window.__shotReady = true;
  }
}

// --- Main loop ---
let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  G.time += dt / 1000;
  G.input.tick(dt);

  if (G.state === 'running') {
    // Speed curve: base + 18 px/s per 100 m, capped; dash multiplies.
    const target = Math.min(CFG.maxSpeed, CFG.baseSpeed + (G.meters / 100) * CFG.speedPer100m);
    G.speed = target * (G.dashT > 0 ? CFG.dashSpeedMult : 1);
    const step = G.speed * (dt / 1000);
    G.distancePx += step;
    G.scroll += step;
    G.meters = G.distancePx / CFG.pxPerMeter;
    // Score from distance: +1 per metre x combo.
    G.score += (step / CFG.pxPerMeter) * G.combo;
    updatePlayer(G, dt);
    updateWorld(G, dt);
    // Dash banner timer.
    if (G.banner) {
      G.banner.t += dt / 1000;
      if (G.banner.t > G.banner.life) G.banner = null;
    }
    // Escape at 2500 m (once per run).
    if (!G.escapedShown && G.meters >= CFG.escapeMeters) {
      G.escapedShown = true;
      G.state = 'escaped';
      G.audio.escaped();
      if (G.score > G.best) {
        G.best = Math.floor(G.score);
        G.newBest = true;
        try { localStorage.setItem('turkeyRunBest', String(G.best)); } catch { /* private mode */ }
      }
    }
  } else if (G.state === 'title') {
    // Idle attract mode: turkey runs in place, world scrolls slowly.
    G.scroll += 60 * (dt / 1000);
    G.player.runPhase += dt * 0.02;
    G.world.knifeT += dt / 1000;
  }

  // Shared timers.
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt / 1000);
  if (G.flash > 0) G.flash = Math.max(0, G.flash - dt / 1000);
  for (const p of G.popups) p.t += dt / 1000;
  G.popups = G.popups.filter((p) => p.t < p.life);
  for (const pt of G.particles) {
    pt.t += dt / 1000;
    if (pt.vx !== undefined) { pt.x += pt.vx * (dt / 1000); pt.y += pt.vy * (dt / 1000); pt.vy += 900 * (dt / 1000); }
  }
  G.particles = G.particles.filter((pt) => pt.t < pt.life);
  // Dust while running.
  if (G.state === 'running' && G.player.grounded && Math.random() < 0.25) {
    G.particles.push({ kind: 'dust', x: G.player.x - 20, y: G.groundY, t: 0, life: 0.35 });
  }

  render(ctx, G);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Expose a tiny debug handle for automated checks (not a cheat: read-only state).
window.__turkeyRun = {
  get state() { return G.state; },
  get score() { return Math.floor(G.score); },
  get meters() { return Math.floor(G.meters); },
  get hearts() { return G.hearts; },
  get feathers() { return G.feathers; },
  get combo() { return G.combo; },
  get rage() { return Math.floor(G.rage); },
  get dash() { return G.dashT > 0; },
  get shot() { return shotApplied; },
  get lastHit() { return G.lastHit || null; },
  // Nearest obstacle ahead of the turkey (read-only, for automated play tests).
  get nearestObstacle() {
    const ahead = G.world.obstacles.filter((o) => !o.hit && o.x + o.w > G.player.x);
    if (!ahead.length) return null;
    const o = ahead.reduce((a, b) => (a.x < b.x ? a : b));
    return { type: o.type, kind: o.kind, x: Math.round(o.x - G.player.x), w: Math.round(o.w) };
  },
  start: startGame,
  reset: resetRun,
};
