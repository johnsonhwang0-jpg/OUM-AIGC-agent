import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCodexRunRequestBody,
  normalizeCodexConfig,
} from "../codex-api.ts";

test("buildCodexRunRequestBody includes Codex model controls", () => {
  const cfg = normalizeCodexConfig({
    defaultSandbox: "workspace-write",
    defaultTimeoutSeconds: 900,
    defaultSkills: "",
    defaultModel: "gpt-5.5",
    defaultReasoningEffort: "high",
    fastMode: false,
  });

  const body = buildCodexRunRequestBody("build output/index.html", cfg);

  assert.deepEqual(body, {
    prompt: "build output/index.html",
    sandbox: "workspace-write",
    timeout_seconds: 900,
    model: "gpt-5.5",
    reasoning_effort: "high",
    fast_mode: false,
  });
});

test("normalizeCodexConfig keeps explicit model settings when fast mode is enabled", () => {
  const cfg = normalizeCodexConfig({
    defaultSandbox: "read-only",
    defaultTimeoutSeconds: 0,
    defaultSkills: "",
    defaultModel: "gpt-5.5",
    defaultReasoningEffort: "medium",
    fastMode: true,
  });

  assert.equal(cfg.defaultModel, "gpt-5.5");
  assert.equal(cfg.defaultReasoningEffort, "medium");
  assert.equal(cfg.fastMode, true);
  assert.equal(cfg.defaultTimeoutSeconds, 120);
});

test("normalizeCodexConfig falls back to server defaults for empty model controls", () => {
  const cfg = normalizeCodexConfig({
    defaultSandbox: "read-only",
    defaultTimeoutSeconds: 120,
    defaultSkills: "",
    defaultModel: "",
    defaultReasoningEffort: "extreme",
    fastMode: false,
  });

  assert.equal(cfg.defaultModel, "gpt-5.5");
  assert.equal(cfg.defaultReasoningEffort, "medium");
  assert.equal(cfg.fastMode, false);
});
