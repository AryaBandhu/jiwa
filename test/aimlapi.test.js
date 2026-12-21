const test = require("node:test");
const assert = require("node:assert/strict");
const { AIMLAPI, aimlapiModels } = require("../app/aimlapi");
const {
  availableKey,
  defaults,
  readKey,
  saveConfig,
} = require("../app/providers");
const ai = require("../app/ai");

const base = "https://api.aimlapi.com/v1";
const model = defaults.aimlapi;
const entry = (
  id,
  input = ["text", "image"],
  capabilities = ["tools", "streaming"],
  type = "openai/chat-completions",
  output = ["text"],
) => ({ id, type, modalities: { input, output }, capabilities });

test("the public AI/ML API catalog lists only chat models that see, call tools and stream", async () => {
  const list = await aimlapiModels(async (url, options) => {
    assert.equal(url, base + "/models?include=all");
    assert.equal(new URL(url).host, "api.aimlapi.com");
    assert.equal(options.redirect, "error");
    assert.equal(options.headers, undefined);
    return Response.json({
      data: [
        entry(model),
        entry(model),
        entry("vendor/text-only", ["text"]),
        entry("vendor/no-tools", undefined, ["streaming"]),
        entry("vendor/no-stream", undefined, ["tools"]),
        entry("vendor/image-model", undefined, undefined, "image"),
        entry("vendor/image-output", undefined, undefined, undefined, [
          "image",
        ]),
        entry("bad id"),
        { id: "vendor/no-fields", type: "openai/chat-completions" },
        null,
      ],
    });
  });
  assert.deepEqual(list, [{ id: model }]);
  await assert.rejects(
    aimlapiModels(async () => new Response(null, { status: 503 })),
    /AI\/ML API model list unavailable/,
  );
  await assert.rejects(
    aimlapiModels(async () => Response.json({ data: {} })),
    /AI\/ML API model list unavailable/,
  );
});

test("AI/ML API is offered by name, with its own key page and catalogue", () => {
  const service = ai.services.find((s) => s.name === "AI/ML API");
  assert.equal(service.keyPage, "aimlapi");
  assert.equal(service.models[0].connection, "aimlapi");
  assert.equal(service.models[0].id, model);
  assert(ai.browsable.includes("aimlapi"));
  assert.equal(ai.serviceName("aimlapi"), "AI/ML API");
});

test("AI/ML API keeps its saved key separate from other services", () => {
  const storage = {
    isEncryptionAvailable: () => true,
    encryptString: (s) => Buffer.from(s),
    decryptString: (b) => b.toString(),
  };
  const before = {
    trustedRouterSecret: Buffer.from("sk-tr-v1-example").toString("base64"),
  };
  const prefs = { provider: "aimlapi", model, preferences: "" };
  for (const [key, message] of [
    ["sk-or-example", /Choose OpenRouter for this key/],
    ["sk-proj-example", /Choose OpenAI for this key/],
    ["AIzaExample", /Choose Google for this key/],
    ["sk-tr-v1-example", /Choose TrustedRouter for this key/],
  ])
    assert.throws(
      () => saveConfig(before, { ...prefs, key }, storage, {}),
      message,
    );
  const saved = saveConfig(
    before,
    { ...prefs, key: "synthetic-aimlapi" },
    storage,
    {},
  );
  assert.equal(readKey("aimlapi", saved, storage, {}), "synthetic-aimlapi");
  assert.equal(
    readKey("trustedrouter", saved, storage, {}),
    "sk-tr-v1-example",
  );
  const removed = saveConfig(saved, { ...prefs, remove: true }, storage, {});
  assert.equal(readKey("aimlapi", removed, storage, {}), "");
  assert.equal(
    readKey("trustedrouter", removed, storage, {}),
    "sk-tr-v1-example",
  );
});

const aimlapiEnv = { AIMLAPI_API_KEY: "synthetic-aimlapi" };

test("an AI/ML API key is discovered when it is the only configured key", () => {
  assert.equal(availableKey({}, aimlapiEnv), "aimlapi");
  assert.equal(availableKey({ aimlapiSecret: "c3ludGhldGlj" }, {}), "aimlapi");
});

for (const [provider, keyVar] of [
  ["gemini", "GEMINI_API_KEY"],
  ["api", "OPENAI_API_KEY"],
  ["openrouter", "OPENROUTER_API_KEY"],
  ["vercel", "AI_GATEWAY_API_KEY"],
  ["deepseek", "DEEPSEEK_API_KEY"],
  ["trustedrouter", "TRUSTEDROUTER_API_KEY"],
]) {
  test(`an AI/ML API key does not change the existing ${provider} fallback`, () => {
    assert.equal(
      availableKey({}, { ...aimlapiEnv, [keyVar]: "synthetic-key" }),
      provider,
    );
  });
}

test("an AI/ML API screen request streams to api.aimlapi.com only, without following redirects", async () => {
  const replies = [];
  const client = new AIMLAPI(
    "synthetic-aimlapi",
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
      assert.equal(new URL(url).host, "api.aimlapi.com");
      assert.equal(options.redirect, "error");
      assert.equal(options.headers.Authorization, "Bearer synthetic-aimlapi");
      const body = JSON.parse(options.body);
      assert.equal(body.model, model);
      assert.equal(body.stream, true);
      assert.equal(body.tools[0].function.name, "desktop");
      assert.equal(body.messages.at(-1).content[1].type, "image_url");
      return new Response(
        'data: {"choices":[{"index":0,"delta":{"content":"A browser window"},"finish_reason":"stop"}]}\n\n',
        { headers: { "Content-Type": "text/event-stream" } },
      );
    },
  );
  assert.equal(typeof client.speech.recognize, "function");
  await client.ask("What is on my screen?");
  assert.deepEqual(replies, ["A browser window"]);
});
