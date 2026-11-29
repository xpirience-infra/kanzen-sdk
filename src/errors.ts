/** Why a KanzenApiError has no HTTP status */
export type KanzenApiErrorCode = "TIMEOUT" | "NETWORK" | "NO_FILE";

/**
 * Error thrown by the client for every non-2xx response and every network failure.
 * `status` is the HTTP status, or null when no response came back (`code` says why):
 * `TIMEOUT`, `NETWORK`, or `NO_FILE` (an upload called without any file, nothing sent).
 */
export class KanzenApiError extends Error {
  readonly status: number | null;
  readonly code?: KanzenApiErrorCode;
  readonly body?: unknown;

  constructor(
    message: string,
    details: { status: number | null; code?: KanzenApiErrorCode; body?: unknown },
  ) {
    super(message);
    this.name = "KanzenApiError";
    this.status = details.status;
    this.code = details.code;
    this.body = details.body;
    Object.setPrototypeOf(this, KanzenApiError.prototype);
  }
}

/** Parsed JSON when the text is JSON, the raw text otherwise */
export function parseErrorBody(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
