// Every pixel of Terrace of Four Seasons, drawn on one canvas. The
// layout is fixed at 1280×800: a top bar (coins, day, weather, can), a
// 28-day season calendar strip, a seed shelf on the left, the market on
// the right, and the twelve terraced beds as the hero in the middle. All
// plants are drawn procedurally from their crop data — no image files —
// so a crop is recognisable at every stage by its shape and colour.

import { CROPS, HEIRLOOMS, findCrop, isHeirloom, stageForProgress, STAGE_NAMES } from './crops.js';
import { SEASON_INFO, SEASONS, DAYS_PER_YEAR, festivalOn, WEATHER, dayInSeason } from './seasons.js';
import { moistureBand, bedStage, bedIsRipe } from './soil.js';
import { upcomingOrders, orderLine } from './market.js';
import { seedCount, harvestCount } from './inventory.js';
import { almanacPage, GOAL_LINE, WELCOME_LINES } from './guide.js';
import { yearGrade } from './state.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Layout rectangles, shared with input.js through these exports.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 60 },
  calendar: { x: 0, y: 60, w: 1280, h: 36 },
  seedPanel: { x: 0, y: 96, w: 212, h: 704 },
  marketPanel: { x: 1068, y: 96, w: 212, h: 704 },
  garden: { x: 212, y: 96, w: 856, h: 704 },
  bed: { w: 196, h: 168, gapX: 14, gapY: 18, originX: 228, originY: 128 },
};

/** The rectangle of a bed on screen, by index (0..11). */
export function bedRect(index) {
  const row = Math.floor(index / 4);
  const col = index % 4;
  const b = LAYOUT.bed;
  return {
    x: b.originX + col * (b.w + b.gapX),
    y: b.originY + row * (b.h + b.gapY),
    w: b.w,
    h: b.h,
  };
}

/** Which bed, if any, holds a point. */
export function bedAtPoint(px, py) {
  for (let i = 0; i < 12; i += 1) {
    const r = bedRect(i);
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return i;
  }
  return -1;
}

/** The rectangle of a seed cell in the left shelf, by crop order index. */
export function seedCellRect(orderIndex) {
  const col = orderIndex % 2;
  const row = Math.floor(orderIndex / 2);
  return { x: 8 + col * 102, y: 132 + row * 52, w: 96, h: 48 };
}

/** Which seed cell, if any, holds a point. Returns the crop id or null. */
export function seedAtPoint(px, py) {
  const all = [...CROPS, ...HEIRLOOMS];
  for (let i = 0; i < all.length; i += 1) {
    const r = seedCellRect(i);
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return all[i].id;
  }
  return null;
}

/** Round a rectangle path, for panels and buttons. */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A small button: returns its rect for hit-testing. */
function drawButton(ctx, x, y, w, h, label, active, disabled) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 8);
  ctx.fillStyle = disabled ? '#9a9a8a' : active ? '#e8a93a' : '#fff8e8';
  ctx.fill();
  ctx.strokeStyle = '#6a4a22';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = disabled ? '#f2f2e8' : '#4a3220';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  return { x, y, w, h };
}

