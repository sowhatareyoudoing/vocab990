import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selfTest,validateDraft} from './draft-validator.mjs';
const batch=JSON.parse(readFileSync(new URL('./pilot-drafts.json',import.meta.url),'utf8'));
for (const r of selfTest(batch)) test(r.name,()=>assert.equal(r.pass,true,r.actual));
test('expected totals',()=>assert.deepEqual(validateDraft(batch),{lexemes:12,senses:13,releaseReady:0}));
