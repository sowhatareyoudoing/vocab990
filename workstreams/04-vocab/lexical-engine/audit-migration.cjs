'use strict';
// ADR-028 5-C: independent reader and comparison of an already generated ledger.
// Does not import the migration implementation or write any files.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const dir = path.resolve(__dirname, '..');
const base = '31ef6c6563be2b7298d4454601081d5c1897c554';
const names = ['catalog500.json','catalog500.csv','release-adr027/catalog500-disposition-v0521.json','release-adr027/catalog500-disposition-v0521.csv','release-adr027/remaining-qc-v0521.json','release-adr027/qc-direct-v0521.json'];
const sha = (bytes, algorithm='sha256') => createHash(algorithm).update(bytes).digest('hex');
const blob = b => sha(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]),'sha1');
const bytes = n => fs.readFileSync(path.join(dir,n));
const json = n => JSON.parse(bytes(n).toString('utf8'));
const same = (a,b,label) => { try { assert.deepStrictEqual(a,b); } catch { throw Error('Mismatch: '+label); } };
const canonical = value => {
  if (Array.isArray(value)) return '['+value.map(canonical).join(',')+']';
  if (value !== null && typeof value === 'object') return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
  return JSON.stringify(value);
};
function audit(file) {
  const raw=fs.readFileSync(file);
  const text=new TextDecoder('utf-8',{fatal:true}).decode(raw);
  assert.ok(text.endsWith('\n'),'Missing final newline');
  const events=text.slice(0,-1).split('\n').map(JSON.parse);
  const buckets=new Map(), ids=new Set();
  let previous=null;
  for (const event of events) {
    const {eventId,...body}=event;
    same(Object.keys(event).sort(),['batchId','eventId','key','parent','payload','schemaVersion','type'],'event fields');
    assert.equal(body.schemaVersion,1);
    assert.equal(body.batchId,'adr028-baseline-'+base);
    assert.equal(body.parent,previous,'broken event chain');
    assert.equal(eventId,sha(canonical(body)),'event digest');
    assert.ok(!ids.has(eventId),'duplicate event ID'); ids.add(eventId);
    previous=eventId;
    if(!buckets.has(body.type)) buckets.set(body.type,new Map());
    const bucket=buckets.get(body.type);
    assert.ok(typeof body.key==='string'&&!bucket.has(body.key),'duplicate or invalid event key');
    bucket.set(body.key,body.payload);
  }
  const sizes={'import-manifest':1,'source-snapshot':4,'word-import':500,'slot-import':616,'proposal-import':25,'import-checkpoint':1};
  same(Object.fromEntries([...buckets].map(([k,v])=>[k,v.size])),sizes,'event type counts');
  assert.equal(events.length,1147); assert.equal(events[0].type,'import-manifest'); assert.equal(events.at(-1).type,'import-checkpoint');
  const get=(type,key)=>{const b=buckets.get(type);assert.ok(b.has(key),'missing '+type+' '+key);return b.get(key);};
  const c=json(names[0]), d=json(names[2]), q=json(names[4]);
  const manifest=get('import-manifest',base);
  same(manifest,{sourceCommit:base,counts:{words:500,slots:616,proposals:25},sourcePins:names.map(name=>{const b=bytes(name);return {name,blob:blob(b),sha256:sha(b)};}),historicalPins:d.pins},'manifest');
  for(const n of names.filter(n=>n.endsWith('.json'))){
    const b=bytes(n);
    same(get('source-snapshot',n),{blob:blob(b),sha256:sha(b),original:json(n)},'snapshot '+n);
  }
  const rows=new Map(d.rows.map(x=>[x.id,x])), queues=new Map(q.slots.map(x=>[x.senseId,x]));
  const pd=new Map(d.proposals.map(x=>[x.proposalId,x]));
  assert.equal(rows.size,500);assert.equal(queues.size,616);assert.equal(pd.size,25);
  let wordCount=0,slotCount=0,proposalCount=0;
  const seenSlots=new Set();
  for(const [kind,list] of [['existing',c.existingEntries],['staging',c.newEntries]]){
    for(const original of list){
      const id=kind==='existing'?original.id:original.temporaryId;
      const row=rows.get(id); assert.ok(row,'missing disposition '+id);
      same(get('word-import',id),{kind,original,disposition:row,source:{catalog:names[0],disposition:names[2]}},'word '+id);
      wordCount++;
      if(kind==='staging'){assert.equal(original.assignedWordId,null);assert.equal(original.assignedSenseId,null);}
      assert.equal(row.releaseReady,false);assert.equal(row.humanReviewed,false);assert.equal(row.permanentIdAllocated,false);
      if(kind==='existing')same(row.senses.map(s=>s.id).sort(),original.senses.map(s=>s.id).sort(),'existing sense set '+id);
      for(const s of row.senses){
        assert.ok(!seenSlots.has(s.id)); seenSlots.add(s.id);
        const qr=queues.get(s.id); assert.ok(qr);assert.equal(qr.wordId,id);
        let field;
        if(kind==='existing'){field=original.senses.find(o=>o.id===s.id);assert.ok(field);}
        else {assert.ok(s.id===id+':g'||s.id===id+':t');field=original[s.id===id+':g'?'general':'target'];assert.ok(field);}
        same(get('slot-import',s.id),{wordId:id,original:field,disposition:s,queue:qr,source:{catalog:names[0],disposition:names[2],queue:names[4]}},'slot '+s.id);
        assert.equal(s.actualFrequency,null);assert.equal(s.actualRank,null);assert.equal(s.actualCoverage,null);
        slotCount++;
      }
    }
  }
  for(const original of c.existingProposals){
    assert.equal(original.assignedSenseId,null);
    same(get('proposal-import',original.proposalId),{original,disposition:pd.get(original.proposalId)},'proposal '+original.proposalId);
    proposalCount++;
  }
  same([wordCount,slotCount,proposalCount],[500,616,25],'compared counts');
  same([...seenSlots].sort(),[...queues.keys()].sort(),'queue coverage');
  // Compare the operating identity mapping against the separate frozen legacy extraction.
  const legacyBytes=bytes('legacy-original.json');
  assert.equal(blob(legacyBytes),'e7b0c557818521ed046a7950cb9910c59a24cdcf','legacy extraction pin');
  const legacy=JSON.parse(legacyBytes.toString('utf8'));
  assert.equal(legacy.indexBlob,'e72f7be1d3acfdf1163c021bc44a5e16b69880bc');
  assert.equal(legacy.rows.length,24);
  const mapping=c.existingEntries.filter(x=>x.origin==='legacy');
  assert.equal(mapping.length,24);
  for(let i=0;i<24;i++){
    const row=legacy.rows[i], expected=mapping.find(x=>x.legacyId===i);
    assert.ok(expected,'legacy missing '+i);
    same([expected.id,expected.headword,expected.legacyPack],[row[9],row[0],row[8]],'catalog legacy '+i);
    const migrated=get('word-import',row[9]).original;
    same([migrated.legacyId,migrated.id,migrated.headword,migrated.legacyPack],[i,row[9],row[0],row[8]],'migrated legacy '+i);
  }
  same(get('import-checkpoint','adr028-baseline-'+base),{words:500,slots:616,proposals:25,priorEventCount:1146,releaseStatus:'HOLD',linguisticCertification:false},'checkpoint');
  return {status:'PASS',wordPayloads:wordCount,slotPayloads:slotCount,proposalPayloads:proposalCount,sourceSnapshots:4,sourcePins:6,legacyMappings:24,eventChain:events.length,sha256:sha(raw),scope:'Exact parsed field/payload parity with pinned baseline and separate legacy extraction; no recursive historical pin or CSV semantic audit, no lexical certification'};
}
module.exports={audit};
if(require.main===module){try{console.log(JSON.stringify(audit(process.argv[2])));}catch(e){console.error(e.message);process.exitCode=1;}}
