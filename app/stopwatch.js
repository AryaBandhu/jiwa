// Where the time of a request goes: waiting for the AI, reading the screen or
// moving the mouse. Numbers only. It never sees a command, a name or a
// picture, stays in memory, and is gone when Jiwa quits.
const keep = 50;
const median = (list) => {
  const sorted = [...list].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
class Stopwatch {
  constructor(now = () => performance.now()) {
    this.now = now;
    this.clear();
  }
  clear() {
    this.from = this.running = null;
    this.looking = 0;
    this.runs = [];
  }
  // The person's words. Live speech reports them many times while they talk,
  // so the last report counts, unless an action is already running.
  asked() {
    if (this.running) return;
    this.from = this.now();
    this.looking = 0;
  }
  // Time spent reading the screen while the person waits for an action.
  looked(ms) {
    if (this.from != null && !this.running) this.looking += ms;
  }
  started(local) {
    if (this.running) return;
    const at = this.now();
    this.running = {
      local: !!local,
      wait: this.from == null ? null : at - this.from,
      look: this.looking,
      at,
    };
  }
  ended(completed = true) {
    const { running } = this;
    if (!running) return;
    this.running = null;
    this.from = running.wait == null ? null : this.now();
    this.looking = 0;
    // Ignore failed attempts and work nobody asked for, such as a scheduled task.
    if (!completed || running.wait == null) return;
    // Split each observation before taking medians. The middle wait and
    // middle screen time can come from different requests.
    const look = Math.min(running.look, running.wait);
    this.runs.push({
      local: running.local,
      wait: running.wait - look,
      look,
      act: this.from - running.at,
    });
    if (this.runs.length > keep) this.runs.shift();
  }
  // The request is over. What comes next waits for the person, not for Jiwa.
  idle() {
    if (!this.running) this.from = null;
  }
  summary() {
    if (!this.runs.length) return null;
    const round = (ms) => Math.round(ms);
    const last = this.runs.at(-1);
    const of = (local) => {
      const list = this.runs.filter((run) => run.local === local);
      return list.length
        ? {
            count: list.length,
            wait: round(median(list.map((run) => run.wait))),
            look: round(median(list.map((run) => run.look))),
            act: round(median(list.map((run) => run.act))),
          }
        : null;
    };
    return {
      last: {
        local: last.local,
        wait: round(last.wait),
        look: round(last.look),
        act: round(last.act),
      },
      local: of(true),
      ai: of(false),
    };
  }
}
module.exports = { Stopwatch };
