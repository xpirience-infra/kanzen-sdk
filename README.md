# @xpirience-infra/kanzen-sdk

TypeScript SDK for the Kanzen API. Handles outbound entity sync (accounts, contacts, locks) **and** inbound webhook event dispatching — one client object, configured once.

---

## Installation

```bash
# yarn
yarn add @xpirience-infra/kanzen-sdk

# npm
npm install @xpirience-infra/kanzen-sdk
```

> Requires Node.js ≥ 18. Published to GitHub Packages.

---

## Quick Start

```ts
import { KanzenClient } from '@xpirience-infra/kanzen-sdk'

const kanzen = new KanzenClient({
  apiUrl: 'https://api.kanzen.io',
  apiKey: process.env.KANZEN_API_KEY!,
  webhookSecret: process.env.KANZEN_WEBHOOK_SECRET,

  // Inbound event handlers
  onAccountCreated: async (data) => {
    console.log('Account created in Kanzen:', data.id)
    // Map data to your local schema and save
  },
  onContactUpdated: async (data) => {
    console.log('Contact updated:', data.id)
  },
})
```

---

## Constructor Options

```ts
interface KanzenClientOptions {
  /** Base URL of the Kanzen API (e.g. 'https://api.kanzen.io') */
  apiUrl: string

  /** API key for authenticating outbound requests */
  apiKey: string

  /** Request timeout in milliseconds. Default 30000. */
  timeoutMs?: number

  /**
   * HMAC-SHA256 shared secret used to verify inbound webhook signatures.
   * Required when using client.handle().
   */
  webhookSecret?: string

  /** Enable logging. true = 'verbose'. Options: 'none' | 'info' | 'verbose' | 'trace' */
  debug?: boolean | 'none' | 'info' | 'verbose' | 'trace'

  /** Custom logger. Defaults to console.log with [kanzen-sdk] prefix. */
  logger?: (level: 'info' | 'verbose' | 'trace', message: string, meta?: any) => void

  // ── Inbound webhook handlers (all optional) ───────────────────────────────
  onAccountCreated?: (data: KanzenAccountEventData) => Promise<void> | void
  onAccountUpdated?: (data: KanzenAccountEventData) => Promise<void> | void
  onAccountDeleted?: (data: KanzenDeletedEventData) => Promise<void> | void
  onContactCreated?: (data: KanzenContactEventData) => Promise<void> | void
  onContactUpdated?: (data: KanzenContactEventData) => Promise<void> | void
  onContactDeleted?: (data: KanzenDeletedEventData) => Promise<void> | void
  onSepaMandateSigned?: (data: KanzenSepaMandateSignedEventData) => Promise<void> | void

  /**
   * Fallback for unrecognised event types.
   * Useful for forward-compatibility when Kanzen adds new events.
   */
  onUnknownEvent?: (event: string, data: unknown) => Promise<void> | void
}
```

---

## Inbound Webhooks — `client.handle(req, res)`

The SDK can receive and dispatch webhook events sent by Kanzen to your application.

### How it works

```
Kanzen (sender)                          Your app (receiver)
─────────────────────────────────────    ──────────────────────────────────────
1. Builds JSON body
2. HMAC-SHA256(rawBody, webhookSecret)
3. Sets header:
   x-kanzen-signature: <hex>
4. POST body + header ────────────────►  5. client.handle(req, res) reads body
                                         6. Reads x-kanzen-signature header
                                         7. HMAC-SHA256(rawBody, webhookSecret)
                                         8. timing-safe compare → 401 if mismatch
                                         9. Dispatches to onAccountCreated / …
                                        10. Responds 200 { success: true }
```

The `webhookSecret` is a shared secret configured on both Kanzen's side (dashboard) and your `.env`. It never travels over the wire — only the HMAC digest does.

### Framework Examples

#### Adonis v6

```ts
// app/services/kanzen_service.ts
import { KanzenClient } from '@xpirience-infra/kanzen-sdk'
import env from '#start/env'

export class KanzenService {
  private client = new KanzenClient({
    apiUrl: env.get('KANZEN_API_URL'),
    apiKey: env.get('KANZEN_API_KEY'),
    webhookSecret: env.get('KANZEN_WEBHOOK_SECRET'),

    onAccountCreated: async (data) => {
      // Save to your local DB here
      await Client.create({ kanzenId: data.id, nom: data.name })
    },
    onAccountUpdated: async (data) => { /* ... */ },
    onAccountDeleted: async (data) => { /* ... */ },
    onContactCreated: async (data) => { /* ... */ },
    onContactUpdated: async (data) => { /* ... */ },
    onContactDeleted: async (data) => { /* ... */ },
  })

  getClient() { return this.client }
}

export default new KanzenService()
```

