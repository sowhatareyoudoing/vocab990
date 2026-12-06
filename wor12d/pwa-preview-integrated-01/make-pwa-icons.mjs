import fs from 'node:fs';import {deflateSync} from 'node:zlib';
const dir=new URL('public/icons/',import.meta.url);fs.mkdirSync(dir,{recursive:true});
function crc(b){let c=0xffffffff;for(const x of b){c^=x;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function chunk(type,data){const t=Buffer.from(type),body=Buffer.concat([t,data]),head=Buffer.alloc(4),tail=Buffer.alloc(4);head.writeUInt32BE(data.length);tail.writeUInt32BE(crc(body));return Buffer.concat([head,body,tail])}
for(const n of [180,192,512]){const raw=Buffer.alloc(n*(1+n*3));for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=(x+.5)/n,v=(y+.5)/n;let rgb=[8,14,25];if(u>=.23&&u<.77&&v>=.23&&v<.77){const a=(u-.23)/.54,b=(v-.23)/.54;if((b<.62&&(a<.38||a>=.62||b>=.38))||(b>=.62&&a>=.38&&a<.62))rgb=[131,224,230]}const i=y*(1+n*3)+1+x*3;raw.set(rgb,i)}
 const hdr=Buffer.alloc(13);hdr.writeUInt32BE(n,0);hdr.writeUInt32BE(n,4);hdr[8]=8;hdr[9]=2;const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);fs.writeFileSync(new URL('wor12d-'+n+'.png',dir),png)}
