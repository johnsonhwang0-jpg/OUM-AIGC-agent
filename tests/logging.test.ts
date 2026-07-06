import assert from "node:assert/strict";
import test from "node:test";
import { formatProjectSummaryForLog, summarizeProjectForLog } from "../logging.ts";

test("summarizeProjectForLog omits large project payload fields", () => {
  const summary = summarizeProjectForLog({
    id: "proj-1",
    name: "Sample",
    pdfData: "base64-pdf-data",
    bookContentText: "full textbook text",
    directoryItems: "[{}]",
    modules: "[{},{}]",
    rawBlueprintData: "raw prompt",
    aiMeta: "meta",
    pdfPageOffset: 19,
  });

  const serialized = JSON.stringify(summary);

  assert.equal(serialized.includes("base64-pdf-data"), false);
  assert.equal(serialized.includes("full textbook text"), false);
  assert.equal(serialized.includes("raw prompt"), false);
  assert.equal(summary.id, "proj-1");
  assert.equal(summary.name, "Sample");
  assert.equal(summary.hasPdfData, true);
  assert.equal(summary.bookContentTextLength, 18);
  assert.equal(summary.moduleCount, 2);
  assert.equal(summary.directoryItemsLength, 4);
});

test("formatProjectSummaryForLog returns compact single-line text", () => {
  const formatted = formatProjectSummaryForLog({
    id: "proj-1",
    name: "Sample",
    pdfData: "base64-pdf-data",
    bookContentText: "full textbook text",
    directoryItems: "[{}]",
    modules: "[{},{}]",
    rawBlueprintData: "raw prompt",
    aiMeta: "meta",
    pdfPageOffset: 19,
  });

  assert.equal(formatted.includes("\n"), false);
  assert.equal(formatted.includes("base64-pdf-data"), false);
  assert.equal(formatted.includes("full textbook text"), false);
  assert.match(formatted, /id=proj-1/);
  assert.match(formatted, /modules=2\/7/);
});
