'use strict';
const database = require('../persistence/database.cjs');
const safety = require('../migration/reference/safety-v341.cjs');
const {eq} = require('../persistence/domain.cjs');

const VERSION = 'v0.5.1-alpha.1';

// The historical writer knows this lock, but does not consult a retirement marker.
// Accordingly the public candidate exposes no transition to intent, activation or append.
function candidate(name, storage, locks) {
  if (!/^[a-z0-9-]{1,35}$/.test(name)) throw Error('invalid fixture name');
  const readSource = () => ({
    fixture: true, raw: storage.getItem(safety.KEY),
    legacy: storage.getItem(safety.LEGACY), prev: storage.getItem(safety.PREV)
  });
  const dbName = 'vocab990-adr017-fixture-phase4-' + name;
  const open = () => database.open(dbName,
    {readSource, isFenced: () => false});
  async function inspect(handle) {
    const snapshot = await handle.snapshot();
    await database.validateSnapshot(snapshot);
    if (snapshot.meta.phase !== 'staged' || snapshot.meta.revision !== 0) throw Error('unexpected authority');
    return {version: VERSION, phase: 'prepared', writable: false,
      sourceHash: snapshot.meta.sourceHash, sourceRevision: snapshot.source.sourceRevision,
      sourceMatches: eq(readSource(), snapshot.source.input)};
  }
  async function prepare(words) {
    if (!locks || typeof locks.request !== 'function') throw Error('legacy lock unavailable');
    return locks.request(safety.LOCK, {mode: 'exclusive', ifAvailable: true}, async lock => {
      if (!lock) throw Error('legacy writer busy');
      if (readSource().raw === null) throw Error('missing legacy source');
      const h = await open();
      try {
        await h.stage(words);
        const receipt = await inspect(h);
        if (!receipt.sourceMatches) throw Error('source changed during preparation');
        return receipt;
      } finally { h.close(); }
    });
  }
  async function readEvidence(expectedSourceHash, exportRequested) {
    // Hold the existing database open across validation; abort implicit creation on missing evidence.
    const existing = await new Promise((resolve,reject) => {
      const req = indexedDB.open(dbName);
      req.onupgradeneeded = () => req.transaction.abort();
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    });
    let h;
    try {
      h = await open();
      const receipt = await inspect(h);
      if (receipt.sourceHash !== expectedSourceHash) throw Error('preparation identity mismatch');
      if (exportRequested) {
        const backup = await h.exportBackup();
        return {backup, sha256: await database.sha(backup), receipt};
      }
      return {...receipt, decision: receipt.sourceMatches ? 'HOLD_LEGACY_WRITER' : 'HOLD_SOURCE_CHANGED'};
    } finally { h?.close(); existing.close(); }
  }
  return Object.freeze({prepare, review: hash => readEvidence(hash, false),
    exportPrepared: hash => readEvidence(hash, true)});
}
module.exports = {VERSION, candidate};
