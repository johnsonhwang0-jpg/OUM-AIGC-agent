import test from "node:test";
import assert from "node:assert/strict";

import {
  appendGenerationContext,
  buildGenerationContextBlock,
  normalizeAudienceDescription,
} from "../generation-context.ts";

test("normalizes audience descriptions for history deduplication", () => {
  assert.equal(
    normalizeAudienceDescription("  Malaysian   University Students  "),
    "malaysian university students",
  );
});

test("builds a concise Traditional Chinese audience block", () => {
  const block = buildGenerationContextBlock({
    outputLanguage: "zh-TW",
    audienceDesc: "香港初中生",
  });

  assert.match(block, /繁體中文/);
  assert.match(block, /香港初中生/);
  assert.doesNotMatch(block, /內容難度|衝突.*本區塊為準/);
});

test("language-only scope omits audience details for slicing", () => {
  const block = buildGenerationContextBlock({
    outputLanguage: "zh-CN",
    audienceDesc: "马来西亚大学生",
  }, { includeAudience: false });

  assert.match(block, /简体中文/);
  assert.doesNotMatch(block, /马来西亚大学生|目标学习者/);
});

test("omits the audience instruction when no audience is configured", () => {
  const block = buildGenerationContextBlock({ outputLanguage: "en", audienceDesc: "  " });

  assert.match(block, /English/);
  assert.doesNotMatch(block, /Target audience/);
});

test("appends the concise context after the base prompt", () => {
  const result = appendGenerationContext("Base prompt says use Chinese.", {
    outputLanguage: "en",
    audienceDesc: "Malaysian university students",
  });

  assert.ok(result.startsWith("Base prompt says use Chinese."));
  assert.ok(result.endsWith("2. Target audience: Malaysian university students"));
  assert.doesNotMatch(result, /takes precedence|Adapt difficulty/);
});
