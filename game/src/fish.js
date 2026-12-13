// Golden Hour Angler — fish: choosing what bites, how it fights, and how
// each species looks. Art is drawn fresh here, per species, on canvas.

import { SPECIES, RARITY_COLOURS } from './config.js';
import { clamp, pickWeighted, range } from './random.js';

// Which species can bite right now, at this spot and hour, with this bait.
export function availableSpecies(spotId, hour, rareBonus) {
  return SPECIES.filter((s) => s.spot === spotId && s.active.includes(hour));
}

// Roll the fish that takes the bait. Rarer fish weigh less in the roll;
// the bait's rareBonus lifts the rare end of the table.
export function rollFish(rng, spotId, hour, rareBonus, castDistance) {
  const pool = availableSpecies(spotId, hour, rareBonus);
  if (pool.length === 0) return rollFallback(rng);
  const entries = pool.map((s) => {
    let weight = 10 - s.rarity * 3;
    if (s.rarity >= 2) weight += rareBonus * 6;
    if (s.rarity === 3) weight = Math.max(0.6, weight + rareBonus * 4);
    // Deeper casts (further out) favour the bigger fish of the spot.
    if (castDistance > 34 && s.rarity >= 1) weight *= 1.5;
    return [s, Math.max(0.5, weight)];
  });
  const species = pickWeighted(rng, entries);
  const kg = range(rng, species.minKg, species.maxKg);
  // A small chance of a trophy: a fish well above its usual size.
  const trophy = rng() < 0.06;
  const finalKg = trophy ? species.maxKg * range(rng, 1.05, 1.25) : kg;
  return { species, kg: finalKg, trophy };
}

function rollFallback(rng) {
  const species = SPECIES[0];
  return { species, kg: range(rng, species.minKg, species.maxKg), trophy: false };
}

// A fighting fish: distance from the angler, stamina, pull pattern.
export function makeFighter(rng, rolled, castDistance) {
  const pull = rolled.species.pull;
  return {
    species: rolled.species,
    kg: rolled.kg,
    trophy: rolled.trophy,
    distance: castDistance,
    startDistance: castDistance,
    stamina: 100,
    // lateral position across the water, -1 (left) .. 1 (right)
    lateral: range(rng, -0.4, 0.4),
    lateralVel: 0,
    pull,
    // pull pattern: 'burst' | 'cruise' | 'rest', with a timer
    mode: 'cruise',
    modeTimer: range(rng, 1.2, 2.4),
    burstStrength: 0.6 + pull * 0.7,
    // how strongly it is pulling right now, 0..1
    pullNow: 0.3,
    splashTimer: 0,
  };
}

// Advance the fish's pull pattern one step. Returns nothing; mutates fish.
export function stepFighter(fish, rng, dt) {
  fish.modeTimer -= dt;
  if (fish.modeTimer <= 0) {
    const roll = rng();
    const burstChance = 0.3 + fish.pull * 0.35;
    if (roll < burstChance && fish.stamina > 25) {
      fish.mode = 'burst';
      fish.modeTimer = range(rng, 0.8, 1.8);
    } else if (roll < 0.75) {
      fish.mode = 'cruise';
      fish.modeTimer = range(rng, 1.0, 2.2);
    } else {
      fish.mode = 'rest';
      fish.modeTimer = range(rng, 0.8, 1.6);
    }
  }
  const target =
    fish.mode === 'burst' ? fish.burstStrength : fish.mode === 'cruise' ? 0.35 + fish.pull * 0.2 : 0.08;
  fish.pullNow += (target - fish.pullNow) * Math.min(1, dt * 3);
  // It darts sideways, harder when bursting.
  fish.lateralVel += (rng() - 0.5) * dt * (1 + fish.pullNow * 2.4);
  fish.lateralVel = clamp(fish.lateralVel, -0.9, 0.9);
  fish.lateral += fish.lateralVel * dt * 0.55;
  if (fish.lateral > 0.85) { fish.lateral = 0.85; fish.lateralVel *= -0.6; }
  if (fish.lateral < -0.85) { fish.lateral = -0.85; fish.lateralVel *= -0.6; }
  fish.splashTimer -= dt;
}

// ---- Drawing ---------------------------------------------------------------

