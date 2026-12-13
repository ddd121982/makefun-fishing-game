// Golden Hour Angler — interface: the HUD, the cast and tension meters,
// the catch card, the day log, the tackle shop, the title and day-end
// screens, and the help sheet. All drawn on the same canvas as the water,
// so every screenshot shows the whole game at once.

import { VIEW, SPOTS, GEAR, RARITY_NAMES } from './config.js';
import { clamp, formatClock, formatCoins, formatKg } from './random.js';
import { PHASE, buyItem, gearStats, hourOf, isDusk, ownsItem, spot } from './game.js';
import { drawFish, rarityColour } from './fish.js';
import { isMuted } from './audio.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, { size = 16, colour = '#fff', align = 'left', baseline = 'alphabetic', bold = false, font = 'Georgia, serif' } = {}) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}

// A button is registered into the frame's button list so main.js can route
// clicks to it. Returns the rect.
function button(ctx, buttons, x, y, w, h, label, action, opts = {}) {
  const hover = opts.hoverX !== undefined
    && opts.hoverX >= x && opts.hoverX <= x + w && opts.hoverY >= y && opts.hoverY <= y + h;
  ctx.save();
  roundRect(ctx, x, y, w, h, 8);
  ctx.fillStyle = opts.disabled ? '#5a6a72' : hover ? '#3f7d5a' : (opts.colour || '#2e6b46');
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, {
    size: opts.size || 16, colour: opts.disabled ? '#c8d0d3' : '#fff',
    align: 'center', baseline: 'middle', bold: true,
  });
  ctx.restore();
  buttons.push({ x, y, w, h, action, disabled: !!opts.disabled });
  return { x, y, w, h };
}

function panel(ctx, x, y, w, h, fill = 'rgba(16, 28, 38, 0.88)') {
  ctx.save();
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function render(ctx, game, input) {
  const buttons = [];
  const hoverX = input.mouseX;
  const hoverY = input.mouseY;

  drawTopBar(ctx, game, buttons, hoverX, hoverY);
  drawHintBar(ctx, game);

  if (game.phase === PHASE.TITLE) drawTitle(ctx, game, buttons, hoverX, hoverY);
  if (game.phase === PHASE.CASTING) drawCastMeter(ctx, game);
  if (game.phase === PHASE.WAITING) drawWaitingHint(ctx, game);
  if (game.phase === PHASE.BITE) drawBiteHint(ctx, game);
  if (game.phase === PHASE.FIGHT) drawFightHud(ctx, game);
  if (game.phase === PHASE.CAUGHT) drawCatchCard(ctx, game, buttons, hoverX, hoverY);
  if (game.phase === PHASE.DAYEND) drawDayEnd(ctx, game, buttons, hoverX, hoverY);
  if (game.shopOpen) drawShopOverlay(ctx, game, buttons, hoverX, hoverY);
  if (game.helpOpen) drawHelp(ctx, game, buttons, hoverX, hoverY);
  if (game.messageTimer > 0 && game.message) drawToast(ctx, game);

  return buttons;
}

function drawTopBar(ctx, game, buttons, hoverX, hoverY) {
  ctx.save();
  ctx.fillStyle = 'rgba(12, 24, 34, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, 54);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(0, 54, VIEW.width, 1);

  text(ctx, '🎣 Golden Hour Angler', 18, 34, { size: 22, bold: true, colour: '#ffe9a0' });
  text(ctx, `Day ${game.day}`, 330, 34, { size: 17, colour: '#dfe9ee' });
  text(ctx, formatClock(game.clockMin), 410, 34, { size: 17, colour: '#dfe9ee', bold: true });
  const dayFrac = clamp((game.clockMin - 360) / (1200 - 360), 0, 1);
  text(ctx, dayFrac < 0.25 ? 'Dawn' : dayFrac < 0.6 ? 'Morning' : dayFrac < 0.85 ? 'Afternoon' : 'Dusk', 500, 34, { size: 15, colour: '#ffd98a' });

  text(ctx, `🪙 ${game.coins}`, 640, 34, { size: 18, bold: true, colour: '#f2c230' });
  text(ctx, `Caught today: ${game.caughtCount}`, 780, 34, { size: 17, colour: '#dfe9ee' });
  text(ctx, `Best: ${game.bestCatch ? `${game.bestCatch.species.name} ${formatKg(game.bestCatch.kg)}` : '—'}`, 950, 34, { size: 15, colour: '#bcd0da' });
  ctx.restore();

  // Spot tabs.
  SPOTS.forEach((s, i) => {
    const x = 18 + i * 150;
    const y = 64;
    const active = game.spotIndex === i;
    ctx.save();
    roundRect(ctx, x, y, 140, 30, 8);
    ctx.fillStyle = active ? '#e8a13c' : 'rgba(12, 24, 34, 0.66)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, `${i + 1} · ${s.name}`, x + 70, y + 20, {
      size: 14, colour: active ? '#241a08' : '#fff', align: 'center', bold: active,
    });
    ctx.restore();
    buttons.push({
      x, y, w: 140, h: 30,
      action: () => {
        if (game.phase === PHASE.FISHING) {
          game.spotIndex = i;
          game.message = `${s.name} — ${s.blurb}`;
          game.messageTimer = 3;
        }
      },
    });
  });

  // Right side of the second row: Log & Shop, Help, Mute.
  const shopLabel = game.shopOpen ? 'Close Log & Shop ✕' : '📖 Log & Shop (L)';
  button(ctx, buttons, 900, 64, 190, 30, shopLabel, () => {
    if ([PHASE.FISHING, PHASE.WAITING, PHASE.CAUGHT].includes(game.phase)) game.shopOpen = !game.shopOpen;
  }, { colour: '#2e6b46', size: 14, hoverX, hoverY });
  button(ctx, buttons, 1100, 64, 80, 30, 'Help (H)', () => { game.helpOpen = !game.helpOpen; }, { colour: '#33506b', size: 14, hoverX, hoverY });
  button(ctx, buttons, 1190, 64, 72, 30, isMuted() ? '🔇 Muted' : '🔊 Sound', () => {
    // Handled in main.js via the audio module to avoid a render import cycle.
    game._toggleMute = true;
  }, { colour: '#33506b', size: 14, hoverX, hoverY });
}

