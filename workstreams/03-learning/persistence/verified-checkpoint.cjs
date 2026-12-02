'use strict';
// Compact attestation of an independently replay-verified materialized projection.
// This is a local consistency cache, NOT a trust anchor or permission to skip raw history.
const d=require('./domain.cjs');
const ID='verified-checkpoint',VERSION=1;
const {assert,canonical,eq}=d;
async function make(meta,projection,hash){
 d.verifyMeta(meta);assert(meta.phase==='active'&&projection.seq===meta.seq&&projection.lastAt===meta.lastAt,'checkpoint revision');
 const parts={};
 for(const n of ['sessions','memory','daily','claims','profile']){
  const value=n==='profile'?(projection.profile??null):projection[n];
  assert(n==='profile'||Array.isArray(value),'checkpoint projection');
  const digest=await hash(canonical(value));assert(typeof digest==='string'&&/^[0-9a-f]{64}$/.test(digest),'checkpoint hash');parts[n]=digest;
 }
 return {id:ID,version:VERSION,meta,parts};
}
async function verify(record,meta,projection,hash){
 assert(eq(record,await make(meta,projection,hash)),'checkpoint mismatch');return true;
}
module.exports={ID,VERSION,make,verify};
