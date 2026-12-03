'use strict';
const engine=require('../persistence/database.cjs');
const domain=require('../persistence/domain.cjs');
const {transaction}=require('../persistence/idb-kernel.cjs');

async function validate(backup, digest) {
  if(typeof backup!=='string'||backup.length>16*1024*1024||!/^[0-9a-f]{64}$/.test(digest)||
     await engine.sha(backup)!==digest)throw Error('prepared evidence digest mismatch');
  const value=domain.strictParse(backup,16*1024*1024);
  domain.fields(value,['format','version','digest','payload']);
  if(value.format!=='VOCAB990_ADR017_FIXTURE_BACKUP'||value.version!==domain.VERSION||
     value.digest!==await engine.sha(domain.canonical(value.payload)))throw Error('invalid evidence envelope');
  await engine.validateSnapshot(value.payload);
  if(value.payload.meta.phase!=='staged'||value.payload.meta.revision!==0)throw Error('preparation evidence required');
}
async function openVault(create) {
  if(location.hostname!=='127.0.0.1'||location.protocol!=='http:')throw Error('loopback fixture only');
  return new Promise((ok,bad)=>{
    const r=indexedDB.open('phase4-synthetic-prepared-rescue',1);
    r.onupgradeneeded=()=>{if(create)r.result.createObjectStore('evidence',{keyPath:'id'});else r.transaction.abort()};
    r.onerror=()=>bad(r.error);r.onsuccess=()=>ok(r.result);
  });
}
// The caller supplies a separately recorded digest. The singleton recovery slot refuses replacement.
// This API never writes a legacy key, restores authority or exposes a learning command.
async function importPrepared(backup,digest){
  await validate(backup,digest);
  const db=await openVault(true);
  try{return await transaction(db,['evidence'],'readwrite',async tx=>{
    const prior=await tx.get('evidence','prepared');
    if(prior){if(prior.digest!==digest||prior.backup!==backup)throw Error('recovery target occupied');return {duplicate:true}}
    await tx.add('evidence',{id:'prepared',digest,backup});return {duplicate:false};
  })}finally{db.close()}
}
async function readPrepared(digest){
  const db=await openVault(false);
  try{
    const row=await transaction(db,['evidence'],'readonly',tx=>tx.get('evidence','prepared'));
    if(!row||row.digest!==digest)throw Error('recovery identity mismatch');
    await validate(row.backup,digest);return row.backup;
  }finally{db.close()}
}
module.exports={importPrepared,readPrepared};
