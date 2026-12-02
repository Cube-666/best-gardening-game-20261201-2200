// All drawing for Sunnybrook Garden: one 1280x800 canvas, no images, no
// fonts from the network — every plant, bed, icon and panel is drawn here.
import { CROPS, cropById, sellValue, stageOf } from './crops.js';
import { SEASONS, WEATHERS, seasonForDay } from './seasons.js';
import { PLOT_ROWS, PLOT_COLS, plotCrop, plotMature, plotStage } from './garden.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Layout: header on top, seed shop left, garden centre, calendar right.
export const LAYOUT = {
  headerH: 64,
  left: { x: 16, y: 76, w: 232 },
  garden: { x: 264, y: 76, w: 752, h: 620 },
  right: { x: 1032, y: 76, w: 232 },
  bottom: { x: 264, y: 712, w: 752, h: 72 },
};

export function plotRect(col, row) {
  const g = LAYOUT.garden;
  const gap = 12;
  const w = (g.w - gap * (PLOT_COLS - 1)) / PLOT_COLS;
  const h = (g.h - gap * (PLOT_ROWS - 1)) / PLOT_ROWS;
  return { x: g.x + col * (w + gap), y: g.y + row * (h + gap), w, h };
}

export function plotAtPoint(x, y) {
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      const r = plotRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return row * PLOT_COLS + col;
    }
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A tiny crop icon (used in the seed shop and the harvest basket). */
export function drawCropIcon(ctx, crop, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (crop.id === 'radish') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(0, s * 0.18, s * 0.34, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, 0, -s * 0.1, s * 0.5, -0.5, crop.leaf);
    leaf(ctx, 0, -s * 0.1, s * 0.5, 0.5, crop.leaf);
  } else if (crop.id === 'lettuce') {
    ctx.fillStyle = crop.leaf;
    ellipse(ctx, 0, s * 0.08, s * 0.4, s * 0.32);
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, 0, -s * 0.02, s * 0.28, s * 0.22);
  } else if (crop.id === 'carrot') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(-s * 0.22, -s * 0.05);
    ctx.lineTo(s * 0.22, -s * 0.05);
    ctx.lineTo(0, s * 0.42);
    ctx.closePath();
    ctx.fill();
    leaf(ctx, 0, -s * 0.05, s * 0.45, -0.6, crop.leaf);
    leaf(ctx, 0, -s * 0.05, s * 0.45, 0, crop.leaf);
    leaf(ctx, 0, -s * 0.05, s * 0.45, 0.6, crop.leaf);
  } else if (crop.id === 'tomato') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(-s * 0.16, s * 0.14, s * 0.24, 0, Math.PI * 2);
    ctx.arc(s * 0.18, s * 0.18, s * 0.24, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, 0, -s * 0.12, s * 0.4, -0.7, crop.leaf);
    leaf(ctx, 0, -s * 0.12, s * 0.4, 0.7, crop.leaf);
  } else if (crop.id === 'sunflower') {
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.3 - s * 0.08, s * 0.16, s * 0.1, a);
    }
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.arc(0, -s * 0.08, s * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = s * 0.08;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.1);
    ctx.lineTo(0, s * 0.42);
    ctx.stroke();
  } else {
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, 0, s * 0.16, s * 0.38, s * 0.3);
    ctx.strokeStyle = '#c85f0e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.1);
    ctx.quadraticCurveTo(s * 0.08, s * 0.16, 0, s * 0.42);
    ctx.stroke();
    leaf(ctx, -s * 0.2, -s * 0.08, s * 0.4, -0.9, crop.leaf);
  }
  ctx.restore();
}

