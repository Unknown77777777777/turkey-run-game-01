// render.js — every pixel of Turkey Run: sky, parallax, ground, obstacles,
// feathers, farmer, turkey, HUD and overlays. One job: draw the state G.
import { PALETTE, BIOMES, OBSTACLES } from './config.js';
import { drawPlayer, playerBox } from './player.js';
import { obstacleBox, farmerX } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 20, s / 20);
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-11, -4, -6, -12, 0, -5);
  ctx.bezierCurveTo(6, -12, 11, -4, 0, 6);
  ctx.closePath();
  ctx.fillStyle = filled ? '#E63946' : 'rgba(255,255,255,0.35)';
  ctx.fill();
  ctx.strokeStyle = '#1A1A1A'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
}

function drawFeatherIcon(ctx, x, y, s, bob) {
  ctx.save();
  ctx.translate(x, y + Math.sin(bob) * 2);
  ctx.rotate(-0.5);
  ctx.fillStyle = '#FFD700';
  ctx.strokeStyle = '#B8860B'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.32, s * 0.62, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#B8860B';
  ctx.beginPath(); ctx.moveTo(0, -s * 0.6); ctx.lineTo(0, s * 0.75); ctx.stroke();
  ctx.restore();
}

// --- Background ------------------------------------------------------------
function drawSky(ctx, G) {
  const b = BIOMES[G.world.biome];
  const grad = ctx.createLinearGradient(0, 0, 0, G.groundY);
  grad.addColorStop(0, b.skyTop);
  grad.addColorStop(0.65, b.skyBot);
  grad.addColorStop(1, '#FFE9A8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, G.W, G.groundY + 2);
  // Sun
  const sx = G.W * 0.82, sy = G.H * 0.2, sr = 46 * G.scale;
  ctx.fillStyle = 'rgba(255, 240, 180, 0.9)';
  ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFF3C4';
  ctx.beginPath(); ctx.arc(sx, sy, sr * 0.7, 0, Math.PI * 2); ctx.fill();
  // Clouds (parallax 0.15)
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = (((i * 397 + 120) - G.scroll * 0.15) % (G.W + 260) + G.W + 260) % (G.W + 260) - 130;
    const cy = 60 + i * 42 + (i % 2) * 18;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 44, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills (parallax 0.3)
  ctx.fillStyle = b.hill;
  for (let i = -1; i < 4; i++) {
    const hx = i * 420 - ((G.scroll * 0.3) % 420);
    ctx.beginPath();
    ctx.ellipse(hx + 210, G.groundY + 6, 260, 90, 0, Math.PI, 0);
    ctx.fill();
  }
  // Trees / fence posts (parallax 0.6)
  for (let i = 0; i < 8; i++) {
    const tx = (((i * 263 + 90) - G.scroll * 0.6) % (G.W + 200) + G.W + 200) % (G.W + 200) - 100;
    if (G.world.biome === 2) {
      // pine trees in the forest
      ctx.fillStyle = b.tree;
      ctx.beginPath();
      ctx.moveTo(tx, G.groundY - 150);
      ctx.lineTo(tx - 34, G.groundY - 60);
      ctx.lineTo(tx + 34, G.groundY - 60);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5A4632';
      ctx.fillRect(tx - 5, G.groundY - 62, 10, 62);
    } else {
      // fence posts on farm/road
      ctx.fillStyle = '#7A5A33';
      ctx.fillRect(tx, G.groundY - 44, 8, 44);
      ctx.fillRect(tx - 4, G.groundY - 48, 16, 6);
    }
  }
  // Birds
  ctx.strokeStyle = 'rgba(60,30,20,0.7)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const bx = (((i * 500 + 200) - G.scroll * 0.5) % (G.W + 300) + G.W + 300) % (G.W + 300) - 150;
    const by = 90 + i * 36;
    const flap = Math.sin(G.time * 6 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 10, by); ctx.quadraticCurveTo(bx - 3, by - 6 - flap, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 6 - flap, bx + 10, by);
    ctx.stroke();
  }
}

