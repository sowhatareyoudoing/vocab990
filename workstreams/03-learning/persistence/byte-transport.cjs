'use strict';
// Binary transport for existing JSON frame records. No change to frame backup v1.
const {assert}=require('./domain.cjs'),{MAX_TOTAL}=require('./frame-backup.cjs');
const MAGIC=Uint8Array.from([86,57,57,48,70,82,77,1]); // V990FRM + version
const MAX_FRAME=48*1024*1024,MAX_FRAMES=979; // 250000 / 256 rounded up + header/footer
const encoder=new TextEncoder();
async function* pack(frames){
 let total=0,count=0;
 yield MAGIC.slice();
 for await(const raw of frames){
  assert(typeof raw==='string'&&raw.length<=MAX_FRAME,'frame type/size');
  const data=encoder.encode(raw);
  assert(data.length>0&&data.length<=MAX_FRAME&&++count<=MAX_FRAMES,'frame bound');
  total+=data.length;assert(total<=MAX_TOTAL,'transport total');
  const head=new Uint8Array(4);new DataView(head.buffer).setUint32(0,data.length);
  yield head;yield data;
 }
 assert(count>=2,'incomplete transport');
}
// The producer can split at any byte boundary, including inside UTF-8 characters.
// One frame buffer, no accumulating whole file. Caller must consume through EOF.
async function* unpack(chunks){
 let magic=0,head=new Uint8Array(4),hp=0,body=null,bp=0,total=0,count=0;
 for await(const chunk of chunks){
  assert(chunk instanceof Uint8Array,'byte chunk required');
  let i=0;
  while(i<chunk.length){
   if(magic<MAGIC.length){assert(chunk[i++]===MAGIC[magic++],'transport magic/version');continue}
   if(body===null){
    const n=Math.min(4-hp,chunk.length-i);head.set(chunk.subarray(i,i+n),hp);hp+=n;i+=n;
    if(hp<4)continue;
    const size=new DataView(head.buffer).getUint32(0);
    assert(size>0&&size<=MAX_FRAME&&++count<=MAX_FRAMES,'transport frame bound');
    total+=size;assert(total<=MAX_TOTAL,'transport total');body=new Uint8Array(size);bp=0;hp=0;
   }
   const n=Math.min(body.length-bp,chunk.length-i);body.set(chunk.subarray(i,i+n),bp);bp+=n;i+=n;
   if(bp===body.length){
    const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(body);
    assert(raw.charCodeAt(0)!==0xfeff,'unexpected BOM');
    body=null;bp=0;yield raw;
   }
  }
 }
 assert(magic===MAGIC.length&&hp===0&&body===null&&count>=2,'truncated transport');
}
// Browser File/Blob input; pull at most 64 KiB per slice, no full-file arrayBuffer.
async function* blobChunks(blob){
 assert(blob&&Number.isSafeInteger(blob.size)&&blob.size>=0&&blob.size<=MAX_TOTAL+MAGIC.length+4*MAX_FRAMES&&typeof blob.slice==='function','file size');
 for(let at=0;at<blob.size;at+=65536)yield new Uint8Array(await blob.slice(at,at+65536).arrayBuffer());
}
// Generic writable adapter (e.g. FileSystemWritableFileStream when supported).
// Caller selects destination; abort on any failure. No browser API availability claim.
async function writeFrames(frames,writable){
 assert(writable&&['write','close','abort'].every(k=>typeof writable[k]==='function'),'writable adapter');
 let bytes=0;
 try{for await(const chunk of pack(frames)){await writable.write(chunk);bytes+=chunk.length}await writable.close();return {bytes}}
 catch(e){try{await writable.abort()}catch{}throw e}
}
module.exports={pack,unpack,blobChunks,writeFrames,MAX_FRAME,MAX_FRAMES};
