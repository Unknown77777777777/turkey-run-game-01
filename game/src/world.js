// world.js — obstacles, feathers, biomes and the pursuing farmer.
// One job: spawn + move + collide everything that is not the turkey.
import { CFG, BIOMES, OBSTACLES, PALETTE } from './config.js';

export function biomeIndex(meters) {
  return Math.min(BIOMES.length - 1, Math.floor(meters / CFG.biomeMeters));
}

// AABB overlap with a small forgiveness margin.
function overlap(a, b, shrink = 0.12) {
  const sx = a.w * shrink, sy = a.h * shrink;
  return a.x + sx < b.x + b.w && a.x + a.w - sx > b.x &&
         a.y + sy < b.y + b.h && a.y + a.h - sy > b.y;
}

export function createWorld() {
  return {
    obstacles: [],   // {type, x, y, w, h, passed, hit, roll, angle, pivotY}
    feathers: [],    // {x, y, taken, bob}
    spawnIn: 500,    // px until next spawn
    nextFeatherIn: 350,
    farmerGap: 230,  // px behind the turkey
    lastSafeMeters: 0,
    biome: 0,
    banner: null,    // {text, sub, t}
    knifeT: 0,
  };
}

function pickObstacle(G) {
  const pool = BIOMES[G.world.biome].obstacles;
  const m = G.meters;
  let type = pool[Math.floor(G.rng() * pool.length)];
  // Early game: no oven/tractor/knife in the first 250 m.
  if (m < 250 && (type === 'oven' || type === 'tractor' || type === 'knife')) type = 'fence';
  return type;
}

function spawnObstacle(G, type) {
  const def = OBSTACLES[type];
  const S = G.scale;
  const groundY = G.groundY;
  const ob = {
    type, kind: def.kind,
    x: G.W + 80,
    w: def.w * S, h: def.h * S,
    y: groundY - def.h * S,
    passed: false, hit: false,
    roll: 0,
    angle: 0,
    pivotY: groundY - def.h * S,
    seed: G.rng() * Math.PI * 2,
  };
  if (type === 'windmill' || type === 'branch') {
    // Overhead: the danger zone is above slide height; ground clearance kept.
    ob.y = groundY - def.h * S;
  }
  G.world.obstacles.push(ob);
}

function spawnFeatherRow(G, low) {
  const S = G.scale;
  const groundY = G.groundY;
  const y = low ? groundY - 34 * S : groundY - 150 * S;
  for (let i = 0; i < 3; i++) {
    G.world.feathers.push({
      x: G.W + 80 + i * 56 * S,
      y: y - Math.sin((i / 2) * Math.PI) * (low ? 0 : 46 * S),
      taken: false,
      bob: G.rng() * Math.PI * 2,
    });
  }
}