function drawWeatherIcon(ctx, weather, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (weather === 'sunny') {
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f7c948';
    ctx.lineWidth = s * 0.09;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.44, Math.sin(a) * s * 0.44);
      ctx.lineTo(Math.cos(a) * s * 0.58, Math.sin(a) * s * 0.58);
      ctx.stroke();
    }
  } else if (weather === 'rainy') {
    ctx.fillStyle = '#8fa8bf';
    ellipse(ctx, 0, -s * 0.08, s * 0.42, s * 0.26);
    ellipse(ctx, -s * 0.2, s * 0.04, s * 0.26, s * 0.2);
    ellipse(ctx, s * 0.2, s * 0.04, s * 0.26, s * 0.2);
    ctx.fillStyle = '#5b8dd9';
    for (const dx of [-0.22, 0, 0.22]) {
      ctx.beginPath();
      ctx.moveTo(dx * s, s * 0.34);
      ctx.lineTo((dx - 0.08) * s, s * 0.58);
      ctx.lineTo((dx + 0.08) * s, s * 0.58);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#aeb9c4';
    ellipse(ctx, 0, 0, s * 0.42, s * 0.26);
    ellipse(ctx, -s * 0.22, s * 0.08, s * 0.26, s * 0.2);
    ellipse(ctx, s * 0.22, s * 0.08, s * 0.26, s * 0.2);
  }
  ctx.restore();
}

