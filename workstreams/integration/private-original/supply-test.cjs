'use strict';
// An isolated CI copy uses two inert byte strings and disposable pins, never private media.
const fs=require('node:fs'),cp=require('node:child_process'),http=require('node:http'),crypto=require('node:crypto'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const h=b=>crypto.createHash('sha256').update(b).digest('hex');
async function main(){
 const root=path.resolve('private-qa-package/adr029-private-qa'), names=['VOCAB990_XV_apotheosis_4K.mp4','VOCAB990_XV_apotheosis_mobile.mp4'];
 const zip=cp.execFileSync('python3',['-c',"import io,zipfile,sys;b=io.BytesIO();z=zipfile.ZipFile(b,'w',zipfile.ZIP_DEFLATED);[z.writestr(n,bytes([i+1])*64) for i,n in enumerate(sys.argv[1:])];z.close();sys.stdout.buffer.write(b.getvalue())",...names]);
 const raw=fs.readFileSync(path.join(root,'supply.js'),'utf8'),script=raw.replace('4338913',String(zip.length)).replace('dd3b892c1c3ebb2233b2192f436dbcca6745c633a071da98f9d26a4908b1e025',h(zip)).replace('2561082','64').replace('935152','64').replace('14728f21bf7b45970bcce2e8358071c20b835ea8fcddc5d81bbbf49b6d2e7388',h(Buffer.alloc(64,1))).replace('a88a0ab295e5e7b9ed8dd7bab67210493eb58768af3f24265a91713f9bc64f07',h(Buffer.alloc(64,2)));
 const srv=http.createServer((req,res)=>{const name=req.url.split('/').pop();if(!['supply.html','supply.js','supply-store.js'].includes(name)){res.writeHead(404).end();return}res.setHeader('Content-Type',name.endsWith('.html')?'text/html':'text/javascript');res.end(name==='supply.js'?script:fs.readFileSync(path.join(root,name)))});
 await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
 try{for(const engine of [chromium,webkit]){const b=await engine.launch();try{const page=await b.newPage();await page.goto('http://127.0.0.1:'+srv.address().port+'/adr029-private-qa/supply.html');
 for(const [mode,valid] of [['both',true],['both',false],['fhd',true],['clear',true]]){
 const bytes=Buffer.from(zip);if(!valid)bytes[1]^=1;await page.locator('#archive').setInputFiles({name:'ci.zip',mimeType:'application/zip',buffer:bytes});
 if(mode!=='clear')await page.locator('#mode').selectOption(mode);
 await page.locator(mode==='clear'?'#clear':'#install').click();await page.waitForFunction(()=>['error','ok'].includes(document.querySelector('#status').dataset.result));
 assert.equal(await page.locator('#status').getAttribute('data-result'),valid?'ok':'error');
 const found=await page.evaluate(async keys=>Promise.all(keys.map(async k=>{const r=await PrivateOpeningStore.read(new URL('assets/'+k,location.href).href);return r?[...new Uint8Array(await r.arrayBuffer())]:null})),names.map((n,i)=>n+'?sha256='+h(Buffer.alloc(64,i+1))));
 assert.deepEqual(found,[mode==='both'?[...Buffer.alloc(64,1)]:null,mode==='clear'?null:[...Buffer.alloc(64,2)]]);assert.equal(await page.evaluate(()=>localStorage.length),0);console.log(engine.name(),mode,valid,'PASS')
 }
 }finally{await b.close()}}}finally{srv.closeAllConnections();await new Promise(ok=>srv.close(ok))}
}
main().catch(e=>{console.error(e);process.exitCode=1});
