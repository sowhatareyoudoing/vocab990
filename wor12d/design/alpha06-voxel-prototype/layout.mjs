import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {pathToFileURL} from 'node:url';
const pin='1c9cda369a50fff2ced46e3c92edbabe6f576790',tmp=fs.mkdtempSync(path.join(os.tmpdir(),'wor12d-a06-'));
try{
 for(const file of ['world-03/model.mjs','world-04/catalog.mjs']){const dest=path.join(tmp,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,execFileSync('git',['show',pin+':wor12d/'+file]));}
 const {initial,placement,footprint}=await import(pathToFileURL(path.join(tmp,'world-04/catalog.mjs')).href);
 const s=initial(),rows=s.buildings.map(b=>({...b,...placement(b,s)}));assert.equal(rows.length,6);
 const lab=rows.find(b=>b.type==='research');assert.equal(lab.cells,2);assert.deepEqual(footprint('research',0),[2,1]);assert.deepEqual(footprint('research',1),[1,2]);assert.equal(lab.height,0);
 for(const turn of [0,1,2,3]){const fp=footprint('research',turn);assert.equal(fp[0]*fp[1],2);const q=placement({...lab,x:0,z:0,turn},{width:8,depth:7,buildings:[]});assert.deepEqual(q.pivot,[2*fp[0],0,2*fp[1]])}
 fs.mkdirSync(new URL('out/',import.meta.url),{recursive:true});fs.writeFileSync(new URL('out/layout.json',import.meta.url),JSON.stringify({pin,width:s.width,depth:s.depth,rows},null,2));console.log('WORLD04_LAYOUT '+JSON.stringify(rows));
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
