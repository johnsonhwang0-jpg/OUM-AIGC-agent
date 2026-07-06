import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { installHttpSocketErrorHandlers } from "../http-socket-guard.ts";

test("installHttpSocketErrorHandlers ignores aborted HTTP socket write errors", () => {
  const server = new EventEmitter();
  const socket = new EventEmitter();

  installHttpSocketErrorHandlers(server);
  server.emit("connection", socket);

  assert.doesNotThrow(() => {
    socket.emit("error", Object.assign(new Error("write EPIPE"), { code: "EPIPE" }));
  });
  assert.doesNotThrow(() => {
    socket.emit("error", Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" }));
  });
});

test("installHttpSocketErrorHandlers keeps unexpected HTTP socket errors visible", () => {
  const server = new EventEmitter();
  const socket = new EventEmitter();

  installHttpSocketErrorHandlers(server);
  server.emit("connection", socket);

  assert.throws(() => {
    socket.emit("error", Object.assign(new Error("socket failed"), { code: "OTHER" }));
  }, /socket failed/);
});
