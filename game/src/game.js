// Golden Hour Angler — the game itself: casting, waiting, biting, fighting,
// catching, the day log, the tackle shop and the end of the day.
//
// Phases: title -> fishing -> casting -> waiting -> bite -> fight -> caught
// (back to fishing) ... -> dayend -> fishing (next day).
// The shop/log panel is an overlay that pauses the clock while open.

import {
  SPOTS, SPECIES, GEAR, FIGHT, DAY_START_MIN, DAY_END_MIN,
  MINUTES_PER_SECOND, CATCH_TIME_COST_MIN, RARITY_NAMES,
} from './config.js';
import { clamp, lerp, mulberry32, pickWeighted, range } from './random.js';
import { availableSpecies, makeFighter, rollFish, stepFighter } from './fish.js';
import { sfx, toggleMute } from './audio.js';
import { actionPressed, reeling } from './input.js';

export const PHASE = {
  TITLE: 'title',
  FISHING: 'fishing',
  CASTING: 'casting',
  WAITING: 'waiting',
  BITE: 'bite',
  FIGHT: 'fight',
  CAUGHT: 'caught',
  DAYEND: 'dayend',
};

export function createGame(seed) {
  const rng = mulberry32(seed);
  return {
    rng,
    seed,
    phase: PHASE.TITLE,
    day: 1,
    clockMin: DAY_START_MIN,
    coins: 0,
    caughtCount: 0,
    totalEarnedToday: 0,
    totalEarnedAll: 0,
    bestCatch: null, // { species, kg, coins }
    log: [], // { day, time, species, kg, coins, trophy }
    spotIndex: 0,
    gear: {
      rod: GEAR.rods[0],
      line: GEAR.lines[0],
      bait: GEAR.baits[0],
      extras: [],
    },
    // Casting.
    castPower: 0,
    castDir: 1,
    castDistance: 0,
    bobberX: 0,
    bobberY: 0,
    bobberDip: 0,
    // Waiting / bite.
    waitTimer: 0,
    biteAt: 0,
    biteTimer: 0,
    nibbles: 0,
    nextNibbleAt: 0,
    nibbleTimer: 0,
    // Fight.
    fish: null,
    tension: 0,
    snapTimer: 0,
    slipTimer: 0,
    fightTime: 0,
    reelTickTimer: 0,
    lastResult: null, // 'caught' | 'snapped' | 'escaped' | 'missed'
    resultTimer: 0,
    // Catch reveal.
    catchInfo: null, // { species, kg, coins, trophy }
    // Overlays.
    shopOpen: false,
    helpOpen: false,
    message: '',
    messageTimer: 0,
    // Visual time (seconds since load) for water/sky animation.
    visualTime: 0,
    // Underwater fish shadows.
    shadows: makeShadows(rng),
    // Splash / ripple particles.
    particles: [],
    // Freezes gameplay updates (screenshot mode) once a scene is staged.
    frozen: false,
  };
}

function makeShadows(rng) {
  const shadows = [];
  for (let i = 0; i < 6; i += 1) {
    shadows.push({
      x: range(rng, 500, 1240),
      y: range(rng, 470, 660),
      speed: range(rng, 8, 26) * (rng() < 0.5 ? -1 : 1),
      size: range(rng, 34, 74),
      species: SPECIES[Math.floor(rng() * SPECIES.length)],
      wobble: range(rng, 0, Math.PI * 2),
    });
  }
  return shadows;
}

// ---- Derived gear stats ----------------------------------------------------

export function gearStats(game) {
  const g = game.gear;
  let castBonus = g.rod.castBonus;
  let lineBonus = g.rod.lineBonus + g.line.lineBonus;
  let biteBonus = g.bait.biteBonus;
  let rareBonus = g.bait.rareBonus || 0;
  let duskBonus = 1;
  for (const extra of g.extras) {
    if (extra.biteBonus) biteBonus *= extra.biteBonus;
    if (extra.rareBonus) rareBonus += extra.rareBonus;
    if (extra.duskBonus) duskBonus *= extra.duskBonus;
  }
  return { castBonus, lineBonus, biteBonus, rareBonus, duskBonus };
}

export function spot(game) {
  return SPOTS[game.spotIndex];
}

export function hourOf(game) {
  return Math.floor(game.clockMin / 60) % 24;
}

export function isDusk(game) {
  const h = hourOf(game);
  return h >= 17;
}

