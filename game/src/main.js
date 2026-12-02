// Sunnybrook Garden — main loop and wiring. Owns the game state, the view
// (selected seed, active tool, particles, toasts), and the click/keyboard
// actions that call into garden.js. No network, no storage: a fresh garden
// every load, seeded so staged screenshots are repeatable.
import { CROPS, cropById } from './crops.js';
import {
  buySeed,
  endDay,
  harvestPlot,
  newGarden,
  plantSeed,
  plotCrop,
  plotMature,
  pushLog,
  waterPlot,
} from './garden.js';
import { render, VIEW_W, VIEW_H, plotRect } from './render.js';
import { clickAction, hoverPlotAt, pointerPos } from './input.js';
import { stageShot } from './shots.js';
import {
  isMuted,
  soundCoin,
  soundDay,
  soundError,
  soundHarvest,
  soundPlant,
  soundWater,
  toggleMute,
} from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') ?? 20261201) || 20261201;

const state = newGarden(seedParam);
const view = {
  state,
  tool: 'water',
  selectedSeed: 'radish',
  hoverPlot: -1,
  mouse: { x: 0, y: 0, inside: false },
  particles: [],
  toast: '',
  screen: 'play',
  summary: null,
  helpOpen: false,
  muted: isMuted(),
};
let toastTimer = 0;
let shotScreen = null;

function setToast(text, ms = 2600) {
  view.toast = text;
  toastTimer = ms;
}

function addFloatText(x, y, text, color) {
  view.particles.push({ kind: 'text', x, y, text, color, life: 1100, maxLife: 1100 });
}

function addDrops(x, y) {
  for (let i = 0; i < 8; i += 1) {
    view.particles.push({
      kind: 'drop',
      x: x + (Math.random() - 0.5) * 60,
      y: y + (Math.random() - 0.5) * 20,
      life: 500 + Math.random() * 300,
      maxLife: 800,
    });
  }
}

