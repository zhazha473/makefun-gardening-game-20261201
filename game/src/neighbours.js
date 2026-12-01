// The neighbours of Terrace Hill: the people who walk past the garden,
// the tips they leave on the fence, and the small events that visit the
// terraces. A neighbour's line is flavour and advice at once, and the
// events are the year's surprises — good and bad — that no plan survives
// untouched.

import { pickOne } from './rng.js';

export const NEIGHBOURS = [
  { name: 'Mbak Sari', role: 'the baker', colour: '#c25a7a' },
  { name: 'Pak Tono', role: 'the beekeeper', colour: '#c28a2e' },
  { name: 'Lia', role: 'the schoolgirl', colour: '#4a8ac2' },
  { name: 'Grandma Wulan', role: 'the elder', colour: '#7a5aa8' },
  { name: 'Dimas', role: 'the market boy', colour: '#3f9e6a' },
];

const TIPS = [
  'Water in the morning, before the sun drinks it first.',
  'A bed that is wet today grows tomorrow. A dry bed only waits.',
  'Rain is a free watering can. Let it do the work and save your well.',
  'Sunflowers call the bees, and the bees hurry every bed nearby.',
  'Compost is yesterday’s harvest feeding tomorrow’s dinner.',
  'Plant what the season loves. The calendar is never wrong.',
  'A pumpkin in autumn is worth three radishes in a hurry.',
  'Heirloom seeds hide in a harvest grown in its favourite season.',
  'The market pays for patience. A late order pays more than a quick sale.',
  'Winter is not empty. Garlic sleeps under the frost and wakes up rich.',
  'One withered plant teaches more than ten perfect ones.',
  'Bees do not hurry, but they never miss a flower.',
  'Sell half, keep half. The market order always comes when you sold it all.',
  'A heatwave day asks for water twice. Listen to it.',
  'The scarecrow is not for the crows. It is for remembering where you planted.',
];

/** A neighbour's tip for a day, drawn from the generator. */
export function neighbourTip(rng) {
  const person = pickOne(rng, NEIGHBOURS);
  return { person, text: pickOne(rng, TIPS) };
}

// A year event: a named happening with a small mechanical effect.
// effect: { coins, can, moisture, growth, seeds } — added where named.
export const YEAR_EVENTS = [
  { id: 'bees-swarm', name: 'Bee Swarm', good: true, text: 'A swarm settles by the sunflower beds! Bees hurry every bed today.', effect: { growth: 1 } },
  { id: 'village-feast', name: 'Village Feast', good: true, text: 'The village feasts and buys your baskets at a kind price. +25 coins.', effect: { coins: 25 } },
  { id: 'rain-barrel', name: 'Rain Barrel Gift', good: true, text: 'Pak Tono leaves a full rain barrel by the well. Your can is full.', effect: { can: 100 } },
  { id: 'seed-gift', name: 'Seed Gift', good: true, text: 'Grandma Wulan presses three heirloom-worthy seeds into your hand.', effect: { seeds: 3 } },
  { id: 'crows', name: 'Crows!', good: false, text: 'Crows peck at the ripest beds. Two baskets are gone before you wake.', effect: { harvest: -2 } },
  { id: 'wind-storm', name: 'Wind Storm', good: false, text: 'A night storm dries the terraces out. Every bed loses moisture.', effect: { moisture: -30 } },
  { id: 'market-rush', name: 'Market Rush', good: true, text: 'Travellers flood the market. Every basket sells for +2 coins today.', effect: { price: 2 } },
  { id: 'frost-night', name: 'Frost Night', good: false, text: 'An unseasonal frost nips the tender leaves. The cold-hardy ones shrug.', effect: { frost: 1 } },
];

/** Roll a year event for a day: about one day in five brings one. */
export function rollYearEvent(rng) {
  if (rng() > 0.22) return null;
  return pickOne(rng, YEAR_EVENTS);
}

/** The scarecrow's sayings, shown when the player clicks it. */
export const SCARECROW_LINES = [
  'The scarecrow says nothing. It has seen every season and kept the secret.',
  'A crow lands, looks at the scarecrow, and thinks better of it.',
  'The scarecrow’s hat flaps in the wind. Somewhere, a seed sprouts.',
];
