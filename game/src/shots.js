// shots.js — screenshot staging via ?shot=<name>&seed=<n>.
// One job: set up a REAL game state (distance, speed, obstacles, combo,
// score, hearts) for a screenshot, then let the game run normally.
// Staging only chooses the starting conditions; nothing is faked in the render.
import { CFG, OBSTACLES } from './config.js';

function placeObstacle(G, type, distAheadPx) {
  const def = OBSTACLES[type];
  const S = G.scale;
  const ob = {
    type, kind: def.kind,
    x: G.player.x + distAheadPx,
    w: def.w * S, h: def.h * S,
    y: G.groundY - def.h * S,
    passed: false, hit: false, roll: 0,
    angle: type === 'knife' ? 0.55 : 0,
    pivotY: G.groundY - def.h * S,
    seed: 0.7,
  };
  G.world.obstacles.push(ob);
  return ob;
}

function placeFeather(G, dx, dyAboveGround) {
  G.world.feathers.push({
    x: G.player.x + dx, y: G.groundY - dyAboveGround * G.scale,
    taken: false, bob: 0.5,
  });
}

// Returns the shot name if staging applied, else null.
export function applyShot(G, name) {
  const S = G.scale;
  G.world.obstacles = [];
  G.world.feathers = [];
  G.popups = [];
  G.particles = [];

  if (name === 'cover') {
    // 1-cover: mid-run gameplay, three obstacles ahead, farmer visible left.
    G.state = 'running';
    G.meters = 320; G.distancePx = 320 * CFG.pxPerMeter;
    G.score = 1240; G.feathers = 7; G.rage = 62; G.combo = 2;
    G.hearts = 3; G.speed = 430;
    G.world.farmerGap = 190;
    placeObstacle(G, 'fence', 420 * S);
    placeObstacle(G, 'hay', 660 * S);
    placeObstacle(G, 'windmill', 920 * S);
    placeFeather(G, 200 * S, 150);
    placeFeather(G, 260 * S, 165);
    placeFeather(G, 470 * S, 60);
    return 'cover';
  }
  if (name === 'jump') {
    // 2-jump: turkey mid-air over a fence, feathers everywhere, combo x3 popup.
    G.state = 'running';
    G.meters = 640; G.distancePx = 640 * CFG.pxPerMeter;
    G.score = 3120; G.feathers = 14; G.rage = 78; G.combo = 3;
    G.hearts = 3; G.speed = 470;
    G.world.farmerGap = 210;
    G.player.y = G.groundY - 150 * S;
    G.player.vy = -600;
    G.player.grounded = false;
    placeObstacle(G, 'fence', -90 * S);   // already cleared, behind the turkey
    G.world.obstacles[G.world.obstacles.length - 1].passed = true;
    placeObstacle(G, 'tractor', 520 * S);
    placeObstacle(G, 'knife', 860 * S);
    placeFeather(G, 120 * S, 165);
    placeFeather(G, 190 * S, 180);
    placeFeather(G, 260 * S, 165);
    placeFeather(G, 380 * S, 60);
    G.popups.push({ text: 'NEAR MISS! x3  +75', x: G.player.x + 90, y: G.player.y - 150 * S, t: 0.1, life: 1.1, color: '#FFD700' });
    G.dashT = 0;
    return 'jump';
  }
  if (name === 'gameover') {
    // 3-gameover: CAUGHT screen, score beats the staged best -> NEW BEST!
    G.state = 'caught';
    G.meters = 1180; G.distancePx = 1180 * CFG.pxPerMeter;
    G.score = 4860; G.feathers = 21; G.rage = 40; G.combo = 1;
    G.hearts = 0; G.speed = 0;
    G.best = 3200; G.newBest = true;
    G.world.farmerGap = 150; // farmer right beside the turkey, clearly visible
    G.player.y = G.groundY;
    G.player.grounded = true;
    return 'gameover';
  }
  if (name === 'mobile') {
    // 4-mobile: portrait gameplay, tap buttons visible (DOM), turkey centred.
    G.state = 'running';
    G.meters = 210; G.distancePx = 210 * CFG.pxPerMeter;
    G.score = 860; G.feathers = 4; G.rage = 36; G.combo = 1;
    G.hearts = 3; G.speed = 410;
    G.world.farmerGap = 200;
    placeObstacle(G, 'fence', 300 * S);
    placeObstacle(G, 'branch', 480 * S);
    placeFeather(G, 180 * S, 150);
    placeFeather(G, 430 * S, 60);
    return 'mobile';
  }
  if (name === 'dash') {
    // Verification staging: one feather from a full rage meter -> GOBBLE DASH.
    G.state = 'running';
    G.meters = 800; G.distancePx = 800 * CFG.pxPerMeter;
    G.score = 4000; G.feathers = 20; G.rage = 95; G.combo = 2;
    G.hearts = 3; G.speed = 480;
    G.world.farmerGap = 220;
    placeFeather(G, 120 * S, 60);
    return 'dash';
  }
  if (name === 'escape') {
    // Verification staging: 50 m short of ESCAPED so the real game triggers it.
    G.state = 'running';
    G.meters = 2450; G.distancePx = 2450 * CFG.pxPerMeter;
    G.score = 9100; G.feathers = 30; G.rage = 50; G.combo = 2;
    G.hearts = 3; G.speed = 520;
    G.world.farmerGap = 260;
    return 'escape';
  }
  if (name === 'title') {
    G.state = 'title';
    return 'title';
  }
  return null;
}
