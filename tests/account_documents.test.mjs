// Tests of the account documents methods (and the helpers they share) against the built dist/,
// with a mocked fetch. Run with `yarn test` (builds first).
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";

import { KanzenClient, KanzenApiError } from "../dist/index.js";

const realFetch = globalThis.fetch;
let calls = [];

/** Replace fetch: `answer(url, init)` returns the Response, every call is recorded */
function mockFetch(answer) {
  calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return answer(new URL(url), init);
  };
}

const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const client = () => new KanzenClient({ apiUrl: "https://kanzen.test/", apiKey: "key" });

afterEach(() => {
  globalThis.fetch = realFetch;
});

test("uploadAccountDocument posts multipart to /accounts/:id/documents and returns the bare array", async () => {
  mockFetch(() => json([{ id: "d1", name: "a.pdf" }], 201));
  const documents = await client().uploadAccountDocument(
    "acc 1",
    [
      { content: new Blob(["%PDF"]), filename: "SCAN.PDF" },
      { content: Buffer.from("a;b"), filename: "list.csv" },
    ],
    { folder: "2026/CR" },
  );

  assert.deepEqual(documents, [{ id: "d1", name: "a.pdf" }]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://kanzen.test/accounts/acc%201/documents");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.headers["x-api-key"], "key");
  assert.equal(calls[0].init.headers["Content-Type"], undefined, "fetch sets the multipart boundary");

  const form = calls[0].init.body;
  assert.deepEqual([...form.keys()], ["files", "files", "folder"]);
  const [pdf, csv] = form.getAll("files");
  assert.equal(pdf.name, "SCAN.PDF");
  assert.equal(pdf.type, "application/pdf", "a Blob without a type gets the type of its name");
  assert.equal(csv.name, "list.csv");
  assert.equal(csv.type, "text/csv", "a Buffer gets the type of its name");
  assert.equal(form.get("folder"), "2026/CR");
});

test("uploadAccountDocument keeps the type of a typed Blob and sends no folder by default", async () => {
  mockFetch(() => json([], 201));
  await client().uploadAccountDocument("a", {
    content: new Blob(["x"], { type: "text/plain" }),
    filename: "y.pdf",
  });
  const form = calls[0].init.body;
  assert.equal(form.get("files").type, "text/plain");
  assert.equal(form.has("folder"), false);
});

test("uploadAccountDocument with no file throws KanzenApiError NO_FILE without a request", async () => {
  mockFetch(() => json([], 201));
  await assert.rejects(client().uploadAccountDocument("a", []), (error) => {
    assert.ok(error instanceof KanzenApiError);
    assert.equal(error.code, "NO_FILE");
    assert.equal(error.status, null);
    return true;
  });
  assert.equal(calls.length, 0);
});

test("listAccountDocuments reads one page with folder, page and limit", async () => {
  const page = { meta: { total: 3, perPage: 50, currentPage: 2, lastPage: 3 }, data: [{ id: "p2" }] };
  mockFetch(() => json(page));
  const result = await client().listAccountDocuments("a", { folder: "2026/CR", page: 2, limit: 50 });

  assert.deepEqual(result, page);
  assert.equal(calls[0].url, "https://kanzen.test/accounts/a/documents?folder=2026%2FCR&page=2&limit=50");
});

test("listAccountDocuments without options sends no query string", async () => {
  mockFetch(() => json({ meta: { total: 0, perPage: 50, currentPage: 1, lastPage: 1 }, data: [] }));
  await client().listAccountDocuments("a");
  assert.equal(calls[0].url, "https://kanzen.test/accounts/a/documents");
});

test("listAllAccountDocuments reads every page with page/limit (100)", async () => {
  mockFetch((url) => {
    const page = Number(url.searchParams.get("page"));
    return json({ meta: { total: 3, perPage: 100, currentPage: page, lastPage: 3 }, data: [{ id: `p${page}` }] });
  });
  const all = await client().listAllAccountDocuments("a", { folder: "2026" });

  assert.deepEqual(all.map((d) => d.id), ["p1", "p2", "p3"]);
  assert.deepEqual(calls.map((c) => c.url), [1, 2, 3].map(
    (page) => `https://kanzen.test/accounts/a/documents?folder=2026&page=${page}&limit=100`,
  ));
});

test("getAccountDocumentUrl reads /accounts/:id/documents/:documentId/url", async () => {
  const link = { url: "https://storage/x", name: "a.pdf", expiresAt: "2026-11-29T10:10:00Z" };
  mockFetch(() => json(link));
  assert.deepEqual(await client().getAccountDocumentUrl("a", "d/1"), link);
  assert.equal(calls[0].url, "https://kanzen.test/accounts/a/documents/d%2F1/url");
});

test("project lists use the shared listAll with $page/$limit", async () => {
  mockFetch((url) => {
    const page = Number(url.searchParams.get("$page"));
    return json({ data: [{ id: `q${page}` }], meta: { lastPage: 2 } });
  });
  const methods = await client().listPaymentMethods({ value: "SEPA_DEBIT" });

  assert.deepEqual(methods.map((m) => m.id), ["q1", "q2"]);
  assert.deepEqual(calls.map((c) => c.url), [1, 2].map(
    (page) => `https://kanzen.test/payment-methods?value=SEPA_DEBIT&%24page=${page}&%24limit=100`,
  ));
});

test("the shared listAll reads a page without meta, or a bare array, as one page", async () => {
  mockFetch(() => json({ data: [{ id: "n" }] }));
  assert.equal((await client().listProjectStatuses()).length, 1);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://kanzen.test/project-statuses?%24page=1&%24limit=100");

  mockFetch(() => json([{ id: "x" }, { id: "y" }]));
  assert.equal((await client().listProjectInvoicingTypes()).length, 2);
  assert.equal(calls.length, 1);
});

test("uploadSignedSepaMandate types a Blob without a type from its name, keeps a typed one", async () => {
  mockFetch(() => json({ id: "m1" }));
  await client().uploadSignedSepaMandate("m1", new Blob(["%PDF"]), "signed.pdf");
  await client().uploadSignedSepaMandate("m1", new Blob(["x"], { type: "image/png" }), "signed.pdf");
  await client().uploadSignedSepaMandate("m1", Buffer.from([0xff, 0xd8, 0xff]), "signed.jpg");

  assert.equal(calls[0].url, "https://kanzen.test/sepa-mandates/m1/signed");
  assert.deepEqual(calls.map((c) => c.init.body.get("file").type), ["application/pdf", "image/png", "image/jpeg"]);
});

test("uploadAccountDocument timeoutMs applies to this call only", async () => {
  // AbortSignal.timeout does not keep the event loop alive: hold it open while the test waits
  const keepAlive = setTimeout(() => {}, 5000);
  const seen = [];
  globalThis.fetch = (_url, init) =>
    new Promise((_resolve, reject) => {
      seen.push(init);
      init.signal.addEventListener("abort", () => reject(init.signal.reason));
    });
  try {
    await assert.rejects(
      client().uploadAccountDocument("a", { content: Buffer.from("x"), filename: "a.txt" }, { timeoutMs: 50 }),
      (error) => {
        assert.ok(error instanceof KanzenApiError);
        assert.equal(error.code, "TIMEOUT");
        assert.match(error.message, /after 50 ms/);
        return true;
      },
    );
    assert.equal("timeoutMs" in seen[0], false, "timeoutMs is not passed to fetch");
  } finally {
    clearTimeout(keepAlive);
  }
});

test("uploadAccountDocument passes the caller's signal through", async () => {
  globalThis.fetch = (_url, init) =>
    new Promise((_resolve, reject) => {
      init.signal.addEventListener("abort", () => reject(init.signal.reason));
    });
  const controller = new AbortController();
  setTimeout(() => controller.abort(), 20);
  await assert.rejects(
    client().uploadAccountDocument("a", { content: Buffer.from("x"), filename: "a.txt" }, { signal: controller.signal }),
    (error) => {
      assert.equal(error instanceof KanzenApiError, false, "the signal's own error, not a KanzenApiError");
      assert.equal(error.name, "AbortError");
      return true;
    },
  );
});