// ---- Flow ------------------------------------------------------------------

export function startDay(game) {
  game.phase = PHASE.FISHING;
  game.clockMin = DAY_START_MIN;
  game.caughtCount = 0;
  game.totalEarnedToday = 0;
  game.log = game.log.filter((entry) => entry.day !== game.day);
  game.shopOpen = false;
  game.message = `Day ${game.day} — dawn on the creek. Cast a line!`;
  game.messageTimer = 4;
}

export function beginCast(game) {
  if (game.phase !== PHASE.FISHING) return;
  game.phase = PHASE.CASTING;
  game.castPower = 0;
  game.castDir = 1;
  sfx.click();
}

export function releaseCast(game) {
  if (game.phase !== PHASE.CASTING) return;
  const stats = gearStats(game);
  const s = spot(game);
  const maxDist = s.castMax + stats.castBonus;
  const power = clamp(game.castPower, 0.15, 1);
  game.castDistance = 8 + power * (maxDist - 8);
  // Bobber lands further right the further the cast.
  game.bobberX = 560 + (game.castDistance / (s.castMax + stats.castBonus)) * 640;
  game.bobberY = 452;
  game.bobberDip = 0;
  game.phase = PHASE.WAITING;
  const biteRate = s.biteBase * stats.biteBonus * (isDusk(game) ? stats.duskBonus : 1);
  game.waitTimer = 0;
  game.biteAt = range(game.rng, 2.5, 7) / biteRate;
  game.nibbles = 0;
  game.nextNibbleAt = game.biteAt * range(game.rng, 0.3, 0.6);
  addParticles(game, game.bobberX, game.bobberY, 'splash', 10);
  sfx.cast();
  sfx.splash();
}

function triggerBite(game) {
  game.phase = PHASE.BITE;
  game.biteTimer = FIGHT.biteWindowSeconds;
  game.bobberDip = 1;
  addParticles(game, game.bobberX, game.bobberY, 'splash', 14);
  sfx.bite();
}

export function hookFish(game) {
  const stats = gearStats(game);
  const rolled = rollFish(game.rng, spot(game).id, hourOf(game), stats.rareBonus, game.castDistance);
  game.fish = makeFighter(game.rng, rolled, game.castDistance);
  game.phase = PHASE.FIGHT;
  game.tension = 25;
  game.snapTimer = 0;
  game.slipTimer = 0;
  game.fightTime = 0;
  sfx.hook();
}

function landCatch(game) {
  const fish = game.fish;
  const kg = fish.kg;
  const value = Math.max(1, Math.round(kg * fish.species.valuePerKg * (fish.trophy ? 1.5 : 1)));
  game.coins += value;
  game.caughtCount += 1;
  game.totalEarnedToday += value;
  game.totalEarnedAll += value;
  const entry = {
    day: game.day,
    time: game.clockMin,
    species: fish.species,
    kg,
    coins: value,
    trophy: fish.trophy,
  };
  game.log.unshift(entry);
  if (!game.bestCatch || kg > game.bestCatch.kg) game.bestCatch = entry;
  game.catchInfo = entry;
  game.phase = PHASE.CAUGHT;
  game.clockMin = Math.min(DAY_END_MIN, game.clockMin + CATCH_TIME_COST_MIN);
  game.resultTimer = 0;
  game.fish = null;
  addParticles(game, game.bobberX, game.bobberY, 'splash', 18);
  if (fish.species.rarity >= 2) sfx.legendary();
  else sfx.catch();
}

function loseFish(game, reason) {
  game.lastResult = reason; // 'snapped' | 'escaped'
  game.resultTimer = 2.2;
  game.phase = PHASE.FISHING;
  game.fish = null;
  game.message = reason === 'snapped'
    ? 'The line snapped! Too much tension — ease off the reel next time.'
    : 'It slipped the hook… keep a little tension on the line.';
  game.messageTimer = 3.5;
  if (reason === 'snapped') sfx.snap();
  else sfx.escape();
}

export function endDay(game) {
  game.phase = PHASE.DAYEND;
  game.shopOpen = false;
  sfx.dayEnd();
}

export function nextDay(game) {
  game.day += 1;
  startDay(game);
}

// ---- Shop ------------------------------------------------------------------

