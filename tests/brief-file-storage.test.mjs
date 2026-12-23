import test from "node:test";
import assert from "node:assert/strict";
import { commitBriefFile, BriefStorageError, BRIEF_STORAGE_KEY } from "../lib/brief-file-storage.ts";

// The transaction consumes a validated envelope. Parsing is tested separately.
const file = { storageVersion: 4, data: { lastStep: 3, drafts: {} } };
const old = JSON.stringify({ state: { lastStep: 1 }, version: 4 });
const expected = JSON.stringify({ state: file.data, version: 4 });
function memory(initial = old) {
  let raw = initial;
  return {
    getItem(key) { assert.equal(key, BRIEF_STORAGE_KEY); return raw; },
    setItem(key, value) { assert.equal(key, BRIEF_STORAGE_KEY); raw = value; },
    removeItem(key) { assert.equal(key, BRIEF_STORAGE_KEY); raw = null; },
  };
}

test("validated import is persisted before hydration", async () => {
  const storage = memory();
  let calls = 0;
  await commitBriefFile(file, storage, () => {
    calls++;
    assert.equal(storage.getItem(BRIEF_STORAGE_KEY), expected);
  });
  assert.equal(calls, 1);
  assert.equal(storage.getItem(BRIEF_STORAGE_KEY), expected);
});
test("write failure preserves original and never hydrates", async () => {
  const storage = memory();
  storage.setItem = () => { throw new Error("Quota exceeded"); };
  let calls = 0;
  await assert.rejects(commitBriefFile(file, storage, () => { calls++; }), BriefStorageError);
  assert.equal(calls, 0);
  assert.equal(storage.getItem(BRIEF_STORAGE_KEY), old);
});
test("hydration failure restores exact previous storage", async () => {
  const storage = memory();
  let calls = 0;
  await assert.rejects(commitBriefFile(file, storage, () => {
    calls++;
    if (calls === 1) throw new Error("hydrate failure");
    assert.equal(storage.getItem(BRIEF_STORAGE_KEY), old);
  }), (error) => error instanceof BriefStorageError && !error.recoveryRequired);
  assert.equal(calls, 2);
  assert.equal(storage.getItem(BRIEF_STORAGE_KEY), old);
});
test("failed first import removes newly created entry and requires recovery", async () => {
  const storage = memory(null);
  let calls = 0;
  await assert.rejects(commitBriefFile(file, storage, () => {
    if (++calls === 1) throw new Error("hydrate failure");
  }), (error) => error instanceof BriefStorageError && error.recoveryRequired);
  assert.equal(calls, 1);
  assert.equal(storage.getItem(BRIEF_STORAGE_KEY), null);
});
test("failed rollback signals recovery instead of continuing editing", async () => {
  const storage = memory();
  await assert.rejects(commitBriefFile(file, storage, () => { throw new Error("hydrate failure"); }),
    (error) => error instanceof BriefStorageError && error.recoveryRequired);
});
