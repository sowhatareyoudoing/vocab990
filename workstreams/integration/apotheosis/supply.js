'use strict';
(()=>{
const pins=[
 ['VOCAB990_XV_apotheosis_4K.mp4',2561082,'14728f21bf7b45970bcce2e8358071c20b835ea8fcddc5d81bbbf49b6d2e7388'],
 ['VOCAB990_XV_apotheosis_mobile.mp4',935152,'a88a0ab295e5e7b9ed8dd7bab67210493eb58768af3f24265a91713f9bc64f07']
];
const cacheName='ux02-optional-apotheosis-v1', status=document.querySelector('#status');
const buttons=[...document.querySelectorAll('button')];
const key=([name,,hash])=>new URL('./assets/'+name+'?sha256='+hash,location.href).href;
const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
function check(value,message){if(!value)throw Error(message)}
async function unpack(file){
 check(file?.size===4338913,'ZIP 크기 불일치');
 const bytes=new Uint8Array(await file.arrayBuffer());
 check(await sha(bytes)==='dd3b892c1c3ebb2233b2192f436dbcca6745c633a071da98f9d26a4908b1e025','ZIP 무결성 불일치');
 const d=new DataView(bytes.buffer), u16=i=>d.getUint16(i,true),u32=i=>d.getUint32(i,true);
 let end=bytes.length-22;
 while(end>=0&&u32(end)!==0x06054b50)end--;
 check(end>=0,'ZIP directory');let pos=u32(end+16);const files=new Map();
 for(let i=0;i<u16(end+10);i++){
   check(u32(pos)===0x02014b50,'ZIP entry');const len=u16(pos+28),name=new TextDecoder().decode(bytes.subarray(pos+46,pos+46+len));
   const pin=pins.find(p=>p[0]===name);
   if(pin){const header=u32(pos+42),start=header+30+u16(header+26)+u16(header+28);
     check(u32(header)===0x04034b50&&u32(pos+24)===pin[1],'media header');
     const slice=bytes.subarray(start,start+u32(pos+20));let body;
     if(u16(pos+10)===0)body=slice;else{check(u16(pos+10)===8,'compression');body=await new Response(new Blob([slice]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()}
     check(body.byteLength===pin[1]&&await sha(body)===pin[2],'media digest');files.set(name,body);
   }
   pos+=46+len+u16(pos+30)+u16(pos+32);
 }
 check(files.size===2,'missing media');return files;
}
async function run(clear){
 buttons.forEach(b=>b.disabled=true);status.dataset.result='pending';
 try{
   check((isSecureContext && (location.origin==='https://vocab990-adr029-iphone-qa.pages.dev' || ['127.0.0.1','localhost'].includes(location.hostname))) && ['/adr029-private-qa/supply.html','/adr029-private-qa/supply'].includes(location.pathname),'격리된 보안 QA 경로 필요');
   check(!['vocab990-qa.pages.dev','sowhatareyoudoing.github.io'].includes(location.hostname),'기존 QA/운영 origin 금지');
   const files=clear?null:await unpack(document.querySelector('#archive').files[0]);
   const mode=document.querySelector('#mode').value;
   const selected=clear?[]:mode==='4k'?[pins[0]]:mode==='fhd'?[pins[1]]:pins;
   await PrivateOpeningStore.replace(selected.map(pin=>[key(pin),files.get(pin[0])]),pins.map(key));
   for(const pin of pins){
     const copy=await PrivateOpeningStore.read(key(pin));
     if(selected.includes(pin))check(copy&&await sha(await copy.arrayBuffer())===pin[2],'영상 재조회 실패');
     else check(copy===null,'격리 영상 제거 확인 실패');
   }
   status.textContent=clear?'선택 영상 제거 완료':'원본 확인 및 준비 완료';status.dataset.result='ok';
 }catch(e){status.textContent=e.message;status.dataset.result='error'}finally{buttons.forEach(b=>b.disabled=false)}
}
buttons[0].onclick=()=>run(false);buttons[1].onclick=()=>run(true);
})();
