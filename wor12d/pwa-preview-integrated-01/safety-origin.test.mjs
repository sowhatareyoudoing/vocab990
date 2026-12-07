import test from 'node:test';import assert from 'node:assert/strict';import {allowedOrigin,LOCAL_ORIGIN} from './save-store.mjs';
test('exact local origin only, exact route and secure context; hosted allowlist empty',()=>{
 const route='/wor12d-alpha02-integrate/';
 assert(allowedOrigin(new URL(LOCAL_ORIGIN+route+'?qa=1'),true));
 for(const o of ['http://localhost:18763','http://127.0.0.1:18764','https://127.0.0.1:18763','https://sowhatareyoudoing.github.io','https://unapproved.example','https://wor12d.workers.dev','http://127.0.0.1.evil.example:18763'])assert.equal(allowedOrigin(new URL(o+route),true),false,o);
 assert.equal(allowedOrigin(new URL(LOCAL_ORIGIN+'/vocab990/'),true),false);assert.equal(allowedOrigin(new URL(LOCAL_ORIGIN+route),false),false);
});