export function buyItem(game, category, item) {
  if (game.coins < item.cost) {
    game.message = `Not enough coins for the ${item.name} — keep fishing!`;
    game.messageTimer = 3;
    sfx.denied();
    return false;
  }
  game.coins -= item.cost;
  if (category === 'rods') game.gear.rod = item;
  else if (category === 'lines') game.gear.line = item;
  else if (category === 'baits') game.gear.bait = item;
  else if (category === 'extras') {
    if (!game.gear.extras.find((e) => e.id === item.id)) game.gear.extras.push(item);
  }
  game.message = `${item.name} — yours!`;
  game.messageTimer = 2.5;
  sfx.buy();
  return true;
}

export function ownsItem(game, category, item) {
  if (category === 'rods') return game.gear.rod.id === item.id;
  if (category === 'lines') return game.gear.line.id === item.id;
  if (category === 'baits') return game.gear.bait.id === item.id;
  return game.gear.extras.some((e) => e.id === item.id);
}

// ---- Particles ---------------------------------------------------------------

export function addParticles(game, x, y, kind, count) {
  for (let i = 0; i < count; i += 1) {
    game.particles.push({
      kind,
      x: x + range(game.rng, -8, 8),
      y,
      vx: range(game.rng, -40, 40),
      vy: range(game.rng, -90, -10),
      life: range(game.rng, 0.4, 0.9),
      maxLife: 0.9,
      size: range(game.rng, 2, 5),
    });
  }
}

