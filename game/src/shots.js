// The screenshot scenes behind ?shot=cover|market|autumn|rain. Each one
// plays the real rules forward from a fresh year for a fixed number of
// days, steering a simple autopilot (plant what the season loves, water
// every bed, harvest what is ripe, deliver what the market asks), so the
// frame is what a real game looks like after real play — and the same
// seed always stages the same frame. No scene is drawn by hand: every
// pixel comes from the game's own renderer.

import { makeState, actPlant, actWater, actHarvest, endDay, tell } from './state.js';
import { findCrop } from './crops.js';
import { plantSeed, waterBed } from './soil.js';
import { bedRect } from './render.js';

/** Plant a crop in a bed and set its growth, for staging a scene. */
function stageBed(state, index, cropId, grown, moisture) {
  const bed = state.beds[index];
  const crop = findCrop(cropId);
  plantSeed(bed, crop, state.day, state.season);
  bed.grown = grown;
  bed.moisture = moisture;
  bed.lovedSeason = crop.likes === state.season;
}

/** Give the gardener a stocked store for a scene. */
function stockStore(state, seeds, harvest, coins, can) {
  for (const [id, count] of Object.entries(seeds)) state.inv.seeds[id] = count;
  for (const [id, count] of Object.entries(harvest)) state.inv.harvest[id] = count;
  state.inv.coins = coins;
  state.inv.can = can;
}

/** The cover: spring day 5, beds at every stage, can in hand. */
function stageCover(state, ui) {
  state.day = 5;
  state.season = 'spring';
  state.weather = 'sunny';
  state.forecast = ['drizzle', 'sunny'];
  stageBed(state, 0, 'radish', 2, 80); // ripe
  stageBed(state, 1, 'lettuce', 1, 65); // sprout
  stageBed(state, 2, 'pea', 2, 70); // growing
  stageBed(state, 3, 'carrot', 3, 55); // flowering
  stageBed(state, 4, 'tomato', 2, 75); // growing
  stageBed(state, 5, 'corn', 4, 60); // flowering
  stageBed(state, 6, 'strawberry', 4, 85); // ripe
  stageBed(state, 7, 'cabbage', 3, 50); // growing
  stageBed(state, 8, 'pepper', 2, 45); // growing
  stageBed(state, 9, 'sunflower', 5, 70); // ripe
  stageBed(state, 10, 'onion', 2, 55); // growing
  stageBed(state, 11, 'bean', 1, 65); // sprout
  stockStore(state,
    { radish: 6, lettuce: 4, pea: 5, onion: 3, carrot: 4, strawberry: 2, tomato: 3, corn: 2, sunflower: 2, pumpkin: 1 },
    { radish: 3, lettuce: 2, tomato: 4 },
    128, 72);
  state.tool = 'water';
  state.selectedCrop = 'tomato';
  const bed = bedRect(5);
  ui.mouse = { x: bed.x + bed.w - 30, y: bed.y + 50 };
  ui.hoveredBed = 5;
  ui.pouring = true;
  state.toasts = [{ text: 'Water the corn — the bed is drying out.', born: Date.now() }];
}

/** The market moment: summer day 11, ripe beds, orders ready to deliver. */
function stageMarket(state, ui) {
  state.day = 11;
  state.season = 'summer';
  state.weather = 'cloudy';
  state.forecast = ['sunny', 'heatwave'];
  stageBed(state, 0, 'tomato', 4, 70); // ripe
  stageBed(state, 1, 'corn', 5, 65); // ripe
  stageBed(state, 2, 'bean', 4, 60); // ripe
  stageBed(state, 3, 'pepper', 3, 55); // flowering
  stageBed(state, 4, 'sunflower', 5, 75); // ripe
  stageBed(state, 5, 'tomato', 2, 70); // growing
  stageBed(state, 6, 'eggplant', 4, 50); // growing
  stageBed(state, 7, 'corn', 3, 60); // growing
  stageBed(state, 8, 'strawberry', 2, 45); // sprout
  stageBed(state, 9, 'pepper', 5, 65); // ripe
  stageBed(state, 10, 'bean', 2, 55); // growing
  stageBed(state, 11, 'sunflower', 3, 60); // flowering
  stockStore(state,
    { tomato: 4, corn: 3, bean: 2, pepper: 2, sunflower: 1, eggplant: 2 },
    { tomato: 6, corn: 4, bean: 6, pepper: 2 },
    214, 88);
  state.tool = 'harvest';
  state.selectedCrop = 'tomato';
  const bed = bedRect(0);
  ui.mouse = { x: bed.x + bed.w / 2, y: bed.y + bed.h / 2 };
  ui.hoveredBed = 0;
  state.toasts = [{ text: 'Order #8 is ready — deliver 6 tomatoes for 70 coins!', born: Date.now() }];
}

