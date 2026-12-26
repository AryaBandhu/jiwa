// Draw every mark on the real overlay page, without showing a window or
// touching the pointer. Pass a folder to save the pictures.
const { app, BrowserWindow } = require("electron");
const { mkdtempSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const assert = require("node:assert/strict");
const { setTimeout: wait } = require("node:timers/promises");
app.setPath("userData", mkdtempSync(join(tmpdir(), "jiwa-pen-")));
const out = process.argv[2];
const size = { width: 1280, height: 720 };
// A stand-in for the app underneath, in the overlay's own 0 to 1000 units.
const page = [
  ["File", 20, 20, 60, 40],
  ["Search", 380, 20, 240, 50],
  ["Share", 900, 20, 80, 50],
  ["Formulas", 230, 110, 90, 45],
  ["Insert Function", 60, 230, 130, 70],
  ["Total", 560, 420, 160, 60],
  ["Cancel", 700, 910, 100, 60],
  ["Save", 860, 910, 100, 60],
];
const at = (name) => {
  const [, x, y, w, h] = page.find(([label]) => label === name);
  return { x, y, w, h };
};
const scenes = {
  pen: [
    { action: "circle", ...at("Share"), text: "Yahan click karo" },
    { action: "underline", ...at("Formulas") },
    { action: "arrow", ...at("Total"), text: "Ye total hai" },
    { action: "highlight", ...at("Insert Function"), text: "VLOOKUP yahan hai" },
    { action: "circle", ...at("Save") },
  ],
  steps: [
    { action: "step", ...at("Formulas"), text: "Pehle Formulas kholo" },
    { action: "step", ...at("Insert Function"), text: "Phir Insert Function" },
    { action: "step", ...at("Save"), text: "Aur Save karo" },
    { action: "line", x: 300, y: 800, x2: 560, y2: 600 },
    { action: "arrow", x: 930, y: 75, x2: 760, y2: 250, text: "Share" },
  ],
  spotlight: [
    { action: "spotlight", ...at("File") },
    { action: "spotlight", ...at("Search"), text: "यहाँ लिखो" },
  ],
};
app
  .whenReady()
  .then(async () => {
    const win = new BrowserWindow({
      ...size,
      show: false,
      frame: false,
      webPreferences: {
        preload: join(__dirname, "../app/preload.js"),
        sandbox: true,
        contextIsolation: true,
        backgroundThrottling: false,
        offscreen: true,
      },
    });
    const run = (code) => win.webContents.executeJavaScript(code);
    await win.loadFile(join(__dirname, "../app/overlay.html"));
    for (const [name, steps] of Object.entries(scenes)) {
      win.webContents.send("clear");
      await wait(50);
      await run(`(() => {
        document.body.style.background = "#f3f5f9";
        for (const [name, x, y, w, h] of ${JSON.stringify(page)}) {
          const el = document.createElement("div");
          el.textContent = name;
          el.style.cssText = "position:absolute;display:grid;place-items:center;" +
            "background:#fff;border:1px solid #c3cad6;font:15px system-ui;" +
            "left:" + x / 10 + "vw;top:" + y / 10 + "vh;width:" + w / 10 +
            "vw;height:" + h / 10 + "vh";
          document.body.append(el);
        }
      })()`);
      for (const step of steps) win.webContents.send("mark", step);
      await wait(700);
      const marks = await run(`[...document.querySelectorAll(".mark")].map((el) => {
        const span = el.querySelector("span")?.getBoundingClientRect();
        const strokes = [...el.querySelectorAll("path, line")].map((p) => {
          const b = p.getBoundingClientRect();
          return [b.left, b.top, b.right, b.bottom];
        });
        return { kind: el.className, number: el.querySelector("b")?.textContent,
          span: span && [span.left, span.top, span.right, span.bottom], strokes };
      })`);
      const expected =
        name === "spotlight" ? 1 : steps.length;
      assert.equal(marks.length, expected, name);
      for (const [i, { kind, span, strokes }] of marks.entries()) {
        for (const [l, t, r, b] of [...strokes, ...(span ? [span] : [])])
          assert(
            l >= -8 && t >= -8 && r <= size.width + 8 && b <= size.height + 8,
            name + " " + kind + " leaves the screen",
          );
        const step = steps[steps.length - expected + i];
        if (!span || !step.w) continue;
        // Words must never cover the control they explain.
        const [l, t, r, b] = [
          (step.x * size.width) / 1000,
          (step.y * size.height) / 1000,
          ((step.x + step.w) * size.width) / 1000,
          ((step.y + step.h) * size.height) / 1000,
        ];
        assert(
          span[2] <= l || span[0] >= r || span[3] <= t || span[1] >= b,
          name + " " + kind + " caption covers its target",
        );
      }
      if (name === "steps")
        assert.deepEqual(
          marks.map((m) => m.number).filter(Boolean),
          ["1", "2", "3"],
        );
      if (out)
        writeFileSync(
          join(out, "pen-" + name + ".png"),
          (await win.webContents.capturePage()).toPNG(),
        );
    }
    // The ring around a click removes itself on time.
    win.webContents.send("clear");
    await wait(50);
    win.webContents.send("mark", {
      action: "pulse",
      x: 200,
      y: 200,
      duration: 110,
    });
    await wait(40);
    assert.equal(await run(`document.querySelectorAll(".pulse").length`), 1);
    await wait(140);
    assert.equal(await run(`document.querySelectorAll(".pulse").length`), 0);
    console.log("Pen check passed");
    app.exit(0);
  })
  .catch((error) => {
    console.error(error);
    app.exit(1);
  });