export function updateWorld(G, dt) {
  const dtS = dt / 1000;
  const w = G.world;
  const S = G.scale;
  const groundY = G.groundY;
  const p = G.player;

  // --- Biome change ---
  const bi = biomeIndex(G.meters);
  if (bi !== w.biome) {
    w.biome = bi;
    w.banner = { text: BIOMES[bi].name, sub: BIOMES[bi].sub, t: 0, life: 2.2 };
  }
  if (w.banner) {
    w.banner.t += dtS;
    if (w.banner.t > w.banner.life) w.banner = null;
  }

  // --- Spawning (distance-based gaps, tighter as speed/distance grow) ---
  w.spawnIn -= G.speed * dtS;
  if (w.spawnIn <= 0) {
    const m = G.meters;
    const base = 420 + G.rng() * 260;
    const tight = Math.max(0.55, 1 - m / 4000);
    w.spawnIn = base * tight;
    spawnObstacle(G, pickObstacle(G));
    // Doubles after 500 m, triples after 1500 m.
    if (m > 500 && G.rng() < 0.45) {
      const t2 = pickObstacle(G);
      const o = G.world.obstacles[G.world.obstacles.length - 1];
      spawnObstacle(G, t2);
      G.world.obstacles[G.world.obstacles.length - 1].x = o.x + (190 + G.rng() * 120) * S;
    }
    if (m > 1500 && G.rng() < 0.25) {
      const o = G.world.obstacles[G.world.obstacles.length - 1];
      spawnObstacle(G, pickObstacle(G));
      G.world.obstacles[G.world.obstacles.length - 1].x = o.x + (200 + G.rng() * 100) * S;
    }
  }
  w.nextFeatherIn -= G.speed * dtS;
  if (w.nextFeatherIn <= 0) {
    w.nextFeatherIn = 700 + G.rng() * 900;
    spawnFeatherRow(G, G.rng() < 0.4);
  }

  // --- Move obstacles ---
  const pb = { x: p.x - CFG.playerW / 2, y: p.y - (p.sliding ? CFG.slideH : CFG.playerH) * S,
               w: CFG.playerW * S, h: (p.sliding ? CFG.slideH : CFG.playerH) * S };
  w.knifeT += dtS;
  for (const ob of w.obstacles) {
    let vx = G.speed;
    if (ob.type === 'hayRoll') { vx = G.speed * 0.82; ob.roll += dtS * 4; } // rolls toward turkey
    if (ob.type === 'tractor' && G.meters > 1500) ob.x += Math.sin(G.time * 1.4 + ob.seed) * 22 * dtS;
    ob.x -= vx * dtS;
    if (ob.type === 'knife') {
      // Pendulum swing: blade hangs low at angle 0, lifts as |angle| grows.
      ob.angle = Math.sin(w.knifeT * 1.9 + ob.seed) * 0.7;
    }
    if (ob.type === 'windmill') ob.angle = G.time * 2.2 + ob.seed;
  }
  w.obstacles = w.obstacles.filter((o) => o.x + o.w > -120);

  // --- Move feathers (+ dash magnet) ---
  for (const f of w.feathers) {
    f.bob += dtS * 4;
    if (G.dashT > 0) {
      const dx = p.x - f.x, dy = (p.y - 50 * S) - f.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 260 * S) { f.x += (dx / d) * 620 * S * dtS; f.y += (dy / d) * 620 * S * dtS; }
    } else {
      f.x -= G.speed * dtS;
    }
  }
  w.feathers = w.feathers.filter((f) => !f.taken && f.x > -60);

  // --- Collisions ---
  const dashing = G.dashT > 0;
  for (const ob of w.obstacles) {
    if (ob.hit) continue;
    const box = obstacleBox(ob, groundY, S);
    if (overlap(pb, box)) {
      if (dashing) {
        ob.hit = true; // smashed through
        G.score += CFG.dashSmashScore;
        G.audio.smash();
        G.popups.push({ text: `SMASH +${CFG.dashSmashScore}`, x: ob.x, y: ob.y - 20, t: 0, life: 0.8, color: '#FFD700' });
        for (let i = 0; i < 8; i++) G.particles.push({ kind: 'chip', x: ob.x + ob.w / 2, y: ob.y + ob.h / 2, vx: (G.rng() - 0.5) * 300, vy: -G.rng() * 260, t: 0, life: 0.6 });
      } else if (p.invulnT <= 0) {
        ob.hit = true;
        hitObstacle(G, ob);
      }
    } else if (!ob.passed && ob.x + ob.w < p.x - CFG.playerW / 2) {
      // Passed cleanly — near-miss if it was close.
      ob.passed = true;
      const clearance = Math.min(
        Math.abs(box.y + box.h - pb.y),
        Math.abs(pb.y + pb.h - box.y),
        Math.abs(box.x + box.w - pb.x),
      );
      if (clearance < 46 * S) {
        G.combo = Math.min(CFG.maxCombo, G.combo + 1);
        const bonus = CFG.nearMissScore * G.combo;
        G.score += bonus;
        G.popups.push({ text: `NEAR MISS! x${G.combo}  +${bonus}`, x: p.x + 60, y: p.y - 150 * S, t: 0, life: 1.1, color: '#FFD700' });
        G.audio.nearMiss();
        G.flash = 0.12;
      }
    }
  }

  // --- Feather pickup ---
  for (const f of w.feathers) {
    if (f.taken) continue;
    const fb = { x: f.x - 16 * S, y: f.y - 16 * S, w: 32 * S, h: 32 * S };
    if (overlap(pb, fb, 0)) {
      f.taken = true;
      G.feathers++;
      const gain = CFG.featherScore * G.combo;
      G.score += gain;
      G.rage = Math.min(100, G.rage + CFG.ragePerFeather);
      G.audio.feather();
      G.popups.push({ text: `+${gain}`, x: f.x, y: f.y - 24, t: 0, life: 0.7, color: '#FFD700' });
      if (G.rage >= 100 && G.dashT <= 0) startDash(G);
    }
  }

  // --- Farmer gap ---
  if (G.meters - w.lastSafeMeters >= 500) {
    w.lastSafeMeters = G.meters;
    w.farmerGap = Math.min(320, w.farmerGap + 26); // pulling away when clean
  }
  w.farmerGap = Math.max(64, Math.min(340, w.farmerGap));
}

