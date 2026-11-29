import type { KanzenClient } from "../client.js";
/**
 * Strips the trailing slash from an API URL if present.
 */
export declare function sanitizeApiUrl(url: string): string;
/**
 * Kanzen list endpoints answer a page `{ data, meta }`; some may answer a bare array.
 * Always returns the array.
 */
export declare function unwrapList<T>(response: T[] | {
    data: T[];
}): T[];
/**
 * A file to send as multipart: a Buffer, or a Blob without a type, gets the MIME type of its
 * file name (a Blob built without a type would go out as application/octet-stream). A Blob
 * that has a type is kept as it is.
 */
export declare function toTypedBlob(content: Buffer | Blob, filename: string): Blob;
/**
 * The MIME type of a file from its extension (case ignored), `application/octet-stream` when unknown.
 */
export declare function mimeTypeFromFilename(filename: string): string;
/**
 * Kanzen paginates its lists: read every page of `path` and return one array.
 * `query` is added to every page; `pageParams` names the page and size parameters of the route
 * (`$page` / `$limit` on most lists). A bare array, or a page without `meta.lastPage`, is one page.
 */
export declare function listAll<T>(client: KanzenClient, path: string, options?: {
    query?: Record<string, string | undefined>;
    pageSize?: number;
    pageParams?: {
        page: string;
        limit: string;
    };
}): Promise<T[]>;
