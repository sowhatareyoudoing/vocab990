// ADR-028: implementation only. Run explicitly; no writes to source.
// node migrate-baseline.mjs > /path/outside/repo/baseline.ndjson
// stdout is emitted only after all validations; caller must stage/rename output.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { verify } from './verify-baseline.cjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const dir = path.join(root,'workstreams/04-vocab');
const hash = (v, alg='sha256') => createHash(alg).update(v).digest('hex');
const canonical = v => v === null || typeof v !== 'object' ? JSON.stringify(v) :
  Array.isArray(v) ? '['+v.map(canonical).join(',')+']' :
  '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
const assert = (ok,msg) => { if(!ok) throw Error(msg); };
const base = '31ef6c6563be2b7298d4454601081d5c1897c554';
const names = ['catalog500.json','catalog500.csv','release-adr027/catalog500-disposition-v0521.json','release-adr027/catalog500-disposition-v0521.csv','release-adr027/remaining-qc-v0521.json','release-adr027/qc-direct-v0521.json'];
function index(rows,key,label) {
  const m=new Map();
  for(const row of rows){const k=key(row);assert(typeof k==='string'&&k.length&&!m.has(k),'Invalid/duplicate '+label+': '+k);m.set(k,row);}
  return m;
}
export function migrate(){
  const result=verify(root);
  assert(result.status==='PASS','Baseline verification failed: '+JSON.stringify(result.errors));
  const sources=new Map();
  function load(name,expected){
    assert(/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(name)&&!name.split('/').some(x=>x==='..'||x==='.'),'Unsafe source path');
    const full=path.join(dir,name);
    assert(fs.realpathSync(full).startsWith(fs.realpathSync(dir)+path.sep),'Source outside baseline');
    const bytes=fs.readFileSync(full);
    const blob=hash(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]),'sha1');
    assert(blob===expected,'Pinned source mismatch: '+name);
    if(sources.has(name)){assert(sources.get(name).blob===blob,'Conflicting pin');return sources.get(name);}
    const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    const data=name.endsWith('.json')?JSON.parse(text):null;
    const record={name,blob,sha256:hash(bytes),data};
    sources.set(name,record);
    // Historical sidecars remain immutable references; never fetch external sources.
    return record;
  }
  for(const n of names)load(n,result.files[n].blob);
  const c=sources.get(names[0]).data,d=sources.get(names[2]).data,q=sources.get(names[4]).data;
  const words=index([...c.existingEntries.map(x=>({id:x.id,kind:'existing',original:x})),...c.newEntries.map(x=>({id:x.temporaryId,kind:'staging',original:x}))],x=>x.id,'word');
  const rows=index(d.rows,x=>x.id,'disposition word');
  const queue=index(q.slots,x=>x.senseId,'queue slot');
  const proposals=index(c.existingProposals,x=>x.proposalId,'proposal');
  const dispositions=index(d.proposals,x=>x.proposalId,'proposal disposition');
  assert(words.size===500&&rows.size===500&&queue.size===616&&proposals.size===25&&dispositions.size===25,'Unexpected baseline counts');
  const events=[], seen=new Set();
  let parent=null;
  const batchId='adr028-baseline-'+base;
  function emit(type,key,payload){
    const identity=canonical([type,key]);assert(!seen.has(identity),'Duplicate event key');seen.add(identity);
    const body={schemaVersion:1,batchId,parent,type,key,payload};
    const eventId=hash(canonical(body));events.push(canonical({...body,eventId}));parent=eventId;
  }
  emit('import-manifest',base,{sourceCommit:base,counts:{words:500,slots:616,proposals:25},sourcePins:[...sources.values()].map(({name,blob,sha256})=>({name,blob,sha256})),historicalPins:d.pins});
  // Preserve complete parsed source objects, including unknown fields, nulls,
  // ordering of arrays, evidence and review history. CSV stays pinned, not authority.
  for(const [name,s] of sources)if(s.data!==null)emit('source-snapshot',name,{blob:s.blob,sha256:s.sha256,original:s.data});
  const slots=new Set();
  for(const [id,w] of words){
    const row=rows.get(id);assert(row&&Array.isArray(row.senses),'Missing disposition '+id);
    assert(row.word===w.original.headword,'Headword mismatch '+id);
    emit('word-import',id,{kind:w.kind,original:w.original,disposition:row,source:{catalog:names[0],disposition:names[2]}});
    const originalSenses=w.kind==='existing'?index(w.original.senses,x=>x.id,'existing sense'):null;
    for(const s of row.senses){
      const sid=s.id,qr=queue.get(sid);
      assert(typeof sid==='string'&&!slots.has(sid)&&qr&&qr.wordId===id,'Slot identity mismatch '+sid);
      slots.add(sid);
      let original;
      if(originalSenses){assert(originalSenses.has(sid),'Missing original sense '+sid);original=originalSenses.get(sid);}
      else {assert(sid===id+':g'||sid===id+':t','Unknown staging slot '+sid);original=w.original[sid.endsWith(':g')?'general':'target'];assert(original!=null,'Missing staging sense '+sid);}
      emit('slot-import',sid,{wordId:id,original,disposition:s,queue:qr,source:{catalog:names[0],disposition:names[2],queue:names[4]}});
    }
    if(originalSenses)assert(row.senses.length===originalSenses.size,'Existing sense count mismatch '+id);
  }
  assert(slots.size===616&&[...queue.keys()].every(k=>slots.has(k)),'Slot parity mismatch');
  for(const [id,p] of proposals){assert(dispositions.has(id),'Missing proposal disposition');emit('proposal-import',id,{original:p,disposition:dispositions.get(id)});}
  emit('import-checkpoint',batchId,{words:words.size,slots:slots.size,proposals:proposals.size,priorEventCount:events.length,releaseStatus:'HOLD',linguisticCertification:false});
  return events.join('\n')+'\n';
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{process.stdout.write(migrate());}catch(e){console.error(e.message);process.exitCode=1;}
}
