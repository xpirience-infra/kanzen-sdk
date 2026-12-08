export type KanzenDebugLevel = 'none' | 'info' | 'verbose' | 'trace';
export interface KanzenClientOptions {
    apiUrl: string;
    apiKey: string;
    /** Request timeout in milliseconds (default 30000) */
    timeoutMs?: number;
    webhookSecret?: string;
    debug?: boolean | KanzenDebugLevel;
    logger?: (level: 'info' | 'verbose' | 'trace', message: string, meta?: any) => void;
    /** Called when an account is created in Kanzen */
    onAccountCreated?: (data: KanzenAccountEventData) => Promise<void> | void;
    /** Called when an account is updated in Kanzen */
    onAccountUpdated?: (data: KanzenAccountEventData) => Promise<void> | void;
    /** Called when an account is deleted in Kanzen */
    onAccountDeleted?: (data: KanzenDeletedEventData) => Promise<void> | void;
    /** Called when a Kanzen account is locked for editing */
    onAccountLocked?: (data: KanzenLockEventData) => Promise<void> | void;
    /** Called when a Kanzen account lock is released */
    onAccountUnlocked?: (data: KanzenLockEventData) => Promise<void> | void;
    /** Called when a Kanzen account lock TTL is extended */
    onAccountLockExtended?: (data: KanzenLockEventData) => Promise<void> | void;
    /** Called when a contact is created in Kanzen */
    onContactCreated?: (data: KanzenContactEventData) => Promise<void> | void;
    /** Called when a contact is updated in Kanzen */
    onContactUpdated?: (data: KanzenContactEventData) => Promise<void> | void;
    /** Called when a contact is deleted in Kanzen */
    onContactDeleted?: (data: KanzenDeletedEventData) => Promise<void> | void;
    /** Called when a Kanzen contact is locked for editing */
    onContactLocked?: (data: KanzenLockEventData) => Promise<void> | void;
    /** Called when a Kanzen contact lock is released */
    onContactUnlocked?: (data: KanzenLockEventData) => Promise<void> | void;
    /** Called when a Kanzen contact lock TTL is extended */
    onContactLockExtended?: (data: KanzenLockEventData) => Promise<void> | void;
    /** Called when the debtor signs a SEPA mandate on the Kanzen-hosted page (one call per mandate) */
    onSepaMandateSigned?: (data: KanzenSepaMandateSignedEventData) => Promise<void> | void;
    /** Called when a SEPA mandate is rejected (status `REJECTED`) */
    onSepaMandateRejected?: (data: KanzenSepaMandateStatusEventData) => Promise<void> | void;
    /** Called when a signed SEPA mandate is revoked (status `REVOKED`) */
    onSepaMandateRevoked?: (data: KanzenSepaMandateStatusEventData) => Promise<void> | void;
    /**
     * Fallback called for unrecognised event types.
     * Useful for forward-compatibility with new Kanzen events.
     */
    onUnknownEvent?: (event: string, data: unknown) => Promise<void> | void;
}
export interface KanzenAddress {
    type: string;
    line1: string;
    postalCode: string;
    city: string;
    country: string;
    countryCode?: string;
}
export interface KanzenAccountPayload {
    name: string;
    notes?: string | null;
    identificationNumber?: string | null;
    phone?: string | null;
    parentId?: string | null;
    accountType?: string;
    invoicingType?: boolean;
    originId?: string | null;
    addresses?: KanzenAddress[];
    accountRelationTypes?: string[];
}
export interface KanzenAddressResponse {
    id: string;
    type: string;
    line1: string;
    postalCode: string;
    city: string;
    country: string;
    countryCode: string;
}
export interface KanzenAccountResponse {
    id: string;
    name: string;
    notes: string | null;
    identificationNumber: string | null;
    phone: string | null;
    parentId: string | null;
    accountType: string;
    invoicingType: boolean;
    originId: string | null;
    addresses: KanzenAddressResponse[];
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
}
/**
 * Envelope of every webhook sent by Kanzen.
 * Mirrors `WebhookPayload` in Kanzen (`webhook_events.ts`).
 */