function drawGround(ctx, G) {
  const b = BIOMES[G.world.biome];
  ctx.fillStyle = b.ground;
  ctx.fillRect(0, G.groundY, G.W, G.H - G.groundY);
  ctx.fillStyle = PALETTE.groundDark;
  ctx.fillRect(0, G.groundY, G.W, 8);
  // scrolling tufts / stones
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 14; i++) {
    const gx = (((i * 173 + 40) - G.scroll) % (G.W + 120) + G.W + 120) % (G.W + 120) - 60;
    ctx.beginPath();
    ctx.ellipse(gx, G.groundY + 26 + (i % 3) * 22, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (G.world.biome === 1) {
    // road dashes
    ctx.fillStyle = '#F5EFE0';
    for (let i = 0; i < 8; i++) {
      const dx = (((i * 190) - G.scroll * 1.0) % (G.W + 200) + G.W + 200) % (G.W + 200) - 100;
      ctx.fillRect(dx, G.groundY + (G.H - G.groundY) / 2 - 4, 70, 8);
    }
  }
}

// --- Obstacles -------------------------------------------------------------
function drawObstacle(ctx, G, ob) {
  const S = G.scale;
  const groundY = G.groundY;
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1A1A1A';
  switch (ob.type) {
    case 'fence': {
      ctx.fillStyle = '#A9713F';
      for (let i = 0; i < 3; i++) {
        const px = ob.x + i * (ob.w / 3);
        ctx.fillRect(px, ob.y, 8 * S, ob.h);
        ctx.strokeRect(px, ob.y, 8 * S, ob.h);
      }
      ctx.fillRect(ob.x, ob.y + 8 * S, ob.w, 9 * S);
      ctx.fillRect(ob.x, ob.y + ob.h - 20 * S, ob.w, 9 * S);
      ctx.strokeRect(ob.x, ob.y + 8 * S, ob.w, 9 * S);
      ctx.strokeRect(ob.x, ob.y + ob.h - 20 * S, ob.w, 9 * S);
      break;
    }
    case 'hay':
    case 'hayRoll': {
      ctx.save();
      ctx.translate(ob.x + ob.w / 2, ob.y + ob.h / 2);
      if (ob.type === 'hayRoll') ctx.rotate(ob.roll);
      ctx.fillStyle = '#E8B84B';
      ctx.beginPath(); ctx.arc(0, 0, ob.w / 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#B8860B'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, ob.w * 0.32, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, ob.w * 0.16, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      break;
    }
    case 'tractor': {
      ctx.fillStyle = '#C0392B';
      roundRect(ctx, ob.x, ob.y + 34 * S, ob.w * 0.62, ob.h - 34 * S, 8); ctx.fill(); ctx.stroke();
      roundRect(ctx, ob.x + ob.w * 0.55, ob.y, ob.w * 0.4, ob.h * 0.55, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#BFE3F0';
      ctx.fillRect(ob.x + ob.w * 0.6, ob.y + 8 * S, ob.w * 0.3, ob.h * 0.3);
      ctx.strokeRect(ob.x + ob.w * 0.6, ob.y + 8 * S, ob.w * 0.3, ob.h * 0.3);
      // wheels
      ctx.fillStyle = '#1A1A1A';
      ctx.beginPath(); ctx.arc(ob.x + ob.w * 0.22, groundY - 16 * S, 17 * S, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ob.x + ob.w * 0.78, groundY - 20 * S, 21 * S, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#888';
      ctx.beginPath(); ctx.arc(ob.x + ob.w * 0.22, groundY - 16 * S, 7 * S, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ob.x + ob.w * 0.78, groundY - 20 * S, 9 * S, 0, Math.PI * 2); ctx.fill();
      // exhaust puff
      ctx.fillStyle = 'rgba(200,200,200,0.8)';
      ctx.beginPath(); ctx.arc(ob.x + ob.w * 0.5, ob.y - 10 * S, 7 * S, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'oven': {
      ctx.fillStyle = '#9AA5AD';
      roundRect(ctx, ob.x, ob.y, ob.w, ob.h, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2B2B2B';
      roundRect(ctx, ob.x + 12 * S, ob.y + 16 * S, ob.w - 24 * S, ob.h * 0.42, 5); ctx.fill();
      // glowing fire inside
      ctx.fillStyle = '#FF7B24';
      ctx.beginPath();
      ctx.moveTo(ob.x + ob.w * 0.3, ob.y + ob.h * 0.5);
      ctx.quadraticCurveTo(ob.x + ob.w * 0.42, ob.y + ob.h * 0.28, ob.x + ob.w * 0.5, ob.y + ob.h * 0.48);
      ctx.quadraticCurveTo(ob.x + ob.w * 0.6, ob.y + ob.h * 0.3, ob.x + ob.w * 0.7, ob.y + ob.h * 0.5);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#D62828';
      ctx.beginPath(); ctx.arc(ob.x + ob.w / 2, ob.y + ob.h * 0.62, 6 * S, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3E5641';
      ctx.fillRect(ob.x + 10 * S, ob.y + ob.h - 14 * S, ob.w - 20 * S, 6 * S);
      break;
    }
    case 'windmill': {
      // post + rotating blades
      ctx.fillStyle = '#A9713F';
      ctx.fillRect(ob.x + ob.w * 0.42, ob.y + 60 * S, ob.w * 0.16, ob.h - 60 * S);
      ctx.strokeRect(ob.x + ob.w * 0.42, ob.y + 60 * S, ob.w * 0.16, ob.h - 60 * S);
      const cx = ob.x + ob.w / 2, cy = ob.y + 42 * S;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ob.angle);
      ctx.fillStyle = '#F5EFE0';
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(10 * S, -8 * S); ctx.lineTo(10 * S, -58 * S); ctx.lineTo(-4 * S, -58 * S);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#C0392B';
      ctx.beginPath(); ctx.arc(cx, cy, 8 * S, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      break;
    }
    case 'branch': {
      // trunk on the right, bough with leaves stretching left over the path
      ctx.fillStyle = '#5A3A22';
      ctx.fillRect(ob.x + ob.w - 16 * S, ob.y + 10 * S, 16 * S, groundY - ob.y - 10 * S);
      ctx.strokeRect(ob.x + ob.w - 16 * S, ob.y + 10 * S, 16 * S, groundY - ob.y - 10 * S);
      ctx.strokeStyle = '#5A3A22'; ctx.lineWidth = 10 * S; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ob.x - 10, ob.y + 12 * S);
      ctx.quadraticCurveTo(ob.x + ob.w / 2, ob.y - 14 * S, ob.x + ob.w + 10, ob.y + 6 * S);
      ctx.stroke();
      ctx.fillStyle = '#2F5233';
      for (let i = 0; i < 5; i++) {
        const lx = ob.x + 12 * S + i * (ob.w / 5);
        ctx.beginPath(); ctx.ellipse(lx, ob.y + 2 * S + (i % 2) * 10 * S, 16 * S, 9 * S, 0.4, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'knife': {
      // Hook + chain + swinging blade (drawn to match obstacleBox).
      const pivotY = ob.y;
      const len = ob.h;
      const tipX = ob.x + ob.w / 2 + len * Math.sin(ob.angle) * 0.55;
      const tipY = pivotY + len * Math.cos(ob.angle);
      ctx.strokeStyle = '#1A1A1A'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(ob.x + ob.w / 2, pivotY - 8 * S, 8 * S, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#555'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ob.x + ob.w / 2, pivotY - 2 * S); ctx.lineTo(tipX, tipY - 55 * S); ctx.stroke();
      // blade
      ctx.save();
      ctx.translate(tipX, tipY - 27 * S);
      ctx.rotate(-ob.angle * 0.5);
      ctx.fillStyle = '#D8DEE3';
      ctx.strokeStyle = '#1A1A1A'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-11 * S, -28 * S);
      ctx.lineTo(11 * S, -28 * S);
      ctx.lineTo(11 * S, 18 * S);
      ctx.quadraticCurveTo(0, 30 * S, -11 * S, 18 * S);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // handle
      ctx.fillStyle = '#3E2723';
      ctx.fillRect(-11 * S, -40 * S, 22 * S, 13 * S);
      ctx.strokeRect(-11 * S, -40 * S, 22 * S, 13 * S);
      ctx.restore();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

// --- Farmer ----------------------------------------------------------------
function drawFarmer(ctx, G) {
  const S = G.scale;
  // Clamp so the farmer always peeks in from the left edge, even on narrow
  // portrait screens where the full gap would push him off-canvas.
  const fx = Math.max(30 * S, farmerX(G));
  const groundY = G.groundY;
  const bob = Math.sin(G.time * 11) * 3 * S;
  ctx.save();
  ctx.translate(fx, groundY + bob);
  ctx.scale(S, S);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#1A1A1A';
  // legs (running)
  const swing = Math.sin(G.time * 11) * 9;
  ctx.strokeStyle = '#3A4A6B'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -34); ctx.lineTo(-6 + swing, 0);
  ctx.moveTo(6, -34); ctx.lineTo(6 - swing, 0);
  ctx.stroke();
  // body: plaid shirt
  ctx.fillStyle = '#C0392B';
  ctx.beginPath(); ctx.ellipse(0, -58, 20, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#7A1F16'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-18, -66); ctx.lineTo(18, -66); ctx.moveTo(-19, -54); ctx.lineTo(19, -54);
  ctx.moveTo(-8, -82); ctx.lineTo(-8, -34); ctx.moveTo(8, -82); ctx.lineTo(8, -34);
  ctx.stroke();
  // arm reaching forward + pitchfork
  ctx.strokeStyle = '#E8B4A0'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(12, -70); ctx.lineTo(34, -52); ctx.stroke();
  ctx.strokeStyle = '#7A5A33'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(30, -96); ctx.lineTo(44, -30); ctx.stroke();
  ctx.strokeStyle = '#B8C0C8'; ctx.lineWidth = 2.5;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(30 + i * 5, -96); ctx.lineTo(38 + i * 6, -112); ctx.stroke();
  }
  // head
  ctx.fillStyle = '#E8B4A0';
  ctx.beginPath(); ctx.arc(2, -92, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // straw hat
  ctx.fillStyle = '#E8C95A';
  ctx.beginPath(); ctx.ellipse(2, -100, 22, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(2, -102, 11, Math.PI, 0); ctx.fill(); ctx.stroke();
  // angry eye + moustache
  ctx.fillStyle = '#1A1A1A';
  ctx.beginPath(); ctx.arc(8, -94, 2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5A3A22'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(6, -84); ctx.lineTo(16, -84); ctx.stroke();
  ctx.restore();
}

// --- HUD -------------------------------------------------------------------
function drawHUD(ctx, G) {
  const S = G.scale;
  // HUD scale: shrink on narrow screens so score box, farmer track and
  // hearts never overlap (portrait phones are ~720 px wide).
  const U = Math.min(S, G.W / 1100);
  const pad = 16 * U;
  ctx.save();
  ctx.textBaseline = 'top';
  // Score (big, top-left)
  ctx.fillStyle = 'rgba(26,26,26,0.55)';
  roundRect(ctx, pad - 6, pad - 6, 250 * U, 92 * U, 12); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(34 * U)}px system-ui, sans-serif`;
  ctx.fillText(`SCORE ${Math.floor(G.score).toLocaleString('en-US')}`, pad, pad);
  ctx.font = `700 ${Math.round(17 * U)}px system-ui, sans-serif`;
  ctx.fillStyle = '#FFE9A8';
  ctx.fillText(`DIST ${Math.floor(G.meters)} m   BEST ${Math.floor(G.best).toLocaleString('en-US')}`, pad, pad + 44 * U);
  ctx.fillText(`FEATHER ${G.feathers}`, pad, pad + 66 * U);
  drawFeatherIcon(ctx, pad + 118 * U, pad + 76 * U, 16 * U, G.time * 3);

  // Hearts (top-right)
  const hs = 26 * U;
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, G.W - pad - (2 - i) * (hs + 8) - hs / 2, pad + 16 * U, hs, i < G.hearts);
  }
  // Rage bar (under hearts)
  const bw = 170 * U, bh = 14 * U;
  const bx = G.W - pad - bw, by = pad + 46 * U;
  ctx.fillStyle = 'rgba(26,26,26,0.55)';
  roundRect(ctx, bx - 5, by - 5, bw + 10, bh + 22, 8); ctx.fill();
  ctx.fillStyle = '#3A2A1A';
  roundRect(ctx, bx, by, bw, bh, 7); ctx.fill();
  ctx.fillStyle = G.dashT > 0 ? '#FFD700' : PALETTE.rage;
  if (G.rage > 0 || G.dashT > 0) {
    const frac = G.dashT > 0 ? 1 : G.rage / 100;
    roundRect(ctx, bx, by, bw * frac, bh, 7); ctx.fill();
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${Math.round(12 * U)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(G.dashT > 0 ? 'GOBBLE DASH!' : `RAGE ${Math.floor(G.rage)}%`, bx + bw / 2, by + bh + 4);
  ctx.textAlign = 'left';

  // Farmer distance indicator (top-centre): turkey vs farmer dots on a track
  const tw = 190 * U, tx = (G.W - tw) / 2, ty = pad + 6;
  ctx.fillStyle = 'rgba(26,26,26,0.45)';
  roundRect(ctx, tx - 8, ty - 6, tw + 16, 30 * U, 10); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${Math.round(12 * U)}px system-ui, sans-serif`;
  ctx.fillText('FARMER', tx, ty);
  const frac = 1 - (G.world.farmerGap - 64) / (340 - 64); // 1 = right on your tail
  const trackX = tx + 62 * U, trackW = tw - 72 * U;
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(trackX, ty + 5 * U, trackW, 3);
  // farmer dot (left, chasing) and turkey dot (right)
  ctx.fillStyle = '#C0392B';
  ctx.beginPath(); ctx.arc(trackX + trackW * (1 - frac) * 0.9, ty + 6 * U, 6 * U, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFD700';
  ctx.beginPath(); ctx.arc(trackX + trackW, ty + 6 * U, 6 * U, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPopups(ctx, G) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const p of G.popups) {
    const a = 1 - p.t / p.life;
    ctx.globalAlpha = Math.max(0, a);
    ctx.font = `800 ${Math.round(30 * G.scale)}px system-ui, sans-serif`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#1A1A1A';
    ctx.strokeText(p.text, p.x, p.y - p.t * 40);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y - p.t * 40);
  }
  ctx.restore();
}

function drawBanner(ctx, G) {
  const b = G.world.banner || G.banner;
  if (!b) return;
  const a = b.t < 0.2 ? b.t / 0.2 : b.t > b.life - 0.4 ? Math.max(0, (b.life - b.t) / 0.4) : 1;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.font = `800 ${Math.round(44 * G.scale)}px system-ui, sans-serif`;
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#1A1A1A';
  ctx.strokeText(b.text, G.W / 2, G.H * 0.24);
  ctx.fillStyle = '#FFD700';
  ctx.fillText(b.text, G.W / 2, G.H * 0.24);
  ctx.font = `700 ${Math.round(18 * G.scale)}px system-ui, sans-serif`;
  ctx.lineWidth = 5;
  ctx.strokeText(b.sub, G.W / 2, G.H * 0.24 + 52 * G.scale);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(b.sub, G.W / 2, G.H * 0.24 + 52 * G.scale);
  ctx.restore();
}

// --- Overlays ---------------------------------------------------------------
function overlayDim(ctx, G, alpha) {
  ctx.fillStyle = `rgba(20,10,5,${alpha})`;
  ctx.fillRect(0, 0, G.W, G.H);
}

function bigButton(ctx, G, label, cx, cy, w, h, accent) {
  ctx.save();
  ctx.fillStyle = accent ? '#D94F30' : 'rgba(255,255,255,0.92)';
  roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#1A1A1A'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = accent ? '#FFFFFF' : '#1A1A1A';
  ctx.font = `800 ${Math.round(22 * G.scale)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy + 1);
  ctx.restore();
  return { x: cx - w / 2, y: cy - h / 2, w, h, label };
}

function drawTitle(ctx, G) {
  overlayDim(ctx, G, 0.35);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `800 ${Math.round(64 * G.scale)}px system-ui, sans-serif`;
  ctx.lineWidth = 10; ctx.strokeStyle = '#1A1A1A';
  ctx.strokeText('TURKEY RUN', G.W / 2, G.H * 0.16);
  ctx.fillStyle = '#FFD700';
  ctx.fillText('TURKEY RUN', G.W / 2, G.H * 0.16);
  ctx.font = `800 ${Math.round(26 * G.scale)}px system-ui, sans-serif`;
  ctx.lineWidth = 6;
  ctx.strokeText('— Escape the Farm —', G.W / 2, G.H * 0.16 + 72 * G.scale);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('— Escape the Farm —', G.W / 2, G.H * 0.16 + 72 * G.scale);
  ctx.font = `700 ${Math.round(19 * G.scale)}px system-ui, sans-serif`;
  ctx.fillStyle = '#FFE9A8';
  ctx.fillText('Thanksgiving is coming… run!', G.W / 2, G.H * 0.16 + 108 * G.scale);
  ctx.font = `700 ${Math.round(20 * G.scale)}px system-ui, sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('Press SPACE or TAP to start', G.W / 2, G.H * 0.62);
  ctx.font = `400 ${Math.round(16 * G.scale)}px system-ui, sans-serif`;
  ctx.fillStyle = '#FFE9A8';
  ctx.fillText('SPACE / ↑ / tap right — JUMP      ↓ / S / tap left — SLIDE', G.W / 2, G.H * 0.68);
  ctx.fillText('Golden feathers fill your RAGE — full rage = GOBBLE DASH!', G.W / 2, G.H * 0.72);
  ctx.fillText('Jump fences & ovens. Slide under windmills, branches & the carving knife.', G.W / 2, G.H * 0.76);
  if (G.best > 0) {
    ctx.font = `800 ${Math.round(20 * G.scale)}px system-ui, sans-serif`;
    ctx.fillStyle = '#FFD700';
    ctx.fillText(`BEST SCORE: ${Math.floor(G.best).toLocaleString('en-US')}`, G.W / 2, G.H * 0.83);
  }
  ctx.restore();
}

function drawCaught(ctx, G) {
  overlayDim(ctx, G, 0.62);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `800 ${Math.round(72 * G.scale)}px system-ui, sans-serif`;
  ctx.lineWidth = 10; ctx.strokeStyle = '#1A1A1A';
  ctx.strokeText('CAUGHT!', G.W / 2, G.H * 0.14);
  ctx.fillStyle = '#E63946';
  ctx.fillText('CAUGHT!', G.W / 2, G.H * 0.14);
  ctx.font = `700 ${Math.round(22 * G.scale)}px system-ui, sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('The farmer got you… Thanksgiving dinner is served.', G.W / 2, G.H * 0.14 + 84 * G.scale);
  ctx.font = `800 ${Math.round(34 * G.scale)}px system-ui, sans-serif`;
  ctx.fillStyle = '#FFD700';
  ctx.fillText(`SCORE ${Math.floor(G.score).toLocaleString('en-US')}    •    ${Math.floor(G.meters)} m`, G.W / 2, G.H * 0.34);
  if (G.newBest) {
    ctx.font = `800 ${Math.round(30 * G.scale)}px system-ui, sans-serif`;
    ctx.fillStyle = '#FFD700';
    ctx.fillText('★ NEW BEST! ★', G.W / 2, G.H * 0.34 + 48 * G.scale);
    ctx.font = `700 ${Math.round(18 * G.scale)}px system-ui, sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('Personal Best!', G.W / 2, G.H * 0.34 + 82 * G.scale);
  } else {
    ctx.font = `700 ${Math.round(18 * G.scale)}px system-ui, sans-serif`;
    ctx.fillStyle = '#FFE9A8';
    ctx.fillText(`Best: ${Math.floor(G.best).toLocaleString('en-US')}`, G.W / 2, G.H * 0.34 + 48 * G.scale);
  }
  ctx.restore();
  G.buttons = [
    bigButton(ctx, G, '↻  RETRY  (R)', G.W / 2, G.H * 0.62, 260 * G.scale, 56 * G.scale, true),
    bigButton(ctx, G, 'TITLE SCREEN', G.W / 2, G.H * 0.62 + 72 * G.scale, 260 * G.scale, 48 * G.scale, false),
  ];
}

function drawEscaped(ctx, G) {
  overlayDim(ctx, G, 0.55);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `800 ${Math.round(56 * G.scale)}px system-ui, sans-serif`;
  ctx.lineWidth = 9; ctx.strokeStyle = '#1A1A1A';
  ctx.strokeText('ESCAPED TO THE FOREST!', G.W / 2, G.H * 0.14);
  ctx.fillStyle = '#7ED957';
  ctx.fillText('ESCAPED TO THE FOREST!', G.W / 2, G.H * 0.14);
  ctx.font = `700 ${Math.round(22 * G.scale)}px system-ui, sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('You outran the farmer — 2,500 m to freedom!', G.W / 2, G.H * 0.14 + 70 * G.scale);
  ctx.font = `800 ${Math.round(34 * G.scale)}px system-ui, sans-serif`;
  ctx.fillStyle = '#FFD700';
  ctx.fillText(`SCORE ${Math.floor(G.score).toLocaleString('en-US')}    •    ${Math.floor(G.meters)} m`, G.W / 2, G.H * 0.32);
  if (G.newBest) {
    ctx.font = `800 ${Math.round(28 * G.scale)}px system-ui, sans-serif`;
    ctx.fillText('★ NEW BEST! ★', G.W / 2, G.H * 0.32 + 46 * G.scale);
  }
  ctx.restore();
  G.buttons = [
    bigButton(ctx, G, '▶  KEEP RUNNING', G.W / 2, G.H * 0.58, 300 * G.scale, 56 * G.scale, true),
    bigButton(ctx, G, '↻  PLAY AGAIN', G.W / 2, G.H * 0.58 + 72 * G.scale, 300 * G.scale, 48 * G.scale, false),
  ];
}

function drawPaused(ctx, G) {
  overlayDim(ctx, G, 0.5);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `800 ${Math.round(52 * G.scale)}px system-ui, sans-serif`;
  ctx.lineWidth = 8; ctx.strokeStyle = '#1A1A1A';
  ctx.strokeText('PAUSED', G.W / 2, G.H * 0.4);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('PAUSED', G.W / 2, G.H * 0.4);
  ctx.font = `700 ${Math.round(19 * G.scale)}px system-ui, sans-serif`;
  ctx.fillStyle = '#FFE9A8';
  ctx.fillText('Press P to resume', G.W / 2, G.H * 0.4 + 56 * G.scale);
  ctx.restore();
}

// --- Particles ---------------------------------------------------------------
function drawParticles(ctx, G) {
  for (const pt of G.particles) {
    const a = 1 - pt.t / pt.life;
    if (pt.kind === 'dust') {
      ctx.fillStyle = `rgba(190,160,110,${0.6 * a})`;
      ctx.beginPath(); ctx.arc(pt.x, pt.y - 4, 6 * (1 + pt.t * 2), 0, Math.PI * 2); ctx.fill();
    } else if (pt.kind === 'chip') {
      ctx.fillStyle = `rgba(62,86,65,${a})`;
      ctx.fillRect(pt.x - 4, pt.y - 4, 8, 8);
    } else if (pt.kind === 'burst') {
      ctx.fillStyle = `rgba(255,215,0,${a})`;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 10 + pt.t * 60, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// --- Main draw ----------------------------------------------------------------
export function render(ctx, G) {
  ctx.save();
  if (G.shake > 0) {
    ctx.translate((Math.random() - 0.5) * G.shake * 22, (Math.random() - 0.5) * G.shake * 22);
  }
  drawSky(ctx, G);
  drawGround(ctx, G);

  // Feathers
  for (const f of G.world.feathers) {
    if (f.taken) continue;
    drawFeatherIcon(ctx, f.x, f.y + Math.sin(f.bob) * 4, 26 * G.scale, f.bob);
  }
  // Obstacles
  for (const ob of G.world.obstacles) {
    if (ob.hit) continue;
    drawObstacle(ctx, G, ob);
  }
  // Farmer (behind the turkey) then the turkey
  drawFarmer(ctx, G);
  drawPlayer(ctx, G);
  drawParticles(ctx, G);

  // Dash speed lines
  if (G.dashT > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const ly = ((i * 97 + G.time * 900) % G.H);
      ctx.beginPath();
      ctx.moveTo(G.W - ((G.time * 1400 + i * 130) % (G.W + 200)), ly);
      ctx.lineTo(G.W - ((G.time * 1400 + i * 130) % (G.W + 200)) + 90, ly);
      ctx.stroke();
    }
  }
  // Near-miss flash
  if (G.flash > 0) {
    ctx.fillStyle = `rgba(255,215,0,${G.flash * 1.2})`;
    ctx.fillRect(0, 0, G.W, G.H);
  }

  drawPopups(ctx, G);
  if (G.state === 'running' || G.state === 'paused' || G.state === 'caught' || G.state === 'escaped') {
    drawHUD(ctx, G);
  }
  drawBanner(ctx, G);
  if (G.state === 'title') drawTitle(ctx, G);
  if (G.state === 'caught') drawCaught(ctx, G);
  if (G.state === 'escaped') drawEscaped(ctx, G);
  if (G.state === 'paused') drawPaused(ctx, G);
  ctx.restore();
}
