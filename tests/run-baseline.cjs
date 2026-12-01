const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync,spawnSync}=require('node:child_process');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'vocab990-v339-'));
const sha='c78e5ab793cd662f53f86f695c99f23fd3e4c7fe';
try{
 for(const f of ['index.html','sw.js','manifest.webmanifest','icon.svg'])fs.writeFileSync(path.join(root,f),execFileSync('git',['show',sha+':'+f],{maxBuffer:8*1024*1024}));
 const result=spawnSync(process.execPath,['--test',process.argv.includes('--browser')?'tests/browser.test.cjs':'tests/baseline.test.cjs'],{stdio:'inherit',env:{...process.env,TZ:'Asia/Seoul',VOCAB_SOURCE:path.join(root,'index.html'),VOCAB_BASELINE_ROOT:root}});
 if(result.error)throw result.error;process.exitCode=result.status===null?1:result.status;
}finally{fs.rmSync(root,{recursive:true,force:true})}