/** The watering can, drawn at the cursor when it is the active tool. */
function drawWateringCan(ctx, x, y, s, tilt = -0.35) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#5b8dd9';
  roundRect(ctx, -s * 0.5, -s * 0.28, s * 0.9, s * 0.56, s * 0.12);
  ctx.fill();
  ctx.fillStyle = '#4a76b8';
  ctx.beginPath();
  ctx.moveTo(s * 0.4, -s * 0.1);
  ctx.lineTo(s * 0.95, -s * 0.42);
  ctx.lineTo(s * 0.95, -s * 0.22);
  ctx.lineTo(s * 0.4, s * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3d6aa8';
  ctx.beginPath();
  ctx.arc(s * 0.98, -s * 0.36, s * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3d6aa8';
  ctx.lineWidth = s * 0.1;
  ctx.beginPath();
  ctx.arc(-s * 0.62, 0, s * 0.3, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#dce9f7';
  roundRect(ctx, -s * 0.28, -s * 0.42, s * 0.34, s * 0.16, s * 0.06);
  ctx.fill();
  ctx.restore();
}

function drawTrowel(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.fillStyle = '#8a6d4b';
  roundRect(ctx, -s * 0.1, -s * 0.5, s * 0.2, s * 0.5, s * 0.08);
  ctx.fill();
  ctx.fillStyle = '#b9c0c7';
  ctx.beginPath();
  ctx.moveTo(-s * 0.22, 0);
  ctx.quadraticCurveTo(0, s * 0.55, s * 0.22, 0);
  ctx.quadraticCurveTo(0, s * 0.12, -s * 0.22, 0);
  ctx.fill();
  ctx.restore();
}

function drawBasket(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#b07a3e';
  ctx.beginPath();
  ctx.moveTo(-s * 0.45, -s * 0.1);
  ctx.lineTo(s * 0.45, -s * 0.1);
  ctx.lineTo(s * 0.32, s * 0.42);
  ctx.lineTo(-s * 0.32, s * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a5a24';
  ctx.lineWidth = s * 0.06;
  ctx.beginPath();
  ctx.moveTo(-s * 0.45, -s * 0.1);
  ctx.quadraticCurveTo(0, -s * 0.62, s * 0.45, -s * 0.1);
  ctx.stroke();
  ctx.restore();
}

/** One garden bed: soil, moisture, the crop at its growth stage, progress. */
function drawPlot(ctx, state, index, hovered) {
  const row = Math.floor(index / PLOT_COLS);
  const col = index % PLOT_COLS;
  const r = plotRect(col, row);
  const plot = state.plots[index];
  const crop = plotCrop(state, plot);
  const season = seasonForDay(state.day).season;

  ctx.save();
  roundRect(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.fillStyle = '#8a5a2e';
  ctx.fill();
  ctx.lineWidth = hovered ? 4 : 2;
  ctx.strokeStyle = hovered ? '#ffd94a' : '#6d4423';
  ctx.stroke();

  // Soil: darker when wet, lighter when dry.
  const wet = plot.moisture / 100;
  const soilR = Math.round(122 - wet * 52);
  const soilG = Math.round(82 - wet * 30);
  const soilB = Math.round(48 - wet * 12);
  roundRect(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 42, 10);
  ctx.fillStyle = `rgb(${soilR},${soilG},${soilB})`;
  ctx.fill();
  // Soil furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    const fy = r.y + 8 + ((r.h - 42) * i) / 4;
    ctx.beginPath();
    ctx.moveTo(r.x + 16, fy);
    ctx.lineTo(r.x + r.w - 16, fy);
    ctx.stroke();
  }

  const cx = r.x + r.w / 2;
  const groundY = r.y + r.h - 58;

  if (!crop) {
    if (plot.wilted) {
      // Wilted stubble (should not normally happen: wilted plots keep a crop).
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty bed', cx, groundY + 6);
    }
  } else if (plot.wilted) {
    ctx.strokeStyle = '#6b4a1f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, groundY);
    ctx.quadraticCurveTo(cx - 14, groundY - 18, cx - 26, groundY - 8);
    ctx.moveTo(cx, groundY);
    ctx.quadraticCurveTo(cx + 12, groundY - 22, cx + 24, groundY - 6);
    ctx.stroke();
    ctx.fillStyle = '#8a6d3b';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WILTED — click to clear', cx, r.y + r.h - 46);
  } else {
    const stage = plotStage(state, plot);
    const f = Math.min(1, (stage + 0.4) / crop.stages);
    const size = 26 + f * 46;
    // Shadow under the plant.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ellipse(ctx, cx, groundY + 4, size * 0.55, 7);
    drawCropPlant(ctx, crop, cx, groundY, size, stage);
    if (plotMature(state, plot)) {
      ctx.save();
      ctx.strokeStyle = '#ffd94a';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 38, 10);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#7a5b00';
      roundRect(ctx, cx - 34, r.y + 14, 68, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#ffd94a';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('READY!', cx, r.y + 28);
    }
  }

  // Growth progress + moisture bar.
  const barY = r.y + r.h - 30;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, r.x + 12, barY, r.w - 24, 8, 4);
  ctx.fill();
  if (crop && !plot.wilted) {
    const frac = Math.min(1, plot.age / crop.daysToGrow);
    ctx.fillStyle = plotMature(state, plot) ? '#ffd94a' : '#7cc24a';
    roundRect(ctx, r.x + 12, barY, (r.w - 24) * frac, 8, 4);
    ctx.fill();
  }
  const moistY = barY + 12;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, r.x + 12, moistY, r.w - 24, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#5b8dd9';
  roundRect(ctx, r.x + 12, moistY, (r.w - 24) * wet, 6, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(crop ? `${crop.name} · day ${plot.age}/${crop.daysToGrow}` : '—', r.x + 12, r.y + r.h - 36);
  ctx.textAlign = 'right';
  ctx.fillText(wet > 0.66 ? 'wet' : wet > 0.25 ? 'damp' : 'dry', r.x + r.w - 12, r.y + r.h - 4);
  ctx.restore();
}

/** A crop plant at a growth stage: sprout, growing, then full fruit. */
function drawCropPlant(ctx, crop, x, groundY, size, stage) {
  const s = size;
  ctx.save();
  ctx.translate(x, groundY);
  if (stage === 0) {
    // Just sown: a little mound and two seed dots.
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ellipse(ctx, 0, 2, s * 0.3, s * 0.08);
    ctx.fillStyle = '#e8dcc3';
    ctx.beginPath();
    ctx.arc(-s * 0.08, -2, s * 0.05, 0, Math.PI * 2);
    ctx.arc(s * 0.08, -3, s * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -s * 0.14);
    ctx.stroke();
  } else if (stage === 1) {
    leaf(ctx, 0, -2, s * 0.5, -0.7, crop.leaf);
    leaf(ctx, 0, -2, s * 0.5, 0.7, crop.leaf);
    leaf(ctx, 0, -2, s * 0.55, 0, crop.leaf);
  } else {
    drawCropIcon(ctx, crop, 0, -s * 0.28, s * 1.5);
  }
  ctx.restore();
}

function drawSeedShop(ctx, view) {
  const { state } = view;
  const L = LAYOUT.left;
  ctx.save();
  roundRect(ctx, L.x, L.y, L.w, 560, 14);
  ctx.fillStyle = '#fff8e7';
  ctx.fill();
  ctx.strokeStyle = '#d9c49a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#5b4632';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Seed Shop', L.x + 14, L.y + 28);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#8a6d4b';
  ctx.fillText('Click a card to buy + plant it', L.x + 14, L.y + 46);

  let y = L.y + 56;
  for (const crop of CROPS) {
    const selected = view.selectedSeed === crop.id;
    const owned = state.seeds[crop.id];
    const h = 78;
    roundRect(ctx, L.x + 10, y, L.w - 20, h, 10);
    ctx.fillStyle = selected ? '#ffe9a8' : '#ffffff';
    ctx.fill();
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.strokeStyle = selected ? '#f08a1d' : '#e0d0b0';
    ctx.stroke();
    drawCropIcon(ctx, crop, L.x + 38, y + 34, 34);
    ctx.fillStyle = '#3d2f22';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, L.x + 62, y + 20);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#8a6d4b';
    ctx.fillText(`${crop.daysToGrow} days · sells ${sellValue(crop, seasonForDay(state.day).season.name)}c`, L.x + 62, y + 37);
    ctx.fillStyle = '#5b4632';
    ctx.font = 'bold 12px sans-serif';
    const bonus = crop.season === seasonForDay(state.day).season.name ? ' · ★ +50%' : '';
    ctx.fillText(`seed ${crop.seedPrice}c${bonus}`, L.x + 62, y + 55);
    ctx.fillStyle = owned > 0 ? '#2f7d33' : '#b0a090';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`×${owned}`, L.x + L.w - 20, y + 24);
    ctx.font = '11px sans-serif';
    ctx.fillText(owned > 0 ? 'in bag' : 'none', L.x + L.w - 20, y + 42);
    y += h + 8;
  }

  // Tool belt under the shop.
  const ty = y + 6;
  ctx.fillStyle = '#5b4632';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Tools  (Q / W / E)', L.x + 14, ty + 12);
  const tools = [
    { id: 'plant', label: 'Trowel', hint: 'plant' },
    { id: 'water', label: 'Watering can', hint: 'water' },
    { id: 'harvest', label: 'Basket', hint: 'harvest' },
  ];
  let tx = L.x + 10;
  for (const tool of tools) {
    const tw = (L.w - 20 - 12) / 3;
    const sel = view.tool === tool.id;
    roundRect(ctx, tx, ty + 22, tw, 58, 10);
    ctx.fillStyle = sel ? '#cfe3ff' : '#ffffff';
    ctx.fill();
    ctx.lineWidth = sel ? 3 : 1.5;
    ctx.strokeStyle = sel ? '#5b8dd9' : '#d9c49a';
    ctx.stroke();
    if (tool.id === 'plant') drawTrowel(ctx, tx + tw / 2, ty + 46, 26);
    if (tool.id === 'water') drawWateringCan(ctx, tx + tw / 2, ty + 48, 22);
    if (tool.id === 'harvest') drawBasket(ctx, tx + tw / 2, ty + 46, 26);
    ctx.fillStyle = '#3d2f22';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tool.label, tx + tw / 2, ty + 72);
    tx += tw + 6;
  }
  ctx.restore();
}

