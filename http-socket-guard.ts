import { EventEmitter } from "node:events";

type SocketError = Error & { code?: string };
type ErrorEmitter = Pick<EventEmitter, "on">;
type ConnectionEmitter = Pick<EventEmitter, "on">;

const guardedSockets = new WeakSet<ErrorEmitter>();

function isSocketError(error: unknown): error is SocketError {
  return error instanceof Error && "code" in error;
}

function handleSocketError(error: unknown): void {
  if (isSocketError(error) && (error.code === "EPIPE" || error.code === "ECONNRESET")) {
    return;
  }

  throw error instanceof Error ? error : new Error(String(error));
}

function guardSocket(socket: ErrorEmitter): void {
  if (guardedSockets.has(socket)) {
    return;
  }

  socket.on("error", handleSocketError);
  guardedSockets.add(socket);
}

export function installHttpSocketErrorHandlers(server: ConnectionEmitter): void {
  server.on("connection", (socket: unknown) => {
    if (socket instanceof EventEmitter) {
      guardSocket(socket);
    }
  });
}
