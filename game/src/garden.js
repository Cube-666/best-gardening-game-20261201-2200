// The garden itself: plots, soil moisture, seeds, harvests and the day cycle.
// Moisture is the heart of the game: water carries between days, dry soil
// stalls growth, and rain waters every bed at once.
import { CROPS, cropById, sellValue, stageOf } from './crops.js';
import { SEASONS, seasonForDay, rollForecast } from './seasons.js';

export const PLOT_ROWS = 3;
export const PLOT_COLS = 4;
export const PLOT_COUNT = PLOT_ROWS * PLOT_COLS;
export const MOISTURE_DRAIN = 35;
export const WILT_AFTER_DAYS = 2;

/** Small deterministic random source (mulberry32) so staged screenshots repeat. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function emptyPlot() {
  return { crop: null, age: 0, moisture: 0, daysMature: 0, wilted: false };
}

export function newGarden(seed = 20261201) {
  const rng = makeRng(seed);
  const forecast = rollForecast(rng, 3);
  return {
    day: 1,
    coins: 40,
    seeds: { radish: 2, lettuce: 1, carrot: 0, tomato: 0, sunflower: 0, pumpkin: 0 },
    harvest: { radish: 0, lettuce: 0, carrot: 0, tomato: 0, sunflower: 0, pumpkin: 0 },
    plots: Array.from({ length: PLOT_COUNT }, emptyPlot),
    weather: forecast[0],
    forecast,
    rng,
    totalEarned: 0,
    seasonEarned: 0,
    harvestedToday: 0,
    plantedToday: 0,
    log: [],
  };
}

export function seasonNow(state) {
  return seasonForDay(state.day);
}

export function plotCrop(state, plot) {
  return plot.crop ? cropById(plot.crop) : null;
}

export function plotStage(state, plot) {
  const crop = plotCrop(state, plot);
  if (!crop) return -1;
  return stageOf(crop, plot.age);
}

export function plotMature(state, plot) {
  const crop = plotCrop(state, plot);
  return !!crop && plot.age >= crop.daysToGrow && !plot.wilted;
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return { ok: false, why: 'Unknown seed.' };
  if (state.coins < crop.seedPrice) return { ok: false, why: `Not enough coins for ${crop.name} seeds.` };
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  return { ok: true, why: `Bought 1 ${crop.name} seed.` };
}

export function plantSeed(state, plotIndex, cropId) {
  const plot = state.plots[plotIndex];
  const crop = cropById(cropId);
  if (!plot || !crop) return { ok: false, why: 'Nothing to plant there.' };
  if (plot.crop) return { ok: false, why: 'That bed is already planted.' };
  if (plot.wilted) return { ok: false, why: 'Clear the wilted plant first.' };
  if (state.seeds[cropId] <= 0) return { ok: false, why: `No ${crop.name} seeds — buy some first.` };
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.age = 0;
  plot.daysMature = 0;
  plot.wilted = false;
  state.plantedToday += 1;
  return { ok: true, why: `Planted ${crop.name}.` };
}

export function waterPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return { ok: false, why: 'No bed there.' };
  if (plot.moisture >= 100) return { ok: false, why: 'That soil is already soaked.' };
  plot.moisture = 100;
  return { ok: true, why: 'Watered the bed.' };
}

export function harvestPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.crop) return { ok: false, why: 'Nothing to harvest there.' };
  if (plot.wilted) {
    plot.crop = null;
    plot.wilted = false;
    plot.age = 0;
    plot.daysMature = 0;
    return { ok: true, why: 'Cleared the wilted plant.', cleared: true };
  }
  const crop = cropById(plot.crop);
  if (plot.age < crop.daysToGrow) {
    return { ok: false, why: `${crop.name} is not ripe yet.` };
  }
  const value = sellValue(crop, seasonNow(state).season.name);
  state.coins += value;
  state.totalEarned += value;
  state.seasonEarned += value;
  state.harvest[crop.id] += 1;
  state.harvestedToday += 1;
  plot.crop = null;
  plot.age = 0;
  plot.daysMature = 0;
  return { ok: true, why: `Harvested ${crop.name} for ${value} coins!`, value, crop };
}

export function pushLog(state, text) {
  state.log.unshift(text);
  if (state.log.length > 4) state.log.length = 4;
}

/**
 * End the day: crops grow when their soil holds enough water, moisture drains,
 * ripe crops left too long wilt, rain soaks every bed, and the calendar moves.
 * Returns a summary of what happened overnight for the day-end panel.
 */
export function endDay(state) {
  const grown = [];
  const wilted = [];
  const thirsty = [];
  for (const plot of state.plots) {
    if (!plot.crop || plot.wilted) continue;
    const crop = cropById(plot.crop);
    if (plot.age >= crop.daysToGrow) {
      plot.daysMature += 1;
      if (plot.daysMature > WILT_AFTER_DAYS) {
        plot.wilted = true;
        wilted.push(crop.name);
      }
      continue;
    }
    if (plot.moisture >= crop.waterNeed) {
      plot.age += 1;
      grown.push(crop.name);
      if (plot.age >= crop.daysToGrow) plot.daysMature = 0;
    } else {
      thirsty.push(crop.name);
    }
    plot.moisture = Math.max(0, plot.moisture - MOISTURE_DRAIN);
  }
  state.day += 1;
  const season = seasonNow(state);
  const rained = state.weather === 'rainy';
  if (rained) {
    for (const plot of state.plots) plot.moisture = 100;
  }
  state.forecast.shift();
  state.forecast.push(rollForecast(state.rng, 1)[0]);
  state.weather = state.forecast[0];
  const summary = {
    day: state.day,
    season: season.season.name,
    dayInSeason: season.dayInSeason,
    weather: state.weather,
    rained,
    grown: [...new Set(grown)],
    wilted: [...new Set(wilted)],
    thirsty: [...new Set(thirsty)],
    harvested: state.harvestedToday,
    planted: state.plantedToday,
    coins: state.coins,
    seasonEarned: state.seasonEarned,
    seasonGoal: season.season.goal,
    seasonDone: season.dayInSeason === 1,
  };
  state.harvestedToday = 0;
  state.plantedToday = 0;
  if (summary.seasonDone) state.seasonEarned = 0;
  return summary;
}

export function seasonGoalMet(state) {
  const season = seasonNow(state);
  return state.seasonEarned >= season.season.goal;
}

export function seedCount(state) {
  return CROPS.reduce((n, c) => n + state.seeds[c.id], 0);
}

export function harvestCount(state) {
  return CROPS.reduce((n, c) => n + state.harvest[c.id], 0);
}