// Draw one fish, centred at (x, y), pointing right (flip with dir = -1),
// length in pixels. Used for the catch reveal, the log thumbnails and the
// underwater shadows (with a dark silhouette colour override).
export function drawFish(ctx, species, x, y, length, dir = 1, opts = {}) {
  const silhouette = opts.silhouette === true;
  const body = silhouette ? '#1d3a4a' : species.colour;
  const belly = silhouette ? '#1d3a4a' : species.belly;
  const h = length * 0.34;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(opts.angle || 0);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  // Tail.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-length * 0.42, 0);
  ctx.lineTo(-length * 0.62, -h * 0.62);
  ctx.lineTo(-length * 0.56, 0);
  ctx.lineTo(-length * 0.62, h * 0.62);
  ctx.closePath();
  ctx.fill();

  // Body.
  ctx.beginPath();
  ctx.ellipse(0, 0, length * 0.46, h * 0.52, 0, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  // Belly.
  ctx.beginPath();
  ctx.ellipse(length * 0.02, h * 0.16, length * 0.36, h * 0.3, 0, 0, Math.PI * 2);
  ctx.fillStyle = belly;
  ctx.fill();

  if (!silhouette) {
    // Back stripe.
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.22, length * 0.4, h * 0.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = shade(body, -28);
    ctx.fill();
    drawPattern(ctx, species.pattern, length, h);
    // Dorsal fin.
    ctx.fillStyle = shade(body, -34);
    ctx.beginPath();
    ctx.moveTo(-length * 0.08, -h * 0.42);
    ctx.quadraticCurveTo(length * 0.08, -h * 0.85, length * 0.2, -h * 0.4);
    ctx.closePath();
    ctx.fill();
  }

  // Eye.
  ctx.beginPath();
  ctx.arc(length * 0.3, -h * 0.1, Math.max(1.5, length * 0.035), 0, Math.PI * 2);
  ctx.fillStyle = silhouette ? '#1d3a4a' : '#101418';
  ctx.fill();
  if (!silhouette) {
    ctx.beginPath();
    ctx.arc(length * 0.3 + 1, -h * 0.1 - 1, Math.max(0.8, length * 0.014), 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  // Whiskers for catfish.
  if (!silhouette && species.pattern === 'whiskers') {
    ctx.strokeStyle = shade(body, -20);
    ctx.lineWidth = Math.max(1, length * 0.012);
    ctx.beginPath();
    ctx.moveTo(length * 0.44, h * 0.05);
    ctx.quadraticCurveTo(length * 0.62, h * 0.2, length * 0.7, h * 0.38);
    ctx.moveTo(length * 0.44, h * 0.12);
    ctx.quadraticCurveTo(length * 0.6, h * 0.3, length * 0.66, h * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPattern(ctx, pattern, length, h) {
  if (pattern === 'bars') {
    ctx.fillStyle = 'rgba(60, 30, 5, 0.35)';
    for (let i = 0; i < 4; i += 1) {
      const x = -length * 0.28 + i * length * 0.16;
      ctx.beginPath();
      ctx.ellipse(x, 0, length * 0.035, h * 0.42, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'spots') {
    ctx.fillStyle = 'rgba(20, 40, 20, 0.4)';
    const spots = [[-0.2, -0.12], [0.02, 0.08], [0.18, -0.16], [-0.02, -0.2], [0.28, 0.06]];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.arc(sx * length, sy * h, length * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'patches') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-length * 0.12, -h * 0.1, length * 0.16, h * 0.26, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(length * 0.2, h * 0.08, length * 0.1, h * 0.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (pattern === 'scales') {
    ctx.strokeStyle = 'rgba(40, 28, 8, 0.35)';
    ctx.lineWidth = 1;
    for (let row = -1; row <= 1; row += 1) {
      for (let col = -2; col <= 2; col += 1) {
        ctx.beginPath();
        ctx.arc(col * length * 0.14, row * h * 0.22, length * 0.07, 0, Math.PI);
        ctx.stroke();
      }
    }
  }
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) + amount, 0, 255);
  const g = clamp(((n >> 8) & 255) + amount, 0, 255);
  const b = clamp((n & 255) + amount, 0, 255);
  return `rgb(${r},${g},${b})`;
}

export function rarityColour(rarity) {
  return RARITY_COLOURS[rarity] || '#cfd8dc';
}