```ts
// app/controllers/kanzen_webhook_controller.ts
import type { HttpContext } from '@adonisjs/core/http'
import kanzenService from '#services/kanzen_service'

export default class KanzenWebhookController {
  async handle({ request, response }: HttpContext) {
    await kanzenService.getClient().handle(request.request, response.response)
  }
}
```

```ts
// start/routes.ts
router.post('/api/webhooks/kanzen', [KanzenWebhookController, 'handle'])
// No middleware needed — signature verification is built-in
```

#### Express

```ts
import express from 'express'
import { KanzenClient } from '@xpirience-infra/kanzen-sdk'

const kanzen = new KanzenClient({
  apiUrl: process.env.KANZEN_API_URL!,
  apiKey: process.env.KANZEN_API_KEY!,
  webhookSecret: process.env.KANZEN_WEBHOOK_SECRET,
  onAccountCreated: async (data) => { /* ... */ },
})

const app = express()

// IMPORTANT: Do NOT use express.json() before this route.
// The SDK reads the raw body stream itself for HMAC verification.
app.post('/webhooks/kanzen', (req, res) => {
  kanzen.handle(req, res)
})
```

> ⚠️ **Important**: Do not apply a body-parsing middleware (e.g. `express.json()`) before the webhook route. The SDK reads the raw request stream to compute the HMAC signature. If the body has already been consumed, verification will fail.

### Event Reference

| Event | Handler | `data` type |
|---|---|---|
| `account.created` | `onAccountCreated` | `KanzenAccountEventData` |
| `account.updated` | `onAccountUpdated` | `KanzenAccountEventData` |
| `account.deleted` | `onAccountDeleted` | `KanzenDeletedEventData` |
| `contact.created` | `onContactCreated` | `KanzenContactEventData` |
| `contact.updated` | `onContactUpdated` | `KanzenContactEventData` |
| `contact.deleted` | `onContactDeleted` | `KanzenDeletedEventData` |
| `account.locked` / `account.unlocked` / `account.lock_extended` | `onAccountLocked` / `onAccountUnlocked` / `onAccountLockExtended` | `KanzenLockEventData` |
| `contact.locked` / `contact.unlocked` / `contact.lock_extended` | `onContactLocked` / `onContactUnlocked` / `onContactLockExtended` | `KanzenLockEventData` |
| `sepa_mandate.signed` | `onSepaMandateSigned` | `KanzenSepaMandateSignedEventData` |
| *(any other)* | `onUnknownEvent` | `unknown` |

Every event arrives in the envelope `KanzenWebhookEnvelope`: `{ event, timestamp, updatedAt, tenantId, actorId, data }`. `actorId` is the Kanzen user who made the change, or `null`. The `data` of create and update events holds only the fields listed in `KanzenAccountEventData` and `KanzenContactEventData` (not the full API response); `originId` is included. Contacts can be created and updated with `originId` too (`KanzenContactPayload.originId`).

### Response Codes

| Code | Meaning |
|---|---|
| `200` | Event handled successfully |
| `400` | Missing/empty body or invalid JSON |
| `401` | Missing or invalid `x-kanzen-signature` |
| `500` | `webhookSecret` not configured, or event handler threw |

---

## Outbound API — Accounts

```ts
// Create an account
const account = await kanzen.createAccount({
  name: 'Acme Corp',
  identificationNumber: '12345678900123',  // SIRET
  phone: '+33 1 23 45 67 89',
  accountType: 'company',
  addresses: [{
    type: 'primary',
    line1: '1 rue de la Paix',
    postalCode: '75001',
    city: 'Paris',
    country: 'France',
    countryCode: 'FR',
  }],
})
console.log(account.id) // Kanzen UUID

// Update
await kanzen.updateAccount(account.id, { phone: '+33 1 99 99 99 99' })

// Delete (soft)
await kanzen.deleteAccount(account.id)
```

---

## Outbound API — Contacts

