const test = require("node:test");
const assert = require("node:assert/strict");
const { MartLLM, martllmModels } = require("../app/martllm");
const { recognize } = require("../app/ai");
const {
  availableKey,
  defaults,
  readKey,
  saveConfig,
} = require("../app/providers");

const base = "https://api.martllm.com/v1";
const model = defaults.martllm;
const entry = (id, extra = {}) => ({
  id,
  type: "chat",
  available: true,
  architecture: {
    input_modalities: ["text", "image"],
    output_modalities: ["text"],
  },
  supported_parameters: ["tools", "tool_choice"],
  ...extra,
});

test("the MartLLM catalogue keeps chat models that see and call tools", async () => {
  const list = await martllmModels(async (url, options) => {
    assert.equal(url, base + "/models");
    assert.equal(options.redirect, "error");
    assert.equal(options.headers, undefined);
    return Response.json({
      data: [
        entry(model),
        entry(model),
        entry("x-ai/grok-4.3"),
        entry("maker/blind", {
          architecture: {
            input_modalities: ["text"],
            output_modalities: ["text"],
          },
        }),
        entry("maker/no-tools", { supported_parameters: ["temperature"] }),
        entry("maker/paused", { available: false }),
        entry("maker/picture", { type: "image" }),
        entry("has space"),
        null,
      ],
    });
  });
  assert.deepEqual(list, [{ id: model }, { id: "x-ai/grok-4.3" }]);
  await assert.rejects(
    martllmModels(async () => new Response(null, { status: 503 })),
    /MartLLM model list unavailable/,
  );
  await assert.rejects(
    martllmModels(async () => Response.json({ data: null })),
    /MartLLM model list unavailable/,
  );
});

test("a MartLLM key is recognized and saved in its own slot", () => {
  assert.equal(recognize("mart_synthetic").service, "MartLLM");
  const storage = {
    isEncryptionAvailable: () => true,
    encryptString: (s) => Buffer.from(s),
    decryptString: (b) => b.toString(),
  };
  const before = {
    trustedRouterSecret: Buffer.from("sk-tr-v1-example").toString("base64"),
  };
  const prefs = { provider: "martllm", model, preferences: "" };
  for (const other of ["api", "aimlapi", "trustedrouter"])
    assert.throws(
      () =>
        saveConfig(
          before,
          { ...prefs, provider: other, key: "mart_synthetic" },
          storage,
          {},
        ),
      /Choose MartLLM for this key/,
    );
  assert.throws(
    () => saveConfig(before, { ...prefs, key: "sk-or-v1-x" }, storage, {}),
    /Choose OpenRouter for this key/,
  );
  const saved = saveConfig(
    before,
    { ...prefs, key: "mart_synthetic" },
    storage,
    {},
  );
  assert.equal(readKey("martllm", saved, storage, {}), "mart_synthetic");
  assert.equal(
    readKey("trustedrouter", saved, storage, {}),
    "sk-tr-v1-example",
  );
  const removed = saveConfig(saved, { ...prefs, remove: true }, storage, {});
  assert.equal(readKey("martllm", removed, storage, {}), "");
});

test("MARTLLM_API_KEY is used only when no earlier key is set", () => {
  const env = { MARTLLM_API_KEY: "mart_synthetic" };
  assert.equal(availableKey({}, env), "martllm");
  assert.equal(
    availableKey({}, { ...env, AIMLAPI_API_KEY: "synthetic" }),
    "aimlapi",
  );
});

test("a MartLLM screen request streams with its own bearer key", async () => {
  const replies = [];
  const client = new MartLLM(
    "mart_synthetic",
    {
      model,
      preferences: "",
      arm() {},
      cancel() {},
      status() {},
      frame: async () => "data:image/jpeg;base64,AA==",
      act: assert.fail,
      error: assert.fail,
      done: (reply) => replies.push(reply),
    },
    async (url, options) => {
      assert.equal(url, base + "/chat/completions");
      assert.equal(options.redirect, "error");
      assert.equal(options.headers.Authorization, "Bearer mart_synthetic");
      const body = JSON.parse(options.body);
      assert.deepEqual(
        [body.model, body.stream, body.tools[0].function.name],
        [model, true, "desktop"],
      );
      assert.equal(body.messages.at(-1).content[1].type, "image_url");
      return new Response(
        'data: {"choices":[{"index":0,"delta":{"content":"Two windows"},"finish_reason":"stop"}]}\n\n',
        { headers: { "Content-Type": "text/event-stream" } },
      );
    },
  );
  await client.ask("What is open?");
  assert.deepEqual(replies, ["Two windows"]);
});
