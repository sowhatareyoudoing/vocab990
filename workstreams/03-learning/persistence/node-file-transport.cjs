'use strict';
const fs=require('node:fs'),fsp=require('node:fs/promises'),transport=require('./byte-transport.cjs');
// Exclusive new path only; partial artifact remains on error, never silently overwritten.
async function writeNewFile(path,frames){
 const file=await fsp.open(path,'wx',0o600);let bytes=0;
 try{for await(const chunk of transport.pack(frames)){let at=0;while(at<chunk.length){const r=await file.write(chunk,at,chunk.length-at,null);if(r.bytesWritten<=0)throw Error('short write');at+=r.bytesWritten;bytes+=r.bytesWritten}}await file.sync();await file.close();return {bytes}}
 catch(e){try{await file.close()}catch{}throw e}
}
async function* readFile(path){const stream=fs.createReadStream(path,{highWaterMark:65536});try{yield* transport.unpack(stream)}finally{stream.destroy()}}
module.exports={writeNewFile,readFile};
