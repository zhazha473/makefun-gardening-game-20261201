// The sixteen crops of Terrace of Four Seasons, plus the rare heirloom
// varieties that only a patient gardener ever sees. Each crop carries its
// own schedule (how many watered days to ripen), its favourite season (it
// grows twice as fast there), the season that refuses it (it will not grow
// at all, and withers if it is already planted), and the colours the
// renderer uses to draw it at every stage. A crop's identity is its name,
// its drawing shape and its calendar behaviour together.

export const GROWTH_STAGES = ['seed', 'sprout', 'growing', 'flowering', 'ripe'];
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Flowering', 'Ripe'];

// shape: how render.js draws the plant. leaf = leafy greens, root = a top
// with a hidden root, vine = a climbing vine, bush = a round bush,
// stalk = a tall stalk, flower = a bloom on a stem.
export const CROPS = [
  { id: 'radish', name: 'Radish', days: 2, seedPrice: 3, sellPrice: 7, yield: 3, likes: 'spring', hates: 'summer', shape: 'root', leaf: '#3f9e4d', fruit: '#d94f6a', blurb: 'The quickest coin in the garden. Plant it, water it, pick it the day after tomorrow.' },
  { id: 'lettuce', name: 'Lettuce', days: 3, seedPrice: 4, sellPrice: 9, yield: 2, likes: 'spring', hates: 'summer', shape: 'leaf', leaf: '#7cc24a', fruit: '#a8d94e', blurb: 'Soft leaves that love cool mornings. Bolts and sulks in summer heat.' },
  { id: 'pea', name: 'Garden Pea', days: 3, seedPrice: 4, sellPrice: 10, yield: 3, likes: 'spring', hates: 'winter', shape: 'vine', leaf: '#4d9e3f', fruit: '#6fbf4a', blurb: 'Climbs its own little trellis. Pods fatten fast when the bees visit.' },
  { id: 'onion', name: 'Spring Onion', days: 3, seedPrice: 3, sellPrice: 8, yield: 3, likes: 'spring', hates: 'winter', shape: 'stalk', leaf: '#5fae4a', fruit: '#e8f2d8', blurb: 'Thin green spears. The first thing the village market asks for each spring.' },
  { id: 'carrot', name: 'Carrot', days: 4, seedPrice: 5, sellPrice: 12, yield: 2, likes: 'autumn', hates: 'summer', shape: 'root', leaf: '#4d9e3f', fruit: '#e8823a', blurb: 'Sweetens after a cold night. Autumn soil makes it taste like honey.' },
  { id: 'strawberry', name: 'Strawberry', days: 4, seedPrice: 8, sellPrice: 18, yield: 2, likes: 'spring', hates: 'winter', shape: 'bush', leaf: '#3f8e3a', fruit: '#e83a4e', blurb: 'Red jewels on low bushes. The children of the village trade marbles for them.' },
  { id: 'bean', name: 'Runner Bean', days: 4, seedPrice: 5, sellPrice: 12, yield: 3, likes: 'summer', hates: 'winter', shape: 'vine', leaf: '#3f9e4d', fruit: '#8fd14f', blurb: 'Runs up any pole you give it. A summer crop through and through.' },
  { id: 'tomato', name: 'Tomato', days: 4, seedPrice: 7, sellPrice: 16, yield: 3, likes: 'summer', hates: 'winter', shape: 'bush', leaf: '#3f8e3a', fruit: '#e84a2e', blurb: 'Needs sun and a drink every day. The market pays best for a basket of these.' },
  { id: 'cabbage', name: 'Cabbage', days: 5, seedPrice: 6, sellPrice: 15, yield: 2, likes: 'autumn', hates: 'summer', shape: 'leaf', leaf: '#8fbf6a', fruit: '#c8e39a', blurb: 'A patient green head that fills the whole bed. Autumn is its season.' },
  { id: 'pepper', name: 'Sweet Pepper', days: 5, seedPrice: 7, sellPrice: 17, yield: 2, likes: 'summer', hates: 'autumn', shape: 'bush', leaf: '#3f8e3a', fruit: '#e8b93a', blurb: 'Glossy and sweet, never hot. Loves long summer afternoons.' },
  { id: 'sunflower', name: 'Sunflower', days: 5, seedPrice: 6, sellPrice: 14, yield: 2, likes: 'summer', hates: 'winter', shape: 'flower', leaf: '#4d9e3f', fruit: '#f2c230', blurb: 'Turns its face to the sun and calls the bees. Neighbouring beds grow faster near it.' },
  { id: 'corn', name: 'Sweet Corn', days: 5, seedPrice: 6, sellPrice: 15, yield: 2, likes: 'summer', hates: 'winter', shape: 'stalk', leaf: '#5fae4a', fruit: '#f2d54e', blurb: 'Tall as a child by midsummer. The scarecrow guards it like treasure.' },
  { id: 'eggplant', name: 'Eggplant', days: 6, seedPrice: 8, sellPrice: 20, yield: 2, likes: 'summer', hates: 'autumn', shape: 'bush', leaf: '#4d7e3a', fruit: '#7a3fae', blurb: 'Purple and glossy. Slow to start, generous at the end.' },
  { id: 'pumpkin', name: 'Pumpkin', days: 6, seedPrice: 9, sellPrice: 22, yield: 1, likes: 'autumn', hates: 'spring', shape: 'vine', leaf: '#3f8e3a', fruit: '#e8822e', blurb: 'One great orange globe per plant. The autumn festival buys every one.' },
  { id: 'garlic', name: 'Garlic', days: 7, seedPrice: 6, sellPrice: 19, yield: 2, likes: 'winter', hates: 'summer', shape: 'stalk', leaf: '#7cb24a', fruit: '#f2ead8', blurb: 'Planted in the cold, harvested in the thaw. The only crop that loves winter.' },
  { id: 'melon', name: 'Winter Melon', days: 8, seedPrice: 12, sellPrice: 30, yield: 1, likes: 'winter', hates: 'summer', shape: 'vine', leaf: '#3f8e3a', fruit: '#a8d98a', blurb: 'The slowest crop and the dearest. Eight watered days for one great melon.' },
];

