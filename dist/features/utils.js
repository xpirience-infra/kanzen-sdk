"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanitizeApiUrl = sanitizeApiUrl;
exports.unwrapList = unwrapList;
exports.mimeTypeFromFilename = mimeTypeFromFilename;
exports.listAll = listAll;
/**
 * Strips the trailing slash from an API URL if present.
 */
function sanitizeApiUrl(url) {
    return url.replace(/\/$/, "");
}
/**
 * Kanzen list endpoints answer a page `{ data, meta }`; some may answer a bare array.
 * Always returns the array.
 */
function unwrapList(response) {
    return Array.isArray(response) ? response : response.data;
}
const MIME_BY_EXTENSION = {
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
 * The MIME type of a file from its extension (case ignored), `application/octet-stream` when unknown.
 */
function mimeTypeFromFilename(filename) {
    const extension = filename.split(".").pop()?.toLowerCase() ?? "";
    return MIME_BY_EXTENSION[extension] ?? "application/octet-stream";
}
/**
 * Kanzen paginates its lists: read every page of `path` and return one array.
 * `query` is added to every page; `pageParams` names the page and size parameters of the route
 * (`$page` / `$limit` on most lists). A bare array, or a page without `meta.lastPage`, is one page.
 */
async function listAll(client, path, options = {}) {
    const { query = {}, pageSize = 100, pageParams = { page: "$page", limit: "$limit" } } = options;
    const items = [];
    let page = 1;
    let lastPage = 1;
    do {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries(query)) {
            if (value !== undefined)
                params.set(key, value);
        }
        params.set(pageParams.page, String(page));
        params.set(pageParams.limit, String(pageSize));
        const response = await client.request(`${path}?${params.toString()}`);
        items.push(...unwrapList(response));
        lastPage = Array.isArray(response) ? 1 : (response.meta?.lastPage ?? 1);
        page += 1;
    } while (page <= lastPage);
    return items;
}
