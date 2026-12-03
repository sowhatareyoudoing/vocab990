#!/usr/bin/env node
'use strict';
// ADR-028 Phase A. Read-only. Node 22; no dependencies.
// Run: node workstreams/04-vocab/lexical-engine/verify-baseline.cjs [repo-root]
// Optional root points to a checkout of the pinned baseline.
// No network, no writes, no migration. Exit 1 on any mismatch/error.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const pins = {
  'catalog500.json': ['b1f3f5904f9655f8299f69a2f3e6c3f6f717267e','c89e84573543c05b3de18cc7feacb25d3298274c34702ae35f83d50b92edd9c6'],
  'catalog500.csv': ['3b2fee42f1e770496f8090aff9517aae9480f4bc','cb066eb7e94b45ad432630d76ba5426d9dbe418a1916840d8c9f49139a78533a'],
  'release-adr027/catalog500-disposition-v0521.json': ['06d905b2a1d6a859c71fe984507095cdd54d8c38'],
  'release-adr027/catalog500-disposition-v0521.csv': ['b8c7f837a64341a18a070b90bc1ffe338027d6dc'],
  'release-adr027/remaining-qc-v0521.json': ['14f5d2647cf755b15243773f9bd1b1f6a3477895'],
  'release-adr027/qc-direct-v0521.json': ['aef0cf8da0889e1ee6c11d8972abcc14ef3c8404']
};
const digest = (algorithm, bytes) => createHash(algorithm).update(bytes).digest('hex');
function verify(root) {
  const dir = path.join(root, 'workstreams', '04-vocab');
  const errors = [], files = {}, buffers = new Map();
  const check = (ok, label) => { if (!ok) errors.push(label); };
  for (const [name, [blob, sha]] of Object.entries(pins)) {
    try {
      const bytes = fs.readFileSync(path.join(dir, name));
      const actual = digest('sha256', bytes);
      const git = digest('sha1', Buffer.concat([Buffer.from('blob '+bytes.length+'\0'), bytes]));
      files[name] = { sha256: actual, sha256Status: sha ? (actual === sha ? 'PASS' : 'FAIL') : 'COMPUTED_NO_REFERENCE', blob: git, blobStatus: git === blob ? 'PASS' : 'FAIL' };
      check(git === blob, name + ': Git blob mismatch');
      if (sha) check(actual === sha, name + ': SHA-256 mismatch');
      buffers.set(name, bytes);
    } catch (e) { errors.push(name + ': ' + e.message); }
  }
  let counts = {};
  try {
    const read = name => JSON.parse(buffers.get(name).toString('utf8'));
    const c = read('catalog500.json');
    const existing = c.existingEntries, staging = c.newEntries, proposals = c.existingProposals;
    const unique = (ids, count, label) => {
      check(ids.length === count, label + ': count mismatch');
      check(ids.every(x => typeof x === 'string' && x.length > 0 && x.trim() === x), label + ': invalid ID');
      check(new Set(ids).size === ids.length, label + ': duplicate ID');
    };
    unique(existing.map(x => x.id), 100, 'existing');
    unique(staging.map(x => x.temporaryId), 400, 'staging');
    unique([...existing.map(x => x.id), ...staging.map(x => x.temporaryId)], 500, 'combined');
    const senses = existing.flatMap(x => x.senses.map(s => s.id));
    unique(senses, 104, 'existing senses');
    const words = new Map(existing.map(x => [x.id, new Set(x.senses.map(s => s.id))]));
    for (const x of existing) {
      check(/^v\d{6}$/.test(x.id), 'invalid existing word ID');
      for (const s of x.senses) check(typeof s.id === 'string' && s.id.startsWith(x.id + ':') && /:s\d+$/.test(s.id), 'invalid sense parent/format');
    }
    const legacy = existing.filter(x => x.origin === 'legacy');
    check(legacy.length === 24, 'legacy count mismatch');
    check(legacy.every(x => Number.isInteger(x.legacyId) && x.legacyId >= 0), 'invalid legacy ID');
    check(new Set(legacy.map(x => x.legacyId)).size === legacy.length, 'duplicate legacy ID');
    for (const x of staging) {
      check(/^c500-b\d+-\d+$/.test(x.temporaryId), 'invalid temporary ID');
      check(x.assignedWordId === null && x.assignedSenseId === null, 'staging permanent ID assigned or missing');
    }
    unique(proposals.map(x => x.proposalId), 25, 'proposals');
    for (const x of proposals) {
      check(x.assignedSenseId === null, 'proposal permanent ID assigned or missing');
      // Unassigned new-headword proposals intentionally have no parent.
      if (x.action === 'new-headword-candidate') {
        check(x.existingWordId === null && Array.isArray(x.existingSenseIds) && x.existingSenseIds.length === 0, 'new-headword proposal must have no existing references');
        continue;
      }
      check(words.has(x.existingWordId), 'proposal word reference missing');
      check(Array.isArray(x.existingSenseIds) && x.existingSenseIds.every(id => words.get(x.existingWordId)?.has(id)), 'proposal sense reference mismatch');
    }
    const q = read('release-adr027/remaining-qc-v0521.json');
    check(Array.isArray(q.slots) && q.slots.length === 616, 'queue slot count mismatch');
    counts = { existing: existing.length, staging: staging.length, senses: senses.length, legacy: legacy.length, proposals: proposals.length, queueSlots: q.slots.length };
  } catch (e) { errors.push('ID checks: ' + e.message); }
  return { status: errors.length ? 'FAIL' : 'PASS', scope: 'Pinned raw bytes, catalog ID uniqueness/format/parent/reference, legacy ID uniqueness and queue count only; not full legacy mapping or slot identity/CSV parity audit', files, counts, errors };
}
module.exports = { verify };
if (require.main === module) {
  const result = verify(process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(__dirname, '../../..'));
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.status === 'PASS' ? 0 : 1;
}
