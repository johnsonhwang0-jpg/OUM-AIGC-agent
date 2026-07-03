import test from "node:test";
import assert from "node:assert/strict";

import {
  buildTextDirectory,
  buildSingleLessonDirectory,
  buildSingleLessonModule,
  extractTextModuleContent,
  formatPastedTextAsMarkdown,
} from "../shared/textSource.ts";

test("single lesson input ignores internal headings and exposes one source range", () => {
  const text = "【学习重点】\n认识五感描写。\n【教材正文】\n风吹过街道。";
  const items = buildSingleLessonDirectory(text, "在风中");

  assert.equal(items.length, 1);
  assert.equal(items[0].title, "在风中");
  assert.equal(items[0].sourceStart, 0);
  assert.equal(items[0].sourceEnd, text.length);
});

test("single lesson input creates one ready-to-extract module", () => {
  const module = buildSingleLessonModule("在风中", "fixed-id");

  assert.equal(module.id, "fixed-id");
  assert.equal(module.coveredChapters, "1");
  assert.equal(module.scriptStatus, "pending");
});

test("buildTextDirectory creates one usable lesson entry for plain prose", () => {
  const items = buildTextDirectory("风从海上吹来。作者沿着街道观察城市。", "在风中");

  assert.equal(items.length, 1);
  assert.equal(items[0].title, "在风中");
  assert.equal(items[0].sourceStart, 0);
});

test("buildTextDirectory recognizes bracketed textbook sections", () => {
  const text = "【学习重点】\n认识五感描写。\n【教材正文】\n风吹过街道。\n【练习】\n找出描写对象。";
  const items = buildTextDirectory(text, "在风中");

  assert.deepEqual(items.map(item => item.title), ["学习重点", "教材正文", "练习"]);
  assert.ok(items[1].sourceStart > items[0].sourceStart);
});

test("extractTextModuleContent scopes a slice to its covered text sections", () => {
  const text = "【学习重点】\n认识五感描写。\n【教材正文】\n风吹过街道。\n【练习】\n找出描写对象。";
  const directory = buildTextDirectory(text, "在风中");
  const result = extractTextModuleContent({
    fullText: text,
    module: { title: "阅读正文", coveredChapters: "2" },
    directoryItems: directory,
  });

  assert.match(result.content, /教材正文/);
  assert.match(result.content, /风吹过街道/);
  assert.doesNotMatch(result.content, /认识五感描写/);
  assert.doesNotMatch(result.content, /找出描写对象/);
  assert.equal(result.mappedRange, "文本段落 2");
});

test("formatPastedTextAsMarkdown preserves explicit section hierarchy", () => {
  const markdown = formatPastedTextAsMarkdown("【学习重点】\n认识五感描写。\n1. 阅读课文\n找出风中的事物。");

  assert.match(markdown, /^## 学习重点/m);
  assert.match(markdown, /^### 1\. 阅读课文/m);
});
