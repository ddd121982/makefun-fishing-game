// Golden Hour Angler — screenshot scenes. Each scene plays the real game
// forward from a fresh world with a simple autopilot (cast, wait for the
// bite, hook, reel with the tension in mind) until the wanted moment, then
// freezes the game so the frame is exactly what a short game looks like.
// The same seed always gives the same frame.

import { PHASE, update } from './game.js';

const DT = 1 / 60;

// A synthetic input object shaped like the real one in input.js.
function synthInput() {
  return {
    keys: new Set(),
    pressed: new Set(),
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
    mousePressed: false,
    mouseReleased: false,
  };
}

function tap(input, code) {
  input.pressed.add(code);
  input.keys.add(code);
}

// Drive the game until `until(game)` is true (or the step cap hits), running
// `pilot(game, input)` before each step so it can press keys or hold Space.
function drive(game, input, until, maxSteps, pilot) {
  for (let i = 0; i < maxSteps; i += 1) {
    if (until(game)) return true;
    input.pressed.clear();
    if (pilot) pilot(game, input, i);
    update(game, input, DT);
    for (const code of [...input.pressed]) input.keys.delete(code);
    input.pressed.clear();
    input.mousePressed = false;
    input.mouseReleased = false;
  }
  return until(game);
}

function startDayPilot(game, input) {
  if (game.phase === PHASE.TITLE) tap(input, 'Space');
}

function makeCastPilot(powerTarget) {
  return (game, input) => {
    startDayPilot(game, input);
    if (game.phase === PHASE.FISHING) tap(input, 'Space');
    else if (game.phase === PHASE.CASTING && game.castPower >= powerTarget) tap(input, 'Space');
  };
}

// Reel when the tension is low, ease off when it climbs: the same reading
// a player does. Hook the moment a bite shows.
function fightPilot(game, input) {
  startDayPilot(game, input);
  if (game.phase === PHASE.FISHING) tap(input, 'Space');
  else if (game.phase === PHASE.CASTING && game.castPower >= 0.8) tap(input, 'Space');
  else if (game.phase === PHASE.BITE) tap(input, 'Space');
  else if (game.phase === PHASE.FIGHT) {
    if (game.tension < 55) input.keys.add('Space');
    else if (game.tension > 72) input.keys.delete('Space');
  } else if (game.phase === PHASE.CAUGHT) tap(input, 'Space');
}

// Play until one fish is landed, however many casts that takes.
function landOneFish(game, input) {
  return drive(game, input, (g) => g.phase === PHASE.CAUGHT, 60 * 90, fightPilot);
}

export function stageShot(game, input, shot) {
  const auto = synthInput();
  if (shot === 'cast') {
    // Mid-cast: the power bar near the sweet spot, the line flying out.
    game.clockMin = 540; // a bright morning
    drive(game, auto, (g) => g.phase === PHASE.CASTING && g.castPower >= 0.78, 60 * 20,
      makeCastPilot(0.78));
  } else if (shot === 'fight') {
    // Mid-fight at the Lily Pads: a fish on the line, tension in the green.
    game.spotIndex = 1;
    drive(game, auto, (g) => g.phase === PHASE.FIGHT
      && g.fish && g.fish.distance <= g.fish.startDistance * 0.6
      && g.fish.stamina < 75, 60 * 90, fightPilot);
  } else if (shot === 'catch') {
    // Third catch of the day, on the reveal card: counted, priced, logged.
    for (let n = 0; n < 3; n += 1) {
      if (!landOneFish(game, auto)) break;
      if (n < 2) drive(game, auto, (g) => g.phase === PHASE.FISHING, 60 * 5, fightPilot);
    }
  } else if (shot === 'shop') {
    // Four catches banked, then the day log and tackle shop open at dusk.
    for (let n = 0; n < 4; n += 1) {
      if (!landOneFish(game, auto)) break;
      if (n < 3) drive(game, auto, (g) => g.phase === PHASE.FISHING, 60 * 5, fightPilot);
    }
    game.clockMin = 1080; // dusk light behind the panel
    drive(game, auto, (g) => g.shopOpen, 60 * 5, (g, inp) => {
      if (g.phase === PHASE.CAUGHT) tap(inp, 'Space');
      else if (g.phase === PHASE.FISHING) tap(inp, 'KeyL');
    });
  }
  // Freeze gameplay; the render loop keeps drawing the staged frame.
  game.frozen = true;
  void input;
}
