const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const A=require('../data-safety.js');
const html=fs.readFileSync('index.html','utf8'),old=execFileSync('git',['show','c78e5ab793cd662f53f86f695c99f23fd3e4c7fe:index.html'],{encoding:'utf8'});
const between=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i);return s.slice(i,j)};
const rows=new Function(between(html,'const data=[','if(typeof VocabSafety')+'return data')(),oldRows=new Function(between(old,'const data=[','const W=data.map')+'return data')();
test('all 24 rows retain original values and explicit IDs',()=>{assert.deepEqual(rows.map(r=>r.slice(0,9)),oldRows);assert.deepEqual(rows.map(r=>r[9]),A.IDS)});
test('actual catalog builder reorders, adds synthetic ID, retains retired lookup',()=>{const reversed=rows.map(r=>r.slice()).reverse();reversed.find(r=>r[9]===A.IDS[0])[10]=true;reversed.splice(1,0,['synthetic','/x/','명','시험','test','Test.','시험.','',0,'v000025']);const c=A.buildCatalog(reversed);assert.equal(c.byId.get(A.IDS[0]).w,'confirm');assert.equal(c.byId.get(A.IDS[0]).retired,true);assert.equal(c.active.some(w=>w.id===A.IDS[0]),false);assert.equal(c.byId.get('v000025').w,'synthetic');assert.throws(()=>A.buildCatalog([...reversed,reversed[0]]));const d=A.defaults();d.r[A.IDS[0]]={star:true};assert.equal(A.validate(d,new Set(c.byId.keys())).r[A.IDS[0]].star,true)});
test('legacy asset sources unchanged and referenced by fixed IDs',()=>{const oldArt=between(old,'const artwork=[','function illustration'),newArt=between(html,'const artworkRows=[','const artwork=Object.fromEntries');assert.equal(newArt.replace('const artworkRows=','const artwork=').trim(),oldArt.trim());const oldColl=between(old,'const collKo=[','const concepts='),newColl=between(html,'const collKoRows=[','const collKo=Object.fromEntries');assert.equal(newColl.replace('const collKoRows=','const collKo=').trim(),oldColl.trim());assert.ok(html.includes("illustration(WById.get('v000010'))"));assert.ok(!/\bW\[/.test(html));assert.ok(html.includes('artworkRows.map((v,i)=>[safety.IDS[i],v])'));assert.ok(html.includes('collKoRows.map((v,i)=>[safety.IDS[i],v])'));assert.ok(html.includes('Object.entries(legacyConcepts).map(([i,v])=>[safety.IDS[Number(i)],v])'))});

test('all eight pinned release SHA-256 digests match exact checked-out asset bytes',()=>{
 const sw=fs.readFileSync('sw.js','utf8'),line=sw.match(/^const ASSET_HASHES=(\{[^\n]+\});$/m);assert.ok(line);const hashes=JSON.parse(line[1]);
 assert.deepEqual(Object.keys(hashes).sort(),["data-safety.js","engram-xv-apple-touch-icon-180.png","engram-xv-icon-192.png","engram-xv-icon-512.png","engram-xv-icon-maskable-512.png","icon.svg","index.html","manifest.webmanifest"]);
 for(const [file,digest] of Object.entries(hashes))assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),digest,file);
 assert.ok(sw.includes("RELEASE='"+A.RELEASE+"'"));assert.ok(html.includes('data-vocab-release="'+A.RELEASE+'"'));assert.ok(sw.includes("url('./')"));
});
