// Sprout & Season — mouse and keyboard input.
// One clear job: turn pointer and key events into game actions. It owns no rules
// and no drawing; it asks state.js to do the work and audio.js to answer it.

import { CROP_ORDER, TOOL_HARVEST, TOOL_SEED, TOOL_SHOVEL, TOOL_WATER } from './config.js';
import { buySeed, clearPlot, harvestPlot, plantSeed, waterPlot } from './state.js';
import { playHarvest, playPlant, playWater } from './audio.js';
import { plotAt } from './render.js';

/**
 * Wire the canvas and keyboard up to the game. `game` is the live object main.js
 * owns (garden, screen, tool, selectedCrop, report, sounds); every handler mutates
 * it through the state functions and asks main.js to redraw by returning.
 */
export function attachInput(canvas, game) {
  const rectOf = () => canvas.getBoundingClientRect();
  const toCanvas = (event) => {
    const rect = rectOf();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    game.mouseX = p.x;
    game.mouseY = p.y;
    game.hoverPlot = plotAt(p.x, p.y);
    game.mouseInGarden = game.hoverPlot >= 0;
  });

  canvas.addEventListener('mouseleave', () => {
    game.hoverPlot = -1;
    game.mouseInGarden = false;
  });

  canvas.addEventListener('click', (event) => {
    if (game.screen === 'title') {
      game.startGame();
      return;
    }
    if (game.screen === 'over') return;
    const p = toCanvas(event);
    // Sidebar clicks: tool buttons, then seed rows.
    if (p.x >= 30 && p.x <= 298) {
      if (p.y >= 150 && p.y < 358) {
        const toolIndex = Math.floor((p.y - 150) / 52);
        game.tool = [TOOL_SEED, TOOL_WATER, TOOL_HARVEST, TOOL_SHOVEL][toolIndex];
        return;
      }
      if (p.y >= 412 && p.y < 612) {
        const cropIndex = Math.floor((p.y - 412) / 40);
        if (cropIndex >= 0 && cropIndex < CROP_ORDER.length) {
          game.selectedCrop = CROP_ORDER[cropIndex];
          game.tool = TOOL_SEED;
        }
        return;
      }
    }
    const plot = plotAt(p.x, p.y);
    if (plot < 0) return;
    if (game.tool === TOOL_SEED) {
      const message = plantSeed(game.garden, plot, game.selectedCrop);
      if (message) {
        game.report = [message];
        playPlant(game.audio);
      }
    } else if (game.tool === TOOL_WATER) {
      const message = waterPlot(game.garden, plot);
      if (message) {
        game.report = [message];
        playWater(game.audio);
      }
    } else if (game.tool === TOOL_HARVEST) {
      const earned = harvestPlot(game.garden, plot);
      if (earned > 0) {
        game.report = [`Sold for ${earned} coins!`];
        playHarvest(game.audio);
      }
    } else if (game.tool === TOOL_SHOVEL) {
      const message = clearPlot(game.garden, plot);
      if (message) game.report = [message];
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && game.screen === 'title') {
      game.startGame();
      return;
    }
    if (event.key === 'Escape' && game.screen === 'play') {
      game.screen = 'title';
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      if (game.screen === 'over') game.restartSeason();
      return;
    }
    if (game.screen !== 'play') return;
    if (event.key === ' ') {
      event.preventDefault();
      game.endDay();
    } else if (event.key === '1') game.tool = TOOL_SEED;
    else if (event.key === '2') game.tool = TOOL_WATER;
    else if (event.key === '3') game.tool = TOOL_HARVEST;
    else if (event.key === '4') game.tool = TOOL_SHOVEL;
    else if (event.key === 'b' || event.key === 'B') {
      if (buySeed(game.garden, game.selectedCrop)) game.report = [`Bought a ${game.selectedCrop} seed.`];
      else game.report = ['Not enough coins for that seed.'];
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      // Cycle the selected seed with the arrow keys.
      const index = CROP_ORDER.indexOf(game.selectedCrop);
      const next = (index + (event.key === 'ArrowRight' ? 1 : CROP_ORDER.length - 1)) % CROP_ORDER.length;
      game.selectedCrop = CROP_ORDER[next];
      game.tool = TOOL_SEED;
    }
  });
}
