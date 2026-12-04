/* Build-only. No network, credentials, hosting, or deploy commands. CI Ubuntu (zip executable required). */
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const legacy='c78e5ab793cd662f53f86f695c99f23fd3e4c7fe';
const sha=process.env.QA_CANDIDATE_SHA||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(!/^[0-9a-f]{40}$/.test(sha))throw Error('exact candidate SHA required');
const root=path.resolve('qa-packages'),common=['index.html','sw.js','manifest.webmanifest','icon.svg'],digest=b=>createHash('sha256').update(b).digest('hex');
fs.mkdirSync(root);
const report={status:'HOLD: do not deploy until exact-head full CI SUCCESS and 00 approval',candidateSha:sha,legacySha:legacy,packages:[]};
for(const [name,ref,files] of [['V3.3.9-baseline',legacy,common],['V3.4.0-baseline','2c8696b82f05e8f38ba540ffcfce0a44ec52019b',[...common,'data-safety.js']],['V3.4.1-baseline','9fbe2a2f51086868a487c9c2c51f43db53cfbd63',[...common,'data-safety.js']],['V3.5.0-ui-1-baseline','a9bf0865b172b632311f279cf8fcd8acda973233',[...common,'data-safety.js',...['engram-xv-icon-512.png','engram-xv-icon-192.png','engram-xv-apple-touch-icon-180.png','engram-xv-icon-maskable-512.png']]],['V3.5.0-ui-2-baseline','aa6060ea15cc0463f999a91a8c3105be97defed9',[...common,'data-safety.js',...['engram-xv-icon-512.png','engram-xv-icon-192.png','engram-xv-apple-touch-icon-180.png','engram-xv-icon-maskable-512.png']]],['V3.5.0-ui-3-baseline','a298f336196328dc30a14e0ac9ff28c3ab5c07b4',[...common,'data-safety.js',...['engram-xv-icon-512.png','engram-xv-icon-192.png','engram-xv-apple-touch-icon-180.png','engram-xv-icon-maskable-512.png']]],['V3.5.0-candidate',sha,[...common,'data-safety.js',...["engram-xv-icon-512.png","engram-xv-icon-192.png","engram-xv-apple-touch-icon-180.png","engram-xv-icon-maskable-512.png"]]]]){
 const dir=path.join(root,name);fs.mkdirSync(dir);const hashes={};let release=null;
 for(const file of files){const bytes=execFileSync('git',['show',ref+':'+file],{maxBuffer:8*1024*1024});if(ref===sha&&!bytes.equals(fs.readFileSync(file)))throw Error('tested checkout differs from candidate '+file);fs.writeFileSync(path.join(dir,file),bytes);hashes[file]=digest(bytes);if(file==='data-safety.js')release=bytes.toString('utf8').match(/RELEASE='([^']+)'/)?.[1]}
 const archive=path.join(root,name+'.zip');execFileSync('zip',['-q','-X','-j',archive,...files.map(f=>path.join(dir,f))]);
 const listed=execFileSync('unzip',['-Z1',archive],{encoding:'utf8'}).trim().split(/\r?\n/).sort();if(JSON.stringify(listed)!==JSON.stringify(files.slice().sort()))throw Error('ZIP allowlist mismatch');
 for(const file of files)if(digest(execFileSync('unzip',['-p',archive,file],{maxBuffer:8*1024*1024}))!==hashes[file])throw Error('ZIP byte mismatch '+file);
 report.packages.push({name,ref,release,files:hashes,zipSha256:digest(fs.readFileSync(archive))});fs.rmSync(dir,{recursive:true});
}
fs.writeFileSync(path.join(root,'SHA256-MANIFEST.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
