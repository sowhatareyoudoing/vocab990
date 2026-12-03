'use strict';
// Bundle only the local CommonJS dependency graph of the synthetic test entry.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function bundle() {
  const modules = new Map();
  function visit(filename) {
    const id = path.relative(root, filename).split(path.sep).join('/');
    if (id.startsWith('../')) throw Error('outside learning fixture');
    if (modules.has(id)) return id;
    const code = fs.readFileSync(filename, 'utf8');
    modules.set(id, '');
    const resolved = code.replace(/\brequire\('([.][^']*)'\)/g, (_, relative) =>
      'require(' + JSON.stringify(visit(path.resolve(path.dirname(filename), relative))) + ')');
    modules.set(id, JSON.stringify(id) + ':function(module,require){\n' + resolved + '\n}');
    return id;
  }
  const entry = visit(path.join(__dirname, 'fixture.cjs'));
  return '(function(){const modules={' + [...modules.values()].join(',\n') +
    '},cache={};function load(id){if(!cache[id]){const m={exports:{}};cache[id]=m;modules[id](m,load)}return cache[id].exports}window.qa=load(' + JSON.stringify(entry) + ')})()';
}
module.exports = {bundle};
