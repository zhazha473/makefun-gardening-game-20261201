// The twelve terraced beds and the soil that remembers. Moisture is the
// game's memory: it carries between days, rain tops it up for free, a
// heatwave drains it, and a crop only grows on a day its bed was wet
// enough. A bed is soil first and a plant second.

import { clampNumber } from './rng.js';
import { stageForProgress } from './crops.js';

export const BED_COUNT = 12;
export const BED_ROWS = 3;
export const BEDS_PER_ROW = 4;

// Moisture bands, for the soil's colour and the watering hint.
export const MOISTURE = {
  dry: { min: 0, max: 24, name: 'Dry', colour: '#b98a5a' },
  damp: { min: 25, max: 59, name: 'Damp', colour: '#8a6a3a' },
  wet: { min: 60, max: 100, name: 'Wet', colour: '#5a3d22' },
};

/** The moisture band a value falls in. */
export function moistureBand(value) {
  if (value >= 60) return MOISTURE.wet;
  if (value >= 25) return MOISTURE.damp;
  return MOISTURE.dry;
}

/** A fresh bed: empty soil, half damp from yesterday's rain. */
export function makeBed(index) {
  return {
    index,
    crop: null, // crop id, or null when the bed is empty
    grown: 0, // watered days of growth so far
    moisture: 50,
    compost: 0, // compost boosts: +1 growth day each when watered
    withered: false,
    plantedDay: 0,
    lovedSeason: false, // was it planted in its favourite season?
  };
}

/** A fresh set of twelve beds. */
export function makeBeds() {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i += 1) beds.push(makeBed(i));
  return beds;
}

/** Can this crop be planted in this bed today? */
export function canPlant(bed, crop, season) {
  if (bed.crop !== null) return { ok: false, why: 'This bed is already planted.' };
  if (crop.hates === season) return { ok: false, why: `${crop.name} refuses ${season}. It would wither.` };
  return { ok: true, why: '' };
}

/** Plant a seed. Returns true when it took. */
export function plantSeed(bed, crop, day, season) {
  const check = canPlant(bed, crop, season);
  if (!check.ok) return check;
  bed.crop = crop.id;
  bed.grown = 0;
  bed.withered = false;
  bed.plantedDay = day;
  bed.lovedSeason = crop.likes === season;
  return { ok: true, why: '' };
}

/** Water a bed: raises moisture, capped at 100. Returns the amount added. */
export function waterBed(bed, amount) {
  const before = bed.moisture;
  bed.moisture = clampNumber(bed.moisture + amount, 0, 100);
  return bed.moisture - before;
}

/** Spread compost on a bed: the next watered days each count double. */
export function addCompost(bed) {
  if (bed.crop === null) return { ok: false, why: 'Compost needs a planted bed.' };
  if (bed.compost >= 2) return { ok: false, why: 'This bed is already rich with compost.' };
  bed.compost += 1;
  return { ok: true, why: '' };
}

/** The growth stage of the plant in a bed, 0..4, or -1 when empty. */
export function bedStage(bed, crop) {
  if (!bed.crop || !crop) return -1;
  if (bed.withered) return 4;
  return stageForProgress(bed.grown, crop.days);
}

/** Is the plant in this bed ripe for harvest? */
export function bedIsRipe(bed, crop) {
  if (!bed.crop || !crop || bed.withered) return false;
  return bed.grown >= crop.days;
}

/**
 * Overnight step for one bed. Weather dries or waters it; a planted crop
 * grows when the bed is damp enough and the season allows it, and withers
 * when a dry heatwave day catches it thirsty. Returns a short event note
 * ('' when nothing worth telling happened).
 */
export function overnightBed(bed, crop, weather, season, beesNear) {
  const notes = [];
  // Weather moves the moisture first.
  bed.moisture = clampNumber(bed.moisture + weather.rain - weather.dry, 0, 100);
  if (!bed.crop || !crop) return notes;
  if (bed.withered) return notes;
  // A hated season stops growth dead, and a dry hated-season day withers.
  if (crop.hates === season) {
    if (bed.moisture < 25) {
      bed.withered = true;
      notes.push(`${crop.name} withered in the ${season}.`);
    }
    return notes;
  }
  // Growth needs damp soil. A heatwave day on dry soil withers instead.
  if (bed.moisture >= 25) {
    let gain = crop.likes === season ? 2 : 1;
    if (beesNear) gain += 1;
    if (bed.compost > 0) {
      gain += 1;
      bed.compost -= 1;
    }
    bed.grown += gain;
  } else if (weather.dry >= 45) {
    bed.withered = true;
    notes.push(`${crop.name} withered in the heat.`);
  }
  return notes;
}

/** Clear a bed after harvest or clearing a withered plant. */
export function clearBed(bed) {
  bed.crop = null;
  bed.grown = 0;
  bed.withered = false;
  bed.compost = 0;
  bed.plantedDay = 0;
  bed.lovedSeason = false;
}