function drawHintBar(ctx, game) {
  const hints = {
    [PHASE.TITLE]: 'Press SPACE or click to start your day on the creek',
    [PHASE.FISHING]: 'SPACE / click — cast    ·    1/2/3 — change spot    ·    L — day log & shop    ·    H — help',
    [PHASE.CASTING]: 'SPACE / click again to lock the cast — fuller bar, further cast',
    [PHASE.WAITING]: 'Wait for the bobber to plunge… a nibble is only a tease — the real bite flashes ! and rings',
    [PHASE.BITE]: 'NOW! Press SPACE or click to set the hook!',
    [PHASE.FIGHT]: 'Hold SPACE / mouse to reel — keep tension in the GREEN. Too high snaps the line, too slack and it slips off!',
    [PHASE.CAUGHT]: 'Press SPACE to keep fishing',
    [PHASE.DAYEND]: 'Press SPACE to start the next day',
  };
  const hint = hints[game.phase] || '';
  ctx.save();
  ctx.fillStyle = 'rgba(12, 24, 34, 0.72)';
  roundRect(ctx, 240, 678, 800, 32, 9);
  ctx.fill();
  text(ctx, hint, 640, 699, { size: 15, colour: '#eef3f6', align: 'center', baseline: 'middle' });
  ctx.restore();
}

function drawToast(ctx, game) {
  const alpha = clamp(game.messageTimer, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(12, 24, 34, 0.85)';
  const w = Math.min(860, 40 + game.message.length * 8.4);
  roundRect(ctx, 640 - w / 2, 636, w, 32, 9);
  ctx.fill();
  text(ctx, game.message, 640, 657, { size: 15, colour: '#ffe9a0', align: 'center', baseline: 'middle' });
  ctx.restore();
}

function drawCastMeter(ctx, game) {
  const x = 440;
  const y = 576;
  const w = 400;
  const h = 26;
  ctx.save();
  panel(ctx, x - 20, y - 52, w + 40, 96, 'rgba(12, 24, 34, 0.78)');
  text(ctx, 'CAST POWER', x + w / 2, y - 30, { size: 15, bold: true, colour: '#ffe9a0', align: 'center' });
  roundRect(ctx, x, y, w, h, 7);
  ctx.fillStyle = '#1c2f3d';
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57ab63');
  grad.addColorStop(0.6, '#f2c230');
  grad.addColorStop(1, '#e05b2a');
  ctx.fillStyle = grad;
  const pw = w * clamp(game.castPower, 0, 1);
  if (pw > 2) {
    roundRect(ctx, x, y, pw, h, 7);
    ctx.fill();
  }
  // Sweet-spot marker: 70–90% casts furthest with control.
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.7, y - 4);
  ctx.lineTo(x + w * 0.7, y + h + 4);
  ctx.moveTo(x + w * 0.9, y - 4);
  ctx.lineTo(x + w * 0.9, y + h + 4);
  ctx.stroke();
  text(ctx, 'sweet spot', x + w * 0.8, y + h + 18, { size: 12, colour: '#dfe9ee', align: 'center' });
  ctx.restore();
}

