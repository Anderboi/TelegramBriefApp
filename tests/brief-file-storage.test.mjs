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


test("failed rollback write preserves the original bytes for recovery", async () => {
  const original = ' { "state": { "notes": "Прежний черновик" }, "version": 4 } ';
  const storage = memory(original);
  const write = storage.setItem;
  let writes = 0;
  storage.setItem = (key, value) => {
    if (++writes === 2) throw new Error("Rollback write failed");
    write(key, value);
  };
  await assert.rejects(commitBriefFile(file, storage, () => { throw new Error("hydrate failure"); }),
    (error) => error instanceof BriefStorageError && error.recoveryRequired && error.previousSnapshot === original);
  // The actual storage still contains the imported record, not the old brief.
  assert.equal(storage.getItem(BRIEF_STORAGE_KEY), expected);
});

test("failed rollback hydration exposes the original snapshot too", async () => {
  const storage = memory();
  await assert.rejects(commitBriefFile(file, storage, () => { throw new Error("hydrate failure"); }),
    (error) => error instanceof BriefStorageError && error.recoveryRequired && error.previousSnapshot === old);
  assert.equal(storage.getItem(BRIEF_STORAGE_KEY), old);
});

test("no original snapshot is fabricated on a failed first import", async () => {
  const storage = memory(null);
  await assert.rejects(commitBriefFile(file, storage, () => { throw new Error("hydrate failure"); }),
    (error) => error instanceof BriefStorageError && error.recoveryRequired && error.previousSnapshot === null);
  assert.equal(storage.getItem(BRIEF_STORAGE_KEY), null);
});

test("successful rollback does not enter recovery or expose a stale backup", async () => {
  const storage = memory();
  let calls = 0;
  await assert.rejects(commitBriefFile(file, storage, () => {
    if (++calls === 1) throw new Error("hydrate failure");
  }), (error) => error instanceof BriefStorageError && !error.recoveryRequired && error.previousSnapshot === null);
  assert.equal(storage.getItem(BRIEF_STORAGE_KEY), old);
});
