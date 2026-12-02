/* ADR022 static offline fixture generator. Run only in a separate scratch folder:
   node /path/to/ADR022_STATIC_PROBE.cjs
   Never upload to production or QA in ADR022. No data access, network or SW. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const out=path.resolve('adr022-static-probes');fs.mkdirSync(out);
const variants=[
 ['baseline','black-translucent','cover',true],
 ['black','black','cover',true],
 ['default','default','cover',true],
 ['omitted',null,'cover',true],
 ['viewport-default','black-translucent',null,true],
 ['nav-no-backdrop','black-translucent','cover',false]
];
for(const [name,status,fit,backdrop] of variants){
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1'+(fit?',viewport-fit='+fit:'')+'"><meta name="apple-mobile-web-app-capable" content="yes">'+(status?'<meta name="apple-mobile-web-app-status-bar-style" content="'+status+'">':'')+'<meta name="theme-color" content="#f5f5f7"><title>ADR022 '+name+'</title><style>html,body{margin:0;background:#f5f5f7;color:#111;font:16px system-ui,sans-serif}main{padding:calc(20px + env(safe-area-inset-top,0px)) 16px 120px;min-height:1500px}.grid{background:repeating-linear-gradient(to bottom,transparent 0px,transparent 9px,#bbb 9px,#bbb 10px)}.marker{font-size:22px;font-weight:700;line-height:40px;margin:0}.spacer{height:100px}nav{position:fixed;inset:auto 0 0;padding:12px;background:rgba(245,245,247,.85);'+(backdrop?'backdrop-filter:blur(18px);':'')+'}</style></head><body><main><div class="grid"><p class="marker">VOCAB 990 — ABCDE</p><div class="spacer"></div><p class="marker">VOCAB 990 — ABCDE</p><div class="spacer"></div><p class="marker">VOCAB 990 — ABCDE</p></div><p>Static synthetic probe only: '+name+'</p></main><nav>Navigation reference</nav></body></html>';
 fs.writeFileSync(path.join(out,name+'.html'),html,{flag:'wx'});
}
