const test = require("node:test");
const assert = require("node:assert/strict");
const { validate, tool } = require("../app/commands");
const { marks, isMark, placeMark } = require("../app/marks");
const {
  circlePath,
  underlinePath,
  arrowPath,
  around,
} = require("../app/pen");
const { controlMap } = require("../app/controls/map");
const { Guard, needsReview, mutates } = require("../app/controls/guard");

const bounds = { x: 0, y: 0, width: 1000, height: 1000 };
const control = (id, name, x, y, width = 80, height = 30) => ({
  id,
  name,
  role: "button",
  x,
  y,
  width,
  height,
});
const items = (...controls) => controlMap({ window: "w", controls }, bounds);

test("every mark is offered to the model and none of them is input", () => {
  const offered =
    tool.parameters.properties.steps.items.properties.action.enum;
  for (const action of marks) {
    assert(offered.includes(action), action);
    assert(isMark({ action }));
    assert.equal(mutates({ action }), false, action);
    assert.equal(needsReview({ action }), false, action);
  }
  for (const action of ["click", "type", "press", "scroll", "open", "wait"])
    assert.equal(isMark({ action }), false, action);
});

test("a mark needs a place: a region, a point or the name of a control", () => {
  for (const step of [
    { action: "circle", x: 10, y: 10, w: 50, h: 20 },
    { action: "circle", target: "Save" },
    { action: "highlight", target: "Save", x: 10, y: 10 },
    { action: "spotlight", target: "Save", x: 10, y: 10, w: 5, h: 5 },
    { action: "arrow", x: 10, y: 10 },
    { action: "arrow", x: 10, y: 10, x2: 300, y2: 5 },
    { action: "line", x: 500, y: 500, x2: 100, y2: 20 },
    { action: "line", x: 10, y: 10, w: 50, h: 1 },
    { action: "step", target: "Save", text: "Pehle yahan" },
    { action: "label", x: 5, y: 5, text: "Here" },
  ])
    assert.doesNotThrow(() => validate([{ ...step }]), JSON.stringify(step));
  for (const step of [
    { action: "circle" },
    { action: "circle", x: 10, y: 10 },
    { action: "circle", x: 10, y: 10, w: 0, h: 5 },
    { action: "underline", x: 900, y: 10, w: 200, h: 5 },
    { action: "arrow", x: 10 },
    { action: "arrow", target: "Save", x: 10 },
    { action: "arrow", x: 10, y: 10, x2: 30 },
    { action: "arrow", x: 10, y: 10, x2: 3000, y2: 1 },
    { action: "line", x: 10, y: 10 },
    { action: "line", target: "Save" },
    { action: "box", x: 10, y: 10, w: 20, h: 20, x2: 5, y2: 5 },
    { action: "step", x: -1, y: 5 },
    { action: "circle", x: 1, y: 1, w: 5, h: 5, text: { html: "x" } },
    { action: "label", x: 5, y: 5 },
  ])
    assert.throws(() => validate([{ ...step }]), JSON.stringify(step));
});

test("a named mark lands on the real control and keeps its caption", () => {
  const list = items(control("a", "Save", 400, 300), control("b", "Open", 40, 40));
  assert.deepEqual(
    placeMark({ action: "circle", target: "Save", text: "Yahan" }, list, bounds),
    {
      action: "circle",
      target: "Save",
      text: "Yahan",
      x: 400,
      y: 300,
      w: 80,
      h: 30,
    },
  );
  // The model was a little off.
  const near = placeMark(
    { action: "box", target: "Save", x: 385, y: 280, w: 60, h: 30 },
    list,
    bounds,
  );
  assert.deepEqual([near.x, near.y, near.w, near.h], [400, 300, 80, 30]);
  // A label points at the middle of the control, as it always has.
  const label = placeMark(
    { action: "label", target: "Save", x: 402, y: 302, text: "Save" },
    list,
    bounds,
  );
  assert.deepEqual([label.x, label.y, label.w], [440, 315, undefined]);
});

