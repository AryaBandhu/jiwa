// Shapes for the pen that draws over other apps. Only numbers come in and only
// SVG path data goes out, so the overlay and the tests share this file.
// `box` is the thing being pointed at, in overlay pixels. It may have no size.
const penEdge = 6;
const penClamp = (value, low, high) =>
  Math.max(low, Math.min(value, Math.max(low, high)));
const penRound = (n) => Math.round(n * 10) / 10;
const penPoint = (x, y) => penRound(x) + " " + penRound(y);

// The room a shape needs around its target, kept on the screen.
function around({ x, y, w, h }, pad, view) {
  const left = penClamp(x - pad, penEdge, view.width - penEdge);
  const top = penClamp(y - pad, penEdge, view.height - penEdge);
  return {
    x: left,
    y: top,
    w: Math.max(1, penClamp(x + w + pad, left, view.width - penEdge) - left),
    h: Math.max(1, penClamp(y + h + pad, top, view.height - penEdge) - top),
  };
}

// One loop of a pen. The end passes the start slightly, as a hand's does.
function circlePath(box, view) {
  const pad = 10 + Math.min(16, Math.min(box.w, box.h) * 0.25);
  const r = around(box, pad, view);
  const cx = r.x + r.w / 2,
    cy = r.y + r.h / 2;
  const points = [];
  const from = -2.2,
    turn = Math.PI * 2 + 0.35;
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const a = from + turn * t;
    // Start a little inside the loop and finish on its edge.
    const grow = 0.95 + 0.05 * Math.min(1, t * 3);
    points.push(
      penPoint(
        penClamp(cx + (r.w / 2) * grow * Math.cos(a), 2, view.width - 2),
        penClamp(cy + (r.h / 2) * grow * Math.sin(a), 2, view.height - 2),
      ),
    );
  }
  return { bounds: r, paths: ["M" + points.join("L")] };
}

function underlinePath(box, view) {
  const y = penClamp(box.y + box.h + 5, penEdge, view.height - penEdge);
  const left = penClamp(box.x - 2, penEdge, view.width - penEdge);
  const right = penClamp(box.x + box.w + 2, left + 1, view.width - penEdge);
  const w = right - left;
  const sag = Math.min(4, w * 0.02);
  return {
    bounds: { x: left, y: box.y, w, h: Math.max(1, y - box.y) },
    paths: [
      `M${penPoint(left, y)}Q${penPoint(left + w / 2, y + sag)} ${penPoint(right, y - 1)}`,
    ],
  };
}

// The tip stops at the edge of the target, so the arrow never covers its name.
// Without a tail the shaft comes from the side of the screen with more room.
function arrowPath(box, view, tail) {
  const cx = box.x + box.w / 2,
    cy = box.y + box.h / 2;
  const end = tail
    ? { x: tail.x, y: tail.y }
    : {
        x: cx + (cx < view.width / 2 ? 1 : -1) * (box.w / 2 + 96),
        y: cy + (cy < view.height / 2 ? 1 : -1) * (box.h / 2 + 84),
      };
  end.x = penClamp(end.x, penEdge, view.width - penEdge);
  end.y = penClamp(end.y, penEdge, view.height - penEdge);
  let dx = end.x - cx,
    dy = end.y - cy;
  let length = Math.hypot(dx, dy);
  if (length < 1) {
    dx = 0;
    dy = length = 1;
  }
  dx /= length;
  dy /= length;
  // Distance from the middle of the target to its edge along the shaft.
  const reach = Math.min(
    dx ? box.w / 2 / Math.abs(dx) : Infinity,
    dy ? box.h / 2 / Math.abs(dy) : Infinity,
  );
  const gap = Math.min(length * 0.6, reach + (box.w || box.h ? 7 : 3));
  const tip = { x: cx + dx * gap, y: cy + dy * gap };
  const shaft = Math.hypot(end.x - tip.x, end.y - tip.y);
  const bend = Math.min(22, shaft * 0.16);
  const mid = {
    x: (tip.x + end.x) / 2 - dy * bend,
    y: (tip.y + end.y) / 2 + dx * bend,
  };
  // The head follows the curve where it lands, not the straight line.
  const angle = Math.atan2(mid.y - tip.y, mid.x - tip.x);
  const size = Math.max(9, Math.min(17, shaft * 0.3));
  const barb = (turn) =>
    penPoint(
      tip.x + Math.cos(angle + turn) * size,
      tip.y + Math.sin(angle + turn) * size,
    );
  return {
    bounds: { x: end.x, y: end.y, w: 1, h: 1 },
    above: end.y < tip.y,
    paths: [
      `M${penPoint(end.x, end.y)}Q${penPoint(mid.x, mid.y)} ${penPoint(tip.x, tip.y)}`,
      `M${barb(0.5)}L${penPoint(tip.x, tip.y)}L${barb(-0.5)}`,
    ],
  };
}
if (typeof module !== "undefined")
  module.exports = { around, circlePath, underlinePath, arrowPath };
