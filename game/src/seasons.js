// The year of Terrace of Four Seasons: four seasons of seven days, one
// 28-day year, and the weather that carries water and trouble between
// days. The calendar strip on screen is drawn from this file, and the
// season is the game's central choice: plant what the season loves, and
// the garden pays; plant what it hates, and the bed withers.

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const DAYS_PER_SEASON = 7;
export const DAYS_PER_YEAR = 28;

export const SEASON_INFO = {
  spring: { name: 'Spring', colour: '#7cc24a', sky: '#bfe3f2', ground: '#8fce62', tip: 'Cool mornings, soft rain. Plant radish, lettuce and peas now.' },
  summer: { name: 'Summer', colour: '#f2a93a', sky: '#ffe9a8', ground: '#a8c24a', tip: 'Long hot days. Tomatoes and corn drink deep; keep the can full.' },
  autumn: { name: 'Autumn', colour: '#d97a2e', sky: '#f2d8a8', ground: '#b98a4a', tip: 'Golden light, cold nights. Carrots sweeten and pumpkins swell.' },
  winter: { name: 'Winter', colour: '#7aa8c2', sky: '#d8e6f2', ground: '#c2b89a', tip: 'Quiet soil. Only garlic and melon love the cold; the rest must wait.' },
};

// weather: what the day brings, and what it does to every bed.
export const WEATHER = {
  sunny: { name: 'Sunny', icon: '☀', dry: 25, rain: 0, blurb: 'Bright and dry. Beds lose moisture fast.' },
  cloudy: { name: 'Cloudy', icon: '☁', dry: 12, rain: 0, blurb: 'Soft grey sky. An easy day for the garden.' },
  drizzle: { name: 'Drizzle', icon: '🌦', dry: 0, rain: 18, blurb: 'A light rain waters every bed a little, free of charge.' },
  rain: { name: 'Rain', icon: '🌧', dry: 0, rain: 45, blurb: 'Steady rain. Every bed drinks its fill; the well refills too.' },
  heatwave: { name: 'Heatwave', icon: '🔥', dry: 45, rain: 0, blurb: 'A scorching day. Dry beds wither; water everything, twice if you can.' },
  frost: { name: 'Frost', icon: '❄', dry: 8, rain: 0, blurb: 'A cold snap. Tender crops shiver; garlic and melon do not mind.' },
};

// How likely each weather is in each season (weights, not percents).
const WEATHER_TABLE = {
  spring: { sunny: 3, cloudy: 3, drizzle: 3, rain: 2, heatwave: 0, frost: 1 },
  summer: { sunny: 5, cloudy: 2, drizzle: 1, rain: 1, heatwave: 3, frost: 0 },
  autumn: { sunny: 3, cloudy: 4, drizzle: 2, rain: 2, heatwave: 0, frost: 1 },
  winter: { sunny: 2, cloudy: 3, drizzle: 1, rain: 1, heatwave: 0, frost: 4 },
};

/** Season name for a day number (1..28). */
export function seasonForDay(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % 4];
}

/** Day within its season (1..7). */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Roll tomorrow's weather for a season, from the generator. */
export function rollWeather(rng, season) {
  const table = WEATHER_TABLE[season];
  let total = 0;
  for (const key of Object.keys(table)) total += table[key];
  let roll = rng() * total;
  for (const key of Object.keys(table)) {
    roll -= table[key];
    if (roll <= 0) return key;
  }
  return 'sunny';
}

/** A three-day forecast for the calendar: the next two days after today. */
export function forecastFor(rng, season, daysAhead) {
  const out = [];
  for (let i = 0; i < daysAhead; i += 1) out.push(rollWeather(rng, season));
  return out;
}

/** The year's festival days, when the market pays double for one crop. */
export const FESTIVALS = [
  { day: 7, name: 'Spring Fair', crop: 'strawberry', blurb: 'The Spring Fair: strawberries sell for double today!' },
  { day: 14, name: 'Midsummer Feast', crop: 'tomato', blurb: 'The Midsummer Feast: tomatoes sell for double today!' },
  { day: 21, name: 'Harvest Festival', crop: 'pumpkin', blurb: 'The Harvest Festival: pumpkins sell for double today!' },
  { day: 28, name: 'Winter Market', crop: 'melon', blurb: 'The Winter Market: melons sell for double today!' },
];

/** The festival happening on a day, or null. */
export function festivalOn(day) {
  return FESTIVALS.find((f) => f.day === day) || null;
}
