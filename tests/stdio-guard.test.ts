import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { installProcessPipeErrorHandler, installStdioErrorHandlers } from "../stdio-guard.ts";

test("installStdioErrorHandlers ignores stdout and stderr EPIPE errors", () => {
  const stdout = new EventEmitter();
  const stderr = new EventEmitter();

  installStdioErrorHandlers({ stdout, stderr });

  assert.doesNotThrow(() => {
    stdout.emit("error", Object.assign(new Error("write EPIPE"), { code: "EPIPE" }));
  });
  assert.doesNotThrow(() => {
    stderr.emit("error", Object.assign(new Error("write EPIPE"), { code: "EPIPE" }));
  });
});

test("installStdioErrorHandlers keeps non-EPIPE stream errors visible", () => {
  const stdout = new EventEmitter();

  installStdioErrorHandlers({ stdout });

  assert.throws(() => {
    stdout.emit("error", Object.assign(new Error("stream failed"), { code: "OTHER" }));
  }, /stream failed/);
});

test("installProcessPipeErrorHandler ignores uncaught pipe errors as a last resort", () => {
  const processEvents = new EventEmitter();

  installProcessPipeErrorHandler(processEvents);

  assert.doesNotThrow(() => {
    processEvents.emit("uncaughtException", Object.assign(new Error("write EPIPE"), { code: "EPIPE" }));
  });
  assert.doesNotThrow(() => {
    processEvents.emit("uncaughtException", Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" }));
  });
});

test("installProcessPipeErrorHandler keeps unexpected uncaught exceptions visible", () => {
  const processEvents = new EventEmitter();

  installProcessPipeErrorHandler(processEvents);

  assert.throws(() => {
    processEvents.emit("uncaughtException", Object.assign(new Error("process failed"), { code: "OTHER" }));
  }, /process failed/);
});