export interface KanzenWebhookEnvelope<E extends string = string, D = unknown> {
    event: E;
    timestamp: string;
    updatedAt: string;
    tenantId: string;
    /** User who made the change in Kanzen, null when unknown */
    actorId: string | null;
    data: D;
}
/** `data` of `account.created` and `account.updated`. */
export interface KanzenAccountEventData {
    id: string;
    name: string;
    firstname: string | null;
    lastname: string | null;
    email: string | null;
    phone: string | null;
    originId: string | null;
    /** Value of the first account relation type, null when the account has none */
    accountType: string | null;
}
/** `data` of `contact.created` and `contact.updated`. */
export interface KanzenContactEventData {
    id: string;
    firstname: string | null;
    lastname: string | null;
    fullname: string;
    civilityId: string | null;
    emailaddress2: string | null;
    phone2: string | null;
    mainCommunicationLanguage: string | null;
    originId: string | null;
}
/** `data` of `sepa_mandate.signed`. Holds no bank details. */
export interface KanzenSepaMandateSignedEventData {
    /** Mandate id */
    id: string;
    rum: string;
    debtorAccountId: string;
    coveredAccountIds: string[];
    signedAt: string;
}
/** `data` of `sepa_mandate.rejected` and `sepa_mandate.revoked`. Holds no bank details. */
export interface KanzenSepaMandateStatusEventData {
    /** Mandate id */
    id: string;
    rum: string;
    debtorAccountId: string;
    coveredAccountIds: string[];
    /** Null for a mandate rejected before it was signed */
    signedAt: string | null;
    status: 'REJECTED' | 'REVOKED';
    /** When the status changed (ISO 8601) */
    changedAt: string;
}
/** `data` of `account.deleted` and `contact.deleted`. */
export interface KanzenDeletedEventData {
    id: string;
    originId: string | null;
}
export type KanzenAccountWebhookPayload = KanzenWebhookEnvelope<'account.created' | 'account.updated', KanzenAccountEventData> | KanzenWebhookEnvelope<'account.deleted', KanzenDeletedEventData>;
export type KanzenContactWebhookPayload = KanzenWebhookEnvelope<'contact.created' | 'contact.updated', KanzenContactEventData> | KanzenWebhookEnvelope<'contact.deleted', KanzenDeletedEventData>;
/**
 * Discriminated union of all webhook payloads sent by Kanzen.
 * Use the `event` field to narrow the type of `data`.
 *
 * @example
 * if (payload.event === 'account.created') {
 *   // payload.data is KanzenAccountEventData
 * }
 */
export type KanzenWebhookPayload = KanzenWebhookEnvelope<'account.created', KanzenAccountEventData> | KanzenWebhookEnvelope<'account.updated', KanzenAccountEventData> | KanzenWebhookEnvelope<'account.deleted', KanzenDeletedEventData> | KanzenWebhookEnvelope<'account.locked', KanzenLockEventData> | KanzenWebhookEnvelope<'account.unlocked', KanzenLockEventData> | KanzenWebhookEnvelope<'account.lock_extended', KanzenLockEventData> | KanzenWebhookEnvelope<'contact.created', KanzenContactEventData> | KanzenWebhookEnvelope<'contact.updated', KanzenContactEventData> | KanzenWebhookEnvelope<'contact.deleted', KanzenDeletedEventData> | KanzenWebhookEnvelope<'contact.locked', KanzenLockEventData> | KanzenWebhookEnvelope<'contact.unlocked', KanzenLockEventData> | KanzenWebhookEnvelope<'contact.lock_extended', KanzenLockEventData> | KanzenWebhookEnvelope<'sepa_mandate.signed', KanzenSepaMandateSignedEventData> | KanzenWebhookEnvelope<'sepa_mandate.rejected', KanzenSepaMandateStatusEventData> | KanzenWebhookEnvelope<'sepa_mandate.revoked', KanzenSepaMandateStatusEventData>;
export interface KanzenLockPayload {
    entityType: string;
    entityId: string | number;
    leaseTtl?: number;
}
export interface KanzenLockResponse {
    success: boolean;
    ttl?: number;
    error?: string;
}
/**
 * Data shape carried by lock webhook events (account.locked, contact.unlocked, etc.).
 */
