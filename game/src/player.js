// player.js — the turkey: physics, sliding, invulnerability, animation.
// One job: update + draw the turkey. Operates on the shared game state G.
import { CFG, PALETTE } from './config.js';

export function createPlayer() {
  return {
    x: 0,            // set by main from canvas width
    y: 0,            // feet y (ground line)
    vy: 0,
    grounded: true,
    coyoteT: 0,      // ms of coyote time left
    sliding: false,
    slideT: 0,       // ms of slide left
    invulnT: 0,      // ms of invulnerability left
    runPhase: 0,     // leg animation phase
    w: CFG.playerW,
    h: CFG.playerH,
  };
}

// Current collision box (smaller than the drawing, for fairness).
export function playerBox(p) {
  const h = p.sliding ? CFG.slideH : CFG.playerH;
  const w = p.sliding ? CFG.playerW + 14 : CFG.playerW - 8;
  return { x: p.x - w / 2, y: p.y - h, w, h };
}

export function updatePlayer(G, dt) {
  const p = G.player;
  const dtS = dt / 1000;
  const groundY = G.groundY;

  // --- Jump (buffered + coyote) ---
  if (G.input.jumpQueued && (p.grounded || p.coyoteT > 0) && !p.sliding) {
    p.vy = CFG.jumpVel;
    p.grounded = false;
    p.coyoteT = 0;
    G.input.consumeJump();
    G.audio.jump();
    G.particles.push({ kind: 'dust', x: p.x, y: groundY, t: 0, life: 0.35 });
  }
  // --- Slide ---
  if (G.input.slidePressed && p.grounded) {
    p.sliding = true;
    p.slideT = CFG.slideMs;
    G.audio.slide();
  }
  G.input.slidePressed = false; // consumed here (tick must not clear it first)
  if (p.sliding) {
    p.slideT -= dt;
    // Slide lasts at least ~150 ms even on a quick tap, then ends on release
    // or when the timer runs out.
    const minElapsed = p.slideT < CFG.slideMs - 150;
    if (p.slideT <= 0 || (minElapsed && !G.input.slideHeld)) p.sliding = false;
  }

  // --- Gravity ---
  if (!p.grounded) {
    p.vy += CFG.gravity * dtS;
    p.y += p.vy * dtS;
    if (p.y >= groundY) {
      p.y = groundY;
      p.vy = 0;
      p.grounded = true;
      G.particles.push({ kind: 'dust', x: p.x, y: groundY, t: 0, life: 0.3 });
    }
  } else {
    p.coyoteT = CFG.coyoteMs;
  }
  if (p.grounded) p.coyoteT = CFG.coyoteMs; else p.coyoteT -= dt;

  // --- Timers ---
  if (p.invulnT > 0) p.invulnT -= dt;
  if (G.dashT > 0) G.dashT -= dt;

  // --- Run animation ---
  p.runPhase += dt * 0.02 * (G.speed / CFG.baseSpeed);
}

// Draw the turkey (flat vector cartoon) at reference scale S.
export function drawPlayer(ctx, G) {
  const p = G.player;
  const S = G.scale;
  const dash = G.dashT > 0;
  if (p.invulnT > 0 && Math.floor(p.invulnT / 90) % 2 === 0 && !dash) return; // blink

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(S, S);
  if (dash) {
    // golden glow while dashing
    ctx.shadowColor = '#FFD700';
    ctx.shadowBlur = 26;
  }
  const slide = p.sliding;
  const bodyCol = dash ? '#C98A1B' : PALETTE.turkeyBody;
  const chestCol = dash ? '#FFE9A8' : PALETTE.turkeyChest;

  // Tail fan (behind body)
  ctx.fillStyle = dash ? '#E8A93D' : '#6B2E1F';
  ctx.strokeStyle = '#1A1A1A'; ctx.lineWidth = 2.5;
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(i * 0.42 - Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(0, -34, 9, 30, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // Legs (animated)
  const legSwing = p.grounded && !slide ? Math.sin(p.runPhase) * 10 : 0;
  ctx.strokeStyle = '#E8A33D'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const legY = slide ? -14 : -2;
  ctx.beginPath();
  ctx.moveTo(-8, -16 + legY * 0.4); ctx.lineTo(-8 + legSwing, legY);
  ctx.moveTo(8, -16 + legY * 0.4); ctx.lineTo(8 - legSwing, legY);
  ctx.stroke();
  // Feet
  ctx.fillStyle = '#E8A33D';
  ctx.fillRect(-13 + legSwing, legY - 3, 12, 5);
  ctx.fillRect(3 - legSwing, legY - 3, 12, 5);

  // Body (oval) — squashed when sliding
  ctx.fillStyle = bodyCol;
  ctx.strokeStyle = '#1A1A1A'; ctx.lineWidth = 3;
  ctx.beginPath();
  if (slide) ctx.ellipse(2, -20, 36, 18, 0, 0, Math.PI * 2);
  else ctx.ellipse(0, -44, 30, 40, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  // Chest
  ctx.fillStyle = chestCol;
  ctx.beginPath();
  if (slide) ctx.ellipse(12, -16, 20, 11, 0, 0, Math.PI * 2);
  else ctx.ellipse(8, -38, 17, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing
  ctx.fillStyle = dash ? '#A86A12' : '#5E2718';
  ctx.beginPath();
  const wingFlap = p.grounded ? Math.sin(p.runPhase * 0.7) * 4 : -12;
  if (slide) ctx.ellipse(-6, -22, 18, 9, -0.2, 0, Math.PI * 2);
  else ctx.ellipse(-8, -46 + wingFlap, 15, 22, -0.35, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Head + neck (forward when sliding)
  const hx = slide ? 30 : 20;
  const hy = slide ? -30 : -92;
  ctx.strokeStyle = bodyCol; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10, slide ? -28 : -76);
  ctx.lineTo(hx, hy + 6);
  ctx.stroke();
  // Head
  ctx.fillStyle = bodyCol;
  ctx.strokeStyle = '#1A1A1A'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(hx, hy, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Beak
  ctx.fillStyle = '#FF9F1C';
  ctx.beginPath();
  ctx.moveTo(hx + 10, hy - 2); ctx.lineTo(hx + 24, hy + 2); ctx.lineTo(hx + 10, hy + 6);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Wattle (red)
  ctx.fillStyle = '#D62828';
  ctx.beginPath(); ctx.ellipse(hx + 12, hy + 10, 4, 7, 0.3, 0, Math.PI * 2); ctx.fill();
  // Eye
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.arc(hx + 4, hy - 4, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1A1A1A';
  ctx.beginPath(); ctx.arc(hx + 5.5, hy - 4, 2.2, 0, Math.PI * 2); ctx.fill();
  // Snood / crest
  ctx.fillStyle = '#D62828';
  ctx.beginPath(); ctx.arc(hx - 2, hy - 13, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