function drawWaitingHint(ctx, game) {
  const remain = Math.max(0, game.biteAt - game.waitTimer);
  text(ctx, `…waiting for a bite · ${spot(game).name} · ${spot(game).depth} water`, 640, 640, {
    size: 15, colour: 'rgba(255,255,255,0.85)', align: 'center',
  });
  void remain;
}

function drawBiteHint(ctx, game) {
  const pulse = 0.7 + Math.sin(game.visualTime * 16) * 0.3;
  ctx.save();
  ctx.globalAlpha = pulse;
  panel(ctx, 480, 130, 320, 64, 'rgba(178, 32, 22, 0.9)');
  text(ctx, '🎣 BITE! SET THE HOOK!', 640, 162, { size: 24, bold: true, colour: '#fff', align: 'center', baseline: 'middle' });
  text(ctx, `SPACE or click — ${game.biteTimer.toFixed(1)}s`, 640, 182, { size: 14, colour: '#ffe9a0', align: 'center', baseline: 'middle' });
  ctx.restore();
}

function drawFightHud(ctx, game) {
  const fish = game.fish;
  if (!fish) return;
  const cx = 640;
  // Fish card.
  ctx.save();
  panel(ctx, cx - 260, 116, 520, 118, 'rgba(12, 24, 34, 0.82)');
  drawFish(ctx, fish.species, cx - 180, 158, 120, fish.lateralVel >= 0 ? 1 : -1);
  text(ctx, fish.species.name, cx - 100, 146, { size: 21, bold: true, colour: '#fff' });
  text(ctx, `${RARITY_NAMES[fish.species.rarity]}${fish.trophy ? ' · TROPHY!' : ''} · ${formatKg(fish.kg)}`, cx - 100, 170, { size: 15, colour: rarityColour(fish.species.rarity) });
  text(ctx, `${fish.distance.toFixed(1)} m away`, cx - 100, 194, { size: 15, colour: '#dfe9ee' });
  const modeLabel = fish.mode === 'burst' ? '⚠ IT’S RUNNING!' : fish.mode === 'rest' ? '…it’s resting — reel now!' : 'Steady pull…';
  text(ctx, modeLabel, cx + 130, 218, { size: 14, bold: fish.mode === 'burst', colour: fish.mode === 'burst' ? '#ff8a70' : '#bcd0da', align: 'right' });
  // Stamina bar, right column.
  text(ctx, 'Fish stamina', cx + 130, 170, { size: 12, colour: '#bcd0da', align: 'right' });
  bar(ctx, cx + 30, 182, 100, 10, fish.stamina / 100, '#e05b2a');
  ctx.restore();

  // Tension meter, bottom centre. The scale is the line's strength: better
  // line moves the red zone further out.
  const maxTension = 100 + gearStats(game).lineBonus;
  const bx = 340;
  const by = 596;
  const bw = 600;
  const bh = 30;
  ctx.save();
  panel(ctx, bx - 24, by - 46, bw + 48, 118, 'rgba(12, 24, 34, 0.82)');
  text(ctx, 'LINE TENSION — hold SPACE / mouse to reel', bx + bw / 2, by - 26, { size: 14, bold: true, colour: '#ffe9a0', align: 'center' });
  // Zones: green 12–70, yellow 70–88, red 88–100 (fractions of line strength).
  const zone = (from, to, colour) => {
    ctx.fillStyle = colour;
    const zx = bx + (from / 100) * bw;
    const zw = ((to - from) / 100) * bw;
    roundRect(ctx, zx, by, zw, bh, 4);
    ctx.fill();
  };
  ctx.fillStyle = '#1c2f3d';
  roundRect(ctx, bx, by, bw, bh, 6);
  ctx.fill();
  zone(12, 70, '#57ab63');
  zone(70, 88, '#f2c230');
  zone(88, 100, '#e05b2a');
  // Marker.
  const mx = bx + clamp(game.tension, 0, maxTension) / maxTension * bw;
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(mx, by - 8);
  ctx.lineTo(mx - 8, by - 20);
  ctx.lineTo(mx + 8, by - 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(mx - 2, by, 4, bh);
  text(ctx, 'SLACK — it may slip!', bx + 6, by + bh + 18, { size: 12, colour: '#8fd694' });
  text(ctx, 'DANGER — line will snap!', bx + bw - 6, by + bh + 18, { size: 12, colour: '#ff8a70', align: 'right' });
  if (game.tension >= maxTension * 0.88) {
    text(ctx, `⚠ ${Math.max(0, 0.6 - game.snapTimer).toFixed(1)}s to snap!`, bx + bw / 2, by + bh + 18, { size: 13, bold: true, colour: '#ff8a70', align: 'center' });
  } else if (game.tension <= 12 && fish.mode !== 'rest') {
    text(ctx, `It’s slipping… ${(2.2 - game.slipTimer).toFixed(1)}s`, bx + bw / 2, by + bh + 18, { size: 13, bold: true, colour: '#8fd694', align: 'center' });
  }
  // Distance bar.
  text(ctx, 'Distance to the fish', bx, by + 62, { size: 12, colour: '#bcd0da' });
  bar(ctx, bx + 130, by + 54, bw - 130, 12, 1 - fish.distance / Math.max(1, fish.startDistance), '#6db3f2');
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, colour) {
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0.01) {
    ctx.fillStyle = colour;
    roundRect(ctx, x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2);
    ctx.fill();
  }
}

