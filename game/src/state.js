// Sprout & Season — the garden state and the rules that move it.
// One clear job: what is planted where, how it grows, what a day does to it, and
// what the market pays. No drawing and no input handling live here.

import {
  CROPS, CROP_ORDER, GRID_COLS, GRID_ROWS, SEASONS, SEASON_LENGTH,
  SEASON_GOAL_COINS, START_COINS, STAGE_MATURE, STAGE_SEED,
  WATER_PER_POUR, WATER_DRY_PER_DAY, WATER_DRY_SUNNY,
  WEATHER_CLOUDY, WEATHER_RAIN, WEATHER_SUNNY, SEASON_BONUS,
} from './config.js';
import { makeRandom } from './random.js';

/** A plot is empty, or holds one crop at a growth stage with soil moisture. */
export function makeEmptyPlot() {
  return { crop: null, stage: STAGE_SEED, growth: 0, water: 0, withered: false };
}

/** A fresh garden: day 1 of Spring, starter coins and a pocket of seeds. */
export function makeGarden(seed) {
  const plots = [];
  for (let index = 0; index < GRID_COLS * GRID_ROWS; index += 1) plots.push(makeEmptyPlot());
  const seeds = {};
  for (const id of CROP_ORDER) seeds[id] = CROPS[id].seedCount;
  return {
    seed,
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    planted: 0,
    watered: 0,
    plots,
    seeds,
    basket: {},
    weather: WEATHER_SUNNY,
    log: [],
    over: false,
    won: false,
  };
}

/** The season the given day falls in. */
export function seasonForDay(day) {
  for (const season of SEASONS) {
    if (day >= season.days[0] && day <= season.days[1]) return season;
  }
  return SEASONS[SEASONS.length - 1];
}

/** The crop's growth stage from days of watered growth (0..days). */
export function stageForCrop(crop, growth) {
  if (growth <= 0) return STAGE_SEED;
  if (growth < crop.days * 0.4) return 1;
  if (growth < crop.days) return 2;
  return STAGE_MATURE;
}

/** What the market pays for one of this crop today (season bonus included). */
export function sellPriceFor(crop, day) {
  const season = seasonForDay(day);
  const bonus = season.bonusCrop === crop.id ? SEASON_BONUS : 1;
  return Math.round(crop.sellPrice * bonus);
}

/** Plant the selected seed in an empty plot. Returns a message for the log. */
export function plantSeed(garden, plotIndex, cropId) {
  const plot = garden.plots[plotIndex];
  const crop = CROPS[cropId];
  if (!plot || plot.crop) return null;
  if ((garden.seeds[cropId] ?? 0) <= 0) return 'No seeds left — buy more at the stall (B).';
  garden.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.stage = STAGE_SEED;
  plot.growth = 0;
  plot.withered = false;
  garden.planted += 1;
  return `Planted ${crop.name}.`;
}

/** Pour water on a plot. Returns a message for the log. */
export function waterPlot(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (!plot || !plot.crop) return null;
  if (plot.withered) return 'That crop has withered — clear it with the shovel.';
  plot.water = Math.min(100, plot.water + WATER_PER_POUR);
  garden.watered += 1;
  return 'Watered.';
}

/** Pick a ripe crop into the basket and sell it at once. Returns the coins earned. */
export function harvestPlot(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (!plot || !plot.crop || plot.stage !== STAGE_MATURE) return 0;
  const crop = CROPS[plot.crop];
  const price = sellPriceFor(crop, garden.day);
  garden.coins += price;
  garden.earned += price;
  garden.harvested += 1;
  garden.basket[plot.crop] = (garden.basket[plot.crop] ?? 0) + 1;
  garden.plots[plotIndex] = makeEmptyPlot();
  garden.log.unshift(`Sold ${crop.short} +${price}c.`);
  return price;
}

/** Clear a plot back to bare soil. */
export function clearPlot(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (!plot || !plot.crop) return null;
  garden.plots[plotIndex] = makeEmptyPlot();
  return 'Cleared.';
}

/** Buy one seed of a crop at the stall. Returns true when the sale went through. */
export function buySeed(garden, cropId) {
  const crop = CROPS[cropId];
  if (garden.coins < crop.seedCost) return false;
  garden.coins -= crop.seedCost;
  garden.seeds[cropId] = (garden.seeds[cropId] ?? 0) + 1;
  garden.log.unshift(`Bought ${crop.short} seed -${crop.seedCost}c.`);
  return true;
}

/** Roll tomorrow's weather from the garden's seeded random stream. */
export function rollWeather(garden) {
  const random = makeRandom(garden.seed + garden.day * 7919);
  const roll = random();
  if (roll < 0.25) return WEATHER_RAIN;
  if (roll < 0.6) return WEATHER_CLOUDY;
  return WEATHER_SUNNY;
}

/**
 * End the day: watered crops grow, dry ones stall and risk withering, rain waters
 * everything, then the calendar turns. Returns the morning report lines.
 */
export function endDay(garden) {
  const report = [];
  const random = makeRandom(garden.seed + garden.day * 104729);
  for (let index = 0; index < garden.plots.length; index += 1) {
    const plot = garden.plots[index];
    if (!plot.crop || plot.withered) continue;
    const crop = CROPS[plot.crop];
    if (garden.weather === WEATHER_RAIN) plot.water = 100;
    if (plot.water > 0) {
      plot.growth += 1;
      plot.stage = stageForCrop(crop, plot.growth);
      if (plot.stage === STAGE_MATURE && plot.growth === crop.days) {
        report.push(`${crop.short} is ripe!`);
      }
    } else if (random() < 0.25) {
      plot.withered = true;
      report.push(`${crop.short} withered — no water.`);
    }
    const dry = garden.weather === WEATHER_SUNNY ? WATER_DRY_SUNNY : WATER_DRY_PER_DAY;
    plot.water = Math.max(0, plot.water - dry);
  }
  garden.day += 1;
  if (garden.day > SEASON_LENGTH) {
    garden.over = true;
    garden.won = garden.earned >= SEASON_GOAL_COINS;
    return report;
  }
  garden.weather = rollWeather(garden);
  const season = seasonForDay(garden.day);
  report.unshift(`Day ${garden.day} — ${season.name}, ${garden.weather}.`);
  return report;
}

/** How many plots hold a ripe crop right now. */
export function ripeCount(garden) {
  return garden.plots.filter((p) => p.crop && p.stage === STAGE_MATURE && !p.withered).length;
}

/** How many plots hold any living crop. */
export function plantedCount(garden) {
  return garden.plots.filter((p) => p.crop && !p.withered).length;
}
