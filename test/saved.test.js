import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server.js";

async function start(savedPath) {
  const server = createApp({ savedPath });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve())),
  };
}

function save(url, jobId) {
  return fetch(`${url}/api/saved`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jobId }),
  });
}

test("saved jobs persist across a restart, stay unique, and can be removed", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "job-board-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const path = join(dir, "saved.json");
  let app = await start(path);
  t.after(() => app.close());

  assert.deepEqual(await (await fetch(`${app.url}/api/saved`)).json(), []);
  assert.equal((await save(app.url, "j1")).status, 200);
  assert.equal((await save(app.url, "j1")).status, 200);
  assert.deepEqual((await (await fetch(`${app.url}/api/saved`)).json()).map((job) => job.id), ["j1"]);

  await app.close();
  app = await start(path);
  const saved = await (await fetch(`${app.url}/api/saved`)).json();
  assert.equal(saved[0].id, "j1");
  assert.equal(saved[0].title, "Data Analyst Intern");
  assert.equal((await fetch(`${app.url}/api/saved/j1`, { method: "DELETE" })).status, 200);
  assert.deepEqual(await (await fetch(`${app.url}/api/saved`)).json(), []);
});

test("invalid requests return clear errors without changing saved jobs", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "job-board-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const app = await start(join(dir, "saved.json"));
  t.after(() => app.close());

  const unknown = await save(app.url, "unknown");
  assert.equal(unknown.status, 404);
  assert.deepEqual(await unknown.json(), { error: "Job not found" });
  assert.equal((await fetch(`${app.url}/api/saved/unknown`, { method: "DELETE" })).status, 404);
  const missing = await save(app.url, "");
  assert.equal(missing.status, 400);
  assert.deepEqual(await missing.json(), { error: "A jobId is required" });
  const malformed = await fetch(`${app.url}/api/saved`, { method: "POST", body: "{" });
  assert.equal(malformed.status, 400);
  assert.deepEqual(await malformed.json(), { error: "Request body must be valid JSON" });
  assert.deepEqual(await (await fetch(`${app.url}/api/saved`)).json(), []);
});

test("simultaneous saves retain both jobs", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "job-board-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const app = await start(join(dir, "saved.json"));
  t.after(() => app.close());

  const responses = await Promise.all([save(app.url, "j1"), save(app.url, "j2")]);
  assert.ok(responses.every((response) => response.status === 200));
  const saved = await (await fetch(`${app.url}/api/saved`)).json();
  assert.deepEqual(saved.map((job) => job.id).sort(), ["j1", "j2"]);
});