function stepParticles(game, dt) {
  for (const p of game.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
}

// ---- Update ------------------------------------------------------------------

export function update(game, input, dt) {
  game.visualTime += dt;
  stepParticles(game, dt);
  for (const sh of game.shadows) {
    sh.x += sh.speed * dt;
    sh.wobble += dt * 2;
    if (sh.x > 1280) { sh.x = 470; sh.y = range(game.rng, 470, 660); }
    if (sh.x < 460) { sh.x = 1270; sh.y = range(game.rng, 470, 660); }
  }
  if (game.messageTimer > 0) game.messageTimer -= dt;

  // The clock runs while fishing; the shop pauses it.
  const clockRunning = !game.shopOpen && !game.helpOpen
    && [PHASE.FISHING, PHASE.CASTING, PHASE.WAITING, PHASE.BITE, PHASE.FIGHT].includes(game.phase);
  if (clockRunning) {
    game.clockMin += MINUTES_PER_SECOND * dt;
    if (game.clockMin >= DAY_END_MIN) {
      game.clockMin = DAY_END_MIN;
      endDay(game);
      return;
    }
  }

  // Shop / help overlay toggles. The shop only opens between casts, never
  // mid-cast or mid-fight.
  if (input.pressed.has('KeyL') || input.pressed.has('Tab')) {
    if ([PHASE.FISHING, PHASE.WAITING, PHASE.CAUGHT].includes(game.phase)) {
      game.shopOpen = !game.shopOpen;
      sfx.click();
    }
  }
  if (input.pressed.has('KeyH')) {
    game.helpOpen = !game.helpOpen;
    sfx.click();
  }
  if (input.pressed.has('KeyM')) {
    toggleMute();
  }

  switch (game.phase) {
    case PHASE.TITLE: {
      if (actionPressed(input)) {
        startDay(game);
        sfx.click();
      }
      break;
    }
    case PHASE.FISHING: {
      if (input.pressed.has('Digit1')) { game.spotIndex = 0; sfx.click(); }
      if (input.pressed.has('Digit2')) { game.spotIndex = 1; sfx.click(); }
      if (input.pressed.has('Digit3')) { game.spotIndex = 2; sfx.click(); }
      if (!game.shopOpen && !game.helpOpen && actionPressed(input)) beginCast(game);
      break;
    }
    case PHASE.CASTING: {
      game.castPower += game.castDir * dt * 1.6;
      if (game.castPower >= 1) { game.castPower = 1; game.castDir = -1; }
      if (game.castPower <= 0) { game.castPower = 0; game.castDir = 1; }
      if (actionPressed(input)) releaseCast(game);
      break;
    }
    case PHASE.WAITING: {
      game.waitTimer += dt;
      // A nibble teases the bobber before the real bite.
      if (game.nibbleTimer > 0) {
        game.nibbleTimer -= dt;
        if (game.nibbleTimer <= 0) game.bobberDip = 0;
      }
      if (game.nibbles < 2 && game.waitTimer >= game.nextNibbleAt) {
        game.nibbles += 1;
        game.nextNibbleAt = game.biteAt * range(game.rng, 0.55, 0.85);
        game.bobberDip = 0.35;
        game.nibbleTimer = 0.35;
        sfx.nibble();
      }
      if (game.waitTimer >= game.biteAt) triggerBite(game);
      break;
    }
    case PHASE.BITE: {
      game.biteTimer -= dt;
      game.bobberDip = 1;
      if (actionPressed(input)) {
        hookFish(game);
      } else if (game.biteTimer <= 0) {
        game.lastResult = 'missed';
        game.phase = PHASE.FISHING;
        game.message = 'Too slow — it took the bait and swam off.';
        game.messageTimer = 3;
      }
      break;
    }
    case PHASE.FIGHT: {
      stepFight(game, input, dt);
      break;
    }
    case PHASE.CAUGHT: {
      game.resultTimer += dt;
      if (game.resultTimer > 0.6 && actionPressed(input)) {
        game.phase = PHASE.FISHING;
        game.catchInfo = null;
      }
      break;
    }
    case PHASE.DAYEND: {
      if (actionPressed(input)) nextDay(game);
      break;
    }
    default:
      break;
  }
}

function stepFight(game, input, dt) {
  const fish = game.fish;
  if (!fish) { game.phase = PHASE.FISHING; return; }
  game.fightTime += dt;
  stepFighter(fish, game.rng, dt);

  const stats = gearStats(game);
  const lineStrength = 100 + stats.lineBonus;
  const isReeling = reeling(input);

  // Tension: reeling adds it, the fish's pull adds more; slack lets it fall.
  // All terms are per-second rates; tension is integrated below.
  let tensionDelta = 0;
  if (isReeling) {
    tensionDelta += FIGHT.baseTensionRise * (0.7 + fish.pullNow * 0.9);
    game.reelTickTimer -= dt;
    if (game.reelTickTimer <= 0) {
      game.reelTickTimer = 0.09;
      sfx.reelTick();
    }
  } else {
    tensionDelta -= FIGHT.tensionFall;
  }
  tensionDelta += fish.pullNow * 14 * (fish.mode === 'burst' ? 1.5 : 1);
  tensionDelta -= (fish.stamina < 30 ? 6 : 0);
  game.tension = clamp(game.tension + tensionDelta * dt, 0, lineStrength);

  // Line snap: too much tension for too long. Better line raises the limit.
  if (game.tension >= lineStrength - 0.5) {
    game.snapTimer += dt;
    if (game.snapTimer >= FIGHT.snapGraceSeconds) {
      loseFish(game, 'snapped');
      return;
    }
  } else {
    game.snapTimer = Math.max(0, game.snapTimer - dt * 2);
  }

  // Hook slip: no tension while the fish runs.
  if (game.tension <= FIGHT.slackTension && fish.mode !== 'rest') {
    game.slipTimer += dt;
    if (game.slipTimer >= FIGHT.slipSeconds) {
      loseFish(game, 'escaped');
      return;
    }
  } else {
    game.slipTimer = Math.max(0, game.slipTimer - dt * 2);
  }

  // Reeling gains distance; the fish's stamina drains while it is reeled.
  if (isReeling) {
    const effectiveness = 0.45 + (game.tension / 100) * 0.8;
    const tired = fish.stamina < 30 ? 1.5 : 1;
    const closing = fish.mode === 'rest' ? 1.3 : 1;
    fish.distance -= FIGHT.reelRate * effectiveness * tired * closing * dt;
    fish.stamina = Math.max(0, fish.stamina - FIGHT.staminaDrainReel * dt);
  } else {
    fish.stamina = Math.min(100, fish.stamina + FIGHT.staminaRegen * dt);
    // A bursting fish takes line back.
    if (fish.mode === 'burst') fish.distance += fish.pullNow * 4.5 * dt;
  }
  fish.distance = clamp(fish.distance, 0, 70);

  // Bobber follows the fish while fighting.
  game.bobberX = 560 + (fish.distance / 60) * 640 + fish.lateral * 90;
  game.bobberY = 452 + Math.sin(game.visualTime * 6) * 2;
  if (fish.mode === 'burst' && fish.splashTimer <= 0) {
    fish.splashTimer = 0.35;
    addParticles(game, game.bobberX, game.bobberY, 'splash', 4);
  }

  if (fish.distance <= 0) landCatch(game);
}