export interface KanzenLockEventData {
    /** Entity type in Kanzen — 'account' or 'contact' */
    entityType: string;
    /** Kanzen ID of the locked entity */
    entityId: string;
    /** Lease TTL in seconds — present on lock / extend, absent on unlock */
    leaseTtl?: number;
}
export interface KanzenContactPayload {
    civilityId?: string | null;
    lastname?: string | null;
    firstname?: string | null;
    accountId?: string | null;
    emailaddress2?: string | null;
    phone2?: string | null;
    contactRelationType?: string | null;
    mainCommunicationLanguage?: string | null;
    originId?: string;
    accounts?: {
        id: string;
        relationType?: string;
    }[];
    additionalFields?: {
        jobtitle?: string | null;
        emailaddress1?: string | null;
        phone1?: string | null;
        accountId?: string | null;
    };
}
export interface KanzenContactResponse {
    id: string;
    civilityId: string | null;
    lastname: string;
    firstname: string;
    emailaddress2: string | null;
    phone2: string | null;
    mainCommunicationLanguage: string | null;
    originId?: string | null;
    accounts: {
        id: string;
        name: string;
        $extras?: {
            pivot_contact_relation_type_id?: string;
            pivot_contact_relation_type_name?: string;
        };
    }[];
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
}
export interface KanzenOAuthConfigOptions {
    /** Base URL of the KANZen API (e.g., 'https://kanzen.mycompany.com') */
    apiUrl: string;
    /** OAuth Client ID */
    clientId: string;
    /** OAuth Client Secret (Optional for public/PKCE clients) */
    clientSecret?: string;
    /** Requested scopes (defaults to ['openid', 'profile', 'email']) */
    scopes?: string[];
}
export interface NextAuthCustomProviderConfig {
    id: string;
    name: string;
    type: 'oauth';
    authorization: string;
    token: string;
    userinfo: string;
    profile: (profile: any) => {
        id: string;
        name: string;
        email: string;
        image: string;
        roles: string[];
        groups: string[];
    };
    clientId: string;
    clientSecret?: string;
}
export type KanzenSepaMandateStatus = 'PENDING' | 'SENT' | 'SIGNED' | 'REJECTED' | 'REVOKED';
/** `B2B` = SEPA Interentreprises, `CORE` = SEPA Core (individuals) */
export type KanzenSepaMandateScheme = 'B2B' | 'CORE';
export interface KanzenSepaMandate {
    id: string;
    accountId: string;
    projectId: string | null;
    /** Unique mandate reference (Référence Unique de Mandat) */
    rum: string;
    /** Free label shown on the mandate, null when none */
    label: string | null;
    status: KanzenSepaMandateStatus;
    scheme: KanzenSepaMandateScheme;
    iban: string | null;
    bic: string | null;
    signedAt: string | null;
    /** Accounts the mandate covers: the debtor account and the descendants added to it */
    coveredAccountIds: string[];
    /** Name of the person who acted in the external app */
    externalActor: string | null;
    createdAt: string;
    updatedAt: string;
}
export interface KanzenCreateSepaMandatePayload {
    projectId?: string;
    iban?: string;
    bic?: string;
    /** Defaults to `CORE` for individual accounts, `B2B` otherwise */
    scheme?: KanzenSepaMandateScheme;
    externalActor?: string;
    label?: string;
    /** Descendants of the debtor account to cover as well (the debtor is always covered) */
    coveredAccountIds?: string[];
}
export interface KanzenUpdateSepaMandatePayload {
    /** `SIGNED` is reached only through `uploadSignedSepaMandate`; `PENDING` never */
    status?: 'SENT' | 'REJECTED' | 'REVOKED';
    iban?: string | null;
    bic?: string | null;
    externalActor?: string;
    label?: string | null;
}
export type KanzenSepaSigningRequestStatus = 'OPEN' | 'COMPLETED' | 'EXPIRED' | 'CANCELLED';
/**
 * A request sent to a contact to sign one or more mandates on a Kanzen-hosted page.
 * The signing link is sent only by e-mail and never returned by the API.
 */
