import test from "node:test";
import assert from "node:assert/strict";

import {
  AI_ENTRY_CALL_SITES,
  DEFAULT_AI_ENTRY_MODEL_SELECTION,
  normalizeAiEntryModelSelection,
} from "../ai-entry-model-settings.ts";

test("defines exactly the three API model call sites", () => {
  assert.deepEqual(AI_ENTRY_CALL_SITES, ["slice", "script", "build"]);
});

test("normalizes a valid model selection", () => {
  assert.deepEqual(
    normalizeAiEntryModelSelection({ provider: " qwen ", model: " qwen-max " }),
    { provider: "qwen", model: "qwen-max" },
  );
});

test("uses a non-empty default when a selection is missing", () => {
  assert.deepEqual(
    normalizeAiEntryModelSelection({ provider: "", model: "" }),
    DEFAULT_AI_ENTRY_MODEL_SELECTION,
  );
});
