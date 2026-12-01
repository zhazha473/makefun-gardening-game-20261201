// The bootstrap of Terrace of Four Seasons: it wires the canvas to the
// state, the input and the renderer, runs the animation loop, and honours
// the URL modes the maker uses — ?shot=cover|market|autumn|rain stages a
// screenshot scene, ?selftest=1 plays the rules and reports the result.
// A normal visit starts on the title screen, in spring, on day one.

import { makeState } from './state.js';
import { renderGame, VIEW_W, VIEW_H } from './render.js';
import { handleClick, handleKey, handleMouseMove } from './input.js';
import { stageShot, runSelfTest } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const state = makeState(20261201);
const ui = {
  screen: 'title',
  mouse: { x: 640, y: 400 },
  hoveredBed: -1,
  pouring: false,
  muted: false,
  almanacPage: 0,
  buttons: {},
  toolButtons: {},
  orderButtons: [],
  shopButtons: [],
  wellRect: null,
  wellGardenRect: null,
  startButton: null,
  againButton: null,
  shopClose: null,
  almanacPrev: null,
  almanacNext: null,
  almanacClose: null,
};

// Expose the live game for the browser console and for play-testing.
window.__game = { state, ui };

/** Canvas coordinates from a pointer event. */
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW_W / rect.width;
  const scaleY = VIEW_H / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const point = canvasPoint(event);
  handleMouseMove(ui, point.x, point.y);
});

canvas.addEventListener('click', (event) => {
  const point = canvasPoint(event);
  handleClick(state, ui, point.x, point.y);
});

window.addEventListener('keydown', (event) => {
  if (event.key === ' ' || event.key === 'ArrowUp' || event.key === 'ArrowDown') event.preventDefault();
  handleKey(state, ui, event.key);
});

/** The animation loop: one render per frame, nothing more. */
function frame(time) {
  renderGame(ctx, state, ui, time);
  window.requestAnimationFrame(frame);
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // A screenshot scene: stage it, draw one frame, and keep drawing so
  // the headless capture sees the finished game, not a blank canvas.
  stageShot(shot, state, ui);
  renderGame(ctx, state, ui, 1200);
  document.title = `Terrace of Four Seasons — ${shot}`;
}
if (params.get('selftest') === '1') {
  ui.screen = 'play';
  runSelfTest(state);
  renderGame(ctx, state, ui, 1200);
}
window.requestAnimationFrame(frame);
