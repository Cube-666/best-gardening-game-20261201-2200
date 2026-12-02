// Crops of Sunnybrook Garden: each crop pays off on its own schedule, so the
// player must choose between quick cash now and a bigger harvest later.
// A crop's `stages` is how many growth steps it takes to mature; `waterNeed`
// is the moisture a plot must hold for the crop to grow that day.
export const CROPS = [
  {
    id: 'radish',
    name: 'Radish',
    seedPrice: 3,
    sellPrice: 8,
    daysToGrow: 2,
    stages: 3,
    waterNeed: 20,
    season: 'Spring',
    blurb: 'Quick and cheerful',
    leaf: '#3f9e4d',
    fruit: '#e2495a',
    soil: '#7a4a2b',
  },
  {
    id: 'lettuce',
    name: 'Lettuce',
    seedPrice: 5,
    sellPrice: 14,
    daysToGrow: 3,
    stages: 3,
    waterNeed: 30,
    season: 'Spring',
    blurb: 'Crisp spring leaves',
    leaf: '#7cc24a',
    fruit: '#a8d94e',
    soil: '#7a4a2b',
  },
  {
    id: 'carrot',
    name: 'Carrot',
    seedPrice: 6,
    sellPrice: 16,
    daysToGrow: 3,
    stages: 3,
    waterNeed: 30,
    season: 'Autumn',
    blurb: 'Sweet autumn roots',
    leaf: '#2f8f3a',
    fruit: '#f08a1d',
    soil: '#7a4a2b',
  },
  {
    id: 'tomato',
    name: 'Tomato',
    seedPrice: 10,
    sellPrice: 28,
    daysToGrow: 4,
    stages: 4,
    waterNeed: 50,
    season: 'Summer',
    blurb: 'Sun-loving and thirsty',
    leaf: '#2e7d32',
    fruit: '#d9382b',
    soil: '#7a4a2b',
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    seedPrice: 12,
    sellPrice: 34,
    daysToGrow: 5,
    stages: 4,
    waterNeed: 40,
    season: 'Summer',
    blurb: 'Tall summer gold',
    leaf: '#3d8b40',
    fruit: '#f7c948',
    soil: '#7a4a2b',
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    seedPrice: 18,
    sellPrice: 55,
    daysToGrow: 6,
    stages: 4,
    waterNeed: 40,
    season: 'Autumn',
    blurb: 'Slow, heavy, worth it',
    leaf: '#2f7d33',
    fruit: '#ef7d1a',
    soil: '#7a4a2b',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

/** Growth stage (0..stages-1, or stages when mature) from days of growth. */
export function stageOf(crop, ageDays) {
  if (ageDays >= crop.daysToGrow) return crop.stages;
  return Math.floor((ageDays / crop.daysToGrow) * crop.stages);
}

/** Coins a harvest pays in the given season: +50% in the crop's own season. */
export function sellValue(crop, seasonName) {
  const base = crop.sellPrice;
  return crop.season === seasonName ? Math.round(base * 1.5) : base;
}
