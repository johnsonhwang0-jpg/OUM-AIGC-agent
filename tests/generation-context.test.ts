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

test("builds an authoritative Traditional Chinese audience block", () => {
  const block = buildGenerationContextBlock({
    outputLanguage: "zh-TW",
    audienceDesc: "香港初中生",
  });

  assert.match(block, /繁體中文/);
  assert.match(block, /香港初中生/);
  assert.match(block, /衝突.*本區塊為準/);
});

test("omits the audience instruction when no audience is configured", () => {
  const block = buildGenerationContextBlock({ outputLanguage: "en", audienceDesc: "  " });

  assert.match(block, /English/);
  assert.doesNotMatch(block, /Target audience/);
});

test("appends context after the base prompt so it has final precedence", () => {
  const result = appendGenerationContext("Base prompt says use Chinese.", {
    outputLanguage: "en",
    audienceDesc: "Malaysian university students",
  });

  assert.ok(result.startsWith("Base prompt says use Chinese."));
  assert.ok(result.endsWith("If any language or audience requirement in the base prompt conflicts with this block, this block takes precedence."));
});
