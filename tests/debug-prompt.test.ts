import test from "node:test";
import assert from "node:assert/strict";

import { resolveDisplayedPrompt } from "../src/utils/debugPrompt.ts";

test("shows the actual runtime prompt when the API returned one", () => {
  assert.equal(
    resolveDisplayedPrompt("template prompt", "template + global requirements"),
    "template + global requirements",
  );
});

test("falls back to the template before the first API call", () => {
  assert.equal(resolveDisplayedPrompt("template prompt", ""), "template prompt");
});