function drawCalendarPanel(ctx, view) {
  const { state } = view;
  const R = LAYOUT.right;
  const season = seasonForDay(state.day);
  ctx.save();
  roundRect(ctx, R.x, R.y, R.w, 300, 14);
  ctx.fillStyle = '#fff8e7';
  ctx.fill();
  ctx.strokeStyle = '#d9c49a';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#5b4632';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${season.season.name} Calendar`, R.x + 14, R.y + 28);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#8a6d4b';
  const bonusCrop = cropById(season.season.bonus);
  ctx.fillText(`Bonus crop: ${bonusCrop.name} sells +50%`, R.x + 14, R.y + 46);

  // The seven days of the season.
  const cellW = (R.w - 28 - 6 * 4) / 7;
  let cx = R.x + 14;
  const cy = R.y + 58;
  for (let d = 1; d <= 7; d += 1) {
    const today = d === season.dayInSeason;
    roundRect(ctx, cx, cy, cellW, 52, 8);
    ctx.fillStyle = today ? season.season.accent : '#ffffff';
    ctx.fill();
    ctx.lineWidth = today ? 3 : 1;
    ctx.strokeStyle = today ? '#3d2f22' : '#e0d0b0';
    ctx.stroke();
    ctx.fillStyle = today ? '#ffffff' : '#5b4632';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(d), cx + cellW / 2, cy + 22);
    ctx.font = '10px sans-serif';
    ctx.fillText(today ? '★' : d < season.dayInSeason ? 'done' : '', cx + cellW / 2, cy + 40);
    cx += cellW + 4;
  }
  ctx.fillStyle = '#5b4632';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Day ${season.dayInSeason} of 7 · next: ${SEASONS[(season.index + 1) % 4].name}`, R.x + 14, cy + 72);

  // Weather forecast.
  ctx.fillStyle = '#5b4632';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('Forecast', R.x + 14, cy + 100);
  const labels = ['Today', 'Tomorrow', 'Next day'];
  for (let i = 0; i < 3; i += 1) {
    const w = state.forecast[i] ?? 'sunny';
    const wy = cy + 112 + i * 30;
    drawWeatherIcon(ctx, w, R.x + 28, wy + 8, 22);
    ctx.fillStyle = '#3d2f22';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(labels[i], R.x + 48, wy + 13);
    ctx.textAlign = 'right';
    ctx.fillText(WEATHERS[w].label + (WEATHERS[w].rain ? ' · waters all' : ''), R.x + R.w - 14, wy + 13);
  }
  ctx.restore();
}

function drawHarvestPanel(ctx, view) {
  const { state } = view;
  const R = LAYOUT.right;
  const y0 = R.y + 316;
  ctx.save();
  roundRect(ctx, R.x, y0, R.w, 292, 14);
  ctx.fillStyle = '#fff8e7';
  ctx.fill();
  ctx.strokeStyle = '#d9c49a';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#5b4632';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Harvest Basket', R.x + 14, y0 + 28);
  drawBasket(ctx, R.x + R.w - 34, y0 + 22, 26);
  let y = y0 + 44;
  let any = false;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id];
    if (n <= 0) continue;
    any = true;
    drawCropIcon(ctx, crop, R.x + 30, y + 10, 26);
    ctx.fillStyle = '#3d2f22';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, R.x + 48, y + 14);
    ctx.textAlign = 'right';
    ctx.fillText(`×${n}`, R.x + R.w - 14, y + 14);
    y += 26;
  }
  if (!any) {
    ctx.fillStyle = '#8a6d4b';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Nothing harvested yet —', R.x + 14, y + 10);
    ctx.fillText('ripe crops are waiting!', R.x + 14, y + 27);
    y += 44;
  }

  // Season goal.
  const season = seasonForDay(state.day);
  const gy = y + 16;
  ctx.fillStyle = '#5b4632';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Season goal: earn ${season.season.goal}c`, R.x + 14, gy);
  const barW = R.w - 28;
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  roundRect(ctx, R.x + 14, gy + 8, barW, 12, 6);
  ctx.fill();
  const frac = Math.min(1, state.seasonEarned / season.season.goal);
  ctx.fillStyle = frac >= 1 ? '#2f7d33' : '#f08a1d';
  roundRect(ctx, R.x + 14, gy + 8, barW * frac, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#3d2f22';
  ctx.font = '12px sans-serif';
  ctx.fillText(
    `${state.seasonEarned}c earned this season${frac >= 1 ? ' · GOAL MET!' : ''}`,
    R.x + 14,
    gy + 38,
  );
  ctx.fillStyle = '#8a6d4b';
  ctx.fillText(`All-time earnings: ${state.totalEarned}c`, R.x + 14, gy + 56);
  ctx.restore();
}

