// The state of one year on Terrace Hill: the day, the weather, the
// twelve beds, the gardener's pockets, the market orders and the year's
// story so far. Every rule lives here or in the files it calls; the
// renderer only draws what this file says is true, and the input file
// only asks this file to act.

import { makeRng, rollInt } from './rng.js';
import { CROPS, HEIRLOOMS, findCrop, isHeirloom } from './crops.js';
import { DAYS_PER_YEAR, festivalOn, rollWeather, seasonForDay } from './seasons.js';
import { WEATHER } from './seasons.js';
import { makeBeds, overnightBed, plantSeed, waterBed, bedIsRipe, clearBed, addCompost } from './soil.js';
import { makeOrders, expireOrders, deliverOrder, activeOrders } from './market.js';
import { makeInventory, buySeeds, spendSeed, addHarvest, sellHarvest, pourWater, refillCan, makeCompost, seedCount, harvestCount } from './inventory.js';
import { neighbourTip, rollYearEvent } from './neighbours.js';

export const START_DAY = 1;

/** A brand-new year, seeded so it replays the same way every time. */
export function makeState(seed) {
  const rng = makeRng(seed || 20261201);
  const season = seasonForDay(START_DAY);
  return {
    seed: seed || 20261201,
    rng,
    day: START_DAY,
    season,
    weather: rollWeather(rng, season),
    forecast: [rollWeather(rng, season), rollWeather(rng, season)],
    beds: makeBeds(),
    inv: makeInventory(),
    orders: makeOrders(),
    toasts: [],
    log: [],
    tip: neighbourTip(rng),
    event: null,
    festival: festivalOn(START_DAY),
    selectedCrop: 'radish',
    tool: 'seed', // seed | water | harvest | compost
    shopOpen: false,
    almanacOpen: false,
    yearOver: false,
    score: 0,
    harvestedTotal: 0,
    ordersDone: 0,
    earnedTotal: 0,
    priceBonus: 0,
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0, orders: 0, heirlooms: 0 },
  };
}

/** A short message for the player, shown as a toast and kept in the log. */
export function tell(state, text) {
  state.toasts.push({ text, born: Date.now() });
  if (state.toasts.length > 4) state.toasts.shift();
  state.log.push(`Day ${state.day}: ${text}`);
  if (state.log.length > 40) state.log.shift();
}

/** Is a sunflower growing near this bed? Bees hurry its neighbours. */
export function beesNearBed(state, bedIndex) {
  const row = Math.floor(bedIndex / 4);
  const col = bedIndex % 4;
  for (let i = 0; i < state.beds.length; i += 1) {
    const bed = state.beds[i];
    if (bed.crop !== 'sunflower') continue;
    const r = Math.floor(i / 4);
    const c = i % 4;
    if (Math.abs(r - row) + Math.abs(c - col) <= 1) return true;
  }
  return false;
}

/** Plant the selected seed in a bed. */
export function actPlant(state, bedIndex) {
  const bed = state.beds[bedIndex];
  const crop = findCrop(state.selectedCrop);
  if (!crop) return { ok: false, why: 'No seed selected.' };
  if (seedCount(state.inv, crop.id) <= 0) return { ok: false, why: `No ${crop.name} seeds left — buy more in the shop.` };
  const check = plantSeed(bed, crop, state.day, state.season);
  if (!check.ok) return check;
  spendSeed(state.inv, crop.id);
  state.stats.planted += 1;
  return { ok: true, why: `${crop.name} planted. Keep its bed damp and it will grow in ${crop.days} watered days.` };
}

/** Water a bed from the can. */
export function actWater(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (state.inv.can <= 0) return { ok: false, why: 'The can is empty — refill it at the well.' };
  const poured = pourWater(state.inv, 20);
  const added = waterBed(bed, poured);
  state.stats.watered += 1;
  return { ok: true, why: `Watered +${Math.round(added)} moisture.`, amount: added };
}

