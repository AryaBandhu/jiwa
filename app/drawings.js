const { isMark } = require("./marks");

// The windows Jiwa draws on: a clear sheet over the whole screen, and where
// Windows allows it a small one that only shows the ring around a click.
// Showing a hidden sheet took about 250 ms on a high-resolution laptop, so it
// opens when a request begins and stays for a while, empty and click-through.
const ringSize = 60;
class Drawings {
  constructor({
    bounds,
    // Linux desktops treat a window that stays open differently.
    stays = process.platform !== "linux",
    linger = 10000,
    expire = 7000,
    now = () => performance.now(),
  }) {
    Object.assign(this, { bounds, stays, linger, expire, now });
    this.marked = false;
    this.drawing = this.count = 0;
    this.drawnAt = -Infinity;
  }
  attach(sheet, ring = null) {
    this.sheet = sheet;
    this.ring = ring;
  }
  get ready() {
    return !!this.sheet && !this.sheet.isDestroyed();
  }
  // Called as soon as someone starts to ask for something.
  prepare() {
    if (!this.stays || !this.ready) return;
    if (!this.sheet.isVisible()) {
      this.sheet.setBounds(this.bounds());
      this.sheet.showInactive();
    }
    this.rest();
  }
  rest() {
    clearTimeout(this.cooling);
    this.cooling = setTimeout(() => {
      if (this.ready && !this.marked) this.sheet.hide();
    }, this.linger);
    this.cooling.unref?.();
  }
  mark(step) {
    if (!this.ready) return;
    // An empty sheet can still be on a display that has since changed.
    if (!this.marked || !this.sheet.isVisible())
      this.sheet.setBounds(this.bounds());
    this.sheet.showInactive();
    this.sheet.webContents.send("mark", step);
    this.marked = true;
    if (isMark(step)) {
      this.drawing = ++this.count;
      this.drawnAt = this.now();
    }
    clearTimeout(this.expiring);
    if (step.action !== "numbers")
      this.expiring = setTimeout(() => this.clear(), this.expire);
  }
  clear() {
    clearTimeout(this.expiring);
    this.marked = false;
    this.drawing = 0;
    if (!this.ready) return;
    if (this.stays && this.sheet.isVisible()) this.rest();
    else this.sheet.hide();
    this.sheet.webContents.send("clear");
  }
  close() {
    for (const timer of [this.cooling, this.expiring, this.ringing])
      clearTimeout(timer);
  }
  // Which drawing a screenshot taken now shows. The screen stream runs a
  // little behind, so a new drawing isn't in it yet.
  shown() {
    return this.drawing && this.now() - this.drawnAt > 150 ? this.drawing : 0;
  }
  // The ring around a click, in screen coordinates. Its window is left out of
  // every screenshot, so nobody has to wait for it to fade. False if this
  // computer can't do that, and the caller has to use the sheet and wait.
  click({ x, y }, duration = 230) {
    const { ring } = this;
    if (!ring || ring.isDestroyed()) return false;
    ring.setBounds({
      x: Math.round(x - ringSize / 2),
      y: Math.round(y - ringSize / 2),
      width: ringSize,
      height: ringSize,
    });
    ring.showInactive();
    ring.webContents.send("mark", {
      action: "pulse",
      x: ringSize / 2,
      y: ringSize / 2,
      duration,
    });
    clearTimeout(this.ringing);
    this.ringing = setTimeout(() => {
      if (!ring.isDestroyed()) ring.hide();
    }, duration + 80);
    return true;
  }
}
// Windows 10 version 2004 can leave a window out of screenshots. An older one
// would show a black square there instead.
const hidesFromScreenshots = (
  platform = process.platform,
  version = process.getSystemVersion?.() ?? "",
) =>
  platform === "win32" && Number(/^\d+\.\d+\.(\d+)/.exec(version)?.[1]) >= 19041;
module.exports = { Drawings, hidesFromScreenshots, ringSize };