function drawHeader(ctx, view) {
  const { state } = view;
  const season = seasonForDay(state.day);
  ctx.save();
  ctx.fillStyle = '#fff8e7';
  ctx.fillRect(0, 0, VIEW_W, LAYOUT.headerH);
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(0, LAYOUT.headerH - 4, VIEW_W, 4);

  ctx.fillStyle = '#3d7a2e';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Sunnybrook Garden', 20, 40);
  ctx.fillStyle = '#5b4632';
  ctx.font = '15px sans-serif';
  ctx.fillText('grow · water · harvest', 268, 40);

  // Day + season chip.
  ctx.fillStyle = season.season.accent;
  roundRect(ctx, 470, 12, 190, 40, 20);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${state.day} · ${season.season.name}`, 565, 38);

  // Coins.
  ctx.fillStyle = '#f7c948';
  ctx.beginPath();
  ctx.arc(700, 32, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c89b1e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#7a5b00';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('c', 700, 37);
  ctx.fillStyle = '#3d2f22';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${state.coins} coins`, 722, 39);

  // Weather now.
  drawWeatherIcon(ctx, state.weather, 880, 32, 34);
  ctx.fillStyle = '#3d2f22';
  ctx.font = '15px sans-serif';
  ctx.fillText(WEATHERS[state.weather].label, 902, 37);

  // Help + mute buttons.
  for (const [label, bx] of [['?', 1060], ['♪', 1110]]) {
    roundRect(ctx, bx, 12, 40, 40, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#d9c49a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#5b4632';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label === '♪' && view.muted ? '✕' : label, bx + 20, 39);
  }
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#8a6d4b';
  ctx.textAlign = 'left';
  ctx.fillText('H help · M sound', 1170, 30);
  ctx.fillText('N end day', 1170, 48);
  ctx.restore();
}

