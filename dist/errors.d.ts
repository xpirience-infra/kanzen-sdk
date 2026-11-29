/** Why a KanzenApiError has no HTTP status */
export type KanzenApiErrorCode = "TIMEOUT" | "NETWORK" | "NO_FILE";
/**
 * Error thrown by the client for every non-2xx response and every network failure.
 * `status` is the HTTP status, or null when no response came back (`code` says why):
 * `TIMEOUT`, `NETWORK`, or `NO_FILE` (an upload called without any file, nothing sent).
 */
export declare class KanzenApiError extends Error {
    readonly status: number | null;
    readonly code?: KanzenApiErrorCode;
    readonly body?: unknown;
    constructor(message: string, details: {
        status: number | null;
        code?: KanzenApiErrorCode;
        body?: unknown;
    });
}
/** Parsed JSON when the text is JSON, the raw text otherwise */
export declare function parseErrorBody(text: string): unknown;
