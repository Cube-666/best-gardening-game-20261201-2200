// The season calendar: four seasons of seven days each. Every season has a
// bonus crop that sells for more, and a goal the player is working toward.
// The calendar panel shows the whole week, so the player can plan plantings
// around what the season rewards before it ends.
export const SEASONS = [
  { name: 'Spring', days: 7, bonus: 'radish', goal: 120, sky: '#aee3f5', grass: '#8fce62', accent: '#e2495a' },
  { name: 'Summer', days: 7, bonus: 'tomato', goal: 200, sky: '#ffe9a8', grass: '#79c94f', accent: '#f08a1d' },
  { name: 'Autumn', days: 7, bonus: 'pumpkin', goal: 260, sky: '#ffd9a0', grass: '#c9a24b', accent: '#b5651d' },
  { name: 'Winter', days: 7, bonus: 'lettuce', goal: 150, sky: '#dfe9f5', grass: '#9db98a', accent: '#5b8dd9' },
];

export const WEATHERS = {
  sunny: { label: 'Sunny', rain: false },
  cloudy: { label: 'Cloudy', rain: false },
  rainy: { label: 'Rainy', rain: true },
};

/** Season object for an absolute day number (day 1 is Spring day 1). */
export function seasonForDay(day) {
  const cycle = SEASONS.reduce((sum, s) => sum + s.days, 0);
  let d = ((day - 1) % cycle) + 1;
  for (let i = 0; i < SEASONS.length; i += 1) {
    if (d <= SEASONS[i].days) return { season: SEASONS[i], index: i, dayInSeason: d };
    d -= SEASONS[i].days;
  }
  return { season: SEASONS[0], index: 0, dayInSeason: 1 };
}

/** The next `count` days of weather from a seeded random source. */
export function rollForecast(rng, count) {
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const r = rng();
    out.push(r < 0.62 ? 'sunny' : r < 0.84 ? 'cloudy' : 'rainy');
  }
  return out;
}