function drawBottomBar(ctx, view) {
  const { state } = view;
  const B = LAYOUT.bottom;
  ctx.save();
  roundRect(ctx, B.x, B.y, B.w, B.h, 14);
  ctx.fillStyle = '#fff8e7';
  ctx.fill();
  ctx.strokeStyle = '#d9c49a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Log lines.
  ctx.fillStyle = '#5b4632';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  const lines = state.log.length > 0 ? state.log : ['Welcome to Sunnybrook! Buy seeds, plant them, keep the soil wet.'];
  lines.slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, B.x + 16, B.y + 24 + i * 22);
  });
  if (view.toast) {
    ctx.fillStyle = '#2f7d33';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(view.toast, B.x + 16, B.y + 60);
  }

  // End Day button.
  const bx = B.x + B.w - 190;
  const by = B.y + 12;
  roundRect(ctx, bx, by, 174, 48, 12);
  ctx.fillStyle = '#2f7d33';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('End Day  →  (N)', bx + 87, by + 31);
  ctx.restore();
}

function drawRain(ctx, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(91,141,217,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i += 1) {
    const x = ((i * 173 + time * 0.35) % 1300) - 10;
    const y = ((i * 97 + time * 0.9) % 820) - 10;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 14);
    ctx.stroke();
  }
  ctx.restore();
}

/** Floating "+12c" texts and water droplets. */
function drawParticles(ctx, particles) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const p of particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    if (p.kind === 'drop') {
      ctx.fillStyle = '#5b8dd9';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color ?? '#2f7d33';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(p.text, p.x, p.y);
    }
  }
  ctx.restore();
}