// Heirloom varieties: they never appear in the shop. A harvest sometimes
// saves one heirloom seed, and only when the crop was planted in the
// season it loves. Each heirloom only grows in its own season.
export const HEIRLOOMS = [
  { id: 'moon-melon', name: 'Moon Melon', parent: 'melon', season: 'winter', days: 8, likes: 'winter', hates: 'summer', seedPrice: 0, sellPrice: 60, yield: 1, shape: 'vine', leaf: '#3f8e8a', fruit: '#d8f2e8', blurb: 'Pale as moonlight. Only a winter melon, loved all season, gives up this seed.' },
  { id: 'golden-pumpkin', name: 'Golden Pumpkin', parent: 'pumpkin', season: 'autumn', days: 6, likes: 'autumn', hates: 'spring', seedPrice: 0, sellPrice: 55, yield: 1, shape: 'vine', leaf: '#8e7a3a', fruit: '#f2c230', blurb: 'A pumpkin the colour of late sun. The festival elder pays double for one.' },
  { id: 'ruby-tomato', name: 'Ruby Tomato', parent: 'tomato', season: 'summer', days: 4, likes: 'summer', hates: 'winter', seedPrice: 0, sellPrice: 48, yield: 2, shape: 'bush', leaf: '#3f8e3a', fruit: '#c21830', blurb: 'Deep red and twice as sweet. Summer tomatoes, perfectly watered, remember how.' },
  { id: 'snow-garlic', name: 'Snow Garlic', parent: 'garlic', season: 'winter', days: 7, likes: 'winter', hates: 'summer', seedPrice: 0, sellPrice: 45, yield: 2, shape: 'stalk', leaf: '#a8c2d8', fruit: '#ffffff', blurb: 'White as the first frost. Garlic that slept under snow wakes up precious.' },
];

/** Look a crop up by id (heirlooms included). */
export function findCrop(id) {
  return CROPS.find((c) => c.id === id) || HEIRLOOMS.find((c) => c.id === id) || null;
}

/** Is this id an heirloom variety? */
export function isHeirloom(id) {
  return HEIRLOOMS.some((c) => c.id === id);
}

/** All crops that love a given season, for the almanac and the shop hints. */
export function cropsForSeason(season) {
  return CROPS.filter((c) => c.likes === season);
}

/** The stage index (0..4) of a plant that has had `grown` watered days out of `days`. */
export function stageForProgress(grown, days) {
  if (grown <= 0) return 0;
  const ratio = grown / days;
  if (ratio >= 1) return 4;
  if (ratio >= 0.75) return 3;
  if (ratio >= 0.45) return 2;
  return 1;
}

/** Coins a harvest of this crop earns before any bonus. */
export function harvestValue(crop, count) {
  return crop.sellPrice * crop.yield * count;
}
