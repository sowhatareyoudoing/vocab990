'use strict';

const { execFileSync } = require('node:child_process');

const knowledgeDocuments = ['MASTER_HANDOVER.md', 'DECISION_LOG.md', 'KNOWN_ISSUES.md', 'USER_REQUIREMENTS.md'];
const protectedDocuments = new Set([
  ...knowledgeDocuments, 'AGENTS.md', 'PROJECT_STATUS.md', 'PROJECT_SPEC.md', 'ROADMAP.md',
  'CHANGELOG.md', 'TEST_CHECKLIST.md', 'DATA_SAFETY_SPEC.md', 'VOCAB_SCHEMA.md',
]);

const documents = new Set([
  ...knowledgeDocuments,
  'AGENTS.md', 'README.md', 'CHANGELOG.md', 'PROJECT_STATUS.md', 'PROJECT_SPEC.md',
  'ROADMAP.md', 'TEST_CHECKLIST.md', 'VOCAB_SCHEMA.md', 'DATA_SAFETY_SPEC.md',
  'DESIGN_SYSTEM.md', 'LEARNING_SCIENCE.md', 'IPHONE_QA_PLAN.md',
]);

// No rename detection: both the removed and added path must qualify.
// latin1 preserves arbitrary path bytes; only exact ASCII allowlist entries match.
function classify(raw) {
  const fields = raw.toString('latin1').split('\0');
  if (fields.pop() !== '' || fields.length % 2 !== 0) throw Error('Invalid Git diff');
  if (!fields.length) return 'full';
  for (let i = 0; i < fields.length; i += 2) {
    const match = /^:([0-7]{6}) ([0-7]{6}) [a-f0-9]{40} [a-f0-9]{40} ([AMD])$/.exec(fields[i]);
    if (!match || !documents.has(fields[i + 1])) return 'full';
    const [, before, after, status] = match;
    if (status === 'D' && protectedDocuments.has(fields[i + 1])) return 'full';
    if (before !== (status === 'A' ? '000000' : '100644') ||
        after !== (status === 'D' ? '000000' : '100644')) return 'full';
  }
  return 'docs';
}

function gate(scope, classification, selftest, safety) {
  return classification === 'success' && selftest === 'success' &&
    ((scope === 'docs' && safety === 'skipped') || (scope === 'full' && safety === 'success'));
}

if (require.main === module) {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'classify') {
    if (args.length !== 2 || args.some(v => !/^[a-f0-9]{40}$/.test(v))) throw Error('Two commit SHAs required');
    const raw = execFileSync('git', ['diff', '--merge-base', '--raw', '-z', '--no-abbrev',
      '--no-renames', '--no-ext-diff', '--no-textconv', ...args, '--'], { maxBuffer: 64 * 1024 * 1024 });
    console.log(classify(raw));
  } else if (command === 'gate') {
    if (!gate(...args)) process.exitCode = 1;
  } else throw Error('Unknown command');
}
module.exports = { classify, gate };
