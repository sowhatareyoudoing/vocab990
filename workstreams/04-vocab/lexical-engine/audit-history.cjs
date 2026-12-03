'use strict';
// ADR-028 5-D: recursive named pin maps, scalar Git blob integrity,
// current direct link ID presence. No external network or source edits.
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict');
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../../..'),prefix='workstreams/04-vocab/',dir=path.join(root,prefix);
const base='31ef6c6563be2b7298d4454601081d5c1897c554';
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const git=args=>execFileSync('git',args,{cwd:root,maxBuffer:32*1024*1024});
function audit(file){
 const events=fs.readFileSync(file,'utf8').trimEnd().split('\n').map(JSON.parse);
 const get=(t,k)=>{const e=events.filter(x=>x.type===t&&x.key===k);a.equal(e.length,1);return e[0].payload;};
 const manifest=get('import-manifest',base),d=get('source-snapshot','release-adr027/catalog500-disposition-v0521.json').original;
 a.deepEqual(manifest.historicalPins,d.pins);
 const tree=new Map(git(['ls-tree','-r','-z',base,'--',prefix]).toString().split('\0').filter(Boolean).map(s=>{const i=s.indexOf('\t');return [s.slice(i+1+prefix.length),s.slice(0,i).split(' ')[2]];}));
 const visited=new Map(),byBlob=new Set(),edges=new Set(),active=new Set();let pinMaps=0;
 function load(name,expected){
  a.ok(/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(name)&&!name.split('/').some(x=>x==='.'||x==='..'),'unsafe path');
  a.match(expected,/^[a-f0-9]{40}$/);a.equal(tree.get(name),expected,'frozen path pin '+name);
  if(visited.has(name)){a.equal(visited.get(name).expected,expected);a.ok(!active.has(name),'pin cycle '+name);return;}
  const p=path.join(dir,name);a.ok(fs.realpathSync(p).startsWith(fs.realpathSync(dir)+path.sep));
  const b=fs.readFileSync(p);a.equal(blob(b),expected,'raw pin '+name);
  const data=name.endsWith('.json')?JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b)):null;
  visited.set(name,{expected,data});byBlob.add(expected);active.add(name);
  if(data&&Object.hasOwn(data,'pins')){
   a.ok(data.pins&&typeof data.pins==='object'&&!Array.isArray(data.pins),'bad pin map '+name);pinMaps++;
   for(const [n,v] of Object.entries(data.pins)){
    a.ok(/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(n)&&!n.split('/').some(s=>s==='.'||s==='..'),'unsafe nested pin');
    // Older ledgers use both vocabulary-root paths and sibling-relative names.
    // Resolve only an unambiguous frozen path with the recorded exact blob.
    const candidates=[...new Set([n,path.posix.join(path.posix.dirname(name),n)])];
    const matches=candidates.filter(p=>tree.get(p)===v);
    a.equal(matches.length,1,'unresolved or ambiguous pin '+name+' -> '+n);
    edges.add(JSON.stringify([name,n,matches[0],v]));load(matches[0],v);
   }
  }
  active.delete(name);
 }
 for(const p of manifest.sourcePins)load(p.name,p.blob);
 const scalars=new Set();
 function collect(v){if(!v||typeof v!=='object')return;for(const [k,x] of Object.entries(v)){if(/^(blob|.*Blob)$/.test(k)&&typeof x==='string'&&/^[a-f0-9]{40}$/.test(x))scalars.add(x);if(k!=='pins')collect(x);}}
 for(const x of visited.values())collect(x.data);
 for(const id of scalars)if(!byBlob.has(id)){a.equal(git(['cat-file','-t',id]).toString().trim(),'blob','blob type '+id);a.equal(blob(git(['cat-file','blob',id])),id,'blob bytes '+id);}
 const has=(x,s)=>x===s||(x&&typeof x==='object'&&Object.values(x).some(v=>has(v,s)));
 let words=0,slots=0;
 for(const r of d.rows){
  const linked=r.senses.filter(s=>s.directFollowupLinked).map(s=>s.id).sort();
  if(!r.link){a.equal(linked.length,0,'unlinked '+r.id);continue;}
  const names=Object.keys(d.pins).filter(n=>d.pins[n]===r.link.blob);a.equal(names.length,1,'direct pin '+r.id);
  const doc=visited.get(names[0]).data;
  a.deepEqual([...r.link.senses].sort(),linked,'link slot set '+r.id);
  a.ok(has(doc,r.id),'word ID absent '+r.id);
  for(const sid of linked)a.ok(has(doc,sid),'sense ID absent '+sid);
  words++;slots+=linked.length;
 }
 a.deepEqual([words,slots],[145,173]);
 return {status:'PASS',uniqueNamedFiles:visited.size,namedPinEdges:edges.size,pinMaps,scalarBlobObjects:scalars.size,linkedWords:words,linkedSlots:slots,scope:'Recursive top-level named pin maps, scalar blob integrity and exact ID presence in linked documents; not external source or lexical validation'};
}
module.exports={audit};
if(require.main===module){try{console.log(JSON.stringify(audit(process.argv[2])));}catch(e){console.error(e.message);process.exitCode=1;}}
