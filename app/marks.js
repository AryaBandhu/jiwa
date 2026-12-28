const { aim, findLabel } = require("./controls/map");

// Everything Jiwa can draw over other apps. Drawing never sends input.
const regions = ["box", "circle", "underline", "highlight", "spotlight"];
const points = ["label", "arrow", "step"];
const marks = [...points, ...regions, "line"];
const isMark = (step) => marks.includes(step?.action);

const inRange = (n) => Number.isFinite(n) && n >= 0 && n <= 1000;
// A named mark can be placed on the real control, so it needs no position.
// Without a name the position has to be complete and on the screen.
function validateMark(s) {
  const { action, x, y, w, h, x2, y2, target, text } = s;
  if (text != null && (typeof text !== "string" || text.length > 5000))
    throw Error("Invalid text");
  const tail = x2 != null || y2 != null;
  if (tail) {
    if (!["line", "arrow"].includes(action) || ![x2, y2].every(inRange))
      throw Error("Invalid position");
  }
  const placed = [x, y].every(inRange);
  if (!placed) {
    if (target && action !== "line" && x == null && y == null) return;
    throw Error("Invalid position");
  }
  const sized = w != null || h != null;
  if (action === "line" ? !tail : regions.includes(action) && !(target && !sized))
    if (![w, h].every((n) => Number.isFinite(n) && n > 0))
      throw Error("Invalid region");
  if (sized) {
    if (
      ![w ?? 0, h ?? 0].every((n) => Number.isFinite(n) && n >= 0) ||
      x + (w ?? 0) > 1000 ||
      y + (h ?? 0) > 1000
    )
      throw Error("Invalid region");
  }
}

// Move a mark onto the control it names, using the same matching as a click.
// A position narrows the search and is kept when nothing nearby has that name.
// Returns null if there is neither a match nor a position to fall back on.
function placeMark(step, items, bounds) {
  if (!step.target || step.action === "line") return step;
  const region = regions.includes(step.action);
  const at = step.x != null;
  let item;
  if (at) {
    const found = aim(
      items,
      {
        target: step.target,
        x: step.x + (step.w ?? 0) / 2,
        y: step.y + (step.h ?? 0) / 2,
      },
      bounds,
    );
    item = found?.named ? found.item : null;
  } else item = findLabel(items, { label: step.target });
  if (!item) return !at || (region && step.w == null) ? null : step;
  return step.action === "label"
    ? { ...step, x: item.x, y: item.y }
    : { ...step, x: item.left, y: item.top, w: item.w, h: item.h };
}
module.exports = { marks, regions, isMark, validateMark, placeMark };
