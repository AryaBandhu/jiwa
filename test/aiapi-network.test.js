const test = require("node:test");
const assert = require("node:assert/strict");
const { AIAPINetwork, aiapiNetworkModels } = require("../app/aiapi-network");
const {
  availableKey,
  credentials,
  defaults,
  readKey,
  saveConfig,
} = require("../app/providers");
const ai = require("../app/ai");

const base = "https://api.aiapi.network/v1";
const model = defaults.aiapinetwork;
const key = "aiapi_synthetic";
const storage = {
  isEncryptionAvailable: () => true,
  encryptString: (s) => Buffer.from(s),
  decryptString: (b) => b.toString(),
};

test("the AI API (aiapi.network) list keeps text models that see and call tools", async () => {
  const entry = (id, features, type = "text") => ({ id, type, features });
  const list = await aiapiNetworkModels(key, async (url, options) => {
    assert.equal(url, base + "/models");
    assert.equal(options.redirect, "error");
    assert.equal(options.headers.Authorization, "Bearer " + key);
    return Response.json({
      data: [
        entry(model, ["tools", "reasoning", "vision"]),
        entry("no-vision", ["tools"]),
        entry("no-tools", ["vision"]),
        entry("picture", undefined, "image"),
        entry("bad id", ["tools", "vision"]),
        null,
      ],
    });
  });
  assert.deepEqual(list, [{ id: model }]);
  assert.deepEqual(await aiapiNetworkModels("", assert.fail), []);
  for (const answer of [
    () => new Response(null, { status: 503 }),
    () => Response.json({ data: {} }),
  ])
    await assert.rejects(
      aiapiNetworkModels(key, async () => answer()),
      /AI API \(aiapi\.network\) model list unavailable/,
    );
});

test("AI API (aiapi.network) is offered with its own key page and catalogue", () => {
  const service = ai.services.find((s) => s.name === "AI API (aiapi.network)");
  assert.equal(service.keyPage, "aiapinetwork");
  assert.equal(service.models[0].id, model);
  assert(ai.browsable.includes("aiapinetwork"));
  assert.equal(ai.serviceName("aiapinetwork"), "AI API (aiapi.network)");
});

test("AI API (aiapi.network) keys and other keys stay apart", () => {
  const save = (provider, value, config = {}) =>
    saveConfig(
      config,
      { provider, model: defaults[provider], preferences: "", key: value },
      storage,
      {},
    );
  for (const provider of ["openai", "openrouter", "deepseek", "aimlapi"])
    assert.throws(
      () => save(provider, key),
      /Choose AI API \(aiapi\.network\) for this key/,
    );
  for (const other of ["sk-proj-example", "sk-or-example", "AIzaExample"])
    assert.throws(
      () => save("aiapinetwork", other),
      /key beginning with aiapi_/,
    );
  const saved = save("aiapinetwork", key, save("aimlapi", "synthetic-aimlapi"));
  assert.equal(readKey("aiapinetwork", saved, storage, {}), key);
  assert.equal(readKey("aimlapi", saved, storage, {}), "synthetic-aimlapi");
});

test("AI_API_KEY counts only with the right prefix and never picks the service", () => {
  assert.equal(availableKey({}, { AI_API_KEY: key }), undefined);
  assert.equal(readKey("aiapinetwork", {}, storage, { AI_API_KEY: key }), key);
  const other = { AI_API_KEY: "sk-another-service" };
  assert.equal(credentials({}, other).aiapinetwork.env, null);
  assert.equal(readKey("aiapinetwork", {}, storage, other), "");
});

test("an AI API (aiapi.network) screen request streams to its own host only", async () => {
  const replies = [];
  const client = new AIAPINetwork(
    key,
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
      assert.equal(options.headers.Authorization, "Bearer " + key);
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
  await client.ask("What is on my screen?");
  assert.deepEqual(replies, ["A browser window"]);
});
