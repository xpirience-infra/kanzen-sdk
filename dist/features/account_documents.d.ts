import type { KanzenClient } from "../client.js";
import type { KanzenAccountDocument, KanzenAccountDocumentsPage, KanzenAccountDocumentUrl, KanzenListAccountDocumentsOptions, KanzenListAllAccountDocumentsOptions, KanzenUploadAccountDocumentOptions, KanzenUploadFile } from "../types.js";
/**
 * Upload one or more files to the API key's area of an account
 * (`account_<id>/Applications/<tenant>/<key folder>/`), or to `options.folder` inside it.
 * Kanzen answers 201 with the created documents, as a bare array.
 */
export declare function uploadAccountDocument(client: KanzenClient, accountId: string, files: KanzenUploadFile | KanzenUploadFile[], options?: KanzenUploadAccountDocumentOptions): Promise<KanzenAccountDocument[]>;
/**
 * One page of the files of the API key's area of an account (every level), newest first,
 * or of `options.folder` inside it. An area never written gives an empty page.
 */
export declare function listAccountDocuments(client: KanzenClient, accountId: string, options?: KanzenListAccountDocumentsOptions): Promise<KanzenAccountDocumentsPage>;
/**
 * Every file of the API key's area of an account (or of `options.folder` inside it),
 * newest first: reads every page and returns one array.
 */
export declare function listAllAccountDocuments(client: KanzenClient, accountId: string, options?: KanzenListAllAccountDocumentsOptions): Promise<KanzenAccountDocument[]>;
/**
 * A short-lived (10 minutes) download link of a document of the API key's area of an account.
 * The file downloads under its name; ask again rather than store the link.
 */
export declare function getAccountDocumentUrl(client: KanzenClient, accountId: string, documentId: string): Promise<KanzenAccountDocumentUrl>;