```ts
// Create a contact
const contact = await kanzen.createContact({
  lastname: 'Dupont',
  firstname: 'Jean',
  emailaddress2: 'jean.dupont@acme.com',
  phone2: '+33 6 12 34 56 78',
  accounts: [{ id: account.id }],
  additionalFields: {
    jobtitle: 'Directeur',
  },
})

// Get a contact
const c = await kanzen.getContact(contact.id)

// Update
await kanzen.updateContact(contact.id, { phone2: '+33 6 99 99 99 99' })

// Detach from an account
await kanzen.detachContact(contact.id, account.id)

// Delete (soft)
await kanzen.deleteContact(contact.id)
```

---

## Outbound API — Locks

Locks prevent simultaneous edits on the same entity from both sides.

```ts
// Acquire a lock (15s TTL)
await kanzen.acquireLock({ entityType: 'account', entityId: account.id, leaseTtl: 15 })

// Extend before expiry
await kanzen.extendLock({ entityType: 'account', entityId: account.id, leaseTtl: 15 })

// Release when done
await kanzen.releaseLock({ entityType: 'account', entityId: account.id })
```

---

## Outbound API — SEPA Mandates

A SEPA mandate belongs to an account; an account can hold several (one per debited bank account). Statuses: `PENDING`, `SENT`, `SIGNED`, `REJECTED`, `REVOKED`. `externalActor` records the name of the person who acted in your app.

```ts
// List the mandates of an account
const mandates = await kanzen.listSepaMandates(account.id)

// Create a mandate (all fields optional; scheme defaults to CORE for individuals, B2B otherwise)
const mandate = await kanzen.createSepaMandate(account.id, {
  iban: 'FR7630006000011234567890189',
  bic: 'AGRIFRPP',
  externalActor: 'Jane Doe',
  label: 'Head office and sites',
  // Descendants of the debtor account to cover as well (the debtor is always covered)
  coveredAccountIds: [site.id],
})
// mandate.rum, mandate.status === 'PENDING', mandate.coveredAccountIds === [account.id, site.id]

// Download the PDF to sign (short-lived URL)
const { url: pdfUrl } = await kanzen.getSepaMandatePdfUrl(mandate.id)

// Upload the signed copy (Buffer or Blob; PDF, PNG or JPEG). The mandate becomes SIGNED.
const signed = await kanzen.uploadSignedSepaMandate(mandate.id, fileBuffer, 'mandate.pdf', 'Jane Doe')

// Download the signed copy (short-lived URL)
const { url: signedUrl } = await kanzen.getSignedSepaMandateUrl(mandate.id)

// A covered account (a site) opens its parent's signed mandate with its own rights (422 if the mandate does not cover it)
const { url: siteUrl } = await kanzen.getSignedSepaMandateUrl(mandate.id, { accountId: site.id })

// Update status ('SENT' | 'REJECTED' | 'REVOKED') or bank details.
// SIGNED is set only by uploadSignedSepaMandate; a mandate never goes back to PENDING.
await kanzen.updateSepaMandate(mandate.id, { status: 'REVOKED', externalActor: 'Jane Doe' })

// Rename or clear the label
await kanzen.updateSepaMandate(mandate.id, { label: null })
```

A refused status change throws `Kanzen API Error (409): ...E_SEPA_MANDATE_TRANSITION...`; an unknown mandate or account throws `Kanzen API Error (404): ...`.

### Covered accounts

One mandate can cover the debtor account and its descendants (groups, sites). `coveredAccountIds` always holds the debtor account. An account can be covered by only one live mandate at a time.

```ts
// Add sites to a mandate
const updated = await kanzen.addSepaMandateCoveredAccounts(mandate.id, [newSite.id])

// Remove a site (the debtor account cannot be removed)
await kanzen.removeSepaMandateCoveredAccount(mandate.id, newSite.id)
```

A site joining a signed mandate needs no new signature; Kanzen copies the IBAN/BIC to the site account.

Errors, in the body of a `Kanzen API Error (422)`:

| Code | Meaning |
|------|---------|
| `SEPA_MANDATE_NOT_DESCENDANT` | An account is not a descendant of the debtor account |
| `SEPA_MANDATE_ACCOUNT_ALREADY_COVERED` | An account is already covered by another live mandate |

### Signing requests

The debtor can sign mandates online instead of uploading a signed copy:

