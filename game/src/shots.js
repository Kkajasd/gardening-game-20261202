// Sprout & Season — the screenshot scenes behind ?shot=start|play|harvest|season.
// One clear job: stage a real game state for each screenshot, by playing the real
// rules forward from a fresh garden with a fixed seed, so the same seed always
// gives the same frame. No scene is painted by hand; every one is a game in progress.

import { CROP_ORDER, TOOL_HARVEST, TOOL_SEED, TOOL_WATER } from './config.js';
import {
  endDay, harvestPlot, makeGarden, plantSeed, seasonForDay, waterPlot,
} from './state.js';

const SHOT_SEED = 20261202;

/** Water every planted plot once. */
function waterAll(garden) {
  for (let index = 0; index < garden.plots.length; index += 1) {
    if (garden.plots[index].crop) waterPlot(garden, index);
  }
}

/** Plant one of each crop in a row, for a garden showing every growth stage. */
function plantShowcaseRow(garden, row) {
  CROP_ORDER.forEach((cropId, i) => {
    plantSeed(garden, row * 6 + i, cropId);
  });
}

/**
 * Set `garden` to the named scene and return the screen and UI the renderer needs.
 * start: day 1, title over a freshly planted spring garden.
 * play: day 6, crops at several stages, can in hand, mid-watering.
 * harvest: day 11, a garden full of ripe crops with the basket filling.
 * season: day 28, the last day, a full garden and a season nearly won.
 */
export function stageShot(name, garden) {
  const fresh = makeGarden(SHOT_SEED);
  Object.assign(garden, fresh);
  if (name === 'play') {
    plantShowcaseRow(garden, 0);
    plantShowcaseRow(garden, 1);
    waterAll(garden);
    for (let day = 0; day < 5; day += 1) {
      endDay(garden);
      waterAll(garden);
    }
    // A second wave, planted later, so the beds show seeds, sprouts and ripe crops together.
    plantSeed(garden, 12, 'radish');
    plantSeed(garden, 13, 'lettuce');
    plantSeed(garden, 14, 'tomato');
    waterAll(garden);
    return {
      screen: 'play', tool: TOOL_WATER, selectedCrop: 'tomato',
      report: ['Watered. The tomatoes are coming along nicely.'],
      mouseInGarden: true, mouseX: 620, mouseY: 330, hoverPlot: 7,
    };
  }
  if (name === 'harvest') {
    plantShowcaseRow(garden, 0);
    plantShowcaseRow(garden, 1);
    plantShowcaseRow(garden, 2);
    waterAll(garden);
    for (let day = 0; day < 10; day += 1) {
      endDay(garden);
      waterAll(garden);
    }
    // Pick a few ripe crops first, so the basket shows the harvest.
    harvestPlot(garden, 0);
    harvestPlot(garden, 1);
    harvestPlot(garden, 6);
    return {
      screen: 'play', tool: TOOL_HARVEST, selectedCrop: 'pumpkin',
      report: garden.log.slice(0, 2),
      mouseInGarden: true, mouseX: 700, mouseY: 300, hoverPlot: 2,
    };
  }
  if (name === 'season') {
    plantShowcaseRow(garden, 0);
    plantShowcaseRow(garden, 1);
    plantShowcaseRow(garden, 2);
    plantShowcaseRow(garden, 3);
    waterAll(garden);
    for (let day = 0; day < 27; day += 1) {
      endDay(garden);
      waterAll(garden);
      if (garden.day % 3 === 0) {
        plantShowcaseRow(garden, day % 4);
        waterAll(garden);
      }
    }
    const seasonNow = seasonForDay(garden.day);
    return {
      screen: 'play', tool: TOOL_SEED, selectedCrop: 'pumpkin',
      report: [`Day ${garden.day} — ${seasonNow.name}, ${garden.weather}.`, 'A Moon Pumpkin is ripe!'],
      mouseInGarden: false, mouseX: 0, mouseY: 0, hoverPlot: -1,
    };
  }
  // start (and any unknown name): the title over a young garden.
  plantShowcaseRow(garden, 0);
  plantSeed(garden, 6, 'radish');
  plantSeed(garden, 7, 'lettuce');
  waterAll(garden);
  endDay(garden);
  waterAll(garden);
  return {
    screen: 'title', tool: TOOL_SEED, selectedCrop: 'tomato',
    report: [], mouseInGarden: false, mouseX: 0, mouseY: 0, hoverPlot: -1,
  };
}