function drawCatchCard(ctx, game, buttons, hoverX, hoverY) {
  const info = game.catchInfo;
  if (!info) return;
  const s = info.species;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 24, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 390, 150, 500, 380, 'rgba(16, 32, 44, 0.96)');
  text(ctx, '🎣 CAUGHT!', 640, 196, { size: 30, bold: true, colour: '#ffe9a0', align: 'center' });
  drawFish(ctx, s, 640, 290, 260, 1);
  text(ctx, s.name, 640, 352, { size: 28, bold: true, colour: '#fff', align: 'center' });
  text(ctx, `${RARITY_NAMES[s.rarity]}${info.trophy ? ' · 🏆 TROPHY CATCH!' : ''}`, 640, 382, { size: 16, bold: true, colour: rarityColour(s.rarity), align: 'center' });
  text(ctx, s.blurb, 640, 408, { size: 14, colour: '#bcd0da', align: 'center' });
  text(ctx, `Weight  ${formatKg(info.kg)}`, 640, 442, { size: 19, colour: '#fff', align: 'center' });
  text(ctx, `Worth  +${info.coins} coins`, 640, 470, { size: 19, bold: true, colour: '#f2c230', align: 'center' });
  text(ctx, `Caught today: ${game.caughtCount}  ·  Day’s total: ${formatCoins(game.totalEarnedToday)}`, 640, 496, { size: 14, colour: '#dfe9ee', align: 'center' });
  button(ctx, buttons, 540, 516, 200, 40, 'Keep Fishing →', () => {
    game.phase = PHASE.FISHING;
    game.catchInfo = null;
  }, { size: 17, hoverX, hoverY });
  ctx.restore();
}

function drawDayEnd(ctx, game, buttons, hoverX, hoverY) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 340, 120, 600, 440, 'rgba(16, 32, 44, 0.96)');
  text(ctx, `🌇 Day ${game.day} on the creek — done`, 640, 170, { size: 26, bold: true, colour: '#ffe9a0', align: 'center' });
  text(ctx, `Catches today: ${game.caughtCount}`, 640, 224, { size: 19, colour: '#fff', align: 'center' });
  text(ctx, `Today’s catch was worth: ${formatCoins(game.totalEarnedToday)}`, 640, 256, { size: 19, colour: '#fff', align: 'center' });
  text(ctx, `Coins in your pocket: ${formatCoins(game.coins)}`, 640, 288, { size: 19, bold: true, colour: '#f2c230', align: 'center' });
  if (game.bestCatch) {
    drawFish(ctx, game.bestCatch.species, 640, 360, 170, 1);
    text(ctx, `Best catch: ${game.bestCatch.species.name} — ${formatKg(game.bestCatch.kg)}`, 640, 420, { size: 16, colour: '#dfe9ee', align: 'center' });
  }
  text(ctx, 'Spend your coins in the Log & Shop before the next dawn — better', 640, 452, { size: 14, colour: '#bcd0da', align: 'center' });
  text(ctx, 'gear means further casts, stronger line and rarer fish.', 640, 472, { size: 14, colour: '#bcd0da', align: 'center' });
  button(ctx, buttons, 520, 496, 240, 44, `Start Day ${game.day + 1} →`, () => {
    game.day += 1;
    game.clockMin = 360;
    game.caughtCount = 0;
    game.totalEarnedToday = 0;
    game.phase = PHASE.FISHING;
    game.message = `Day ${game.day} — dawn on the creek. Cast a line!`;
    game.messageTimer = 4;
  }, { size: 18, hoverX, hoverY });
  ctx.restore();
}

