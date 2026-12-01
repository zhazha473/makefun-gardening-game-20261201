// Mouse and keyboard for Terrace of Four Seasons. The canvas owns the
// whole interface, so every click is hit-tested here against the rects
// render.js laid out: beds, seed cells, order buttons, tool buttons, the
// well, the shop and the almanac. The keyboard mirrors the same actions,
// and Space ends the day cleanly.

import { bedAtPoint, seedAtPoint, LAYOUT } from './render.js';
import { actPlant, actWater, actHarvest, actCompost, actSell, actDeliver, actBuy, endDay, tell, makeState } from './state.js';
import { refillCan, makeCompost, harvestCount } from './inventory.js';
import { findCrop } from './crops.js';
import { soundPlant, soundWater, soundHarvest, soundCoins, soundSeason, soundRefused, soundWell, soundNewDay, ensureAudio, toggleMute, startMusic } from './audio.js';

function pointIn(rect, x, y) {
  return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** Handle one click at canvas coordinates. Returns true when handled. */
export function handleClick(state, ui, x, y) {
  ensureAudio();
  // Title screen: only the start button matters.
  if (ui.screen === 'title') {
    if (pointIn(ui.startButton, x, y)) {
      ui.screen = 'play';
      startMusic();
      tell(state, 'Welcome to the terraces! Plant a seed to begin.');
      return true;
    }
    return false;
  }
  // Year-over screen: only the play-again button matters.
  if (state.yearOver) {
    if (pointIn(ui.againButton, x, y)) {
      const fresh = makeState(state.seed + 1);
      Object.keys(fresh).forEach((k) => { state[k] = fresh[k]; });
      ui.screen = 'play';
      tell(state, 'A new year begins. The soil is ready.');
      return true;
    }
    return false;
  }
  // Almanac overlay.
  if (state.almanacOpen) {
    if (pointIn(ui.almanacClose, x, y)) {
      state.almanacOpen = false;
      return true;
    }
    if (pointIn(ui.almanacPrev, x, y)) {
      ui.almanacPage = (ui.almanacPage || 0) - 1;
      return true;
    }
    if (pointIn(ui.almanacNext, x, y)) {
      ui.almanacPage = (ui.almanacPage || 0) + 1;
      return true;
    }
    return true;
  }
  // Shop overlay.
  if (state.shopOpen) {
    if (pointIn(ui.shopClose, x, y)) {
      state.shopOpen = false;
      return true;
    }
    for (const btn of ui.shopButtons || []) {
      if (pointIn(btn.rect, x, y)) {
        if (btn.count === 'compost') {
          const result = makeCompost(state.inv, btn.cropId);
          if (result.ok) {
            tell(state, `Made 1 compost from 3 ${findCrop(btn.cropId).name}.`);
            soundCoins();
          } else {
            tell(state, result.why);
            soundRefused();
          }
        } else {
          const result = actBuy(state, btn.cropId, btn.count);
          if (result.ok) soundCoins();
          else {
            tell(state, result.why);
            soundRefused();
          }
        }
        return true;
      }
    }
    return true;
  }
  // Top bar buttons.
  if (pointIn(ui.buttons.endDay, x, y)) {
    finishDay(state);
    return true;
  }
  if (pointIn(ui.buttons.shop, x, y)) {
    state.shopOpen = true;
    return true;
  }
  if (pointIn(ui.buttons.almanac, x, y)) {
    state.almanacOpen = true;
    ui.almanacPage = 0;
    return true;
  }
  if (pointIn(ui.buttons.sound, x, y)) {
    ui.muted = toggleMute();
    return true;
  }
  // Market order deliver buttons.
  for (const btn of ui.orderButtons || []) {
    if (pointIn(btn.rect, x, y)) {
      const result = actDeliver(state, btn.orderId);
      tell(state, result.why);
      if (result.ok) soundCoins();
      else soundRefused();
      return true;
    }
  }
  // Tool buttons.
  for (const key of Object.keys(ui.toolButtons || {})) {
    if (pointIn(ui.toolButtons[key], x, y)) {
      state.tool = key;
      tell(state, toolHint(key));
      return true;
    }
  }
  // The well, in the market panel or the garden.
  if (pointIn(ui.wellRect, x, y) || pointIn(ui.wellGardenRect, x, y)) {
    const added = refillCan(state.inv);
    if (added > 0) {
      tell(state, 'The can is full again. The well never runs dry.');
      soundWell();
    } else {
      tell(state, 'The can is already full.');
    }
    return true;
  }
  // The scarecrow has something to say.
  if (x >= LAYOUT.garden.x + 10 && x <= LAYOUT.garden.x + 60 && y >= LAYOUT.garden.y + 580 && y <= LAYOUT.garden.y + 660) {
    tell(state, 'The scarecrow keeps the crows away — and the secrets, too.');
    return true;
  }
  // Seed shelf.
  const seedId = seedAtPoint(x, y);
  if (seedId) {
    state.selectedCrop = seedId;
    state.tool = 'seed';
    const crop = findCrop(seedId);
    tell(state, `${crop.name} selected — ${crop.days} days, loves ${crop.likes}. Click a bed to plant.`);
    return true;
  }
  // Harvest store rows double as a quick sell: click a row in the left
  // panel's harvest list to sell one basket of that crop.
  const sold = trySellFromHarvestList(state, x, y);
  if (sold) return true;
  // Beds: the action depends on the active tool.
  const bedIndex = bedAtPoint(x, y);
  if (bedIndex >= 0) {
    return useToolOnBed(state, ui, bedIndex);
  }
  return false;
}

/** The hint shown when a tool is picked. */
function toolHint(tool) {
  if (tool === 'seed') return 'Planting tool: click a bed to plant the selected seed.';
  if (tool === 'water') return 'Watering can: click a bed to water it. Refill at the well.';
  if (tool === 'harvest') return 'Harvest tool: click a ripe crop to pick its baskets.';
  return 'Compost: click a planted bed to feed its soil.';
}

/** Apply the active tool to a bed. */
function useToolOnBed(state, ui, bedIndex) {
  let result;
  if (state.tool === 'seed') {
    result = actPlant(state, bedIndex);
    if (result.ok) soundPlant();
  } else if (state.tool === 'water') {
    result = actWater(state, bedIndex);
    if (result.ok) {
      soundWater();
      ui.pouring = true;
      window.setTimeout(() => { ui.pouring = false; }, 350);
    }
  } else if (state.tool === 'harvest') {
    result = actHarvest(state, bedIndex);
    if (result.ok) {
      soundHarvest();
      if (result.heirloom) tell(state, `✦ An heirloom seed! ${result.heirloom.name} saved — plant it in ${result.heirloom.season}.`);
    }
  } else {
    result = actCompost(state, bedIndex);
    if (result.ok) soundPlant();
  }
  tell(state, result.why);
  if (!result.ok) soundRefused();
  return true;
}

/**
 * The harvest list in the left panel: clicking a row sells one basket of
 * that crop. The rows are laid out by render.js after the seed grid.
 */
function trySellFromHarvestList(state, x, y) {
  if (x < 0 || x > 212 || y < 96) return false;
  const hy = 132 + 10 * 52 + 14 + 18;
  const all = [...Object.keys(state.inv.harvest)].filter((id) => state.inv.harvest[id] > 0);
  for (let i = 0; i < Math.min(all.length, 6); i += 1) {
    const rowY = hy + i * 20;
    if (y >= rowY - 10 && y <= rowY + 10 && x >= 8 && x <= 204) {
      const result = actSell(state, all[i], 1);
      tell(state, result.why);
      if (result.ok) soundCoins();
      else soundRefused();
      return true;
    }
  }
  return false;
}

/** End the day, announce the news, and chime when the season turns. */
export function finishDay(state) {
  const oldSeason = state.season;
  const notes = endDay(state);
  if (state.yearOver) {
    tell(state, 'The year is done! See how you did.');
    soundSeason();
    return;
  }
  soundNewDay();
  if (state.season !== oldSeason) soundSeason();
  if (notes.length === 0) {
    tell(state, `Day ${state.day} — ${state.weather}. A quiet morning on the terraces.`);
  } else {
    for (const note of notes) tell(state, note);
  }
}

/** Handle a key press. Returns true when handled. */
export function handleKey(state, ui, key) {
  ensureAudio();
  if (key === '1') { state.tool = 'seed'; tell(state, toolHint('seed')); return true; }
  if (key === '2') { state.tool = 'water'; tell(state, toolHint('water')); return true; }
  if (key === '3') { state.tool = 'harvest'; tell(state, toolHint('harvest')); return true; }
  if (key === '4') { state.tool = 'compost'; tell(state, toolHint('compost')); return true; }
  if (key === ' ' || key === 'Enter') {
    if (ui.screen === 'title') {
      ui.screen = 'play';
      startMusic();
      return true;
    }
    if (!state.yearOver && !state.shopOpen && !state.almanacOpen) finishDay(state);
    return true;
  }
  if (key === 's' || key === 'S') {
    state.shopOpen = !state.shopOpen;
    return true;
  }
  if (key === 'h' || key === 'H') {
    state.almanacOpen = !state.almanacOpen;
    ui.almanacPage = 0;
    return true;
  }
  if (key === 'm' || key === 'M') {
    ui.muted = toggleMute();
    return true;
  }
  if (key === 'w' || key === 'W') {
    const added = refillCan(state.inv);
    tell(state, added > 0 ? 'The can is full again.' : 'The can is already full.');
    if (added > 0) soundWell();
    return true;
  }
  if (key === 'Escape') {
    state.shopOpen = false;
    state.almanacOpen = false;
    return true;
  }
  return false;
}

/** Track the mouse for hover highlights and the watering can cursor. */
export function handleMouseMove(ui, x, y) {
  ui.mouse = { x, y };
  ui.hoveredBed = bedAtPoint(x, y);
}
