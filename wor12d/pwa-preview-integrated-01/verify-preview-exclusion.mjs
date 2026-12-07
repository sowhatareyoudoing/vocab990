import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import old from '../lexicon/alpha01/fixture.json' with {type:'json'};import fresh from '../lexicon/web-preview01/fixture.json' with {type:'json'};
const root=new URL('dist/',import.meta.url),read=p=>fs.readFileSync(new URL(p,root),'utf8');
const b=fs.readFileSync(new URL('../lexicon/web-preview01/fixture.json',import.meta.url));assert.equal(createHash('sha256').update(b).digest('hex'),'061671ebb149f41828d89f313b780b6b7e8ab8d89e7d6e64e5774915e254eaea');
const gate=JSON.parse(read('preview-module-gate.json'));assert.equal(gate.oldModules,0);assert.equal(gate.previewFixture,true);
const js=fs.readdirSync(root,{recursive:true}).filter(x=>x.endsWith('.js')).map(read).join('\n');const decoded=js.replace(/\\u([0-9a-f]{4})/gi,(_,x)=>String.fromCharCode(parseInt(x,16)));
for(const c of old.records){for(const id of [c.lexemeId,c.senseId,c.cardId])assert(!decoded.includes(id),'old ID '+id);assert(!decoded.includes(JSON.stringify(c.answer)),'old answer literal '+c.answer);}
for(const c of fresh.records){for(const v of [c.lexemeId,c.senseId,c.cardId,c.prompt,c.answer])assert(decoded.includes(JSON.stringify(v)),'new literal '+v);}
assert(!decoded.includes('arch03-synthetic-12-v1')&&!decoded.includes('pwa-preview-memory-v1')&&!decoded.includes('alpha01-test-only-v1'));
assert(read('THIRD-PARTY-NOTICES.txt').includes('three.js authors'));console.log('WEB_PREVIEW_EXCLUSION_PASS '+JSON.stringify({oldIds:0,oldAnswers:0,newCards:12,modules:gate.moduleCount}));