1. Create the mandates (`createSepaMandate`).
2. Create one signing request per signer, with all the mandates that signer signs.
3. Kanzen marks the mandates `SENT` and e-mails the contact one link.
4. The contact signs on a page hosted by Kanzen. The mandates become `SIGNED`, the request becomes `COMPLETED`, and Kanzen sends the `sepa_mandate.signed` webhook for each mandate.

The link is sent only by e-mail. The API never returns it.

```ts
const request = await kanzen.createSepaSigningRequest({
  contactId: contact.id, // must be attached to each mandate's debtor account
  mandateIds: [mandateA.id, mandateB.id],
})
// request.status === 'OPEN', request.expiresAt

// Requests of an account or of a mandate
const requests = await kanzen.listSepaSigningRequests({ accountId: account.id })
const forMandate = await kanzen.listSepaSigningRequests({ mandateId: mandateA.id })

// Filter by status ('OPEN' | 'COMPLETED' | 'EXPIRED' | 'CANCELLED')
const open = await kanzen.listSepaSigningRequests({ accountId: account.id, status: 'OPEN' })

// Send a new link (the previous link stops working, the expiry is reset)
await kanzen.resendSepaSigningRequest(request.id)

// Cancel (the link stops working)
await kanzen.cancelSepaSigningRequest(request.id)
```

Request statuses: `OPEN`, `COMPLETED`, `EXPIRED`, `CANCELLED`.

Errors, in the body of a `Kanzen API Error (422)`:

| Code | Meaning |
|------|---------|
| `SEPA_SIGNING_CONTACT_NOT_ATTACHED` | The contact is not attached to a mandate's debtor account |
| `SEPA_SIGNING_ALREADY_OPEN` | A mandate already has an open signing request |

---

## Outbound API — Account documents

Each API key has its own area in the document folder (GED) of an account (client, group or site): `account_<id>/Applications/<tenant id>/<key folder>/`. The key folder comes from the key's name (`Portail RFA` gives `portail-rfa`) and never changes. A key reads and writes only inside its area: the rest of the account folder (SEPA mandates, invoices, projects, other keys' areas, other tenants' areas) answers 404, like an unknown file.

Only an API key may call these routes (a session user or a portal contact gets 403). Reading needs `account.get` on the account. Writing also needs the `account-document.manage` permission: an admin gives it to the role of the key's user.

```ts
// Upload one or more files (Buffer or Blob) to the area, or to a folder inside it, created on first use
const documents = await kanzen.uploadAccountDocument(
  account.id,
  [
    { content: pdfBuffer, filename: 'CR stratégique.pdf' },
    { content: csvBuffer, filename: 'liste.csv' },
  ],
  { folder: 'Portail RFA/2026', timeoutMs: 120_000 },
)
// documents: [{ id, name, folderId, folderName: '2026', createdAt, size }, ...]

// One page of the area (every level, newest first), or of one folder inside it
const { data, meta } = await kanzen.listAccountDocuments(account.id, { page: 1, limit: 100 })
// meta: { total, perPage, currentPage, lastPage }

// Every page, as one array
const all = await kanzen.listAllAccountDocuments(account.id, { folder: 'Portail RFA' })

// A download link valid 10 minutes, saved under the file's name: ask again, never store it
const { url, name, expiresAt } = await kanzen.getDocumentUrl(account.id, documents[0].id)
```

`folder` is a path relative to the key's area: 1 to 10 names separated by `/`, each 1 to 100 characters. A leading `/`, an empty name (`a//b`, `a/`), a `.` or `..` name, a `\`, a control character or NUL is a 422.

Accepted types: `pdf`, `png`, `jpg`, `jpeg`, `doc`, `docx`, `xls`, `xlsx`, `ppt`, `pptx`, `odt`, `ods`, `csv`, `txt` (any case). At most 10 files per upload, 20 MB in total per request. The SDK sends each file with the MIME type of its extension (also for a `Blob` without a type). Kanzen checks the first bytes of `pdf`, `png`, `jpg`/`jpeg` and the zip formats: content that does not match the extension is a 422.

Large files: like every request, an upload stops after `timeoutMs` (30000 ms by default) and throws a `KanzenApiError` with `code: 'TIMEOUT'`. Give a slow upload more time with `timeoutMs` (or your own `signal`) in its options, without changing the client timeout. After a timeout the file may still have been stored: check with `listAllAccountDocuments` (it reads every page) before you send it again.

