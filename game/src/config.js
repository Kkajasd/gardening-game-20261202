// Sprout & Season — tuning, crops, seasons and tools.
// One clear job: every number the game balances on lives here, so the rest of the
// code reads like the rules of the garden instead of a pile of literals.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

// The garden bed grid: 6 columns by 4 rows of plots.
export const GRID_COLS = 6;
export const GRID_ROWS = 4;
export const PLOT = 118; // plot square size in pixels
export const GARDEN_X = 330;
export const GARDEN_Y = 150;

// A season is 28 days, split into four 7-day seasons. Each crop loves one season:
// planting it there pays a 50% bonus at the market stall.
export const SEASONS = [
  { name: 'Spring', days: [1, 7], sky: '#bfe8c9', bonusCrop: 'lettuce' },
  { name: 'Summer', days: [8, 14], sky: '#ffe9a8', bonusCrop: 'sunflower' },
  { name: 'Autumn', days: [15, 21], sky: '#f6c98f', bonusCrop: 'pumpkin' },
  { name: 'Winter', days: [22, 28], sky: '#cfe3f2', bonusCrop: 'radish' },
];

export const SEASON_LENGTH = 28;
export const SEASON_GOAL_COINS = 500;
export const START_COINS = 40;

// Growth stages every crop passes through: seed, sprout, growing, mature.
export const STAGE_SEED = 0;
export const STAGE_SPROUT = 1;
export const STAGE_GROWING = 2;
export const STAGE_MATURE = 3;

// Water: a plot dries a little each day; a crop only grows on a day it was watered.
// Sunny days dry plots faster, rain waters every plot for free.
export const WATER_PER_POUR = 60;
export const WATER_DRY_PER_DAY = 35;
export const WATER_DRY_SUNNY = 55;

export const WEATHER_SUNNY = 'sunny';
export const WEATHER_CLOUDY = 'cloudy';
export const WEATHER_RAIN = 'rain';

// Crops: days to mature, seed price, sell price, favourite season, colours.
export const CROPS = {
  radish: {
    id: 'radish', name: 'Crimson Radish', short: 'Radish',
    days: 2, seedCost: 3, sellPrice: 8, season: 'Winter',
    leaf: '#3f9e4d', fruit: '#d6336c', seedCount: 5,
    blurb: 'Fast and hardy. Ready in 2 days.',
  },
  lettuce: {
    id: 'lettuce', name: 'Butter Lettuce', short: 'Lettuce',
    days: 3, seedCost: 5, sellPrice: 14, season: 'Spring',
    leaf: '#7cc24a', fruit: '#a8d94e', seedCount: 4,
    blurb: 'Leafy and quick. Loves Spring.',
  },
  tomato: {
    id: 'tomato', name: 'Sun Tomato', short: 'Tomato',
    days: 4, seedCost: 8, sellPrice: 24, season: 'Summer',
    leaf: '#2f7d32', fruit: '#e53935', seedCount: 3,
    blurb: 'A steady earner, all season long.',
  },
  sunflower: {
    id: 'sunflower', name: 'Golden Sunflower', short: 'Sunflower',
    days: 5, seedCost: 10, sellPrice: 30, season: 'Summer',
    leaf: '#4c8a3f', fruit: '#ffc93c', seedCount: 3,
    blurb: 'Tall, bright, worth the wait.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Moon Pumpkin', short: 'Pumpkin',
    days: 6, seedCost: 12, sellPrice: 45, season: 'Autumn',
    leaf: '#3e7d3a', fruit: '#ef7d1a', seedCount: 2,
    blurb: 'Slow and heavy. The Autumn prize.',
  },
};

export const CROP_ORDER = ['radish', 'lettuce', 'tomato', 'sunflower', 'pumpkin'];

// Tools the player holds: plant a seed, pour water, pick a harvest, clear a plot.
export const TOOL_SEED = 'seed';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';
export const TOOL_SHOVEL = 'shovel';

export const TOOLS = [
  { id: TOOL_SEED, name: 'Seeds', key: '1', hint: 'Click a plot to plant' },
  { id: TOOL_WATER, name: 'Watering Can', key: '2', hint: 'Click a plot to water' },
  { id: TOOL_HARVEST, name: 'Harvest Basket', key: '3', hint: 'Click a ripe crop to pick' },
  { id: TOOL_SHOVEL, name: 'Shovel', key: '4', hint: 'Click a plot to clear it' },
];

// The market stall buys everything you pick; the season bonus is paid on top.
export const SEASON_BONUS = 1.5;
