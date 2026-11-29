import type { KanzenClient } from "../client.js";

/**
 * Strips the trailing slash from an API URL if present.
 */
export function sanitizeApiUrl(url: string): string {
  return url.replace(/\/$/, "");
}

/**
 * Kanzen list endpoints answer a page `{ data, meta }`; some may answer a bare array.
 * Always returns the array.
 */
export function unwrapList<T>(response: T[] | { data: T[] }): T[] {
  return Array.isArray(response) ? response : response.data;
}

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  odt: "application/vnd.oasis.opendocument.text",
  ods: "application/vnd.oasis.opendocument.spreadsheet",
  csv: "text/csv",
  txt: "text/plain",
};

/**
 * A file to send as multipart: a Buffer, or a Blob without a type, gets the MIME type of its
 * file name (a Blob built without a type would go out as application/octet-stream). A Blob
 * that has a type is kept as it is.
 */
export function toTypedBlob(content: Buffer | Blob, filename: string): Blob {
  if (content instanceof Blob && content.type) return content;
  const type = mimeTypeFromFilename(filename);
  return content instanceof Blob
    ? new Blob([content], { type })
    : new Blob([new Uint8Array(content)], { type });
}

/**
 * The MIME type of a file from its extension (case ignored), `application/octet-stream` when unknown.
 */
export function mimeTypeFromFilename(filename: string): string {
  const extension = filename.split(".").pop()?.toLowerCase() ?? "";
  return MIME_BY_EXTENSION[extension] ?? "application/octet-stream";
}

type Page<T> = T[] | { data: T[]; meta?: { lastPage?: number } };

/**
 * Kanzen paginates its lists: read every page of `path` and return one array.
 * `query` is added to every page; `pageParams` names the page and size parameters of the route
 * (`$page` / `$limit` on most lists). A bare array, or a page without `meta.lastPage`, is one page.
 */
export async function listAll<T>(
  client: KanzenClient,
  path: string,
  options: {
    query?: Record<string, string | undefined>;
    pageSize?: number;
    pageParams?: { page: string; limit: string };
  } = {},
): Promise<T[]> {
  const { query = {}, pageSize = 100, pageParams = { page: "$page", limit: "$limit" } } = options;
  const items: T[] = [];
  let page = 1;
  let lastPage = 1;
  do {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) params.set(key, value);
    }
    params.set(pageParams.page, String(page));
    params.set(pageParams.limit, String(pageSize));
    const response = await client.request<Page<T>>(`${path}?${params.toString()}`);
    items.push(...unwrapList(response));
    lastPage = Array.isArray(response) ? 1 : (response.meta?.lastPage ?? 1);
    page += 1;
  } while (page <= lastPage);
  return items;
}
