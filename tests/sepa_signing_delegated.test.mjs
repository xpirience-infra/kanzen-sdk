// Test of the sepa_signing_request.delegated webhook against the built dist/ (no network).
// Run with `yarn test` (builds first).
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

import { KanzenClient } from "../dist/index.js";

const secret = "whsec_test";

test("parses sepa_signing_request.delegated", async () => {
  const data = {
    fromRequestId: "req-1",
    toRequestId: "req-2",
    fromContactId: "contact-1",
    toContactId: "contact-2",
    mandateIds: ["m1", "m2"],
    delegatedAt: "2026-12-11T10:00:00.000Z",
  };
  const rawBody = JSON.stringify({
    event: "sepa_signing_request.delegated",
    timestamp: "2026-12-11T10:00:00.000Z",
    updatedAt: "2026-12-11T10:00:00.000Z",
    tenantId: "t1",
    actorId: null,
    data,
  });
  const signature = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

  const received = [];
  const unknown = [];
  const kanzen = new KanzenClient({
    apiUrl: "https://kanzen.test/",
    apiKey: "key",
    webhookSecret: secret,
    onSepaSigningRequestDelegated: (d) => received.push(d),
    onUnknownEvent: (e) => unknown.push(e),
  });

  const res = { statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k] = v; }, writeHead(s) { this.statusCode = s; }, end(b) { this.body = b; } };
  await kanzen.handleRaw(rawBody, signature, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(received, [data]);
  assert.deepEqual(unknown, []);
});
