// Cross-packaging needs the destination's optional Koffi dependency too.
const { existsSync } = require("node:fs");
const { join } = require("node:path");
const { verifySources } = require("./verify-sources");
module.exports = async ({
  appOutDir,
  electronPlatformName,
  arch,
  packager,
}) => {
  const cpu = require("builder-util").Arch[arch];
  const root =
    electronPlatformName === "darwin"
      ? join(
          appOutDir,
          packager.appInfo.productFilename + ".app",
          "Contents",
          "Resources",
        )
      : join(appOutDir, "resources");
  const pkgBuild = require("../package.json").build;
  const platKey =
    electronPlatformName === "darwin"
      ? "mac"
      : electronPlatformName === "win32"
        ? "win"
        : electronPlatformName;
  const external =
    electronPlatformName === "linux"
      ? ["assets/icon.png", "packaging/omarchy/opensky.lua"].filter((file) =>
          existsSync(join(packager.projectDir, file)),
        )
      : [];
  const extraResources = [
    ...(packager.config?.extraResources || pkgBuild.extraResources || []),
    ...(packager.config?.[platKey]?.extraResources ||
      pkgBuild[platKey]?.extraResources ||
      []),
  ];
  const entries = verifySources(
    join(root, "app.asar"),
    packager.projectDir,
    external,
    extraResources,
  );
  const packaged = JSON.parse(
    require("@electron/asar").extractFile(
      join(root, "app.asar"),
      "package.json",
    ),
  );
  if (packaged.version !== require("../package.json").version)
    throw Error("Packaged Jiwa version does not match the release.");
  const extra = entries.find(
    (s) => !/^\/(app|assets|node_modules|package\.json)(\/|$)/.test(s),
  );
  if (extra || !entries.includes("/app/main.js"))
    throw Error(
      "Unexpected package contents: " + (extra || "missing app/main.js"),
    );
  const buildTool = entries.find((s) =>
    /\/node_modules\/(?:@electron\/asar|electron-builder|electron-winstaller|glob)\/package\.json$/.test(
      s,
    ),
  );
  if (buildTool)
    throw Error("Unexpected build dependency in app: " + buildTool);
  for (const file of [
    "/app/audio.js",
    "/app/mic-input.js",
    "/app/mic-check.js",
    "/app/bar-bounds.js",
    "/app/gateway-url.js",
    "/app/chat-stream.js",
    "/app/controls/worker.js",
    "/app/controls/review-preload.js",
    "/app/controls/review.html",
    "/app/controls/review.css",
    "/app/setup.html",
    "/app/setup-preload.js",
    "/app/helper.html",
    "/app/coach.html",
    "/app/menu.html",
    "/app/menu-preload.js",
    "/app/tokens.css",
    "/app/controls/mac.js",
    "/app/controls/linux.js",
    "/app/controls/windows.js",
    "/app/label-worker.js",
    "/node_modules/tesseract-wasm/dist/tesseract-core.wasm",
    "/node_modules/tesseract-wasm/dist/tesseract-core-fallback.wasm",
    "/node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
  ]) {
    if (!entries.includes(file))
      throw Error("Missing application file: " + file);
  }
  if (electronPlatformName === "linux") {
    if (!existsSync(join(root, "app.asar.unpacked", "app", "gnome-portal.py")))
      throw Error(
        "The GNOME desktop portal helper must be available to Python.",
      );
    return;
  }
  if (electronPlatformName === "win32") {
    for (const unpacked of [
      "wake.json",
      "wake.ps1",
      "dictate.ps1",
      "speak.ps1",
    ]) {
      if (!existsSync(join(root, "app.asar.unpacked", "app", unpacked)))
        throw Error("Missing unpacked Windows helper file: app/" + unpacked);
    }
  }
  // Jiwa ships without the bundled whisper and llama servers: voice goes
  // straight to the live AI, and Windows speech handles Hey Jiwa.
  const name = "koffi-" + electronPlatformName + "-" + cpu;
  if (
    !existsSync(
      join(
        root,
        "app.asar.unpacked",
        "node_modules",
        "@koromix",
        name,
        electronPlatformName + "_" + cpu,
        "koffi.node",
      ),
    )
  )
    throw Error(
      "Missing " +
        name +
        ". Install dependencies on the target platform before packaging.",
    );
};
