// Mouse and keyboard input: hit-testing the seed cards, tool belt, beds,
// buttons and panels, and turning them into garden actions.
import { CROPS } from './crops.js';
import { LAYOUT, VIEW_W, VIEW_H, plotAtPoint, plotRect } from './render.js';
import { PLOT_COLS } from './garden.js';

/** Canvas coordinates of a pointer event (canvas is shown at native size). */
export function pointerPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

export function seedCardRect(index) {
  const L = LAYOUT.left;
  return { x: L.x + 10, y: L.y + 56 + index * 86, w: L.w - 20, h: 78 };
}

export function toolRect(index) {
  const L = LAYOUT.left;
  const y = L.y + 56 + CROPS.length * 86 + 6;
  const tw = (L.w - 20 - 12) / 3;
  return { x: L.x + 10 + index * (tw + 6), y: y + 22, w: tw, h: 58 };
}

export function endDayButtonRect() {
  const B = LAYOUT.bottom;
  return { x: B.x + B.w - 190, y: B.y + 12, w: 174, h: 48 };
}

export function summaryButtonRect() {
  return { x: VIEW_W / 2 - 130, y: (VIEW_H - 420) / 2 + 420 - 76, w: 260, h: 52 };
}

function inside(r, x, y) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

/**
 * What a click at canvas point (x, y) means. Returns an action object:
 * {kind:'seed', crop} | {kind:'tool', tool} | {kind:'plot', index} |
 * {kind:'endDay'} | {kind:'summaryOk'} | {kind:'help'} | {kind:'mute'} |
 * {kind:'none'}.
 */
export function clickAction(view, x, y) {
  // Header buttons.
  if (inside({ x: 1060, y: 12, w: 40, h: 40 }, x, y)) return { kind: 'help' };
  if (inside({ x: 1110, y: 12, w: 40, h: 40 }, x, y)) return { kind: 'mute' };
  if (view.helpOpen) return { kind: 'help' };
  if (view.screen === 'summary') {
    if (inside(summaryButtonRect(), x, y)) return { kind: 'summaryOk' };
    return { kind: 'none' };
  }
  for (let i = 0; i < CROPS.length; i += 1) {
    if (inside(seedCardRect(i), x, y)) return { kind: 'seed', crop: CROPS[i].id };
  }
  const tools = ['plant', 'water', 'harvest'];
  for (let i = 0; i < tools.length; i += 1) {
    if (inside(toolRect(i), x, y)) return { kind: 'tool', tool: tools[i] };
  }
  if (inside(endDayButtonRect(), x, y)) return { kind: 'endDay' };
  const plot = plotAtPoint(x, y);
  if (plot >= 0) return { kind: 'plot', index: plot };
  return { kind: 'none' };
}

/** Which bed (if any) the pointer is over, for the hover highlight. */
export function hoverPlotAt(x, y) {
  return plotAtPoint(x, y);
}

export { plotRect, PLOT_COLS };