Calling `uploadAccountDocument` with an empty list throws a `KanzenApiError` with `status: null` and `code: 'NO_FILE'`, without any request.

| Status | Meaning |
|--------|---------|
| `422` | Type not accepted, no file, more than 10 files, a file over 20 MB, a bad `folder` path, a bad `page` or `limit` (`limit` over 100), or file content that does not match its extension |
| `413` | Request over 20 MB |
| `403` | The caller is a session user or a portal contact (API key only), has no `account.get` on the account, or has no `account-document.manage` (upload) |
| `404` | `code: 'E_ACCOUNT_DOCUMENT_NOT_FOUND'` in the body: unknown account, the tenant's own company, unknown document, a folder id, or a document outside the key's area |
| `404` | No such `code`: a Kanzen without these routes |

--------|-------------|---------|
| `422` | `E_VALIDATION_ERROR` (`errors` lists the fields) | Type not accepted, no file, more than 10 files, a file over 20 MB, a bad `folder` path, a bad `page` or `limit` (`limit` over 100) |
| `422` | none (`message` names the files) | File content that does not match its extension |
| `413` | `E_REQUEST_ENTITY_TOO_LARGE` | Request over 20 MB |
| `403` | none | The caller is a session user or a portal contact (API key only) |
| `403` | `E_AUTHORIZATION_FAILURE` | No `account.get` on the account, or no `account-document.manage` (upload) |
| `404` | `E_ACCOUNT_DOCUMENT_NOT_FOUND` | Unknown account, the tenant's own company, an unknown document, a folder id, or a document outside the key's area |
| `404` | none | A Kanzen without these routes |

---

## Outbound API — Projects

Create projects with milestones and look up the reference data they need. The list methods read every page and return a plain array.

```ts
const [method] = await kanzen.listPaymentMethods({ value: 'SEPA_DEBIT' })
const [status] = await kanzen.listProjectStatuses({ value: 'IN_PROGRESS' })
const invoicingTypes = await kanzen.listProjectInvoicingTypes()

const project = await kanzen.createProject({
  name: 'Brokerage 2026',
  accountId: account.id,
  statusId: status.id,
  paymentMethodId: method.id,
})

// Only the fields given are sent
await kanzen.updateProject(project.id, {
  milestones: {
    create: [{ name: 'Q1', invoicingDate: '2026-03-31', quantity: 1, unitPrice: 1200 }],
  },
})

const full = await kanzen.getProject(project.id) // milestones is optional
```

---

## Errors and timeout

Every request stops after `timeoutMs` (30000 ms by default). The client throws a `KanzenApiError` (a subclass of `Error`) for every non-2xx response and every network failure:

```ts
class KanzenApiError extends Error {
  readonly status: number | null      // HTTP status, null when no response came back
  readonly code?: 'TIMEOUT' | 'NETWORK' | 'NO_FILE'
  readonly body?: unknown             // parsed JSON, or the raw text
}
```

```ts
import { KanzenApiError } from '@xpirience-infra/kanzen-sdk'

try {
  await kanzen.getProject(id)
} catch (e) {
  if (e instanceof KanzenApiError && e.status === 404) { /* not found */ }
  if (e instanceof KanzenApiError && e.code === 'TIMEOUT') { /* retry later */ }
}
```

The message of an HTTP error is unchanged: `Kanzen API Error (404): <response text>`.

---

## OAuth Helpers

For integrating Kanzen as an OAuth / OIDC provider.

### BetterAuth

```ts
import { getBetterAuthProviderConfig } from '@xpirience-infra/kanzen-sdk'
import { betterAuth } from 'better-auth'

const auth = betterAuth({
  socialProviders: {
    kanzen: getBetterAuthProviderConfig({
      apiUrl: process.env.KANZEN_API_URL!,
      clientId: process.env.KANZEN_CLIENT_ID!,
      clientSecret: process.env.KANZEN_CLIENT_SECRET,
    }),
  },
})
```

### NextAuth

```ts
import { getNextAuthProviderConfig } from '@xpirience-infra/kanzen-sdk'
import NextAuth from 'next-auth'

export default NextAuth({
  providers: [
    getNextAuthProviderConfig({
      apiUrl: process.env.KANZEN_API_URL!,
      clientId: process.env.KANZEN_CLIENT_ID!,
      clientSecret: process.env.KANZEN_CLIENT_SECRET,
    }),
  ],
})
```

