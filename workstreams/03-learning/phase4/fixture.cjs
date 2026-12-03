'use strict';
const old = require('../migration/reference/safety-v341.cjs');
const f = require('../persistence/browser-fixture.cjs');
const {candidate} = require('./preactivation.cjs');
function scope(name) {
  if (location.hostname !== '127.0.0.1' || !/^[a-z0-9-]{1,35}$/.test(name)) throw Error('loopback fixtures only');
  const key = k => 'phase4-synthetic-' + name + '-' + k;
  const storage = {getItem: k => localStorage.getItem(key(k)), setItem: (k,v) => localStorage.setItem(key(k),v)};
  return {storage, key, client: candidate(name, storage, navigator.locks)};
}
async function seed(name) {
  const {storage} = scope(name);
  const input = await f.seed(name);
  for (const [k,v] of [[old.KEY,input.raw],[old.PREV,input.prev],[old.LEGACY,input.legacy]]) {
    if (storage.getItem(k) !== null) throw Error('existing source');
    storage.setItem(k,v);
  }
}
function oldWriter(name) {
  return old.store({storage:scope(name).storage, locks:navigator.locks, digest:f.sha});
}
module.exports = {scope, seed, oldWriter, old, f, recovery: require('./recovery.cjs')};