function drawShopOverlay(ctx, game, buttons, hoverX, hoverY) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 90, 56, 1100, 620, 'rgba(14, 28, 40, 0.97)');
  text(ctx, '📖 Day Log & Tackle Shop', 130, 96, { size: 24, bold: true, colour: '#ffe9a0' });
  text(ctx, `Day ${game.day} · ${formatClock(game.clockMin)} · Coins: ${game.coins}`, 130, 124, { size: 15, colour: '#dfe9ee' });
  button(ctx, buttons, 1060, 68, 100, 34, 'Close ✕', () => { game.shopOpen = false; }, { colour: '#5a3a3a', size: 15, hoverX, hoverY });

  // Left column: the day log.
  text(ctx, '— Today’s catch log —', 130, 158, { size: 16, bold: true, colour: '#fff' });
  const today = game.log.filter((e) => e.day === game.day);
  if (today.length === 0) {
    text(ctx, 'No fish yet today. The creek is waiting…', 130, 190, { size: 14, colour: '#bcd0da' });
  } else {
    today.slice(0, 11).forEach((entry, i) => {
      const y = 186 + i * 26;
      drawFish(ctx, entry.species, 158, y - 4, 44, 1);
      text(ctx, entry.species.name, 190, y, { size: 14, colour: '#fff' });
      text(ctx, formatKg(entry.kg), 340, y, { size: 14, colour: '#dfe9ee' });
      text(ctx, formatClock(entry.time), 420, y, { size: 13, colour: '#bcd0da' });
      text(ctx, `+${entry.coins}`, 490, y, { size: 14, bold: true, colour: '#f2c230' });
      if (entry.trophy) text(ctx, '🏆', 530, y, { size: 13, colour: '#f2c230' });
    });
    if (today.length > 11) text(ctx, `…and ${today.length - 11} more`, 190, 186 + 11 * 26, { size: 13, colour: '#bcd0da' });
  }
  const logBottom = 186 + Math.min(today.length, 11) * 26 + 16;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(130, logBottom, 420, 1);
  text(ctx, `Today’s catch is worth: ${formatCoins(game.totalEarnedToday)}`, 130, logBottom + 28, { size: 16, bold: true, colour: '#f2c230' });
  text(ctx, `All-time earnings: ${formatCoins(game.totalEarnedAll)}`, 130, logBottom + 52, { size: 14, colour: '#dfe9ee' });
  text(ctx, `Best catch ever: ${game.bestCatch ? `${game.bestCatch.species.name} ${formatKg(game.bestCatch.kg)}` : '—'}`, 130, logBottom + 76, { size: 14, colour: '#dfe9ee' });
  button(ctx, buttons, 130, 624, 200, 36, '🌇 End the Day', () => {
    game.shopOpen = false;
    game.phase = PHASE.DAYEND;
  }, { colour: '#7a5a2e', size: 15, hoverX, hoverY });

  // Right column: the shop.
  text(ctx, '— Tackle Shop —', 600, 158, { size: 16, bold: true, colour: '#fff' });
  text(ctx, 'Better gear: further casts, stronger line, faster bites, rarer fish.', 600, 180, { size: 13, colour: '#bcd0da' });
  const categories = [
    ['Rods', 'rods', GEAR.rods],
    ['Lines', 'lines', GEAR.lines],
    ['Bait', 'baits', GEAR.baits],
    ['Extras', 'extras', GEAR.extras],
  ];
  let y = 196;
  for (const [label, category, items] of categories) {
    text(ctx, label, 600, y + 12, { size: 13, bold: true, colour: '#8fd694' });
    y += 16;
    for (const item of items) {
      const owned = ownsItem(game, category, item);
      const afford = game.coins >= item.cost;
      text(ctx, item.name, 620, y + 11, { size: 13, colour: owned ? '#8fd694' : '#fff' });
      text(ctx, item.blurb, 620, y + 25, { size: 11, colour: '#bcd0da' });
      if (owned) {
        text(ctx, '✓ OWNED', 1060, y + 11, { size: 13, bold: true, colour: '#8fd694', align: 'right' });
      } else {
        button(ctx, buttons, 1010, y - 1, 130, 26, `Buy · ${item.cost} 🪙`, () => {
          buyItem(game, category, item);
        }, { colour: afford ? '#2e6b46' : '#5a6a72', disabled: !afford, size: 12, hoverX, hoverY });
      }
      y += 33;
    }
    y += 4;
  }
  ctx.restore();
}