function drawDaySummary(ctx, view) {
  const s = view.summary;
  ctx.save();
  ctx.fillStyle = 'rgba(40,30,15,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 560;
  const h = 420;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = '#fff8e7';
  ctx.fill();
  ctx.strokeStyle = '#8a5a2e';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#3d7a2e';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${s.day} — ${s.season}`, VIEW_W / 2, y + 48);
  ctx.fillStyle = '#5b4632';
  ctx.font = '15px sans-serif';
  ctx.fillText(s.seasonDone ? 'A new season begins!' : `Day ${s.dayInSeason} of 7 in ${s.season}`, VIEW_W / 2, y + 74);

  const lines = [];
  if (s.rained) lines.push('Rain fell overnight — every bed is soaked.');
  else lines.push(`Today's weather: ${WEATHERS[s.weather].label}.`);
  if (s.grown.length > 0) lines.push(`Grew overnight: ${s.grown.join(', ')}.`);
  if (s.harvested > 0) lines.push(`You harvested ${s.harvested} crop${s.harvested > 1 ? 's' : ''} yesterday.`);
  if (s.thirsty.length > 0) lines.push(`Thirsty and stalled: ${s.thirsty.join(', ')} — water them!`);
  if (s.wilted.length > 0) lines.push(`Wilted away: ${s.wilted.join(', ')} — clear those beds.`);
  if (lines.length === 0) lines.push('A quiet night in the garden.');
  lines.push(`Season earnings: ${s.seasonEarned}c of ${s.seasonGoal}c goal.`);

  ctx.textAlign = 'left';
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#3d2f22';
  lines.forEach((line, i) => {
    ctx.fillText('•  ' + line, x + 36, y + 112 + i * 28);
  });

  const bx = VIEW_W / 2 - 130;
  const by = y + h - 76;
  roundRect(ctx, bx, by, 260, 52, 12);
  ctx.fillStyle = '#2f7d33';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Start Day ${s.day}  →`, VIEW_W / 2, by + 33);
  ctx.restore();
}

function drawHelp(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(40,30,15,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 620;
  const h = 460;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = '#fff8e7';
  ctx.fill();
  ctx.strokeStyle = '#8a5a2e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#3d7a2e';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('How to play Sunnybrook Garden', VIEW_W / 2, y + 46);
  const rows = [
    ['Buy seeds', 'Click a seed card — it buys one seed and selects it.'],
    ['Plant', 'With the Trowel (Q), click an empty bed.'],
    ['Water', 'With the Watering can (W), click a bed to soak its soil.'],
    ['Harvest', 'With the Basket (E), click a READY! crop to sell it.'],
    ['Growth', 'Crops grow overnight only if their soil is wet enough.'],
    ['Seasons', 'Each season lasts 7 days. Its bonus crop sells for +50%.'],
    ['Weather', 'Rain waters every bed for free. Watch the forecast!'],
    ['Wilting', 'Ripe crops left 2 days wilt — click to clear the bed.'],
    ['Keys', '1–6 seeds · Q/W/E tools · N end day · M sound · H help'],
  ];
  ctx.textAlign = 'left';
  rows.forEach(([head, body], i) => {
    const ry = y + 84 + i * 38;
    ctx.fillStyle = '#5b4632';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(head, x + 36, ry);
    ctx.fillStyle = '#3d2f22';
    ctx.font = '14px sans-serif';
    ctx.fillText(body, x + 170, ry);
  });
  ctx.fillStyle = '#8a6d4b';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press H or click ? to close', VIEW_W / 2, y + h - 20);
  ctx.restore();
}

/** Draw the whole scene for the current view. */
export function render(ctx, view, time) {
  const { state } = view;
  const season = seasonForDay(state.day);
  // Sky + grass.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, season.season.sky);
  sky.addColorStop(0.55, '#cfe8b0');
  sky.addColorStop(1, season.season.grass);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawHeader(ctx, view);
  drawSeedShop(ctx, view);
  // Garden ground.
  ctx.save();
  roundRect(ctx, LAYOUT.garden.x - 8, LAYOUT.garden.y - 8, LAYOUT.garden.w + 16, LAYOUT.garden.h + 16, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fill();
  ctx.restore();
  for (let i = 0; i < state.plots.length; i += 1) {
    drawPlot(ctx, state, i, view.hoverPlot === i);
  }
  drawCalendarPanel(ctx, view);
  drawHarvestPanel(ctx, view);
  drawBottomBar(ctx, view);

  if (state.weather === 'rainy') drawRain(ctx, time);
  drawParticles(ctx, view.particles);

  // Watering can follows the cursor when it is the active tool.
  if (view.tool === 'water' && view.mouse.inside && view.screen === 'play') {
    drawWateringCan(ctx, view.mouse.x + 14, view.mouse.y - 6, 30);
    if (view.hoverPlot >= 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(91,141,217,0.8)';
      for (let i = 0; i < 3; i += 1) {
        const dx = (i - 1) * 10;
        ctx.beginPath();
        ctx.arc(view.mouse.x + 52 + dx, view.mouse.y + 26 + ((time / 90 + i * 7) % 14), 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  if (view.screen === 'summary' && view.summary) drawDaySummary(ctx, view);
  if (view.helpOpen) drawHelp(ctx);
}
