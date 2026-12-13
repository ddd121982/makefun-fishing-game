// Golden Hour Angler — scenery: the sky, the sun's arc, clouds, the creek
// water with its waves and light, the bank, the angler and the fishing rod.
// Everything is drawn on canvas; there are no image files.

import { VIEW, WATER_TOP, BANK_TOP } from './config.js';
import { clamp, lerp } from './random.js';
import { drawFish } from './fish.js';

// Sky palettes keyed by hour: [top colour, horizon colour, sun colour].
function skyFor(hour) {
  if (hour < 7) return ['#2c3e63', '#f2a56b', '#ffd98a']; // dawn
  if (hour < 11) return ['#7ec3e8', '#cfeef7', '#fff3b0']; // morning
  if (hour < 16) return ['#5fb2e8', '#bfe8f5', '#fff8c8']; // midday
  if (hour < 18) return ['#6f9fd8', '#f7c489', '#ffe9a0']; // afternoon
  if (hour < 20) return ['#4a3f78', '#f08a4b', '#ff9d5c']; // dusk
  return ['#1d2440', '#3a2f55', '#f4ead0']; // night
}

export function drawSky(ctx, game) {
  const hour = Math.floor(game.clockMin / 60) % 24;
  const [top, horizon, sunColour] = skyFor(hour);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_TOP);
  grad.addColorStop(0, top);
  grad.addColorStop(1, horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, WATER_TOP + 2);

  // Sun (or moon) rides an arc across the sky through the day.
  const dayFrac = clamp((game.clockMin - 360) / (1200 - 360), 0, 1);
  const sunX = lerp(150, 1130, dayFrac);
  const sunY = 300 - Math.sin(dayFrac * Math.PI) * 215;
  const isMoon = hour >= 19;
  ctx.save();
  ctx.globalAlpha = isMoon ? 0.95 : 1;
  ctx.fillStyle = sunColour;
  ctx.beginPath();
  ctx.arc(sunX, sunY, isMoon ? 26 : 38, 0, Math.PI * 2);
  ctx.fill();
  if (isMoon) {
    ctx.fillStyle = 'rgba(180, 180, 200, 0.5)';
    ctx.beginPath();
    ctx.arc(sunX - 9, sunY - 6, 6, 0, Math.PI * 2);
    ctx.arc(sunX + 8, sunY + 8, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255, 240, 180, 0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + game.visualTime * 0.05;
      ctx.beginPath();
      ctx.moveTo(sunX + Math.cos(a) * 48, sunY + Math.sin(a) * 48);
      ctx.lineTo(sunX + Math.cos(a) * 60, sunY + Math.sin(a) * 60);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Stars at dusk.
  if (hour >= 18) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 40; i += 1) {
      const sx = ((i * 173.3) % 1240) + 20;
      const sy = ((i * 97.7) % 220) + 12;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(game.visualTime * 1.5 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 330 + game.visualTime * (6 + i * 2)) % 1450) - 100;
    const cy = 52 + i * 42;
    cloud(ctx, cx, cy, 1 + (i % 2) * 0.35);
  }

  // Distant tree line on the far bank.
  ctx.fillStyle = hour >= 18 ? '#2c2f4a' : '#4a7a52';
  ctx.beginPath();
  ctx.moveTo(0, WATER_TOP);
  for (let x = 0; x <= VIEW.width; x += 40) {
    const h = 26 + 18 * Math.sin(x * 0.021 + 1.7);
    ctx.lineTo(x, WATER_TOP - h);
  }
  ctx.lineTo(VIEW.width, WATER_TOP);
  ctx.closePath();
  ctx.fill();
  // A few round tree crowns.
  ctx.fillStyle = hour >= 18 ? '#33365a' : '#5d8f5f';
  for (let i = 0; i < 9; i += 1) {
    const tx = 60 + i * 140 + (i % 3) * 22;
    const ty = WATER_TOP - 34 - (i % 4) * 8;
    ctx.beginPath();
    ctx.arc(tx, ty, 26 + (i % 3) * 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function cloud(ctx, x, y, scale) {
  ctx.beginPath();
  ctx.ellipse(x, y, 52 * scale, 15 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 28 * scale, y + 5 * scale, 32 * scale, 12 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 30 * scale, y + 5 * scale, 34 * scale, 12 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawWater(ctx, game) {
  const hour = Math.floor(game.clockMin / 60) % 24;
  const deep = hour >= 18 ? '#1e3a5c' : '#2e6f8e';
  const shallow = hour >= 18 ? '#2f5a7d' : '#4fa8c4';
  const grad = ctx.createLinearGradient(0, WATER_TOP, 0, VIEW.height);
  grad.addColorStop(0, shallow);
  grad.addColorStop(0.35, deep);
  grad.addColorStop(1, '#16324a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_TOP, VIEW.width, VIEW.height - WATER_TOP);

  // Sun glitter on the water.
  const dayFrac = clamp((game.clockMin - 360) / (1200 - 360), 0, 1);
  const sunX = lerp(150, 1130, dayFrac);
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#ffe9a0';
  for (let i = 0; i < 26; i += 1) {
    const wob = Math.sin(game.visualTime * 2 + i * 1.7) * 26;
    const y = WATER_TOP + 14 + i * 9;
    const w = 60 - i * 1.4 + Math.abs(wob) * 0.4;
    ctx.fillRect(sunX - w / 2 + wob * 0.4, y, w, 3);
  }
  ctx.restore();

  // Light rays under the surface.
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#cfeef7';
  for (let i = 0; i < 5; i += 1) {
    const x = 420 + i * 190 + Math.sin(game.visualTime * 0.4 + i) * 24;
    ctx.beginPath();
    ctx.moveTo(x, WATER_TOP);
    ctx.lineTo(x + 70, VIEW.height);
    ctx.lineTo(x + 110, VIEW.height);
    ctx.lineTo(x + 30, WATER_TOP);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Fish shadows swimming below the surface.
  for (const sh of game.shadows) {
    const bob = Math.sin(sh.wobble) * 4;
    drawFish(ctx, sh.species, sh.x, sh.y + bob, sh.size, sh.speed > 0 ? 1 : -1, {
      silhouette: true,
      alpha: 0.35,
    });
  }

  // Lily pads at the Lily Pads spot; reeds at Reed Bank; rocks at Deep Pool.
  if (game.spotIndex === 1) drawLilyPads(ctx, game);
  if (game.spotIndex === 0) drawReeds(ctx, game);
  if (game.spotIndex === 2) drawRocks(ctx, game);

  // Surface waves: layered sine strokes.
  for (let layer = 0; layer < 3; layer += 1) {
    ctx.beginPath();
    const baseY = WATER_TOP + 2 + layer * 3;
    for (let x = 0; x <= VIEW.width; x += 8) {
      const y = baseY + Math.sin(x * 0.02 + game.visualTime * (1.4 + layer * 0.5) + layer * 2) * (2.2 + layer);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(255,255,255,${0.35 - layer * 0.1})`;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  // Short wave dashes further down the water.
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 14; i += 1) {
    const x = ((i * 197.5) % 1200) + 40 + Math.sin(game.visualTime * 0.8 + i) * 8;
    const y = 500 + ((i * 53) % 180);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 34, y);
    ctx.stroke();
  }

  // Ripples around the bobber.
  if (game.phase === 'waiting' || game.phase === 'bite' || game.phase === 'fight') {
    for (let r = 0; r < 3; r += 1) {
      const t = ((game.visualTime * 0.7 + r / 3) % 1);
      ctx.beginPath();
      ctx.ellipse(game.bobberX, game.bobberY + 4, 6 + t * 34, 3 + t * 9, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - t)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  // Splash particles.
  for (const p of game.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = '#dff3fa';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawLilyPads(ctx, game) {
  const pads = [
    [980, 560, 46], [1080, 620, 38], [880, 650, 34], [1150, 540, 30], [760, 600, 26],
  ];
  for (const [x, y, r] of pads) {
    ctx.fillStyle = '#3f8f4f';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.42, 0, 0.3, Math.PI * 2 - 0.3);
    ctx.fill();
    ctx.fillStyle = '#57ab63';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.15, y - 2, r * 0.7, r * 0.3, 0, 0.3, Math.PI * 2 - 0.3);
    ctx.fill();
  }
  // One flower.
  const fx = 980 + Math.sin(game.visualTime * 0.5) * 2;
  ctx.fillStyle = '#f7a8c4';
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(fx + Math.cos(a) * 9, 552 + Math.sin(a) * 5, 8, 4, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f2d13c';
  ctx.beginPath();
  ctx.arc(fx, 552, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawReeds(ctx, game) {
  ctx.strokeStyle = '#3d7a44';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i += 1) {
    const x = 700 + i * 48 + Math.sin(i * 2.3) * 10;
    const sway = Math.sin(game.visualTime * 1.2 + i) * 6;
    const topY = 400 - 26 - (i % 3) * 12;
    ctx.beginPath();
    ctx.moveTo(x, WATER_TOP + 4);
    ctx.quadraticCurveTo(x + sway * 0.4, (WATER_TOP + topY) / 2, x + sway, topY);
    ctx.stroke();
    // Seed head.
    ctx.fillStyle = '#8a6d3b';
    ctx.beginPath();
    ctx.ellipse(x + sway, topY - 4, 3.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRocks(ctx) {
  ctx.fillStyle = '#5a6670';
  const rocks = [[700, 700, 60, 22], [820, 705, 44, 16], [1150, 700, 70, 24], [950, 708, 36, 12]];
  for (const [x, y, rx, ry] of rocks) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.ellipse(x - rx * 0.2, y - ry * 0.4, rx * 0.5, ry * 0.45, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a6670';
  }
}

export function drawBank(ctx, game) {
  // Grassy bank the angler stands on.
  const grad = ctx.createLinearGradient(0, BANK_TOP, 0, WATER_TOP + 26);
  grad.addColorStop(0, '#6fae5e');
  grad.addColorStop(1, '#4c8a45');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, BANK_TOP + 30);
  ctx.quadraticCurveTo(220, BANK_TOP - 18, 480, BANK_TOP + 8);
  ctx.lineTo(480, WATER_TOP + 26);
  ctx.lineTo(0, WATER_TOP + 26);
  ctx.closePath();
  ctx.fill();
  // Grass tufts.
  ctx.strokeStyle = '#3e7a38';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const x = 12 + i * 18 + (i % 3) * 4;
    const y = BANK_TOP + 6 + (i % 5) * 5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3, y - 9);
    ctx.moveTo(x + 3, y);
    ctx.lineTo(x + 5, y - 8);
    ctx.stroke();
  }
  // A wooden bucket and a tackle box beside the angler.
  ctx.fillStyle = '#8a6d4b';
  ctx.beginPath();
  ctx.moveTo(300, 452);
  ctx.lineTo(340, 452);
  ctx.lineTo(334, 486);
  ctx.lineTo(306, 486);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6d5638';
  ctx.fillRect(298, 450, 44, 6);
  ctx.fillStyle = '#b0413e';
  ctx.fillRect(352, 466, 46, 20);
  ctx.fillStyle = '#d9d9d9';
  ctx.fillRect(352, 466, 46, 4);
}

// ---- Angler, rod and line ---------------------------------------------------

// Rod tip position, for the line to hang from. Bends toward the fish while fighting.
export function rodTip(game) {
  const bend = game.phase === 'fight' && game.fish
    ? clamp(game.tension / 100, 0, 1) * 34 + game.fish.pullNow * 12
    : 0;
  return { x: 236 + bend * 0.7, y: 300 - bend * 0.35 };
}

export function drawAnglerAndRod(ctx, game) {
  // Angler: a simple seated figure in a wide hat, facing the water.
  ctx.save();
  // Legs (seated on a stool).
  ctx.strokeStyle = '#3a4a5a';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(168, 400);
  ctx.lineTo(196, 446);
  ctx.moveTo(188, 402);
  ctx.lineTo(214, 444);
  ctx.stroke();
  // Stool.
  ctx.fillStyle = '#7a5c38';
  ctx.fillRect(150, 428, 46, 8);
  ctx.fillRect(158, 436, 6, 22);
  ctx.fillRect(184, 436, 6, 22);
  // Body: a warm jacket.
  ctx.fillStyle = '#b0413e';
  ctx.beginPath();
  ctx.moveTo(158, 396);
  ctx.quadraticCurveTo(150, 340, 176, 322);
  ctx.quadraticCurveTo(196, 314, 206, 330);
  ctx.quadraticCurveTo(214, 360, 208, 396);
  ctx.closePath();
  ctx.fill();
  // Arm reaching to the rod.
  ctx.strokeStyle = '#b0413e';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(196, 336);
  ctx.lineTo(228, 312);
  ctx.stroke();
  // Head and hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(184, 302, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6d5638';
  ctx.beginPath();
  ctx.ellipse(184, 294, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(184, 290, 12, Math.PI, 0);
  ctx.fill();
  ctx.restore();

  // Rod: from the hand out over the water, bending while fighting.
  const tip = rodTip(game);
  ctx.save();
  ctx.strokeStyle = '#5b4632';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(228, 312);
  ctx.quadraticCurveTo(232, 306, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a6d4b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(228, 312);
  ctx.quadraticCurveTo(232, 306, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(232, 318, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5c38';
  ctx.beginPath();
  ctx.arc(232, 318, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawLine(ctx, game, tip);
}

function drawLine(ctx, game, tip) {
  const hasBobber = ['waiting', 'bite', 'fight'].includes(game.phase);
  if (!hasBobber && game.phase !== 'casting') return;
  let endX = game.bobberX;
  let endY = game.bobberY;
  if (game.phase === 'casting') {
    // Line flies out with the cast.
    const t = clamp(game.castPower, 0, 1);
    endX = tip.x + t * 420;
    endY = 330 - Math.sin(t * Math.PI) * 90;
  }
  const fighting = game.phase === 'fight';
  const taut = fighting ? clamp(0.3 + game.tension / 160, 0.3, 1) : 0.55;
  const midX = (tip.x + endX) / 2;
  const midY = Math.max(tip.y, endY) + (1 - taut) * 46 + 12;
  ctx.save();
  ctx.strokeStyle = fighting && game.tension > 88 ? '#ff5a4a' : 'rgba(240, 244, 246, 0.9)';
  ctx.lineWidth = fighting && game.tension > 88 ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();
  ctx.restore();

  if (hasBobber) drawBobber(ctx, game, endX, endY);
}

function drawBobber(ctx, game, x, y) {
  const dip = game.bobberDip || 0;
  const bobY = y + Math.sin(game.visualTime * 2.2) * 1.5 + dip * 7;
  // Stem.
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, bobY - 12);
  ctx.lineTo(x, bobY + 4);
  ctx.stroke();
  // Float: red top, white bottom.
  ctx.fillStyle = '#e23b2e';
  ctx.beginPath();
  ctx.arc(x, bobY - 4, 7, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#f7f7f2';
  ctx.beginPath();
  ctx.arc(x, bobY - 4, 7, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, bobY - 4, 7, 0, Math.PI * 2);
  ctx.stroke();

  // Bite flash: a big "!" above the bobber while a fish is on.
  if (game.phase === 'bite') {
    const pulse = 1 + Math.sin(game.visualTime * 14) * 0.15;
    ctx.save();
    ctx.translate(x, bobY - 46);
    ctx.scale(pulse, pulse);
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#fff';
    ctx.strokeText('!', 0, 0);
    ctx.fillStyle = '#e23b2e';
    ctx.fillText('!', 0, 0);
    ctx.restore();
  }
}
