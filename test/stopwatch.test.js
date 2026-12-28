const test = require("node:test");
const assert = require("node:assert/strict");
const { Stopwatch } = require("../app/stopwatch");

function watch() {
  let now = 0;
  const w = new Stopwatch(() => now);
  return { w, pass: (ms) => (now += ms) };
}
test("a request is split into waiting, reading the screen and acting", () => {
  const { w, pass } = watch();
  assert.equal(w.summary(), null);
  w.asked();
  pass(80);
  w.looked(80);
  pass(920);
  w.started(false);
  pass(200);
  w.looked(50); // Checks made by the action belong to the action.
  w.ended();
  assert.deepEqual(w.summary(), {
    last: { local: false, wait: 920, look: 80, act: 200 },
    local: null,
    ai: { count: 1, wait: 920, look: 80, act: 200 },
  });
  // The next step of the same task waits from the end of this one.
  pass(600);
  w.started(false);
  pass(100);
  w.ended();
  assert.equal(w.summary().last.wait, 600);
  assert.equal(w.summary().ai.wait, 760);
});

test("usual wait excludes each sample's own screen time before taking the median", () => {
  const { w, pass } = watch();
  for (const [total, screen] of [[1000, 900], [1100, 0], [3000, 2000]]) {
    w.asked();
    pass(total);
    w.looked(screen);
    w.started(false);
    w.ended();
  }
  assert.deepEqual(w.summary().ai, { count: 3, wait: 1000, look: 900, act: 0 });
  assert.equal(w.summary().last.wait, 1000);
});

test("live speech counts from the last words, and idle time never counts", () => {
  const { w, pass } = watch();
  w.asked();
  pass(3000);
  w.asked();
  pass(250);
  w.started(true);
  pass(10);
  w.ended();
  assert.equal(w.summary().local.wait, 250);
  w.idle();
  pass(60000);
  w.started(true);
  w.ended();
  assert.equal(w.summary().local.count, 1);
});

test("only the latest times are kept and clear() forgets them", () => {
  const { w, pass } = watch();
  for (let i = 0; i < 80; i++) {
    w.asked();
    pass(i);
    w.started(false);
    w.ended();
  }
  assert.equal(w.summary().ai.count, 50);
  w.clear();
  assert.equal(w.summary(), null);
});
