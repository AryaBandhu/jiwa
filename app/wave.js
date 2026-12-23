// The voice shape: a mountain ridge that rises with the real microphone level.
const hash = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash(i) * (1 - u) + hash(i + 1) * u;
};
function ridge(x, seed) {
  let value = 0;
  let size = 0.56;
  let rate = 1;
  for (let octave = 0; octave < 6; octave++) {
    value +=
      size * (1 - Math.abs(2 * noise(x * rate + seed + octave * 17) - 1));
    size *= 0.46;
    rate *= 2.07;
  }
  return value;
}
function readWaveColors(canvas) {
  const style = getComputedStyle(canvas);
  return [
    style.getPropertyValue("--color-ice"),
    style.getPropertyValue("--color-text"),
  ];
}
function drawWave(canvas, level, time, colors) {
  const ratio = Math.min(2, devicePixelRatio) || 1;
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!width || !height) return;
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(height * ratio);
  let palette = colors;
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    palette = readWaveColors(canvas);
  }
  palette ??= readWaveColors(canvas);
  const context = canvas.getContext("2d");
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  const base = height - 1.5;
  for (const [color, alpha, pace, stretch] of [
    [palette[0], 0.35, 1.7, 1.12],
    [palette[1], 0.95, 1, 0.85],
  ]) {
    context.beginPath();
    context.moveTo(0, base);
    for (let x = 0; x <= width; x += 2) {
      const edge = Math.sin((Math.PI * x) / width);
      const peak = ridge((x / width) * 4.5 + time / (900 * pace), 5 + pace * 9);
      context.lineTo(
        x,
        base - edge * (2 + peak * level * 23 * (height / 26)) * stretch,
      );
    }
    context.lineTo(width, base);
    context.closePath();
    context.globalAlpha = alpha;
    context.fillStyle = color;
    context.fill();
  }
  context.globalAlpha = 1;
  return palette;
}
// Draws only while the canvas is on screen. Levels arrive with the audio.
class Wave {
  constructor(canvas) {
    this.canvas = canvas;
    this.level = this.target = 0;
    this.colors = null;
    this.still = matchMedia("(prefers-reduced-motion: reduce)");
    this.scheme = matchMedia("(prefers-color-scheme: light)");
    this._onScheme = () => {
      this.colors = null;
    };
    this.scheme.addEventListener?.("change", this._onScheme);
  }
  set(level) {
    this.target = Math.max(0, Math.min(1, level));
  }
  start() {
    if (this.frame) return;
    this.colors = readWaveColors(this.canvas);
    const step = (time) => {
      if (this.still.matches) {
        this.frame = null;
        this.level = this.target;
        this.colors = drawWave(this.canvas, this.level, 0, this.colors);
        return;
      }
      this.level += (this.target - this.level) * 0.22;
      this.colors = drawWave(this.canvas, this.level, time, this.colors);
      this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = null;
    this.level = this.target = 0;
  }
}
// Speech sits between about -50 and -15 dB. Map that range to the ridge.
function loudness(bytes) {
  const view = ArrayBuffer.isView(bytes) ? bytes : new Uint8Array(bytes);
  const count = view.byteLength >> 1;
  if (!count) return 0;
  const data = new DataView(view.buffer, view.byteOffset, count * 2);
  let power = 0;
  for (let i = 0; i < count; i++) {
    const sample = data.getInt16(i * 2, true);
    power += sample * sample;
  }
  const db = 10 * Math.log10(power / count / 2 ** 30 + 1e-9);
  return Math.max(0, Math.min(1, (db + 52) / 36));
}
if (typeof module !== "undefined") module.exports = { loudness, ridge };
