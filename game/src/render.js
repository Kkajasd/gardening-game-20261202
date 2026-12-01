// Sprout & Season — everything the player sees, drawn on one canvas.
// One clear job: turn the garden state into a picture. It reads state, never
// changes it, and every plant is drawn from code (no image files at all).

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, CROPS, CROP_ORDER, GARDEN_X, GARDEN_Y,
  GRID_COLS, GRID_ROWS, PLOT, SEASONS, SEASON_LENGTH, SEASON_GOAL_COINS,
  STAGE_GROWING, STAGE_MATURE, STAGE_SEED, STAGE_SPROUT, TOOLS,
  TOOL_HARVEST, TOOL_SEED, TOOL_SHOVEL, TOOL_WATER, WEATHER_RAIN,
  WEATHER_SUNNY,
} from './config.js';
import { plantedCount, ripeCount, seasonForDay, sellPriceFor } from './state.js';

const SIDEBAR_X = 16;
const SIDEBAR_W = 296;
const RIGHT_X = 1056;
const RIGHT_W = 208;

/** Round-rectangle path helper. */
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The plot rectangle for a grid index. */
export function plotRect(index) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return { x: GARDEN_X + col * (PLOT + 6), y: GARDEN_Y + row * (PLOT + 6), w: PLOT, h: PLOT };
}

/** Which plot (if any) sits under a canvas point. */
export function plotAt(x, y) {
  for (let index = 0; index < GRID_COLS * GRID_ROWS; index += 1) {
    const r = plotRect(index);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return index;
  }
  return -1;
}

