// A tiny deterministic random-number source for Terrace of Four Seasons.
// The garden's weather, market orders and neighbour visits all draw from
// here, so a fixed seed replays the same year, and the screenshot scenes
// always show the same beds. Nothing in the game reads Math.random().

/** Make a generator that returns a float in [0, 1) from an integer seed. */
export function makeRng(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick an integer in [min, max] from the generator. */
export function rollInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Pick one entry from a list, uniformly. */
export function pickOne(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

/** Shuffle a copy of a list in place order, using the generator. */
export function shuffleCopy(rng, list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const held = copy[i];
    copy[i] = copy[j];
    copy[j] = held;
  }
  return copy;
}

/** Clamp a number into [low, high]. */
export function clampNumber(value, low, high) {
  if (value < low) return low;
  if (value > high) return high;
  return value;
}

/** A smooth ease for growth animations: 0 at the start, 1 at the end. */
export function easeOutCubic(t) {
  const x = t < 0 ? 0 : t > 1 ? 1 : t;
  return 1 - (1 - x) * (1 - x) * (1 - x);
}
