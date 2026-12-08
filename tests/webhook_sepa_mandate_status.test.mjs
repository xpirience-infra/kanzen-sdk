// Tests of the sepa_mandate.rejected and sepa_mandate.revoked webhooks through handleRaw(),
// against the built dist/. Run with `yarn test` (builds first).
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

import { KanzenClient } from "../dist/index.js";

const SECRET = "webhook-secret";

/** A ServerResponse stand-in that records the status and the JSON body */
function fakeResponse() {
  return {
    status: null,
    body: null,
    writeHead(status) {
      this.status = status;
    },
    end(payload) {
      this.body = JSON.parse(payload);
    },
  };
}

function envelope(event, data) {
  return JSON.stringify({
    event,
    timestamp: "2026-12-08T10:00:00.000Z",
    updatedAt: "2026-12-08T10:00:00.000Z",
    tenantId: "tenant-1",
    actorId: "user-1",
    data,
  });
}

const sign = (body) => crypto.createHmac("sha256", SECRET).update(body).digest("hex");

const data = (status, signedAt) => ({
  id: "mandate-1",
  rum: "260003-SEPA-1",
  debtorAccountId: "account-1",
  coveredAccountIds: ["account-1", "site-1"],
  signedAt,
  status,
  changedAt: "2026-12-08T10:00:00.000Z",
});

const client = (options) =>
  new KanzenClient({ apiUrl: "https://kanzen.test/", apiKey: "key", webhookSecret: SECRET, ...options });

test("handleRaw calls onSepaMandateRejected with the data", async () => {
  let received = null;
  const body = envelope("sepa_mandate.rejected", data("REJECTED", null));
  const res = fakeResponse();
  await client({ onSepaMandateRejected: (d) => (received = d) }).handleRaw(body, sign(body), res);
  assert.equal(res.status, 200);
  assert.deepEqual(received, data("REJECTED", null));
});

test("handleRaw calls onSepaMandateRevoked with the data", async () => {
  let received = null;
  const body = envelope("sepa_mandate.revoked", data("REVOKED", "2026-11-20T09:00:00.000Z"));
  const res = fakeResponse();
  await client({ onSepaMandateRevoked: (d) => (received = d) }).handleRaw(body, sign(body), res);
  assert.equal(res.status, 200);
  assert.deepEqual(received, data("REVOKED", "2026-11-20T09:00:00.000Z"));
});

test("a revoked event without onSepaMandateRevoked answers 200 and calls no fallback", async () => {
  let unknown = null;
  const body = envelope("sepa_mandate.revoked", data("REVOKED", "2026-11-20T09:00:00.000Z"));
  const res = fakeResponse();
  await client({ onUnknownEvent: (event) => (unknown = event) }).handleRaw(body, sign(body), res);
  assert.equal(res.status, 200);
  assert.equal(unknown, null);
});
