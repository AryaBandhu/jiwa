// Corner shapes follow the system, as in Opensky's other windows.
if (!/Mac/.test(navigator.platform))
  document.documentElement.classList.add("win");
const place = (el, left, top, width, height) =>
  Object.assign(el.style, {
    left: left + "px",
    top: top + "px",
    width: width + "px",
    height: height + "px",
  });
function add(action) {
  const el = document.createElement("div");
  el.className = "mark " + action;
  document.body.append(el);
  return el;
}
// A box stands a little outside its target, but never off the screen.
function drawBox(el, x, y, w, h) {
  const edge = 4;
  const left = Math.max(edge, x - 10);
  const top = Math.max(edge, y - 10);
  const right = Math.min(innerWidth - edge, x + w + 10);
  const bottom = Math.min(innerHeight - edge, y + h + 10);
  place(el, left, top, Math.max(0, right - left), Math.max(0, bottom - top));
}
function drawLine(el, x, y, w, h, flip) {
  place(el, x, y, w, h);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", "100%");
  svg.innerHTML = flip
    ? '<line x2="100%" y1="100%"/>'
    : '<line x2="100%" y2="100%"/>';
  el.append(svg);
}
// A stroke that draws itself from its start, white edge and color together.
function drawPen(el, { bounds, paths, above }, text) {
  place(el, bounds.x, bounds.y, bounds.w, bounds.h);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", innerWidth);
  svg.setAttribute("height", innerHeight);
  Object.assign(svg.style, { left: -bounds.x + "px", top: -bounds.y + "px" });
  for (const layer of ["edge", "ink"])
    for (const [i, d] of paths.entries()) {
      const path = document.createElementNS(svg.namespaceURI, "path");
      path.setAttribute("class", layer + (i ? " tip" : ""));
      path.setAttribute("pathLength", "1");
      path.setAttribute("d", d);
      svg.append(path);
    }
  el.append(svg);
  if (text) placeCaption(el, text, above);
}
// The number of a step is its order on the screen, so a model can't miscount.
function drawStep(el, box, text) {
  el.append(document.createElement("b"));
  el.firstChild.textContent = document.querySelectorAll(".mark.step").length;
  const view = { width: innerWidth, height: innerHeight };
  const r = around(box, box.w || box.h ? 6 : 0, view);
  place(el, r.x, r.y, r.w, r.h);
  el.classList.toggle("bare", !(box.w || box.h));
  if (text) placeCaption(el, text);
}
sky.on("clear", () => document.body.replaceChildren());
sky.on("mark", (s) => {
  if (s.action === "pointer") {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const tip = add("pointer");
    tip.innerHTML =
      '<svg viewBox="0 0 26 30" width="26" height="30"><path d="M3 2L23 16 14 17 10 27Z" fill="#1364da" stroke="white" stroke-linejoin="round" stroke-width="2"/></svg>';
    place(tip, -3, -2, 26, 30);
    tip.animate(
      s.path.map((p) => ({
        transform: "translate(" + p.x + "px," + p.y + "px)",
      })),
      { duration: s.duration, fill: "forwards" },
    );
    return;
  }
  if (s.action === "pulse") {
    const ring = add("pulse");
    place(ring, s.x - 22, s.y - 22, 44, 44);
    ring.animate(
      [
        { transform: "scale(.4)", opacity: 1 },
        { transform: "scale(1.2)", opacity: 0 },
      ],
      { duration: s.duration, easing: "ease-out", fill: "forwards" },
    ).onfinish = () => ring.remove();
    return;
  }
  if (s.action === "numbers") {
    document.body.replaceChildren();
    for (const [i, { x, y }] of s.points.entries()) {
      const badge = add("number");
      badge.style.left = x + "px";
      badge.style.top = y + "px";
      badge.textContent = String(i + 1);
    }
    return;
  }
  const el = add(s.action);
  const x = (s.x * innerWidth) / 1000;
  const y = (s.y * innerHeight) / 1000;
  if (s.action === "label") {
    place(el, x, y, 0, 0);
    return placeLabel(el, s);
  }
  const w = ((s.w || 0) * innerWidth) / 1000;
  const h = ((s.h || 0) * innerHeight) / 1000;
  const view = { width: innerWidth, height: innerHeight };
  const box = { x, y, w, h };
  const tail = s.x2 != null && {
    x: (s.x2 * innerWidth) / 1000,
    y: (s.y2 * innerHeight) / 1000,
  };
  if (s.action === "circle") return drawPen(el, circlePath(box, view), s.text);
  if (s.action === "underline")
    return drawPen(el, underlinePath(box, view), s.text);
  if (s.action === "arrow")
    return drawPen(el, arrowPath(box, view, tail), s.text);
  if (s.action === "step") return drawStep(el, box, s.text);
  // Only one thing can be in the light. A second one would dim the first.
  if (s.action === "spotlight")
    for (const other of document.querySelectorAll(".mark.spotlight"))
      if (other !== el) other.remove();
  if (s.action === "line" && tail)
    drawLine(
      el,
      Math.min(x, tail.x),
      Math.min(y, tail.y),
      Math.abs(tail.x - x),
      Math.abs(tail.y - y),
      tail.x > x !== tail.y > y,
    );
  else if (s.action === "line") drawLine(el, x, y, w, h);
  else if (s.action === "highlight") place(el, x - 3, y - 2, w + 6, h + 4);
  else drawBox(el, x, y, w, h);
  if (s.text) placeCaption(el, s.text);
});