/** Draw one plant of `cropId` at `stage`, centred at (cx, baseY), `size` tall. */
export function drawPlant(ctx, cropId, stage, cx, baseY, size) {
  const crop = CROPS[cropId];
  const s = size / 100;
  ctx.save();
  ctx.translate(cx, baseY);
  if (stage === STAGE_SEED) {
    ctx.fillStyle = '#5b3a1e';
    for (const [dx, dy] of [[-14, -4], [6, -8], [0, -2]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  // Stem.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -34 * s);
  ctx.stroke();
  // Leaves: two at sprout, four once growing.
  const leaves = stage === STAGE_SPROUT ? 2 : 4;
  ctx.fillStyle = crop.leaf;
  for (let i = 0; i < leaves; i += 1) {
    const angle = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.7;
    const lx = Math.cos(angle) * 22 * s;
    const ly = -30 * s + Math.sin(angle) * 16 * s;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 13 * s, 7 * s, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === STAGE_GROWING) {
    // A shy bud: the crop is coming, but not ready yet.
    ctx.fillStyle = crop.fruit;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(0, -42 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
    return;
  }
  if (stage !== STAGE_MATURE) {
    ctx.restore();
    return;
  }
  // Mature fruit, drawn differently for each crop so every plant reads at a glance.
  ctx.fillStyle = crop.fruit;
  if (cropId === 'sunflower') {
    ctx.strokeStyle = '#8a6d1f';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -58 * s);
    ctx.stroke();
    for (let p = 0; p < 10; p += 1) {
      const a = (p / 10) * Math.PI * 2;
      ctx.fillStyle = '#ffc93c';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 16 * s, -58 * s + Math.sin(a) * 16 * s, 9 * s, 5 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7a4a12';
    ctx.beginPath();
    ctx.arc(0, -58 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropId === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(0, -16 * s, 26 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c85f0e';
    ctx.lineWidth = 2 * s;
    for (const off of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.ellipse(off * s, -16 * s, 8 * s, 19 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (cropId === 'lettuce') {
    ctx.fillStyle = '#a8d94e';
    for (const [dx, dy, r] of [[-12, -22, 14], [10, -24, 13], [0, -34, 14]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropId === 'radish') {
    ctx.fillStyle = '#d6336c';
    ctx.beginPath();
    ctx.arc(0, -12 * s, 13 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7f7f7';
    ctx.beginPath();
    ctx.arc(0, -4 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Tomato: three red fruits on the vine.
    for (const [dx, dy] of [[-14, -30], [12, -36], [0, -46]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, 9 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff8a80';
      ctx.beginPath();
      ctx.arc(dx * s - 3 * s, dy * s - 3 * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
  }
  ctx.restore();
}

/** Draw the watering can the player holds, at the mouse position. */
export function drawWateringCan(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#3f7fbf';
  roundRect(ctx, -16, -14, 34, 26, 6);
  ctx.fill();
  ctx.strokeStyle = '#2c5d8a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(16, -6);
  ctx.lineTo(34, 4);
  ctx.stroke();
  ctx.fillStyle = '#7ec8e3';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(38 + i * 3, 10 + i * 6, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#2c5d8a';
  ctx.beginPath();
  ctx.arc(-16, -2, 10, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

/** The season calendar: 28 day cells across the top bar, today highlighted. */
function drawCalendar(ctx, garden) {
  const season = seasonForDay(garden.day);
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, 330, 14, 640, 66, 10);
  ctx.fill();
  ctx.fillStyle = '#5d4037';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Season calendar — ${season.name}`, 344, 36);
  const cellW = 21;
  for (let d = 1; d <= SEASON_LENGTH; d += 1) {
    const s = seasonForDay(d);
    const x = 344 + (d - 1) * cellW;
    const y = 44;
    ctx.fillStyle = d === garden.day ? '#e53935' : s.sky;
    roundRect(ctx, x, y, cellW - 3, 24, 4);
    ctx.fill();
    if (d === garden.day) {
      ctx.strokeStyle = '#7f0000';
      ctx.lineWidth = 2;
      roundRect(ctx, x, y, cellW - 3, 24, 4);
      ctx.stroke();
    }
    ctx.fillStyle = d === garden.day ? '#ffffff' : '#5d4037';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(d), x + (cellW - 3) / 2, y + 16);
  }
  ctx.textAlign = 'left';
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#8d6e63';
  ctx.fillText('Spring 1–7 · Summer 8–14 · Autumn 15–21 · Winter 22–28', 344, 78);
}

/** The top bar: title, calendar, day, weather, coins and goal. */
function drawTopBar(ctx, garden) {
  ctx.fillStyle = '#2e4a2f';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 96);
  ctx.fillStyle = '#fdf6d8';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱 Sprout & Season', 16, 36);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#c8e6c9';
  ctx.fillText('A gardening game', 16, 58);
  drawCalendar(ctx, garden);
  const goalText = `Goal ${garden.earned}/${SEASON_GOAL_COINS} coins`;
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, 990, 14, 274, 66, 10);
  ctx.fill();
  ctx.fillStyle = '#5d4037';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`🪙 ${garden.coins} coins`, 1004, 38);
  ctx.font = '13px sans-serif';
  ctx.fillText(`Day ${garden.day} / ${SEASON_LENGTH} · ${garden.weather === WEATHER_SUNNY ? '☀️ Sunny' : garden.weather === WEATHER_RAIN ? '🌧️ Rain' : '☁️ Cloudy'}`, 1004, 58);
  ctx.fillStyle = '#d7ccc8';
  roundRect(ctx, 1004, 64, 246, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#7cb342';
  roundRect(ctx, 1004, 64, Math.min(246, 246 * (garden.earned / SEASON_GOAL_COINS)), 8, 4);
  ctx.fill();
  ctx.fillStyle = '#5d4037';
  ctx.font = '11px sans-serif';
  ctx.fillText(goalText, 1004, 78);
}

/** The left sidebar: tools, seed inventory and harvest basket. */
function drawSidebar(ctx, garden, tool, selectedCrop) {
  ctx.fillStyle = '#f5efe0';
  roundRect(ctx, SIDEBAR_X, 110, SIDEBAR_W, 560, 12);
  ctx.fill();
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Tools — click or press 1–4', SIDEBAR_X + 14, 138);
  TOOLS.forEach((t, i) => {
    const y = 150 + i * 52;
    const active = tool === t.id;
    ctx.fillStyle = active ? '#7cb342' : '#ffffff';
    roundRect(ctx, SIDEBAR_X + 14, y, 268, 44, 8);
    ctx.fill();
    ctx.strokeStyle = active ? '#33691e' : '#d7ccc8';
    ctx.lineWidth = 2;
    roundRect(ctx, SIDEBAR_X + 14, y, 268, 44, 8);
    ctx.stroke();
    ctx.fillStyle = active ? '#ffffff' : '#4e342e';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`${t.key} · ${t.name}`, SIDEBAR_X + 26, y + 28);
  });
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('Seed pouch', SIDEBAR_X + 14, 382);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#8d6e63';
  ctx.fillText('Click a seed, then a plot. B buys one.', SIDEBAR_X + 14, 400);
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const y = 412 + i * 40;
    const active = tool === TOOL_SEED && selectedCrop === id;
    ctx.fillStyle = active ? '#fff3e0' : '#ffffff';
    roundRect(ctx, SIDEBAR_X + 14, y, 268, 34, 8);
    ctx.fill();
    ctx.strokeStyle = active ? '#ef6c00' : '#e0d6c3';
    ctx.lineWidth = 2;
    roundRect(ctx, SIDEBAR_X + 14, y, 268, 34, 8);
    ctx.stroke();
    drawPlant(ctx, id, STAGE_MATURE, SIDEBAR_X + 40, y + 30, 34);
    ctx.fillStyle = '#4e342e';
    ctx.font = '13px sans-serif';
    ctx.fillText(`${crop.short} ×${garden.seeds[id] ?? 0}`, SIDEBAR_X + 62, y + 22);
    ctx.fillStyle = '#8d6e63';
    ctx.font = '11px sans-serif';
    ctx.fillText(`${crop.days}d · ${crop.seedCost}c → ${sellPriceFor(crop, garden.day)}c`, SIDEBAR_X + 170, y + 22);
  });
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('Harvest basket', SIDEBAR_X + 14, 636);
  const basket = CROP_ORDER.filter((id) => (garden.basket[id] ?? 0) > 0);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#6d4c41';
  if (basket.length === 0) {
    ctx.fillText('Nothing picked yet — ripe crops glow.', SIDEBAR_X + 14, 658);
  } else {
    basket.forEach((id, i) => {
      ctx.fillText(`${CROPS[id].short} ×${garden.basket[id]}`, SIDEBAR_X + 14, 658 + i * 18);
    });
  }
}

/** Split a line into chunks of at most `width` characters, breaking on spaces. */
function wrapLine(line, width) {
  const words = line.split(' ');
  const lines = [''];
  for (const word of words) {
    if (lines[lines.length - 1].length + word.length + 1 > width && lines[lines.length - 1].length > 0) {
      lines.push(word);
    } else {
      lines[lines.length - 1] += (lines[lines.length - 1].length > 0 ? ' ' : '') + word;
    }
  }
  return lines;
}

/** The right panel: season goal, ripe count and the day's log. */
function drawRightPanel(ctx, garden, report) {
  ctx.fillStyle = '#f5efe0';
  roundRect(ctx, RIGHT_X, 110, RIGHT_W, 560, 12);
  ctx.fill();
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('The season', RIGHT_X + 14, 138);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#6d4c41';
  const season = seasonForDay(garden.day);
  const favourLines = wrapLine(`${season.name} favours ${CROPS[season.bonusCrop].name}: +50% at the stall.`, 26);
  favourLines.forEach((line, i) => {
    ctx.fillText(line, RIGHT_X + 14, 162 + i * 18);
  });
  const statsY = 162 + favourLines.length * 18 + 8;
  ctx.fillText(`Planted: ${plantedCount(garden)} plots`, RIGHT_X + 14, statsY);
  ctx.fillText(`Ripe now: ${ripeCount(garden)} crops`, RIGHT_X + 14, statsY + 18);
  ctx.fillText(`Harvested: ${garden.harvested}`, RIGHT_X + 14, statsY + 36);
  ctx.fillText(`Watered: ${garden.watered} times`, RIGHT_X + 14, statsY + 54);
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('Garden diary', RIGHT_X + 14, statsY + 90);
  ctx.font = '12px sans-serif';
  const lines = [...report, ...garden.log].flatMap((line) => wrapLine(line, 27)).slice(0, 12);
  lines.forEach((line, i) => {
    ctx.fillStyle = i < report.flatMap((l) => wrapLine(l, 27)).length ? '#33691e' : '#6d4c41';
    ctx.fillText(line, RIGHT_X + 14, statsY + 112 + i * 18);
  });
  ctx.fillStyle = '#8d6e63';
  ctx.font = '12px sans-serif';
  ctx.fillText('Space — end the day', RIGHT_X + 14, 560);
  ctx.fillText('B — buy the selected seed', RIGHT_X + 14, 578);
  ctx.fillText('Esc — back to the title', RIGHT_X + 14, 596);
}

/** The garden beds themselves, with soil, moisture and every plant. */
function drawGarden(ctx, garden, hoverPlot) {
  ctx.fillStyle = '#8d6e63';
  roundRect(ctx, GARDEN_X - 12, GARDEN_Y - 12, GRID_COLS * (PLOT + 6) + 12, GRID_ROWS * (PLOT + 6) + 12, 14);
  ctx.fill();
  for (let index = 0; index < GRID_COLS * GRID_ROWS; index += 1) {
    const r = plotRect(index);
    const plot = garden.plots[index];
    ctx.fillStyle = plot.withered ? '#6d4c41' : '#7a5230';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.fillStyle = plot.withered ? '#5d4037' : '#8d6e63';
    for (let f = 0; f < 5; f += 1) {
      const fx = r.x + 14 + ((f * 37 + index * 13) % (PLOT - 28));
      const fy = r.y + PLOT - 12 - ((f * 23 + index * 7) % 18);
      ctx.beginPath();
      ctx.arc(fx, fy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Moisture bar along the bottom of the plot.
    ctx.fillStyle = '#d7ccc8';
    ctx.fillRect(r.x + 8, r.y + r.h - 12, r.w - 16, 5);
    ctx.fillStyle = '#4fc3f7';
    ctx.fillRect(r.x + 8, r.y + r.h - 12, (r.w - 16) * (plot.water / 100), 5);
    if (plot.crop) {
      drawPlant(ctx, plot.crop, plot.stage, r.x + r.w / 2, r.y + r.h - 16, 88);
      if (plot.withered) {
        ctx.fillStyle = 'rgba(93, 64, 55, 0.55)';
        roundRect(ctx, r.x, r.y, r.w, r.h, 8);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('WITHERED', r.x + r.w / 2, r.y + 22);
        ctx.textAlign = 'left';
      } else if (plot.stage === STAGE_MATURE) {
        // Ripe crops glow so the player can spot them at a glance.
        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 3;
        roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8);
        ctx.stroke();
        ctx.fillStyle = '#ffd54f';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('RIPE!', r.x + r.w / 2, r.y + 20);
        ctx.textAlign = 'left';
      }
    }
    if (index === hoverPlot) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 8);
      ctx.stroke();
    }
  }
}

/** The play screen: top bar, sidebar, garden and right panel. */
export function drawPlay(ctx, garden, ui) {
  const season = seasonForDay(garden.day);
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawTopBar(ctx, garden);
  drawSidebar(ctx, garden, ui.tool, ui.selectedCrop);
  drawGarden(ctx, garden, ui.hoverPlot);
  drawRightPanel(ctx, garden, ui.report);
  // The tool in hand follows the mouse over the garden.
  if (ui.mouseInGarden && ui.tool === TOOL_WATER) {
    drawWateringCan(ctx, ui.mouseX, ui.mouseY - 10);
  }
  if (ui.tool === TOOL_SEED) {
    ctx.fillStyle = '#4e342e';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Planting ${CROPS[ui.selectedCrop].name} — click a plot`, GARDEN_X, GARDEN_Y + GRID_ROWS * (PLOT + 6) + 28);
  } else if (ui.tool === TOOL_HARVEST) {
    ctx.fillStyle = '#4e342e';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('Click a glowing RIPE crop to pick it', GARDEN_X, GARDEN_Y + GRID_ROWS * (PLOT + 6) + 28);
  } else if (ui.tool === TOOL_SHOVEL) {
    ctx.fillStyle = '#4e342e';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('Click a plot to clear it back to bare soil', GARDEN_X, GARDEN_Y + GRID_ROWS * (PLOT + 6) + 28);
  }
  ctx.fillStyle = '#5d4037';
  ctx.font = '13px sans-serif';
  ctx.fillText('End the day with Space — watered crops grow overnight. Rain waters everything for free.', GARDEN_X, GARDEN_Y + GRID_ROWS * (PLOT + 6) + 52);
}

/** The title screen over a fresh spring garden. */
export function drawTitle(ctx, garden) {
  drawPlay(ctx, garden, { tool: TOOL_SEED, selectedCrop: 'tomato', hoverPlot: -1, report: [], mouseInGarden: false, mouseX: 0, mouseY: 0 });
  ctx.fillStyle = 'rgba(46, 74, 47, 0.82)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#fdf6d8';
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('🌱 Sprout & Season', CANVAS_WIDTH / 2, 250);
  ctx.font = '24px sans-serif';
  ctx.fillStyle = '#c8e6c9';
  ctx.fillText('Plant seeds. Water them. Pick them ripe. Beat the season goal.', CANVAS_WIDTH / 2, 300);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#fff8e1';
  ctx.fillText('Earn 500 coins in 28 days — plant for the season, water every day,', CANVAS_WIDTH / 2, 350);
  ctx.fillText('and sell each crop when its season pays +50%.', CANVAS_WIDTH / 2, 378);
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Click or press Enter to start gardening', CANVAS_WIDTH / 2, 450);
  ctx.fillStyle = '#c8e6c9';
  ctx.font = '15px sans-serif';
  ctx.fillText('Mouse + keyboard · 1–4 tools · Space ends the day · B buys seeds', CANVAS_WIDTH / 2, 500);
  ctx.textAlign = 'left';
}

/** The end-of-season screen: the final tally and the goal verdict. */
export function drawSeasonEnd(ctx, garden) {
  const season = SEASONS[SEASONS.length - 1];
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawTopBar(ctx, garden);
  ctx.fillStyle = 'rgba(46, 74, 47, 0.82)';
  ctx.fillRect(0, 96, CANVAS_WIDTH, CANVAS_HEIGHT - 96);
  ctx.fillStyle = '#fdf6d8';
  ctx.textAlign = 'center';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText(garden.won ? '🎉 Season Complete!' : '🍂 The Season Ends', CANVAS_WIDTH / 2, 260);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#c8e6c9';
  ctx.fillText(
    garden.won
      ? `You earned ${garden.earned} coins — past the ${SEASON_GOAL_COINS}-coin goal!`
      : `You earned ${garden.earned} coins of the ${SEASON_GOAL_COINS}-coin goal.`,
    CANVAS_WIDTH / 2, 320,
  );
  ctx.fillStyle = '#fff8e1';
  ctx.font = '19px sans-serif';
  ctx.fillText(`Planted ${garden.planted} seeds · watered ${garden.watered} times · harvested ${garden.harvested} crops`, CANVAS_WIDTH / 2, 380);
  const best = CROP_ORDER.reduce((a, id) => ((garden.basket[id] ?? 0) > (garden.basket[a] ?? 0) ? id : a), CROP_ORDER[0]);
  ctx.fillText(`Your best crop: ${CROPS[best].name} ×${garden.basket[best] ?? 0}`, CANVAS_WIDTH / 2, 412);
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press R to plant a new season', CANVAS_WIDTH / 2, 480);
  ctx.textAlign = 'left';
}