test("two controls with one name are told apart by position, never guessed", () => {
  const list = items(control("a", "Edit", 100, 100), control("b", "Edit", 100, 800));
  assert.equal(placeMark({ action: "circle", target: "Edit" }, list, bounds), null);
  assert.equal(
    placeMark(
      { action: "circle", target: "Edit", x: 90, y: 790, w: 60, h: 30 },
      list,
      bounds,
    ).y,
    800,
  );
});

test("an unknown name keeps the model's position, or draws nothing", () => {
  const step = { action: "circle", target: "Chart", x: 600, y: 600, w: 90, h: 90 };
  for (const list of [[], items(control("a", "Save", 10, 10))]) {
    assert.deepEqual(placeMark(step, list, bounds), step);
    assert.equal(placeMark({ action: "circle", target: "Chart" }, list, bounds), null);
    assert.equal(
      placeMark({ action: "circle", target: "Chart", x: 600, y: 600 }, list, bounds),
      null,
    );
    const arrow = { action: "arrow", target: "Chart", x: 600, y: 600 };
    assert.deepEqual(placeMark(arrow, list, bounds), arrow);
  }
});

function guard({ snapshot, active = () => "w" }) {
  return new Guard({
    bounds: () => bounds,
    access: { run: async () => snapshot(), close() {} },
    read: async () => "frame",
    approve: () => assert.fail("a drawing never asks"),
    activeWindow: active,
  });
}
test("placing a mark survives a broken reader and stops when cancelled", async () => {
  const step = { action: "circle", target: "Save", x: 1, y: 1, w: 9, h: 9 };
  const broken = guard({
    snapshot: () => {
      throw Error("busy");
    },
  });
  assert.deepEqual(await broken.placeMark(step), step);
  let release;
  const slow = guard({ snapshot: () => new Promise((r) => (release = r)) });
  const pending = slow.placeMark(step);
  slow.reset();
  release({ window: "w", controls: [control("a", "Save", 1, 1)] });
  await assert.rejects(pending, { name: "AbortError" });
});

test("a mark reads the controls again after the window has changed", async () => {
  let window = "w",
    y = 100;
  const g = guard({
    snapshot: () => ({ window, controls: [control("a", "Save", 100, y)] }),
    active: () => window,
  });
  await g.observe("frame");
  assert.equal((await g.placeMark({ action: "circle", target: "Save" })).y, 100);
  window = "other";
  y = 700;
  assert.equal((await g.placeMark({ action: "circle", target: "Save" })).y, 700);
});

const numbers = (path) => path.match(/-?\d+(?:\.\d+)?/g).map(Number);
test("pen strokes stay on the screen and off the target's middle", () => {
  const view = { width: 1280, height: 720 };
  for (const box of [
    { x: 600, y: 300, w: 90, h: 30 },
    { x: 0, y: 0, w: 40, h: 20 },
    { x: 1240, y: 700, w: 40, h: 20 },
    { x: 0, y: 0, w: 1280, h: 720 },
    { x: 640, y: 360, w: 0, h: 0 },
  ])
    for (const shape of [
      circlePath(box, view),
      underlinePath(box, view),
      arrowPath(box, view),
      arrowPath(box, view, { x: 5, y: 700 }),
    ])
      for (const path of shape.paths)
        for (const [i, n] of numbers(path).entries()) {
          assert(Number.isFinite(n));
          assert(
            n >= -25 && n <= (i % 2 ? view.height : view.width) + 25,
            JSON.stringify({ box, path }),
          );
        }
  const box = { x: 600, y: 300, w: 90, h: 30 };
  const [tipX, tipY] = numbers(arrowPath(box, view).paths[0]).slice(-2);
  assert(
    tipX < 600 || tipX > 690 || tipY < 300 || tipY > 330,
    "The arrow stops at the edge of the button",
  );
  const loop = numbers(circlePath(box, view).paths[0]);
  const xs = loop.filter((_, i) => !(i % 2));
  assert(Math.min(...xs) < 600 && Math.max(...xs) > 690);
  assert.deepEqual(around(box, 6, view), { x: 594, y: 294, w: 102, h: 42 });
});
