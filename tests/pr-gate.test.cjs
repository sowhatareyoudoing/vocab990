'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { classify, gate } = require('../scripts/pr-gate.cjs');
const sha = 'a'.repeat(40);
function entry(path, oldMode='100644', newMode='100644', change='M') {
  return `:${oldMode} ${newMode} ${sha} ${sha} ${change}\0${path}\0`;
}
test('only allowlisted regular documents qualify', () => {
  assert.equal(classify(entry('README.md') + entry('AGENTS.md','000000','100644','A')), 'docs');
  assert.equal(classify(entry('README.md','100644','000000','D')), 'docs');
  for (const path of ['index.html','tests/safety.test.cjs','scripts/pr-gate.cjs','.github/workflows/pr.yml',
    'package-lock.json','README.md\nindex.html','nested/README.md']) {
    assert.equal(classify(entry(path)), 'full');
    assert.equal(classify(entry('README.md') + entry(path)), 'full');
  }
});
test('moves, exceptional modes and incomplete input fail closed', () => {
  assert.equal(classify(entry('sw.js','100644','000000','D')+entry('README.md','000000','100644','A')), 'full');
  for (const mode of ['100755','120000','160000']) assert.equal(classify(entry('AGENTS.md','100644',mode)), 'full');
  assert.equal(classify(''), 'full');
  assert.throws(() => classify(entry('README.md').slice(0,-1)));
});
test('required verdict accepts only the exact expected results', () => {
  for (const scope of ['docs','full','', 'unexpected']) {
    for (const cls of ['success','failure','cancelled','skipped','']) {
      for (const self of ['success','failure','cancelled','skipped','']) {
        for (const safety of ['success','failure','cancelled','skipped','']) {
          const expected=cls==='success' && self==='success' &&
            ((scope==='docs' && safety==='skipped') || (scope==='full' && safety==='success'));
          assert.equal(gate(scope,cls,self,safety),expected);
        }
      }
    }
  }
});

test('coordinator documents allow regular edits; removal or move of protected records is full', () => {
  const knowledge = ['MASTER_HANDOVER.md','DECISION_LOG.md','KNOWN_ISSUES.md','USER_REQUIREMENTS.md'];
  for (const file of knowledge) {
    assert.equal(classify(entry(file)), 'docs');
    assert.equal(classify(entry(file, '000000', '100644', 'A')), 'docs');
    assert.equal(classify(entry(file, '100644', '120000')), 'full');
  }
  for (const file of [...knowledge,'AGENTS.md','PROJECT_STATUS.md','PROJECT_SPEC.md','ROADMAP.md','CHANGELOG.md','TEST_CHECKLIST.md','DATA_SAFETY_SPEC.md','VOCAB_SCHEMA.md']) {
    const removed = entry(file, '100644', '000000', 'D');
    assert.equal(classify(removed), 'full');
    assert.equal(classify(removed + entry('README.md','000000','100644','A')), 'full');
  }
  for (const file of ['tests/pr-gate.test.cjs','.github/workflows/development-pr.yml','scripts/pr-gate.cjs']) {
    assert.equal(classify(entry('MASTER_HANDOVER.md') + entry(file)), 'full');
  }
});