function startDash(G) {
  G.dashT = CFG.dashMs;
  G.rage = 0;
  G.banner = { text: 'GOBBLE DASH!', sub: 'Invincible — smash everything!', t: 0, life: 1.6 };
  G.audio.dash();
}

function hitObstacle(G, ob) {
  G.lastHit = { type: ob ? ob.type : '?', meters: Math.floor(G.meters), hearts: G.hearts - 1 };
  G.hearts -= 1;
  G.combo = 1;
  G.player.invulnT = CFG.invulnMs;
  G.shake = 0.45;
  G.world.farmerGap = Math.max(64, G.world.farmerGap - 70); // farmer lunges closer
  G.audio.hit();
  G.particles.push({ kind: 'burst', x: G.player.x, y: G.player.y - 50, t: 0, life: 0.5 });
  if (G.hearts <= 0) {
    G.hearts = 0;
    G.state = 'caught';
    G.audio.caught();
    if (G.score > G.best) {
      G.best = Math.floor(G.score);
      G.newBest = true;
      try { localStorage.setItem('turkeyRunBest', String(G.best)); } catch { /* private mode */ }
    }
  }
}

// Collision box per obstacle type. Overhead types only occupy the upper band
// (a sliding turkey passes under); the knife box follows its swing.
export function obstacleBox(ob, groundY, S) {
  if (ob.type === 'windmill' || ob.type === 'branch') {
    // Danger band: from top of obstacle down to just above slide height.
    return { x: ob.x + ob.w * 0.15, y: ob.y, w: ob.w * 0.7, h: ob.h - 46 * S };
  }
  if (ob.type === 'knife') {
    // The blade is the lower ~55 px of the swinging arm. At angle 0 its tip
    // reaches the ground (slide into it and you get hit); swung wide, the tip
    // lifts to just above a sliding turkey, so a timed slide passes under.
    const pivotY = ob.y;
    const len = ob.h;
    const tipY = pivotY + len * Math.cos(ob.angle);
    const tipX = ob.x + ob.w / 2 + len * Math.sin(ob.angle) * 0.55;
    return { x: tipX - 13 * S, y: tipY - 55 * S, w: 26 * S, h: 55 * S };
  }
  return { x: ob.x + ob.w * 0.06, y: ob.y, w: ob.w * 0.88, h: ob.h };
}

// Farmer screen x (left of the turkey by the current gap).
export function farmerX(G) {
  return G.player.x - G.world.farmerGap * G.scale;
}