---

## Signature Verification (standalone)

If you need to verify a webhook signature manually (outside of `handle()`):

```ts
const isValid = kanzen.verifyWebhookSignature(rawBodyString, signatureHeader)
if (!isValid) {
  throw new Error('Invalid signature')
}
```

---

## Types Reference

| Type | Description |
|---|---|
| `KanzenClientOptions` | Constructor options |
| `KanzenWebhookPayload` | Discriminated union of all webhook payloads |
| `KanzenWebhookEnvelope` | Envelope of every webhook (`event`, `timestamp`, `updatedAt`, `tenantId`, `actorId`, `data`) |
| `KanzenAccountEventData` | `data` of `account.created` / `account.updated` |
| `KanzenContactEventData` | `data` of `contact.created` / `contact.updated` |
| `KanzenDeletedEventData` | `data` of `account.deleted` / `contact.deleted` |
| `KanzenLockEventData` | `data` of lock events |
| `KanzenSepaMandateSignedEventData` | `data` of `sepa_mandate.signed` (`id`, `rum`, `debtorAccountId`, `coveredAccountIds`, `signedAt`) |
| `KanzenAccountResponse` | Account data shape from the REST API |
| `KanzenAccountPayload` | Payload for creating/updating an account |
| `KanzenContactResponse` | Contact data shape from the REST API |
| `KanzenContactPayload` | Payload for creating/updating a contact |
| `KanzenAddress` | Address sub-object |
| `KanzenAddressResponse` | Address sub-object (response) |
| `KanzenLockPayload` | Lock operation payload |
| `KanzenLockResponse` | Lock operation response |
| `KanzenSepaMandate` | SEPA mandate data shape from the REST API |
| `KanzenSepaMandateStatus` | `'PENDING' \| 'SENT' \| 'SIGNED' \| 'REJECTED' \| 'REVOKED'` |
| `KanzenSepaMandateScheme` | `'B2B' \| 'CORE'` |
| `KanzenCreateSepaMandatePayload` | Payload for creating a SEPA mandate |
| `KanzenUpdateSepaMandatePayload` | Payload for updating a SEPA mandate (`status`: `'SENT' \| 'REJECTED' \| 'REVOKED'`) |
| `KanzenSepaSigningRequest` | SEPA signing request (`id`, `contactId`, `mandateIds`, `status`, `expiresAt`, `sentAt`, `completedAt`) |
| `KanzenSepaSigningRequestStatus` | `'OPEN' \| 'COMPLETED' \| 'EXPIRED' \| 'CANCELLED'` |
| `KanzenCreateSepaSigningRequestPayload` | `{ contactId, mandateIds }` |
| `KanzenListSepaSigningRequestsFilter` | `{ accountId?, mandateId?, status? }` |
| `KanzenSignedUrl` | `{ url }` short-lived download URL |
| `KanzenUploadFile` | `{ content: Buffer \| Blob, filename }` file to upload |
| `KanzenUploadAccountDocumentOptions` | `{ folder?, timeoutMs?, signal? }` folder in the key's area, per-upload timeout or signal |
| `KanzenListAccountDocumentsOptions` | `{ folder?, page?, limit? }` one page of the key's area |
| `KanzenListAllAccountDocumentsOptions` | `{ folder? }` folder to list, every page |
| `KanzenAccountDocumentsPage` | `{ data, meta: { total, perPage, currentPage, lastPage } }` |
| `KanzenAccountDocument` | `{ id, name, folderId, folderName, createdAt, size? }` file of the key's area (`size` on upload only) |
| `KanzenDocumentUrl` | `{ url, name, expiresAt }` 10-minute download link |
| `KanzenOAuthConfigOptions` | OAuth helper configuration |
| `KanzenDebugLevel` | `'none' \| 'info' \| 'verbose' \| 'trace'` |

---

## Debug Logging

```ts
const kanzen = new KanzenClient({
  // ...
  debug: 'verbose', // or true (= verbose), 'trace' (= all)
})
// Outputs: [kanzen-sdk] [INFO] Client initialized { apiUrl: '...' }
// Outputs: [kanzen-sdk] [VERBOSE] [webhook] Signature verified ✓
```

Custom logger:

```ts
const kanzen = new KanzenClient({
  // ...
  logger: (level, message, meta) => {
    myLogger[level]({ msg: message, ...meta })
  },
})
```
