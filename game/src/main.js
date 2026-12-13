// Golden Hour Angler — entry point: canvas setup, the game loop, click
// routing to the buttons render() registers, and the screenshot scenes.

import { VIEW } from './config.js';
import { createGame, update } from './game.js';
import { createInput, endFrame } from './input.js';
import { drawAnglerAndRod, drawBank, drawSky, drawWater } from './water.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') || '20261213', 10) || 20261213;
const shot = params.get('shot');

const game = createGame(seed);
const input = createInput(canvas);

// Screenshot mode: play the real game forward (autopilot) until the wanted
// scene is staged, then freeze gameplay and keep rendering the live water.
if (shot) {
  stageShot(game, input, shot);
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  // Route a click to the topmost button under the mouse. A click a button
  // handles is consumed, so update() does not also read it as cast/hook.
  if (input.mousePressed) {
    const buttons = currentButtons;
    for (let i = buttons.length - 1; i >= 0; i -= 1) {
      const b = buttons[i];
      if (!b.disabled && input.mouseX >= b.x && input.mouseX <= b.x + b.w
        && input.mouseY >= b.y && input.mouseY <= b.y + b.h) {
        b.action();
        input.mousePressed = false;
        break;
      }
    }
  }

  if (!game.frozen) update(game, input, dt);
  if (game._toggleMute) {
    game._toggleMute = false;
    toggleMute();
  }

  drawSky(ctx, game);
  drawWater(ctx, game);
  drawBank(ctx, game);
  drawAnglerAndRod(ctx, game);
  currentButtons = render(ctx, game, input);

  endFrame(input);
  requestAnimationFrame(frame);
}

let currentButtons = [];
requestAnimationFrame(frame);
