// Sprout & Season — the game loop and the screens that hold it together.
// One clear job: own the live game object, run the animation loop, and hand the
// canvas to the renderer for whichever screen is showing. Rules live in state.js,
// drawing in render.js, input in input.js.

import { CANVAS_HEIGHT, CANVAS_WIDTH, TOOL_SEED } from './config.js';
import { drawPlay, drawSeasonEnd, drawTitle } from './render.js';
import { endDay, makeGarden } from './state.js';
import { attachInput } from './input.js';
import { ensureAudio, playDayChime } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

/** The live game: one garden, one screen, one tool in hand. */
const game = {
  garden: makeGarden(20261202),
  screen: 'title',
  tool: TOOL_SEED,
  selectedCrop: 'tomato',
  hoverPlot: -1,
  mouseX: 0,
  mouseY: 0,
  mouseInGarden: false,
  report: [],
  audio: null,

  /** Leave the title and start playing the garden. */
  startGame() {
    ensureAudio(game);
    this.screen = 'play';
    this.report = ['Welcome! Plant seeds, water them, pick them ripe.'];
  },

  /** Advance one day: the garden grows, the calendar turns, the diary reports. */
  endDay() {
    this.report = endDay(this.garden);
    if (this.garden.over) {
      this.screen = 'over';
    } else {
      playDayChime(this.audio);
    }
  },

  /** Start a brand-new 28-day season. */
  restartSeason() {
    this.garden = makeGarden((Math.random() * 0xffffffff) >>> 0);
    this.screen = 'title';
    this.report = [];
  },
};

attachInput(canvas, game);

/** Draw the current screen, once per animation frame. */
function frame() {
  if (game.screen === 'title') drawTitle(ctx, game.garden);
  else if (game.screen === 'over') drawSeasonEnd(ctx, game.garden);
  else drawPlay(ctx, game.garden, game);
  requestAnimationFrame(frame);
}

// Screenshot scenes (?shot=start|play|harvest|season) stage a real game, draw it
// once synchronously so a headless capture gets the finished frame, then keep
// animating so the page stays alive for a human who opens the same URL.
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  const staged = stageShot(shot, game.garden);
  game.screen = staged.screen;
  game.tool = staged.tool;
  game.selectedCrop = staged.selectedCrop;
  game.report = staged.report;
  game.mouseInGarden = staged.mouseInGarden;
  game.mouseX = staged.mouseX;
  game.mouseY = staged.mouseY;
  game.hoverPlot = staged.hoverPlot;
  if (game.screen === 'title') drawTitle(ctx, game.garden);
  else if (game.screen === 'over') drawSeasonEnd(ctx, game.garden);
  else drawPlay(ctx, game.garden, game);
}

frame();