/** Harvest a ripe bed into baskets. */
export function actHarvest(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed.crop) return { ok: false, why: 'Nothing grows here yet.' };
  if (bed.withered) {
    clearBed(bed);
    return { ok: true, why: 'Cleared a withered plant. The bed is ready again.' };
  }
  const crop = findCrop(bed.crop);
  if (!bedIsRipe(bed, crop)) return { ok: false, why: `${crop.name} is not ripe yet — ${Math.max(0, crop.days - bed.grown)} watered day(s) to go.` };
  addHarvest(state.inv, crop.id, crop.yield);
  state.stats.harvested += crop.yield;
  state.harvestedTotal += crop.yield;
  // A crop grown in its favourite season, watered every day, may save an heirloom seed.
  let heirloom = null;
  const heir = HEIRLOOMS.find((h) => h.parent === crop.id);
  if (heir && bed.lovedSeason && state.rng() < 0.35) {
    state.inv.seeds[heir.id] = (state.inv.seeds[heir.id] || 0) + 1;
    state.inv.heirloomsFound += 1;
    state.stats.heirlooms += 1;
    heirloom = heir;
  }
  clearBed(bed);
  return { ok: true, why: `Harvested ${crop.yield} basket(s) of ${crop.name}.`, heirloom };
}

/** Spread compost on a bed. */
export function actCompost(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (state.inv.compost <= 0) return { ok: false, why: 'No compost. Turn 3 baskets of one crop into compost in the shop.' };
  const check = addCompost(bed);
  if (!check.ok) return check;
  state.inv.compost -= 1;
  return { ok: true, why: 'Compost spread. This bed grows an extra day each time it is watered.' };
}

/** Sell baskets at the stall, with the festival and market-rush bonuses. */
export function actSell(state, cropId, baskets) {
  const crop = findCrop(cropId);
  if (!crop) return { ok: false, why: 'Unknown crop.' };
  let price = crop.sellPrice + state.priceBonus;
  if (state.festival && state.festival.crop === cropId) price *= 2;
  const earned = sellHarvest(state.inv, cropId, baskets, price);
  if (earned <= 0) return { ok: false, why: `No ${crop.name} baskets to sell.` };
  state.stats.sold += baskets;
  state.earnedTotal += earned;
  state.score += earned;
  return { ok: true, why: `Sold ${baskets} ${crop.name} for ${earned} coins.`, earned };
}

/** Deliver baskets to a market order. */
export function actDeliver(state, orderId) {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order || order.state !== 'open') return { ok: false, why: 'That order is no longer open.' };
  const result = deliverOrder(order, state.inv.harvest, order.count);
  if (result.given <= 0) return { ok: false, why: `Need ${order.count - order.delivered} more ${findCrop(order.crop).name} in the harvest store.` };
  if (result.complete) {
    state.inv.coins += order.reward;
    state.score += order.reward;
    state.earnedTotal += order.reward;
    state.ordersDone += 1;
    state.stats.orders += 1;
    return { ok: true, why: `Order #${order.id} complete! +${order.reward} coins.`, earned: order.reward };
  }
  return { ok: true, why: `Delivered ${result.given}. ${order.count - order.delivered} more to go for order #${order.id}.` };
}

/** Buy seeds from the shop. */
export function actBuy(state, cropId, count) {
  const result = buySeeds(state.inv, cropId, count);
  if (result.ok) tell(state, `Bought ${count} ${findCrop(cropId).name} seeds.`);
  return result;
}

/**
 * End the day: the weather works on every bed, crops grow or wither,
 * orders expire, a year event may visit, and tomorrow's weather and
 * festival are drawn. The day ends cleanly, and the new day is announced.
 */