/** Draw one plant at a stage, centred at (cx, baseY), scaled by size. */
function drawPlant(ctx, crop, stage, cx, baseY, size, time) {
  const sway = Math.sin(time / 900 + cx) * 2;
  const s = size / 40;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  ctx.scale(s, s);
  if (stage === 0) {
    // A seed: two tiny dots in the soil.
    ctx.fillStyle = '#f2e8c8';
    ctx.beginPath(); ctx.arc(-4, -2, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4, -3, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  const height = stage === 1 ? 12 : stage === 2 ? 22 : stage === 3 ? 28 : 30;
  // Stem.
  ctx.strokeStyle = '#3f7a2e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(3, -height / 2, 0, -height);
  ctx.stroke();
  if (crop.shape === 'stalk') {
    ctx.strokeStyle = '#5fae4a';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -height - 6); ctx.stroke();
  }
  if (crop.shape === 'vine') {
    ctx.strokeStyle = '#4d9e3f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -height);
    ctx.quadraticCurveTo(10, -height - 8, 4, -height - 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -height);
    ctx.quadraticCurveTo(-10, -height - 8, -4, -height - 14);
    ctx.stroke();
  }
  // Leaves.
  ctx.fillStyle = crop.leaf;
  const leafCount = stage === 1 ? 2 : stage === 2 ? 4 : 6;
  for (let i = 0; i < leafCount; i += 1) {
    const angle = (i / leafCount) * Math.PI * 2 + 0.4;
    const lx = Math.cos(angle) * 9;
    const ly = -height * (0.35 + (i % 3) * 0.2);
    ctx.beginPath();
    ctx.ellipse(lx, ly, 7, 3.5, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  if (crop.shape === 'leaf') {
    // A leafy head: a cluster of overlapping leaves.
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.ellipse((i - 2) * 5, -6 - Math.abs(i - 2) * -2, 8, 6, (i - 2) * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage >= 3) {
    // Flowers.
    ctx.fillStyle = stage === 3 ? '#f2f2e8' : crop.fruit;
    if (crop.shape === 'flower') {
      ctx.fillStyle = '#f2c230';
      for (let i = 0; i < 8; i += 1) {
        const angle = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(angle) * 8, -height - 8 + Math.sin(angle) * 8, 5, 3, angle, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#8a5a22';
      ctx.beginPath(); ctx.arc(0, -height - 8, 5, 0, Math.PI * 2); ctx.fill();
    } else {
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(-8 + i * 8, -height - 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (stage === 4) {
    // Ripe fruit, the payoff the eye looks for.
    ctx.fillStyle = crop.fruit;
    if (crop.shape === 'root') {
      ctx.beginPath(); ctx.arc(-6, -4, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(6, -5, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-8, -6, 1.5, 0, Math.PI * 2); ctx.fill();
    } else if (crop.shape === 'flower') {
      // Sunflower head stays; add seeds.
      ctx.fillStyle = '#5a3a1a';
      ctx.beginPath(); ctx.arc(0, -height - 8, 4, 0, Math.PI * 2); ctx.fill();
    } else {
      const spots = crop.yield >= 3 ? [[-9, -12], [8, -16], [0, -8]] : [[-6, -12], [7, -10]];
      for (const [fx, fy] of spots) {
        ctx.beginPath(); ctx.arc(fx, fy, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath(); ctx.arc(fx - 2, fy - 2, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = crop.fruit;
      }
    }
  }
  ctx.restore();
}

/** Draw one terraced bed: soil, moisture tint, plants, labels. */
function drawBed(ctx, state, index, time, hovered) {
  const r = bedRect(index);
  const bed = state.beds[index];
  const crop = bed.crop ? findCrop(bed.crop) : null;
  const band = moistureBand(bed.moisture);
  // Terrace wall and soil.
  ctx.fillStyle = '#a8825a';
  roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
  ctx.fill();
  ctx.fillStyle = band.colour;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  // Soil furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(r.x + 10, r.y + (r.h / 4) * i);
    ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * i);
    ctx.stroke();
  }
  // Moisture sheen on wet soil.
  if (bed.moisture >= 60) {
    ctx.fillStyle = 'rgba(90,140,200,0.25)';
    roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 6);
    ctx.fill();
  }
  if (bed.compost > 0) {
    ctx.fillStyle = '#6a4a22';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('✦ compost', r.x + 8, r.y + 16);
  }
  if (crop) {
    const stage = bedStage(bed, crop);
    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 42;
    if (bed.withered) {
      // A withered plant: brown, drooping.
      ctx.strokeStyle = '#7a5a2e';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.quadraticCurveTo(cx + 6, baseY - 14, cx - 4, baseY - 22); ctx.stroke();
      ctx.fillStyle = '#8a6a3a';
      ctx.beginPath(); ctx.ellipse(cx - 6, baseY - 24, 7, 3, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 6, baseY - 18, 7, 3, 0.6, 0, Math.PI * 2); ctx.fill();
    } else {
      // Three plants per bed, at slightly different heights.
      drawPlant(ctx, crop, stage, cx - 52, baseY, 46, time);
      drawPlant(ctx, crop, stage, cx, baseY - 6, 52, time + 300);
      drawPlant(ctx, crop, stage, cx + 52, baseY, 46, time + 600);
    }
    // Bed label: crop, stage, days left.
    ctx.fillStyle = 'rgba(255,248,232,0.92)';
    roundRect(ctx, r.x + 8, r.y + r.h - 34, r.w - 16, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#4a3220';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const stageName = bed.withered ? 'Withered' : STAGE_NAMES[stage];
    const ripeTag = bedIsRipe(bed, crop) && !bed.withered ? ' — RIPE!' : '';
    ctx.fillText(`${crop.name} · ${stageName}${ripeTag}`, r.x + 14, r.y + r.h - 21);
    // Growth pips.
    for (let i = 0; i < crop.days; i += 1) {
      ctx.fillStyle = i < bed.grown ? '#4d9e3f' : '#d8c8a8';
      ctx.beginPath();
      ctx.arc(r.x + 16 + i * 12, r.y + 18, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(255,248,232,0.75)';
    ctx.font = 'italic 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('empty bed — plant a seed', r.x + r.w / 2, r.y + r.h / 2);
  }
  // Moisture bar along the bed's bottom edge.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, r.x + 8, r.y + r.h - 8, r.w - 16, 5, 2);
  ctx.fill();
  ctx.fillStyle = bed.moisture >= 60 ? '#5a9ec2' : bed.moisture >= 25 ? '#8a9a4a' : '#c25a3a';
  roundRect(ctx, r.x + 8, r.y + r.h - 8, (r.w - 16) * (bed.moisture / 100), 5, 2);
  ctx.fill();
  if (hovered === index) {
    ctx.strokeStyle = '#e8a93a';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 10);
    ctx.stroke();
  }
}

/** The watering can held at the cursor, with droplets when just used. */
function drawWateringCan(ctx, x, y, level, pouring) {
  ctx.save();
  ctx.translate(x, y);
  // Body.
  ctx.fillStyle = '#5a8ac2';
  roundRect(ctx, -16, -12, 34, 26, 8);
  ctx.fill();
  ctx.strokeStyle = '#2e4a6a';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Handle.
  ctx.beginPath();
  ctx.arc(20, 2, 10, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  // Spout, tilted down.
  ctx.beginPath();
  ctx.moveTo(-16, -6);
  ctx.lineTo(-34, 8);
  ctx.lineTo(-30, 12);
  ctx.lineTo(-12, 2);
  ctx.closePath();
  ctx.fillStyle = '#4a7ab2';
  ctx.fill();
  // Rose head.
  ctx.fillStyle = '#7aa8d8';
  ctx.beginPath(); ctx.arc(-34, 10, 5, 0, Math.PI * 2); ctx.fill();
  // Water level window.
  ctx.fillStyle = '#d8ecf8';
  ctx.fillRect(-10, 8, 22, 4);
  ctx.fillStyle = '#3a6a9a';
  ctx.fillRect(-10, 8, 22 * (level / 100), 4);
  if (pouring) {
    ctx.fillStyle = '#6ab2e8';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(-38 - i * 3, 20 + i * 9, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The top bar: title, coins, day and season, weather, can, buttons. */
function drawTopBar(ctx, state, ui) {
  const bar = LAYOUT.topBar;
  ctx.fillStyle = '#3a2e1e';
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.fillStyle = '#f2e8c8';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌻 TERRACE OF FOUR SEASONS', 14, 30);
  // Coins.
  ctx.fillStyle = '#f2c230';
  ctx.beginPath(); ctx.arc(312, 30, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5a10';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('¢', 312, 31);
  ctx.fillStyle = '#f2e8c8';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${state.inv.coins}`, 328, 30);
  // Day and season.
  const info = SEASON_INFO[state.season];
  ctx.fillStyle = info.colour;
  roundRect(ctx, 380, 14, 210, 32, 8);
  ctx.fill();
  ctx.fillStyle = '#2e2418';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Day ${state.day}/28 · ${info.name} ${dayInSeason(state.day)}/7`, 392, 30);
  // Weather.
  const w = WEATHER[state.weather];
  ctx.fillStyle = '#fff8e8';
  roundRect(ctx, 600, 14, 150, 32, 8);
  ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.font = '15px sans-serif';
  ctx.fillText(`${w.icon} ${w.name}`, 612, 30);
  // Watering can level.
  ctx.fillStyle = '#fff8e8';
  roundRect(ctx, 760, 14, 130, 32, 8);
  ctx.fill();
  ctx.fillStyle = '#3a6a9a';
  ctx.fillRect(796, 22, 68 * (state.inv.can / 100), 16);
  ctx.strokeStyle = '#4a3220';
  ctx.strokeRect(796, 22, 68, 16);
  ctx.fillStyle = '#4a3220';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('💧', 768, 30);
  ctx.fillText(`${state.inv.can}`, 870, 30);
  // Buttons.
  ui.buttons = {};
  ui.buttons.endDay = drawButton(ctx, 900, 12, 92, 36, 'End Day ⏎', false, state.yearOver);
  ui.buttons.shop = drawButton(ctx, 1000, 12, 70, 36, 'Shop (S)', state.shopOpen, false);
  ui.buttons.almanac = drawButton(ctx, 1078, 12, 88, 36, 'Almanac (H)', state.almanacOpen, false);
  ui.buttons.sound = drawButton(ctx, 1174, 12, 54, 36, ui.muted ? '🔇' : '🔊', false, false);
}

/** The 28-day season calendar strip. */
function drawCalendar(ctx, state) {
  const cal = LAYOUT.calendar;
  ctx.fillStyle = '#efe6c8';
  ctx.fillRect(cal.x, cal.y, cal.w, cal.h);
  const cellW = cal.w / DAYS_PER_YEAR;
  for (let day = 1; day <= DAYS_PER_YEAR; day += 1) {
    const season = SEASONS[Math.floor((day - 1) / 7)];
    const info = SEASON_INFO[season];
    const x = cal.x + (day - 1) * cellW;
    ctx.fillStyle = info.colour;
    ctx.globalAlpha = day === state.day ? 1 : 0.45;
    ctx.fillRect(x + 1, cal.y + 3, cellW - 2, cal.h - 6);
    ctx.globalAlpha = 1;
    if (day === state.day) {
      ctx.strokeStyle = '#2e2418';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, cal.y + 3, cellW - 2, cal.h - 6);
    }
    ctx.fillStyle = '#2e2418';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(day), x + cellW / 2, cal.y + cal.h / 2);
    if (day % 7 === 1) {
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(info.name, x + 4, cal.y + 10);
    }
    const fest = festivalOn(day);
    if (fest) {
      ctx.fillStyle = '#c21830';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText('★', x + cellW - 12, cal.y + 10);
    }
  }
}

/** The seed shelf on the left: all 20 seed kinds with counts. */
function drawSeedPanel(ctx, state, ui) {
  const p = LAYOUT.seedPanel;
  ctx.fillStyle = '#efe6c8';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#4a3220';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌱 SEED INVENTORY', 10, 112);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#7a6a4a';
  ctx.fillText('click a seed, then a bed', 10, 126);
  const all = [...CROPS, ...HEIRLOOMS];
  for (let i = 0; i < all.length; i += 1) {
    const crop = all[i];
    const r = seedCellRect(i);
    const held = seedCount(state.inv, crop.id);
    const selected = state.selectedCrop === crop.id;
    roundRect(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fillStyle = selected ? '#f2c230' : held > 0 ? '#fff8e8' : '#e8e0c8';
    ctx.fill();
    ctx.strokeStyle = selected ? '#a86a10' : '#b8a888';
    ctx.lineWidth = selected ? 2.5 : 1;
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(r.x + 12, r.y + 12, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a3220';
    let nameSize = 11;
    ctx.font = `bold ${nameSize}px sans-serif`;
    while (ctx.measureText(crop.name).width > 72 && nameSize > 8) {
      nameSize -= 1;
      ctx.font = `bold ${nameSize}px sans-serif`;
    }
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, r.x + 22, r.y + 12);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#7a6a4a';
    const subLine = isHeirloom(crop.id)
      ? `${crop.days}d · ${crop.likes} · heirloom`
      : `${crop.days}d · ${crop.likes} · ${crop.seedPrice}¢`;
    ctx.fillText(subLine, r.x + 8, r.y + 28);
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = held > 0 ? '#2e7a3a' : '#a89a7a';
    ctx.textAlign = 'right';
    ctx.fillText(`×${held}`, r.x + r.w - 8, r.y + 40);
    ctx.textAlign = 'left';
    if (crop.id === 'sunflower') {
      ctx.fillStyle = '#c28a2e';
      ctx.font = '9px sans-serif';
      ctx.fillText('🐝 bees!', r.x + 8, r.y + 40);
    }
  }
  // Harvest store, under the seeds.
  const hy = 132 + 10 * 52 + 14;
  ctx.fillStyle = '#4a3220';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('🧺 HARVEST STORE', 10, hy);
  let y = hy + 18;
  const held = all.filter((c) => harvestCount(state.inv, c.id) > 0);
  if (held.length === 0) {
    ctx.font = 'italic 11px sans-serif';
    ctx.fillStyle = '#7a6a4a';
    ctx.fillText('Nothing harvested yet.', 10, y);
  } else {
    for (const crop of held.slice(0, 6)) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(16, y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a3220';
      ctx.font = '12px sans-serif';
      ctx.fillText(`${crop.name} ×${harvestCount(state.inv, crop.id)}`, 26, y);
      y += 20;
    }
    if (held.length > 6) {
      ctx.fillStyle = '#7a6a4a';
      ctx.font = '11px sans-serif';
      ctx.fillText(`+${held.length - 6} more kinds`, 10, y);
    }
  }
  // Tool hint.
  ctx.fillStyle = '#7a6a4a';
  ctx.font = '11px sans-serif';
  ctx.fillText('Tools: 1 seed · 2 water', 10, 780);
  ctx.fillText('3 harvest · 4 compost', 10, 794);
}

/** The market panel on the right: orders, neighbour, tools. */
function drawMarketPanel(ctx, state, ui) {
  const p = LAYOUT.marketPanel;
  ctx.fillStyle = '#efe6c8';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#4a3220';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🏪 MARKET ORDERS', 1078, 112);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#7a6a4a';
  ctx.fillText('deliver from harvest store', 1078, 126);
  const orders = upcomingOrders(state.orders, state.day, 4);
  ui.orderButtons = [];
  let y = 140;
  if (orders.length === 0) {
    ctx.font = 'italic 12px sans-serif';
    ctx.fillStyle = '#7a6a4a';
    ctx.fillText('No open orders left.', 1078, y + 10);
  }
  for (const order of orders) {
    const crop = findCrop(order.crop);
    const have = harvestCount(state.inv, order.crop);
    const ready = have >= order.count - order.delivered;
    roundRect(ctx, 1076, y, 196, 62, 8);
    ctx.fillStyle = ready ? '#e8f2c8' : '#fff8e8';
    ctx.fill();
    ctx.strokeStyle = ready ? '#4d9e3f' : '#b8a888';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(1090, y + 14, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a3220';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`${crop.name} ×${order.count}`, 1102, y + 14);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#7a6a4a';
    ctx.fillText(`due Day ${order.due} · ${order.reward}¢`, 1078, y + 32);
    ctx.fillText(`have ${have}/${order.count - order.delivered} in store`, 1078, y + 46);
    if (ready) {
      const btn = drawButton(ctx, 1180, y + 30, 84, 24, 'Deliver ✓', false, false);
      ui.orderButtons.push({ rect: btn, orderId: order.id });
    }
    y += 70;
  }
  // Festival banner.
  if (state.festival) {
    ctx.fillStyle = '#c21830';
    roundRect(ctx, 1076, y, 196, 40, 8);
    ctx.fill();
    ctx.fillStyle = '#fff8e8';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`★ ${state.festival.name} ★`, 1174, y + 14);
    ctx.font = '11px sans-serif';
    ctx.fillText(`${findCrop(state.festival.crop).name} pays double!`, 1174, y + 30);
    ctx.textAlign = 'left';
    y += 48;
  }
  // Neighbour tip.
  ctx.fillStyle = '#4a3220';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('💬 NEIGHBOUR', 1078, y + 14);
  y += 30;
  roundRect(ctx, 1076, y, 196, 84, 8);
  ctx.fillStyle = '#fff8e8';
  ctx.fill();
  ctx.strokeStyle = '#b8a888';
  ctx.stroke();
  ctx.fillStyle = state.tip.person.colour;
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`${state.tip.person.name} (${state.tip.person.role})`, 1084, y + 14);
  ctx.fillStyle = '#4a3220';
  ctx.font = '11px sans-serif';
  wrapText(ctx, state.tip.text, 1084, y + 32, 180, 14);
  y += 92;
  // Tools.
  ctx.fillStyle = '#4a3220';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('🧰 TOOLS', 1078, y + 14);
  y += 30;
  ui.toolButtons = {};
  const tools = [
    ['seed', '🌱 Plant (1)'],
    ['water', '💧 Water (2)'],
    ['harvest', '🧺 Harvest (3)'],
    ['compost', '✦ Compost (4)'],
  ];
  for (const [key, label] of tools) {
    ui.toolButtons[key] = drawButton(ctx, 1076, y, 196, 30, label, state.tool === key, false);
    y += 36;
  }
  // Sell hint + well.
  ctx.fillStyle = '#7a6a4a';
  ctx.font = '11px sans-serif';
  ctx.fillText('Click a harvest row to sell it.', 1078, y + 10);
  ctx.fillText('Click the well to refill the can.', 1078, y + 26);
  ui.wellRect = { x: 1076, y: y + 34, w: 196, h: 30 };
  drawButton(ctx, 1076, y + 34, 196, 30, '⛲ Refill can at well (W)', false, state.inv.can >= 100);
}

/** Wrap text into a box, line by line. */
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, cy);
}

/** The garden itself: sky, terraces, beds, scarecrow, well, bees. */
function drawGarden(ctx, state, ui, time) {
  const g = LAYOUT.garden;
  const info = SEASON_INFO[state.season];
  // Ground under everything in the garden, so no bare canvas shows.
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(g.x, g.y, g.w, g.h);
  // Sky and hills.
  const sky = ctx.createLinearGradient(0, g.y, 0, g.y + 120);
  sky.addColorStop(0, info.sky);
  sky.addColorStop(1, '#efe6c8');
  ctx.fillStyle = sky;
  ctx.fillRect(g.x, g.y, g.w, 120);
  ctx.fillStyle = info.ground;
  ctx.beginPath();
  ctx.moveTo(g.x, g.y + 120);
  ctx.quadraticCurveTo(g.x + 200, g.y + 80, g.x + 430, g.y + 112);
  ctx.quadraticCurveTo(g.x + 650, g.y + 140, g.x + g.w, g.y + 100);
  ctx.lineTo(g.x + g.w, g.y + 120);
  ctx.closePath();
  ctx.fill();
  // Sun or moon in the corner.
  ctx.fillStyle = state.season === 'winter' ? '#f2f2e8' : '#f2c230';
  ctx.beginPath(); ctx.arc(g.x + g.w - 60, g.y + 36, 22, 0, Math.PI * 2); ctx.fill();
  // Rain streaks.
  if (state.weather === 'rain' || state.weather === 'drizzle') {
    ctx.strokeStyle = 'rgba(90,140,200,0.6)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 24; i += 1) {
      const rx = g.x + ((i * 53 + Math.floor(time / 40)) % g.w);
      const ry = g.y + ((i * 29 + Math.floor(time / 12)) % 120);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 12); ctx.stroke();
    }
  }
  // The cottage roof peeking over the top terrace.
  ctx.fillStyle = '#a85a3a';
  ctx.beginPath();
  ctx.moveTo(g.x + 30, g.y + 92);
  ctx.lineTo(g.x + 90, g.y + 52);
  ctx.lineTo(g.x + 150, g.y + 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8d8b8';
  ctx.fillRect(g.x + 48, g.y + 92, 84, 26);
  // Beds.
  for (let i = 0; i < 12; i += 1) drawBed(ctx, state, i, time, ui.hoveredBed);
  // Scarecrow between the terraces.
  const sx = g.x + 30;
  const sy = g.y + 640;
  ctx.strokeStyle = '#6a4a22';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 46); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx - 18, sy - 32); ctx.lineTo(sx + 18, sy - 32); ctx.stroke();
  ctx.fillStyle = '#c28a2e';
  ctx.beginPath(); ctx.arc(sx, sy - 52, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a3a2a';
  ctx.fillRect(sx - 12, sy - 60, 24, 6);
  ctx.fillStyle = '#4a8ac2';
  ctx.fillRect(sx - 14, sy - 32, 28, 22);
  // The well, bottom right of the garden.
  const wx = g.x + g.w - 90;
  const wy = g.y + 620;
  ctx.fillStyle = '#8a7a5a';
  ctx.beginPath(); ctx.arc(wx, wy, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e4a6a';
  ctx.beginPath(); ctx.arc(wx, wy, 18, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6a4a22';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(wx - 26, wy); ctx.lineTo(wx - 26, wy - 34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wx + 26, wy); ctx.lineTo(wx + 26, wy - 34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wx - 26, wy - 34); ctx.lineTo(wx + 26, wy - 34); ctx.stroke();
  ctx.fillStyle = '#4a3220';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WELL', wx, wy + 42);
  ui.wellGardenRect = { x: wx - 30, y: wy - 36, w: 60, h: 80 };
  // Bees, wandering over the beds.
  ctx.fillStyle = '#3a2a10';
  for (let i = 0; i < 5; i += 1) {
    const bx = g.x + 120 + ((Math.sin(time / 1400 + i * 1.7) * 0.5 + 0.5) * (g.w - 240));
    const by = g.y + 150 + ((Math.cos(time / 1100 + i * 2.3) * 0.5 + 0.5) * 420);
    ctx.beginPath(); ctx.arc(bx, by, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c230';
    ctx.beginPath(); ctx.arc(bx + 1, by, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2a10';
    ctx.beginPath(); ctx.ellipse(bx - 3, by - 3, 4, 2, -0.5, 0, Math.PI * 2); ctx.fill();
  }
  // Toasts.
  let ty = g.y + g.h - 70;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '13px sans-serif';
  for (const toast of state.toasts.slice(-3)) {
    const age = Date.now() - toast.born;
    if (age > 6000) continue;
    ctx.globalAlpha = age > 4500 ? 1 - (age - 4500) / 1500 : 1;
    ctx.fillStyle = 'rgba(46,36,24,0.85)';
    const w = ctx.measureText(toast.text).width + 24;
    roundRect(ctx, g.x + g.w / 2 - w / 2, ty, w, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#f2e8c8';
    ctx.fillText(toast.text, g.x + g.w / 2, ty + 13);
    ty -= 32;
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'left';
}

/** The shop overlay: buy seeds with coins. */
function drawShop(ctx, state, ui) {
  ctx.fillStyle = 'rgba(30,24,16,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e8';
  roundRect(ctx, 240, 90, 800, 620, 14);
  ctx.fill();
  ctx.strokeStyle = '#6a4a22';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#4a3220';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌻 Village Seed Shop', 270, 130);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#7a6a4a';
  ctx.fillText(`You hold ${state.inv.coins} coins. Click a row to buy 1 seed, the +5 button to buy 5.`, 270, 156);
  ui.shopButtons = [];
  let y = 172;
  for (const crop of CROPS) {
    const held = seedCount(state.inv, crop.id);
    const afford = state.inv.coins >= crop.seedPrice;
    ctx.fillStyle = afford ? '#f2ecd8' : '#e8e0c8';
    roundRect(ctx, 270, y, 740, 24, 6);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(284, y + 12, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a3220';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(crop.name, 298, y + 12);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#7a6a4a';
    ctx.fillText(`${crop.days} days · loves ${crop.likes} · hates ${crop.hates} · sells ${crop.sellPrice}¢`, 430, y + 12);
    ctx.fillStyle = '#2e7a3a';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`have ×${held}`, 700, y + 12);
    const b1 = drawButton(ctx, 780, y + 1, 90, 22, `Buy 1 · ${crop.seedPrice}¢`, false, !afford);
    const b5 = drawButton(ctx, 878, y + 1, 110, 22, `Buy 5 · ${crop.seedPrice * 5}¢`, false, state.inv.coins < crop.seedPrice * 5);
    ui.shopButtons.push({ rect: b1, cropId: crop.id, count: 1 });
    ui.shopButtons.push({ rect: b5, cropId: crop.id, count: 5 });
    y += 26;
  }
  // Compost maker.
  ctx.fillStyle = '#4a3220';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`✦ Compost: you hold ${state.inv.compost}. Turn 3 baskets of one crop into compost:`, 270, y + 14);
  y += 24;
  const heldCrops = CROPS.filter((c) => harvestCount(state.inv, c.id) >= 3);
  if (heldCrops.length === 0) {
    ctx.font = 'italic 12px sans-serif';
    ctx.fillStyle = '#7a6a4a';
    ctx.fillText('No crop has 3 baskets yet. Harvest first, then come back.', 270, y + 10);
  } else {
    for (const crop of heldCrops.slice(0, 4)) {
      const btn = drawButton(ctx, 270 + heldCrops.indexOf(crop) * 180, y, 160, 26, `3 ${crop.name} → compost`, false, false);
      ui.shopButtons.push({ rect: btn, cropId: crop.id, count: 'compost' });
    }
  }
  ui.shopClose = drawButton(ctx, 920, 660, 90, 32, 'Close (S)', false, false);
  ctx.textAlign = 'left';
}

/** The almanac overlay: pages of planting wisdom. */
function drawAlmanac(ctx, state, ui) {
  ctx.fillStyle = 'rgba(30,24,16,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e8';
  roundRect(ctx, 280, 90, 720, 620, 14);
  ctx.fill();
  ctx.strokeStyle = '#6a4a22';
  ctx.lineWidth = 2;
  ctx.stroke();
  const { page, index, total } = almanacPage(ui.almanacPage || 0);
  ctx.fillStyle = '#4a3220';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`📖 Almanac — ${page.title}`, 310, 130);
  ctx.font = '15px sans-serif';
  let y = 170;
  for (const line of page.lines) {
    ctx.fillStyle = '#4a3220';
    ctx.fillText(line, 310, y);
    y += 24;
  }
  ctx.fillStyle = '#7a6a4a';
  ctx.font = '13px sans-serif';
  ctx.fillText(`Page ${index + 1} of ${total}`, 310, 660);
  ui.almanacPrev = drawButton(ctx, 780, 640, 80, 32, '← Prev', false, false);
  ui.almanacNext = drawButton(ctx, 870, 640, 80, 32, 'Next →', false, false);
  ui.almanacClose = drawButton(ctx, 960, 640, 40, 32, '✕', false, false);
  ctx.textAlign = 'left';
}

/** The title screen. */
function drawTitle(ctx, state, ui, time) {
  const info = SEASON_INFO.spring;
  ctx.fillStyle = info.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#7cc24a';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.quadraticCurveTo(320, 420, 640, 500);
  ctx.quadraticCurveTo(960, 580, 1280, 480);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8fce62';
  ctx.beginPath();
  ctx.moveTo(0, 620);
  ctx.quadraticCurveTo(400, 540, 800, 610);
  ctx.quadraticCurveTo(1100, 660, 1280, 600);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();
  // A few decorative plants.
  const demo = findCrop('sunflower');
  drawPlant(ctx, demo, 4, 200, 700, 70, time);
  drawPlant(ctx, findCrop('tomato'), 3, 1080, 700, 70, time + 400);
  drawPlant(ctx, findCrop('pumpkin'), 4, 960, 720, 70, time + 800);
  drawPlant(ctx, findCrop('carrot'), 2, 320, 720, 60, time + 200);
  ctx.fillStyle = '#2e2418';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TERRACE OF', 640, 180);
  ctx.fillText('FOUR SEASONS', 640, 240);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#4a3220';
  ctx.fillText('16 crops · 12 beds · 28-day year · 24 market orders · 1 watering can', 640, 290);
  ctx.font = '17px sans-serif';
  let y = 350;
  for (const line of WELCOME_LINES) {
    ctx.fillText(line, 640, y);
    y += 26;
  }
  ctx.font = 'italic 16px sans-serif';
  ctx.fillText(GOAL_LINE, 640, y + 14);
  ui.startButton = drawButton(ctx, 540, 520, 200, 48, '▶ Start the year', false, false);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#4a3220';
  ctx.fillText('Mouse + keyboard · Space ends the day · H opens the almanac', 640, 600);
  ctx.textAlign = 'left';
}

/** The year-end summary screen. */
function drawYearOver(ctx, state, ui) {
  ctx.fillStyle = 'rgba(30,24,16,0.75)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8e8';
  roundRect(ctx, 340, 120, 600, 560, 14);
  ctx.fill();
  ctx.strokeStyle = '#6a4a22';
  ctx.lineWidth = 2;
  ctx.stroke();
  const grade = yearGrade(state);
  ctx.fillStyle = '#4a3220';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('The year is done!', 640, 180);
  ctx.fillStyle = '#c28a2e';
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText(grade.grade, 640, 260);
  ctx.fillStyle = '#4a3220';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(grade.title, 640, 300);
  ctx.font = '16px sans-serif';
  wrapTextCentered(ctx, grade.text, 640, 340, 480, 24);
  const rows = [
    ['Coins earned', `${state.earnedTotal}`],
    ['Baskets harvested', `${state.harvestedTotal}`],
    ['Market orders completed', `${state.ordersDone} / 24`],
    ['Heirloom seeds found', `${state.inv.heirloomsFound} / 4`],
    ['Crops planted', `${state.stats.planted}`],
    ['Beds watered', `${state.stats.watered}`],
  ];
  let y = 420;
  ctx.font = '16px sans-serif';
  for (const [label, value] of rows) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7a6a4a';
    ctx.fillText(label, 420, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#4a3220';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(value, 860, y);
    ctx.font = '16px sans-serif';
    y += 28;
  }
  ui.againButton = drawButton(ctx, 540, 610, 200, 44, '↻ Play a new year', false, false);
  ctx.textAlign = 'left';
}

function wrapTextCentered(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, cx, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, cx, cy);
}

/** Draw the whole game for the current ui screen. */
export function renderGame(ctx, state, ui, time) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (ui.screen === 'title') {
    drawTitle(ctx, state, ui, time);
    return;
  }
  drawTopBar(ctx, state, ui);
  drawCalendar(ctx, state);
  drawSeedPanel(ctx, state, ui);
  drawMarketPanel(ctx, state, ui);
  drawGarden(ctx, state, ui, time);
  // The watering can follows the cursor when it is the active tool.
  if (state.tool === 'water' && ui.mouse && ui.mouse.x > 212 && ui.mouse.y > 96) {
    drawWateringCan(ctx, ui.mouse.x, ui.mouse.y - 10, state.inv.can, ui.pouring);
  }
  if (state.shopOpen) drawShop(ctx, state, ui);
  if (state.almanacOpen) drawAlmanac(ctx, state, ui);
  if (state.yearOver) drawYearOver(ctx, state, ui);
}