export interface KanzenSepaSigningRequest {
    id: string;
    contactId: string;
    mandateIds: string[];
    status: KanzenSepaSigningRequestStatus;
    expiresAt: string;
    sentAt: string | null;
    completedAt: string | null;
}
export interface KanzenCreateSepaSigningRequestPayload {
    /** Contact who signs; must be attached to each mandate's debtor account */
    contactId: string;
    mandateIds: string[];
}
export interface KanzenListSepaSigningRequestsFilter {
    accountId?: string;
    mandateId?: string;
    status?: KanzenSepaSigningRequestStatus;
}
/** Short-lived signed download URL */
export interface KanzenSignedUrl {
    url: string;
}
/** A file to upload: its bytes and the name it keeps in Kanzen (its extension gives its type) */
export interface KanzenUploadFile {
    content: Buffer | Blob;
    filename: string;
}
export interface KanzenUploadAccountDocumentOptions {
    /**
     * A folder inside the API key's area of the account, created on first use: a path relative to
     * the area, 1 to 10 names separated by "/" (`"2026"`, `"2026/CR"`). No leading "/", no
     * backslash, no "." or ".." name, no control character: Kanzen refuses those with a 422.
     */
    folder?: string;
    /** Timeout of this upload only, in ms (the client `timeoutMs` by default) */
    timeoutMs?: number;
    /** Aborts the upload; the error thrown is the one of the signal, not a KanzenApiError */
    signal?: AbortSignal;
}
export interface KanzenListAllAccountDocumentsOptions {
    /** Only the files of this folder of the API key's area (same path rules as the upload) */
    folder?: string;
}
export interface KanzenListAccountDocumentsOptions extends KanzenListAllAccountDocumentsOptions {
    /** From 1 (1 by default) */
    page?: number;
    /** Files per page: 50 by default, at most 100 */
    limit?: number;
}
/** One page of documents, newest first */
export interface KanzenAccountDocumentsPage {
    meta: {
        total: number;
        perPage: number;
        currentPage: number;
        lastPage: number;
    };
    data: KanzenAccountDocument[];
}
/** A file of the API key's area in the document folder (GED) of an account */
export interface KanzenAccountDocument {
    id: string;
    name: string;
    folderId: string;
    folderName: string | null;
    createdAt: string;
    /** In bytes, only in the answer of an upload */
    size?: number;
}
/** A short-lived download link of a document (10 minutes): never store it, ask again */
export interface KanzenAccountDocumentUrl {
    url: string;
    name: string;
    expiresAt: string;
}
export interface KanzenPaymentMethod {
    id: string;
    name: string;
    value: string;
}
export interface KanzenProjectStatus {
    id: string;
    name: string;
    value: string;
}
export interface KanzenProjectInvoicingType {
    id: string;
    name: string;
    value: string;
    /** True when projects of this type are invoiced by milestones */
    milestones: boolean;
}
export interface KanzenProjectMilestoneInput {
    name: string;
    /** YYYY-MM-DD */
    invoicingDate: string;
    quantity: number;
    unitPrice: number;
    currencyId?: string;
    description?: string;
}
export interface KanzenProjectMilestone extends KanzenProjectMilestoneInput {
    id: string;
    projectId: string;
}
export interface KanzenCreateProjectPayload {
    name: string;
    accountId: string;
    statusId: string;
    categoryId?: string;
    projectInvoicingTypeId?: string;
    paymentMethodId?: string | null;
    startDate?: string;
    endDate?: string;
    year?: number;
    currencyId?: string;
}
export type KanzenUpdateProjectPayload = Partial<KanzenCreateProjectPayload> & {
    milestones?: {
        create?: KanzenProjectMilestoneInput[];
        update?: (Partial<KanzenProjectMilestoneInput> & {
            id: string;
        })[];
        delete?: string[];
    };
};
export interface KanzenProject {
    id: string;
    name: string;
    projectCode: string;
    accountId: string;
    statusId: string;
    paymentMethodId: string | null;
    currencyId: string | null;
    startDate: string | null;
    endDate: string | null;
    milestones?: KanzenProjectMilestone[];
}