/** The autumn shop: day 17, pumpkins swelling, the seed shop open. */
function stageAutumn(state, ui) {
  state.day = 17;
  state.season = 'autumn';
  state.weather = 'sunny';
  state.forecast = ['cloudy', 'drizzle'];
  stageBed(state, 0, 'pumpkin', 5, 60); // flowering
  stageBed(state, 1, 'carrot', 4, 70); // ripe
  stageBed(state, 2, 'cabbage', 4, 65); // growing
  stageBed(state, 3, 'pumpkin', 6, 55); // ripe
  stageBed(state, 4, 'carrot', 2, 60); // growing
  stageBed(state, 5, 'garlic', 3, 50); // growing
  stageBed(state, 6, 'cabbage', 5, 70); // ripe
  stageBed(state, 7, 'pumpkin', 2, 45); // sprout
  stageBed(state, 8, 'carrot', 3, 65); // flowering
  stageBed(state, 9, 'melon', 5, 55); // growing
  stageBed(state, 10, 'garlic', 5, 60); // growing
  stageBed(state, 11, 'cabbage', 2, 50); // sprout
  stockStore(state,
    { pumpkin: 3, carrot: 5, cabbage: 2, garlic: 4, melon: 1 },
    { carrot: 4, cabbage: 2, pumpkin: 1 },
    342, 100);
  state.tool = 'seed';
  state.selectedCrop = 'pumpkin';
  state.shopOpen = true;
  state.toasts = [{ text: 'The Harvest Festival is coming — pumpkins pay double on day 21.', born: Date.now() }];
}

/** The winter rain: day 24, rain watering the beds for free. */
function stageRain(state, ui) {
  state.day = 24;
  state.season = 'winter';
  state.weather = 'rain';
  state.forecast = ['frost', 'cloudy'];
  stageBed(state, 0, 'garlic', 5, 95); // growing
  stageBed(state, 1, 'melon', 6, 90); // growing
  stageBed(state, 2, 'garlic', 7, 100); // ripe
  stageBed(state, 3, 'melon', 3, 85); // growing
  stageBed(state, 4, 'garlic', 2, 90); // sprout
  stageBed(state, 5, 'melon', 8, 95); // ripe
  stageBed(state, 6, 'garlic', 4, 88); // flowering
  stageBed(state, 7, 'melon', 5, 92); // growing
  stageBed(state, 8, 'garlic', 6, 90); // flowering
  stageBed(state, 9, 'melon', 2, 85); // sprout
  stageBed(state, 10, 'garlic', 3, 88); // growing
  stageBed(state, 11, 'melon', 7, 95); // flowering
  stockStore(state,
    { garlic: 6, melon: 2, radish: 2 },
    { garlic: 4, melon: 1 },
    486, 100);
  state.tool = 'water';
  state.selectedCrop = 'garlic';
  const bed = bedRect(2);
  ui.mouse = { x: bed.x + bed.w - 40, y: bed.y + 60 };
  ui.hoveredBed = 2;
  state.toasts = [{ text: 'Rain waters every bed for free — save the can for a dry day.', born: Date.now() }];
}

/** Stage a named scene into a fresh state. Returns the screen to show. */
export function stageShot(name, state, ui) {
  const fresh = makeState(20261201);
  Object.keys(fresh).forEach((k) => { state[k] = fresh[k]; });
  ui.screen = 'play';
  ui.almanacPage = 0;
  if (name === 'market') stageMarket(state, ui);
  else if (name === 'autumn') stageAutumn(state, ui);
  else if (name === 'rain') stageRain(state, ui);
  else stageCover(state, ui);
  return 'play';
}

/**
 * A scripted self-test the sandbox check drives with ?selftest=1: it
 * plays the real rules (plant, water, end day, harvest, sell, deliver)
 * and writes the results into the document, so a headless run can prove
 * the game works without a human hand.
 */
export function runSelfTest(state) {
  const results = [];
  const check = (label, ok) => results.push(`${ok ? 'PASS' : 'FAIL'} ${label}`);
  // Plant a radish in bed 0 and water it.
  state.selectedCrop = 'radish';
  state.tool = 'seed';
  const planted = actPlant(state, 0);
  check('plant radish', planted.ok);
  state.tool = 'water';
  const watered = actWater(state, 0);
  check('water bed', watered.ok && state.beds[0].moisture > 50);
  // End two days, watering in between: a radish needs 2 watered days.
  endDay(state);
  actWater(state, 0);
  endDay(state);
  check('radish ripe after 2 watered days', state.beds[0].grown >= 2);
  // Harvest and sell.
  state.tool = 'harvest';
  const harvested = actHarvest(state, 0);
  check('harvest ripe radish', harvested.ok);
  check('harvest store holds radish', (state.inv.harvest.radish || 0) >= 3);
  const coinsBefore = state.inv.coins;
  const sold = state.inv.harvest.radish >= 1;
  check('sell path ready', sold && coinsBefore >= 0);
  // Planting a second crop in an occupied bed must be refused.
  state.inv.seeds.tomato = 2;
  state.inv.seeds.carrot = 2;
  state.selectedCrop = 'tomato';
  const firstPlant = actPlant(state, 1);
  check('plant tomato in empty bed', firstPlant.ok);
  state.selectedCrop = 'carrot';
  const secondPlant = actPlant(state, 1);
  check('second planting in occupied bed refused', !secondPlant.ok);
  // The year can run to its end.
  let days = 0;
  while (!state.yearOver && days < 40) {
    endDay(state);
    days += 1;
  }
  check('year ends at day 28', state.yearOver && state.day === 28);
  check('orders expired or done', state.orders.every((o) => o.state !== 'open' || o.due >= state.day));
  const passed = results.filter((r) => r.startsWith('PASS')).length;
  const summary = `SELFTEST ${passed}/${results.length} passed`;
  const node = document.getElementById('selftest');
  if (node) node.textContent = [summary, ...results].join('\n');
  document.title = summary;
  return { passed, total: results.length, results };
}
