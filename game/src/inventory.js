// The gardener's pockets: seed packets and harvested baskets, plus the
// coins that tie them together. Seeds are bought in the shop, harvests
// are sold at the stall or delivered to market orders, and heirloom seeds
// are saved, never bought — the reward for a crop grown in its favourite
// season, watered every day.

import { CROPS, HEIRLOOMS, findCrop, isHeirloom } from './crops.js';

export const START_COINS = 60;
export const CAN_CAPACITY = 100;
export const WATER_PER_BED = 20;
export const WELL_REFILL = 100;
export const COMPOST_COST = 3; // harvested crops turned into one compost

/** A fresh inventory: a starter handful of seeds, empty baskets, 60 coins. */
export function makeInventory() {
  const seeds = {};
  for (const crop of CROPS) seeds[crop.id] = 0;
  for (const heir of HEIRLOOMS) seeds[heir.id] = 0;
  seeds.radish = 4;
  seeds.lettuce = 3;
  seeds.pea = 3;
  seeds.onion = 3;
  seeds.carrot = 2;
  return {
    coins: START_COINS,
    seeds,
    harvest: {},
    can: CAN_CAPACITY,
    compost: 1,
    heirloomsFound: 0,
  };
}

/** How many seeds of a crop the gardener holds. */
export function seedCount(inv, cropId) {
  return inv.seeds[cropId] || 0;
}

/** How many harvested baskets of a crop the gardener holds. */
export function harvestCount(inv, cropId) {
  return inv.harvest[cropId] || 0;
}

/** Buy seeds in the shop. Returns true when the coins covered it. */
export function buySeeds(inv, cropId, count) {
  const crop = findCrop(cropId);
  if (!crop || isHeirloom(cropId)) return { ok: false, why: 'Heirloom seeds are never sold.' };
  const cost = crop.seedPrice * count;
  if (inv.coins < cost) return { ok: false, why: `Need ${cost} coins for ${count} ${crop.name} seeds.` };
  inv.coins -= cost;
  inv.seeds[cropId] = (inv.seeds[cropId] || 0) + count;
  return { ok: true, why: '' };
}

/** Spend one seed packet to plant. */
export function spendSeed(inv, cropId) {
  if ((inv.seeds[cropId] || 0) <= 0) return false;
  inv.seeds[cropId] -= 1;
  return true;
}

/** Add harvested baskets to the store. */
export function addHarvest(inv, cropId, baskets) {
  inv.harvest[cropId] = (inv.harvest[cropId] || 0) + baskets;
}

/** Sell baskets at the stall. Returns the coins earned, 0 when none held. */
export function sellHarvest(inv, cropId, baskets, priceEach) {
  const have = inv.harvest[cropId] || 0;
  const sold = Math.min(have, baskets);
  if (sold <= 0) return 0;
  inv.harvest[cropId] = have - sold;
  const earned = sold * priceEach;
  inv.coins += earned;
  return earned;
}

/** Total baskets held across every crop. */
export function totalHarvest(inv) {
  return Object.values(inv.harvest).reduce((sum, n) => sum + n, 0);
}

/** Total seed packets held across every crop. */
export function totalSeeds(inv) {
  return Object.values(inv.seeds).reduce((sum, n) => sum + n, 0);
}

/** Turn harvested baskets into compost (3 baskets make 1 compost). */
export function makeCompost(inv, cropId) {
  const have = inv.harvest[cropId] || 0;
  if (have < COMPOST_COST) return { ok: false, why: `Need ${COMPOST_COST} baskets of one crop for compost.` };
  inv.harvest[cropId] = have - COMPOST_COST;
  inv.compost += 1;
  return { ok: true, why: '' };
}

/** Refill the watering can at the well. */
export function refillCan(inv) {
  const added = WELL_REFILL - inv.can;
  inv.can = WELL_REFILL;
  return added;
}

/** Pour water from the can. Returns how much was actually poured. */
export function pourWater(inv, amount) {
  const poured = Math.min(inv.can, amount);
  inv.can -= poured;
  return poured;
}

/** The shop's full price list, in crop order, for the shop panel. */
export function shopList() {
  return CROPS.map((crop) => ({
    id: crop.id,
    name: crop.name,
    price: crop.seedPrice,
    days: crop.days,
    likes: crop.likes,
    sell: crop.sellPrice,
  }));
}