function plotCentre(index) {
  const r = plotRect(index % 4, Math.floor(index / 4));
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function doPlant(index) {
  const res = plantSeed(state, index, view.selectedSeed);
  if (!res.ok) {
    setToast(res.why);
    soundError();
    return;
  }
  const c = plotCentre(index);
  pushLog(state, res.why);
  setToast(res.why);
  soundPlant();
  addDrops(c.x, c.y);
}

function doWater(index) {
  const res = waterPlot(state, index);
  if (!res.ok) {
    setToast(res.why);
    soundError();
    return;
  }
  const c = plotCentre(index);
  pushLog(state, res.why);
  soundWater();
  addDrops(c.x, c.y - 10);
}

function doHarvest(index) {
  const plot = state.plots[index];
  const wasWilted = plot.wilted;
  const res = harvestPlot(state, index);
  if (!res.ok) {
    setToast(res.why);
    soundError();
    return;
  }
  const c = plotCentre(index);
  if (res.cleared) {
    pushLog(state, res.why);
    setToast(res.why);
    return;
  }
  pushLog(state, res.why);
  setToast(res.why);
  soundHarvest();
  soundCoin();
  addFloatText(c.x, c.y - 30, `+${res.value}c`, '#2f7d33');
  void wasWilted;
}

function doPlotClick(index) {
  const plot = state.plots[index];
  if (plot.wilted) {
    doHarvest(index);
    return;
  }
  if (view.tool === 'water') {
    doWater(index);
    return;
  }
  if (view.tool === 'harvest') {
    doHarvest(index);
    return;
  }
  // Trowel: plant the selected seed, or harvest a ripe crop with one tap.
  if (plot.crop && plotMature(state, plot)) {
    doHarvest(index);
    return;
  }
  doPlant(index);
}

function doEndDay() {
  const summary = endDay(state);
  view.summary = summary;
  view.screen = 'summary';
  soundDay();
  if (summary.wilted.length > 0) pushLog(state, `Wilted: ${summary.wilted.join(', ')}.`);
  if (summary.rained) pushLog(state, 'Rain soaked every bed overnight.');
  else pushLog(state, `Day ${summary.day} begins — ${summary.weather}.`);
}

function handleAction(action) {
  if (action.kind === 'help') {
    view.helpOpen = !view.helpOpen;
    return;
  }
  if (action.kind === 'mute') {
    view.muted = toggleMute();
    setToast(view.muted ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (action.kind === 'summaryOk') {
    view.screen = 'play';
    view.summary = null;
    return;
  }
  if (action.kind === 'endDay') {
    doEndDay();
    return;
  }
  if (action.kind === 'seed') {
    const crop = cropById(action.crop);
    if (state.seeds[action.crop] > 0) {
      view.selectedSeed = action.crop;
      view.tool = 'plant';
      setToast(`${crop.name} selected — click an empty bed to plant.`);
      return;
    }
    const res = buySeed(state, action.crop);
    if (res.ok) {
      view.selectedSeed = action.crop;
      view.tool = 'plant';
      setToast(`Bought 1 ${crop.name} seed for ${crop.seedPrice}c.`);
      soundCoin();
    } else {
      setToast(res.why);
      soundError();
    }
    return;
  }
  if (action.kind === 'tool') {
    view.tool = action.tool;
    setToast(
      action.tool === 'water'
        ? 'Watering can in hand — click a bed to water it.'
        : action.tool === 'harvest'
          ? 'Basket in hand — click a ripe crop to harvest it.'
          : 'Trowel in hand — click an empty bed to plant.',
    );
    return;
  }
  if (action.kind === 'plot') {
    doPlotClick(action.index);
  }
}

canvas.addEventListener('click', (event) => {
  const p = pointerPos(canvas, event);
  handleAction(clickAction(view, p.x, p.y));
});

canvas.addEventListener('mousemove', (event) => {
  const p = pointerPos(canvas, event);
  view.mouse = { x: p.x, y: p.y, inside: true };
  view.hoverPlot = view.screen === 'play' ? hoverPlotAt(p.x, p.y) : -1;
});

canvas.addEventListener('mouseleave', () => {
  view.mouse.inside = false;
  view.hoverPlot = -1;
});

document.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === 'h') {
    view.helpOpen = !view.helpOpen;
    return;
  }
  if (key === 'm') {
    view.muted = toggleMute();
    setToast(view.muted ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (view.helpOpen) return;
  if (key === 'n' || key === ' ') {
    if (view.screen === 'summary') {
      view.screen = 'play';
      view.summary = null;
    } else {
      doEndDay();
    }
    event.preventDefault();
    return;
  }
  if (view.screen === 'summary') {
    if (key === 'enter') {
      view.screen = 'play';
      view.summary = null;
    }
    return;
  }
  if (key === 'q') view.tool = 'plant';
  else if (key === 'w') view.tool = 'water';
  else if (key === 'e') view.tool = 'harvest';
  else {
    const n = Number(key);
    if (n >= 1 && n <= CROPS.length) {
      view.selectedSeed = CROPS[n - 1].id;
      view.tool = 'plant';
      setToast(`${CROPS[n - 1].name} selected.`);
    }
  }
});

// Staged screenshots: ?shot=cover|play|harvest&seed=1 builds a fixed garden
// with the real rules, so the shot is what a real game looks like.
if (shotName) {
  shotScreen = stageShot(shotName, state, view);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) view.toast = '';
  }
  for (const p of view.particles) {
    p.life -= dt;
    if (p.kind === 'text') p.y -= dt * 0.04;
    else p.y += dt * 0.06;
  }
  view.particles = view.particles.filter((p) => p.life > 0);
  render(ctx, view, now);
  requestAnimationFrame(frame);
}

if (!shotName) pushLog(state, 'Welcome to Sunnybrook! Buy seeds, plant them, keep the soil wet.');
if (shotScreen) {
  // Draw once synchronously so the shot is stable, then keep the loop going.
  render(ctx, view, 1000);
  window.__shotReady = true;
}
requestAnimationFrame(frame);
window.__shotReady = window.__shotReady ?? false;
if (!shotName) window.__shotReady = true;