function drawHelp(ctx, game, buttons, hoverX, hoverY) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 340, 130, 600, 430, 'rgba(16, 32, 44, 0.97)');
  text(ctx, 'How to play', 640, 178, { size: 26, bold: true, colour: '#ffe9a0', align: 'center' });
  const lines = [
    ['Cast', 'SPACE or click to start the power bar, again to lock it. Fuller bar = further cast, deeper water, bigger fish.'],
    ['Wait', 'Watch the bobber. A little dip is only a nibble — wait for the big plunge, the ! and the ring.'],
    ['Hook', 'SPACE or click inside the bite window (about 1.4 s) to set the hook.'],
    ['Fight', 'Hold SPACE or the mouse to reel. Keep the tension bar in the GREEN:'],
    ['', 'too high and the line snaps, too slack and the fish slips off.'],
    ['', 'Reel hardest when the fish rests; ease off when it runs.'],
    ['Spots', '1 / 2 / 3 switch between Reed Bank, Lily Pads and Deep Pool.'],
    ['Time', 'Dawn, noon and dusk each wake different fish. The day ends at 8 PM.'],
    ['Shop', 'L opens the day log and tackle shop. Spend coins on rods, lines,'],
    ['', 'bait and lanterns — then chase the Golden Koi and Grandfather Carp.'],
  ];
  let y = 214;
  for (const [head, body] of lines) {
    if (head) text(ctx, head, 390, y, { size: 15, bold: true, colour: '#8fd694' });
    text(ctx, body, 470, y, { size: 14, colour: '#eef3f6' });
    y += 26;
  }
  button(ctx, buttons, 540, 496, 200, 40, 'Got it!', () => { game.helpOpen = false; }, { size: 16, hoverX, hoverY });
  ctx.restore();
}

function drawTitle(ctx, game, buttons, hoverX, hoverY) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 20, 30, 0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'GOLDEN HOUR', 640, 190, { size: 64, bold: true, colour: '#ffe9a0', align: 'center' });
  text(ctx, 'ANGLER', 640, 256, { size: 64, bold: true, colour: '#fff', align: 'center' });
  text(ctx, 'One creek. One day. Dawn to dusk — how much is your day worth?', 640, 300, { size: 18, colour: '#eef3f6', align: 'center' });
  // A few fish swimming across the title.
  drawFish(ctx, { colour: '#e8a13c', belly: '#f7dc9a', pattern: 'bars' }, 420, 350, 90, 1);
  drawFish(ctx, { colour: '#f2c230', belly: '#fbe89a', pattern: 'patches' }, 860, 352, 110, -1);
  drawFish(ctx, { colour: '#7a9a5b', belly: '#d9c98f', pattern: 'spots' }, 640, 392, 80, 1);
  button(ctx, buttons, 520, 440, 240, 52, '🎣 Start Fishing', () => {
    game.phase = PHASE.FISHING;
    game.message = `Day ${game.day} — dawn on the creek. Cast a line!`;
    game.messageTimer = 4;
  }, { size: 20, hoverX, hoverY });
  text(ctx, 'SPACE to cast · hold SPACE to reel · L for log & shop · H for help', 640, 540, { size: 15, colour: '#dfe9ee', align: 'center' });
  text(ctx, 'Three spots, nine species, dawn to dusk — the Golden Koi only bites the patient.', 640, 566, { size: 14, colour: '#bcd0da', align: 'center' });
  ctx.restore();
}
