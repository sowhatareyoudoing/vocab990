import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {pathToFileURL} from 'node:url';
// Read exact WORLD04 source for placement only; do not run economy or simulation.
const pin='1c9cda369a50fff2ced46e3c92edbabe6f576790',tmp=fs.mkdtempSync(path.join(os.tmpdir(),'wor12d-p2-'));
try{
 for(const file of ['world-03/model.mjs','world-04/catalog.mjs']){const dest=path.join(tmp,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,execFileSync('git',['show',pin+':wor12d/'+file]));}
 const {initial,placement,PAD,CATALOG}=await import(pathToFileURL(path.join(tmp,'world-04/catalog.mjs')).href);
 const buildings=initial().buildings.map(b=>({...b,level:['command','power'].includes(b.type)?2:1}));
 buildings.push({id:'bld_0000000000000007',type:'fabrication',x:PAD.x,z:PAD.z,turn:0,level:1});
 const rows=buildings.map(b=>({...b,...placement(b,{width:12,depth:12,buildings,colony:false})}));
 assert.equal(rows.length,7);assert.equal(rows.reduce((a,b)=>a+b.cells,0),31);assert.deepEqual(rows.find(b=>b.type==='fabrication').pivot,[10,1,38]);assert.equal(CATALOG.fabrication.levelCap,1);
 for(const b of rows)assert(b.level<=CATALOG[b.type].levelCap);
 fs.writeFileSync(new URL('out/layout.json',import.meta.url),JSON.stringify(rows,null,2));console.log(JSON.stringify({pin,layout:rows}));
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
