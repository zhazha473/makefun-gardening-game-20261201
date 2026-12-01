// The village market: twenty-four orders with deadlines, the game's
// long goal. An order asks for a crop and a count by a certain day and
// pays coins when the harvest is delivered. Orders are the reason to
// plant ahead instead of selling everything the day it ripens, and the
// reason a slow crop can still be the right crop.

import { CROPS, findCrop } from './crops.js';
import { pickOne, rollInt, shuffleCopy } from './rng.js';

export const ORDER_COUNT = 24;

// The full order book, written out in the open so the player can plan the
// whole year: each order names its crop, count, reward and deadline day.
// Rewards grow with the deadline, so late orders are the big ones.
const ORDER_BOOK = [
  { crop: 'radish', count: 6, reward: 30, due: 4 },
  { crop: 'lettuce', count: 4, reward: 28, due: 5 },
  { crop: 'onion', count: 6, reward: 32, due: 6 },
  { crop: 'pea', count: 6, reward: 36, due: 6 },
  { crop: 'strawberry', count: 4, reward: 55, due: 7 },
  { crop: 'carrot', count: 4, reward: 40, due: 8 },
  { crop: 'radish', count: 9, reward: 45, due: 9 },
  { crop: 'tomato', count: 6, reward: 70, due: 11 },
  { crop: 'bean', count: 6, reward: 55, due: 12 },
  { crop: 'corn', count: 4, reward: 55, due: 13 },
  { crop: 'sunflower', count: 4, reward: 50, due: 13 },
  { crop: 'pepper', count: 4, reward: 62, due: 14 },
  { crop: 'strawberry', count: 6, reward: 80, due: 14 },
  { crop: 'cabbage', count: 4, reward: 55, due: 16 },
  { crop: 'carrot', count: 6, reward: 60, due: 17 },
  { crop: 'eggplant', count: 4, reward: 72, due: 18 },
  { crop: 'tomato', count: 9, reward: 105, due: 19 },
  { crop: 'pumpkin', count: 2, reward: 60, due: 21 },
  { crop: 'corn', count: 6, reward: 82, due: 21 },
  { crop: 'garlic', count: 4, reward: 70, due: 23 },
  { crop: 'pumpkin', count: 3, reward: 88, due: 24 },
  { crop: 'melon', count: 2, reward: 95, due: 26 },
  { crop: 'garlic', count: 6, reward: 100, due: 27 },
  { crop: 'melon', count: 3, reward: 140, due: 28 },
];

/** The whole order book, with ids and a state each. */
export function makeOrders() {
  return ORDER_BOOK.map((entry, i) => ({
    id: i + 1,
    crop: entry.crop,
    count: entry.count,
    reward: entry.reward,
    due: entry.due,
    state: 'open', // open | done | missed
    delivered: 0,
  }));
}

/** Orders that are still open and not yet past their deadline. */
export function activeOrders(orders, day) {
  return orders.filter((o) => o.state === 'open' && o.due >= day);
}

/** The next few orders, soonest deadline first, for the market panel. */
export function upcomingOrders(orders, day, limit) {
  return activeOrders(orders, day)
    .slice()
    .sort((a, b) => a.due - b.due)
    .slice(0, limit);
}

/** Coins earned from all completed orders so far. */
export function ordersEarned(orders) {
  return orders.filter((o) => o.state === 'done').reduce((sum, o) => sum + o.reward, 0);
}

/**
 * Deliver part of an order from the harvest store. Returns how many were
 * delivered and whether the order is now complete.
 */
export function deliverOrder(order, harvest, amount) {
  const have = harvest[order.crop] || 0;
  const want = order.count - order.delivered;
  const give = Math.max(0, Math.min(have, want, amount));
  if (give <= 0) return { given: 0, complete: false };
  order.delivered += give;
  harvest[order.crop] = have - give;
  if (order.delivered >= order.count) order.state = 'done';
  return { given: give, complete: order.state === 'done' };
}

/** Mark orders whose deadline passed while still open as missed. */
export function expireOrders(orders, day) {
  const missed = [];
  for (const order of orders) {
    if (order.state === 'open' && order.due < day) {
      order.state = 'missed';
      missed.push(order);
    }
  }
  return missed;
}

/** A one-line summary of an order, for the panel and the toasts. */
export function orderLine(order) {
  const crop = findCrop(order.crop);
  const name = crop ? crop.name : order.crop;
  return `#${order.id} ${name} ×${order.count} — ${order.reward}c by Day ${order.due}`;
}

/** The market stall's daily gossip: a random crop the village wants today. */
export function marketGossip(rng) {
  const crop = pickOne(rng, CROPS);
  const bonus = rollInt(rng, 2, 5);
  return { crop: crop.id, bonus, text: `The stall wants ${crop.name} today — ${bonus} extra coins a basket!` };
}

/** Shuffle the order book's display order once, for a fresh year. */
export function shuffledBook(rng) {
  return shuffleCopy(rng, ORDER_BOOK);
}
