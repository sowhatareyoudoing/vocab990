import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const spec=JSON.parse(fs.readFileSync(new URL('./production-spec.json',import.meta.url),'utf8'));
const show=(c,p)=>execFileSync('git',['show',c+':'+p],{encoding:'utf8',maxBuffer:2**22});
const w=spec.pins.world04,d=spec.pins.design02,h=spec.pins.hero2;
const wa=JSON.parse(show(w.commit,w.assets)),manifest=JSON.parse(show(d.commit,d.manifest)),hero=JSON.parse(show(h.commit,h.report));
const types=JSON.parse(show(w.commit,w.types).match(/export const TYPES=(\{[^\n]+\});/)[1].replace(/([a-z]+):/g,'"$1":'));
function validate(s,wa,types,manifest,hero){
 let n=0;const check=(ok,msg)=>{if(!ok)throw Error(msg);n++},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);const all=new Set(wa.map(a=>a.id)),seen=new Set();
 check(s.states.length===19&&all.size===19,"19 states");check(new Set(s.states.map(x=>x.type)).size===7,"7 types");
 for(const a of s.states){const w=wa.find(x=>x.id===a.id);check(w&&!seen.has(a.id),"id");seen.add(a.id);check(a.type===w.type&&a.level===w.level&&a.status===w.status&&a.direction===w.direction,"world fields");check(eq(a.source,w.source),"world source");check(eq(a.footprint,types[a.type].slice(0,2)),"footprint");const [x,z]=a.footprint;check(eq(a.boundsEnvelope,[[-2*x,0,-2*z],[2*x,a.maxHeightMetres,2*z]])&&a.maxHeightMetres*4===Math.round(a.maxHeightMetres*4)&&a.maxHeightMetres>0,"bounds");check(a.production==="NOT_AUTHORIZED"&&a.structure&&a.levelCue&&a.reuse&&a.identity&&a.signature,"spec no build");check(a.moduleFamilies.length>0&&a.moduleFamilies.every(k=>Object.hasOwn(s.modules,k)),"module refs");check(Object.values(a.budget).every(v=>Number.isSafeInteger(v)&&v>0)&&a.budget.materialPrimitives<=7,"budget");check(s.phases[a.phase]?.includes(a.id),"phase");if(a.source){const m=manifest.assets.find(x=>x.id===a.type);check(!!m&&["path","gitBlobSha","sha256","footprint","bounds","triangles","primitives"].every(k=>eq(m[k],a.source[k])),"original pin");check(a.source.commit===s.pins.design02.commit&&a.level===1&&a.budget.triangles>=m.triangles&&a.budget.glbKiB*1024>=m.bytes&&a.budget.materialPrimitives>=m.primitives&&a.maxHeightMetres===m.bounds[1][1],"existing fits budget");}else check(a.status==="unbuilt-HOLD","unbuilt");}
 check(s.states.filter(a=>a.source).length===6&&s.states.filter(a=>!a.source).length===13,"6/13");
 const order=s.phases.flat();check(order.length===19&&new Set(order).size===19&&order.every(x=>all.has(x)),"phase coverage");
 for(const t of new Set(s.states.map(x=>x.type))){const states=s.states.filter(x=>x.type===t).sort((a,b)=>a.level-b.level);check(eq(states.map(x=>x.level),t==="fabrication"?[1]:[1,2,3]),"level cap");check(states.every((x,i)=>i===0||x.phase>states[i-1].phase),"prior level first");check(new Set(states.map(x=>x.levelCue)).size===states.length,"distinct level cues");}
 check(s.phases[2].includes("std-command-l2")&&s.phases[2].includes("std-power-l2")&&s.phases[2].includes("std-fabrication-l1"),"main path phase");
 check(s.pins.hero2.referenceOnly&&s.pins.hero2.command.sha256===hero.assets.command.sha256&&s.pins.hero2.triangles===hero.source.command.triangles,"hero2 reference");
 check(s.states.find(a=>a.id==="std-command-l1").budget.triangles>=hero.source.command.triangles,"hero2 budget anchor");
 check(eq(s.contract.boards,[[8,7],[12,12]])&&s.contract.foundation.maxRise===1&&s.contract.foundation.heightStep===.5&&s.contract.cellMetres===4&&s.contract.voxelMetres===.25&&s.contract.pivot==="ground-center"&&s.contract.appearanceNeverChangesOccupancy,"placement");
 let calc={triangles:0,drawCalls:0,glbKiB:0,instances:0,cells:0};for(const t of new Set(s.states.map(x=>x.type))){const a=s.states.filter(x=>x.type===t),k=["command","fabrication"].includes(t)?1:2;calc.triangles+=k*Math.max(...a.map(x=>x.budget.triangles));calc.drawCalls+=k*Math.max(...a.map(x=>x.budget.materialPrimitives));calc.glbKiB+=k*Math.max(...a.map(x=>x.budget.glbKiB));calc.instances+=k;calc.cells+=k*a[0].footprint[0]*a[0].footprint[1];}
 check(eq(calc,s.budgets.maxBuildingScene)&&calc.instances===12&&calc.cells===49,"max witness");
 const sum=Object.values(s.budgets.ancillary).reduce((a,b)=>({triangles:a.triangles+b.triangles,drawCalls:a.drawCalls+b.drawCalls,glbKiB:a.glbKiB+b.glbKiB}),{triangles:calc.triangles,drawCalls:calc.drawCalls,glbKiB:calc.glbKiB});
 check(eq(sum,s.budgets.mainPassTotal)&&s.budgets.catalogL0KiB===s.states.reduce((n,a)=>n+a.budget.glbKiB,0),"budget sums");
 return {checks:n,states:s.states.length,existing:6,unbuilt:13,maxScene:calc,total:sum,catalogL0KiB:s.budgets.catalogL0KiB,scope:"spec cross-check only; no geometry, rendering, device, runtime or economy tests"};
}
const report=validate(spec,wa,types,manifest,hero);
const mutations=[["missing state",s=>s.states.pop()],["duplicate ID",s=>s.states[1].id=s.states[0].id],["footprint drift",s=>s.states[0].footprint=[3,2]],["asset substitution",s=>s.states[0].source.sha256=hero.assets.command.sha256],["fabrication level",s=>s.states.at(-1).level=2],["unknown module",s=>s.states[0].moduleFamilies.push("nope")],["budget drift",s=>s.budgets.mainPassTotal.triangles++],["phase order",s=>s.phases[1].push(s.phases[0].pop())],["production enabled",s=>s.states[0].production="AUTHORIZED"]];
const negative=[];for(const [name,fn] of mutations){const s=structuredClone(spec);fn(s);try{validate(s,wa,types,manifest,hero);throw Error('NEGATIVE ACCEPTED '+name)}catch(e){if(e.message.startsWith('NEGATIVE ACCEPTED'))throw e;negative.push({name,rejected:e.message})}}
console.log(JSON.stringify({...report,negative},null,2));
