// Staged screenshot scenes (?shot=cover|play|harvest). Each one plays the
// real rules forward from a fresh garden — planting, watering, ending days,
// harvesting — so the frame is what a real game looks like, and the same
// seed always gives the same frame.
import { buySeed, endDay, harvestPlot, plantSeed, pushLog, waterPlot } from './garden.js';
import { plotRect } from './render.js';

function giveCoins(state, n) {
  state.coins += n;
}

function plantAll(state, plan) {
  for (const [index, crop] of plan) {
    if (state.seeds[crop] <= 0) buySeed(state, crop);
    plantSeed(state, index, crop);
  }
}

function waterAll(state, indexes) {
  for (const i of indexes) waterPlot(state, i);
}

function endDayWithWater(state, view) {
  const summary = endDay(state);
  view.summary = summary;
  return summary;
}

function setMouseOverPlot(view, index) {
  const r = plotRect(index % 4, Math.floor(index / 4));
  view.mouse = { x: r.x + r.w / 2, y: r.y + r.h / 2, inside: true };
  view.hoverPlot = index;
}

function finishScene(view, tool, seed, toast) {
  // A stocked seed bag for the shot, so the shop shows a real inventory.
  view.state.seeds = { radish: 3, lettuce: 2, carrot: 2, tomato: 2, sunflower: 1, pumpkin: 1 };
  view.tool = tool;
  view.selectedSeed = seed;
  view.toast = toast;
  window.__shotReady = true;
}

/**
 * Set `state`/`view` to the named scene and return the screen to draw.
 * cover: Day 3, beds at every stage, watering can in hand.
 * play: Day 6, ripe crops waiting, a full basket, summer on the way.
 * harvest: Day 7, the day-end summary over a garden full of ripe crops.
 */
export function stageShot(name, state, view) {
  giveCoins(state, 160);
  if (name === 'play' || name === 'harvest') {
    // Days 1-3, as in the cover scene.
    plantAll(state, [[0, 'radish'], [1, 'radish'], [2, 'lettuce'], [3, 'carrot'], [4, 'tomato'], [6, 'sunflower'], [7, 'pumpkin']]);
    waterAll(state, [0, 1, 2, 3, 4, 6, 7]);
    endDayWithWater(state, view);
    plantAll(state, [[8, 'radish'], [9, 'lettuce']]);
    waterAll(state, [0, 1, 2, 3, 4, 6, 7, 8, 9]);
    endDayWithWater(state, view);
    // Day 3: fresh plantings at different stages.
    plantAll(state, [[10, 'carrot'], [11, 'pumpkin']]);
    waterAll(state, [1, 2, 3, 4, 6, 7, 8, 9, 10, 11]);
    harvestPlot(state, 0);
    endDayWithWater(state, view);
    // Days 4-5: keep everything wet, harvest the ripe radish and lettuce.
    waterAll(state, [1, 2, 3, 4, 6, 7, 8, 9, 10, 11]);
    harvestPlot(state, 1);
    harvestPlot(state, 8);
    endDayWithWater(state, view);
    plantAll(state, [[0, 'radish'], [1, 'tomato']]);
    waterAll(state, [0, 1, 2, 3, 4, 6, 7, 9, 10, 11]);
    endDayWithWater(state, view);
    // Day 6: a garden at every stage — ripe tomatoes and pumpkins,
    // mid-growth sunflowers, fresh radish sprouts.
    waterAll(state, [0, 1, 2, 3, 4, 6, 7, 9, 10, 11]);
    pushLog(state, 'Tomatoes are ripe! Harvest them before they wilt.');
    pushLog(state, 'Pumpkins nearly there — 6 days of patience.');
    if (name === 'play') {
      harvestPlot(state, 2);
      setMouseOverPlot(view, 4);
      finishScene(view, 'water', 'tomato', 'Watering can in hand — click a bed to water it.');
      return 'play';
    }
    // harvest: one more day, a big harvest, then the summary panel.
    harvestPlot(state, 4);
    harvestPlot(state, 6);
    harvestPlot(state, 3);
    const summary = endDayWithWater(state, view);
    view.summary = summary;
    view.screen = 'summary';
    pushLog(state, 'A big harvest day — the basket is full!');
    setMouseOverPlot(view, 6);
    finishScene(view, 'harvest', 'pumpkin', 'Harvested 3 crops — see the day summary!');
    return 'summary';
  }

  // cover: Day 3.
  plantAll(state, [[0, 'radish'], [1, 'radish'], [2, 'lettuce'], [3, 'carrot'], [4, 'tomato'], [6, 'sunflower'], [7, 'pumpkin']]);
  waterAll(state, [0, 1, 2, 3, 4, 6, 7]);
  endDayWithWater(state, view);
  plantAll(state, [[8, 'radish'], [9, 'lettuce']]);
  waterAll(state, [0, 1, 2, 3, 4, 6, 7, 8, 9]);
  endDayWithWater(state, view);
  plantAll(state, [[10, 'carrot'], [11, 'pumpkin']]);
  waterAll(state, [1, 2, 3, 4, 6, 7, 8, 9, 10, 11]);
  harvestPlot(state, 0);
  pushLog(state, 'Radishes are ripe — harvest them with the basket!');
  pushLog(state, 'Keep the soil wet or growth stalls overnight.');
  setMouseOverPlot(view, 5);
  finishScene(view, 'water', 'tomato', 'Watering can in hand — click a bed to water it.');
  return 'play';
}