export function endDay(state) {
  if (state.yearOver) return [];
  const notes = [];
  const weather = WEATHER[state.weather];
  for (let i = 0; i < state.beds.length; i += 1) {
    const bed = state.beds[i];
    const crop = bed.crop ? findCrop(bed.crop) : null;
    const grown = overnightBed(bed, crop, weather, state.season, beesNearBed(state, i));
    notes.push(...grown);
  }
  const missed = expireOrders(state.orders, state.day + 1);
  for (const order of missed) notes.push(`Order #${order.id} missed its deadline.`);
  state.day += 1;
  if (state.day > DAYS_PER_YEAR) {
    state.yearOver = true;
    state.day = DAYS_PER_YEAR;
    return notes;
  }
  const nextSeason = seasonForDay(state.day);
  const seasonChanged = nextSeason !== state.season;
  state.season = nextSeason;
  state.weather = state.forecast[0];
  state.forecast = [state.forecast[1], rollWeather(state.rng, state.season)];
  state.festival = festivalOn(state.day);
  state.priceBonus = 0;
  state.tip = neighbourTip(state.rng);
  state.event = rollYearEvent(state.rng);
  if (state.event) {
    notes.push(state.event.text);
    applyYearEvent(state, state.event);
  }
  if (seasonChanged) notes.push(`The season turns to ${state.season}. ${state.season === 'spring' ? 'New beginnings.' : state.season === 'summer' ? 'Long days ahead.' : state.season === 'autumn' ? 'Golden light.' : 'Quiet soil.'}`);
  if (state.festival) notes.push(state.festival.blurb);
  return notes;
}

/** Apply a year event's mechanical effect to the state. */
function applyYearEvent(state, event) {
  const effect = event.effect || {};
  if (effect.coins) {
    state.inv.coins += effect.coins;
    state.earnedTotal += effect.coins;
  }
  if (effect.can) state.inv.can = 100;
  if (effect.moisture) {
    for (const bed of state.beds) bed.moisture = Math.max(0, Math.min(100, bed.moisture + effect.moisture));
  }
  if (effect.price) state.priceBonus = effect.price;
  if (effect.seeds) {
    const pool = CROPS.filter((c) => c.likes === state.season);
    for (let i = 0; i < effect.seeds; i += 1) {
      const crop = pool[rollInt(state.rng, 0, pool.length - 1)];
      state.inv.seeds[crop.id] = (state.inv.seeds[crop.id] || 0) + 1;
    }
  }
  if (effect.harvest) {
    let removed = -effect.harvest;
    for (const key of Object.keys(state.inv.harvest)) {
      if (removed <= 0) break;
      const take = Math.min(state.inv.harvest[key], removed);
      state.inv.harvest[key] -= take;
      removed -= take;
    }
  }
  if (effect.growth) {
    for (const bed of state.beds) {
      if (bed.crop && !bed.withered) bed.grown += effect.growth;
    }
  }
}

/** The year's grade, from coins earned and orders completed. */
export function yearGrade(state) {
  const score = state.earnedTotal + state.ordersDone * 20 + state.harvestedTotal * 2;
  if (score >= 900) return { grade: 'S', title: 'Master Gardener', text: 'The terraces sing. The village will talk about this year for a decade.' };
  if (score >= 650) return { grade: 'A', title: 'Fine Gardener', text: 'Baskets full, orders met, soil rich. A year to be proud of.' };
  if (score >= 420) return { grade: 'B', title: 'Steady Gardener', text: 'The garden fed the village and kept its promise.' };
  if (score >= 220) return { grade: 'C', title: 'Learning Gardener', text: 'Some beds bloomed, some withered. Next year will be better.' };
  return { grade: 'D', title: 'New Gardener', text: 'The soil is patient. Plant earlier, water more, and try again.' };
}

/** How many beds hold a ripe crop right now. */
export function ripeCount(state) {
  let count = 0;
  for (const bed of state.beds) {
    const crop = bed.crop ? findCrop(bed.crop) : null;
    if (crop && bedIsRipe(bed, crop)) count += 1;
  }
  return count;
}

/** Orders still open today, for the market panel. */
export function openOrders(state) {
  return activeOrders(state.orders, state.day);
}
