'use strict';
// Reuse the frozen HTTPS/consent, offline, byte and revision assertions with ui-4 as the installed shell.
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path');
let suite=fs.readFileSync('tests/pwa.test.cjs','utf8');
const marker="test(label+' exact V3.5.0 ui-3 to ui-4";
if(!suite.includes(marker))throw Error('missing upgrade case');
suite=suite.replaceAll('a298f336196328dc30a14e0ac9ff28c3ab5c07b4','31153245cba0f67b375e33cdf0c44085ac57bc27').replaceAll('v3.5.0-ui-3','v3.5.0');
const i=suite.indexOf(marker);
suite=suite.slice(0,i)+suite.slice(i).replace('exact V3.5.0 ui-3 to ui-4','ADR029 upgrade production to candidate').replace("initial.layout.meta.statusBar,'black-translucent'","initial.layout.meta.statusBar,'omitted'");
const file=path.join('tests','.adr029-upgrade-'+process.pid+'.cjs');
fs.writeFileSync(file,suite,{flag:'wx'});try{cp.execFileSync(process.execPath,['--test','--test-name-pattern=ADR029 upgrade',file],{stdio:'inherit'})}finally{fs.unlinkSync(file)}
