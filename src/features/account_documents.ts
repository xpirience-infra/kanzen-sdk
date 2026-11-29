import type { KanzenClient } from "../client.js";
import { KanzenApiError } from "../errors.js";
import type {
  KanzenAccountDocument,
  KanzenAccountDocumentsPage,
  KanzenDocumentUrl,
  KanzenListAccountDocumentsOptions,
  KanzenListAllAccountDocumentsOptions,
  KanzenUploadAccountDocumentOptions,
  KanzenUploadFile,
} from "../types.js";
import { mimeTypeFromFilename } from "./utils.js";

/** The largest page Kanzen serves on this route (50 by default) */
const MAX_PAGE_SIZE = 100;

const documentsPath = (accountId: string) =>
  `/accounts/${encodeURIComponent(accountId)}/documents`;

/**
 * Upload one or more files to the API key's area of an account
 * (`account_<id>/Applications/<tenant>/<key folder>/`), or to `options.folder` inside it.
 * Kanzen answers 201 with the created documents, as a bare array.
 */
export async function uploadAccountDocument(
  client: KanzenClient,
  accountId: string,
  files: KanzenUploadFile | KanzenUploadFile[],
  options: KanzenUploadAccountDocumentOptions = {},
): Promise<KanzenAccountDocument[]> {
  const list = Array.isArray(files) ? files : [files];
  if (list.length === 0) {
    throw new KanzenApiError("uploadAccountDocument needs at least one file", {
      status: null,
      code: "NO_FILE",
    });
  }

  const form = new FormData();
  for (const file of list) {
    const type = mimeTypeFromFilename(file.filename);
    let blob: Blob;
    if (file.content instanceof Blob) {
      // A Blob built without a type would go out as application/octet-stream
      blob = file.content.type ? file.content : new Blob([file.content], { type });
    } else {
      blob = new Blob([new Uint8Array(file.content)], { type });
    }
    form.append("files", blob, file.filename);
  }
  if (options.folder !== undefined) {
    form.append("folder", options.folder);
  }

  return client.request<KanzenAccountDocument[]>(documentsPath(accountId), {
    method: "POST",
    body: form,
    signal: options.signal,
    timeoutMs: options.timeoutMs,
  });
}

/**
 * One page of the files of the API key's area of an account (every level), newest first,
 * or of `options.folder` inside it. An area never written gives an empty page.
 */
export async function listAccountDocuments(
  client: KanzenClient,
  accountId: string,
  options: KanzenListAccountDocumentsOptions = {},
): Promise<KanzenAccountDocumentsPage> {
  const params = new URLSearchParams();
  if (options.folder !== undefined) params.set("folder", options.folder);
  if (options.page !== undefined) params.set("page", String(options.page));
  if (options.limit !== undefined) params.set("limit", String(options.limit));
  const query = params.toString();

  return client.request<KanzenAccountDocumentsPage>(
    `${documentsPath(accountId)}${query ? `?${query}` : ""}`,
  );
}

/**
 * Every file of the API key's area of an account (or of `options.folder` inside it),
 * newest first: reads every page and returns one array.
 */
export async function listAllAccountDocuments(
  client: KanzenClient,
  accountId: string,
  options: KanzenListAllAccountDocumentsOptions = {},
): Promise<KanzenAccountDocument[]> {
  const items: KanzenAccountDocument[] = [];
  let page = 1;
  let lastPage = 1;
  do {
    const response = await listAccountDocuments(client, accountId, {
      folder: options.folder,
      page,
      limit: MAX_PAGE_SIZE,
    });
    items.push(...response.data);
    lastPage = response.meta.lastPage;
    page += 1;
  } while (page <= lastPage);
  return items;
}

/**
 * A short-lived (10 minutes) download link of a document of the API key's area of an account.
 * The file downloads under its name; ask again rather than store the link.
 */
export async function getDocumentUrl(
  client: KanzenClient,
  accountId: string,
  documentId: string,
): Promise<KanzenDocumentUrl> {
  return client.request<KanzenDocumentUrl>(
    `${documentsPath(accountId)}/${encodeURIComponent(documentId)}/url`,
  );
}
