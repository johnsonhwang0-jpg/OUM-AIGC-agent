import { EventEmitter } from "node:events";

type StdioError = Error & { code?: string };
type ErrorEmitter = Pick<EventEmitter, "on">;
type ProcessErrorEmitter = Pick<EventEmitter, "on">;

type StdioStreams = {
  stdout?: ErrorEmitter;
  stderr?: ErrorEmitter;
};

const guardedStreams = new WeakSet<ErrorEmitter>();
const guardedProcesses = new WeakSet<ProcessErrorEmitter>();

function isPipeError(error: unknown): error is StdioError {
  return error instanceof Error && "code" in error;
}

function isIgnorablePipeError(error: unknown): boolean {
  return isPipeError(error) && (error.code === "EPIPE" || error.code === "ECONNRESET");
}

function handleStdioError(error: unknown): void {
  if (isIgnorablePipeError(error)) {
    return;
  }

  throw error instanceof Error ? error : new Error(String(error));
}

function guardStream(stream?: ErrorEmitter): void {
  if (!stream || guardedStreams.has(stream)) {
    return;
  }

  stream.on("error", handleStdioError);
  guardedStreams.add(stream);
}

export function installStdioErrorHandlers(streams: StdioStreams = {}): void {
  guardStream(streams.stdout ?? process.stdout);
  guardStream(streams.stderr ?? process.stderr);
  installProcessPipeErrorHandler();
}

export function installProcessPipeErrorHandler(processEvents: ProcessErrorEmitter = process): void {
  if (guardedProcesses.has(processEvents)) {
    return;
  }

  processEvents.on("uncaughtException", (error: unknown) => {
    if (isIgnorablePipeError(error)) {
      return;
    }

    throw error instanceof Error ? error : new Error(String(error));
  });
  guardedProcesses.add(processEvents);
}
