// Node.js or compatible JS runtime; no browser, network or storage.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('./gallery.html',import.meta.url),'utf8');
const js=html.split('<script>')[1].split('</script>')[0];
class N{constructor(tag){this.tag=tag;this.children=[];this.style={};this.parentNode=null;this.listeners={};this.checked=false;this.value="";this.textContent=""}append(...nodes){for(const n of nodes){n.parentNode=this;this.children.push(n)}}replaceChildren(){this.children.forEach(n=>n.parentNode=null);this.children=[]}addEventListener(k,f){this.listeners[k]=f}replaceWith(n){const p=this.parentNode;if(p){p.children[p.children.indexOf(this)]=n;n.parentNode=p;this.parentNode=null}}}
const ids=Object.fromEntries(["pick","enabled","fail","progress","position","card","reveal","learn","prev","next","status"].map(k=>[k,new N(k)]));ids.enabled.checked=true;
new Function("document",js)({createElement:t=>new N(t),getElementById:k=>ids[k]});
const descend=n=>[n,...n.children.flatMap(descend)],imgs=()=>descend(ids.card).filter(n=>n.tag==="img"),txt=()=>descend(ids.card).map(n=>n.textContent).join(" ");
let count=0;const check=(name,b)=>{assert.ok(b,name);count++;console.log("PASS",name)};
check("initial hidden",imgs().length===0&&!txt().includes("영수증"));ids.reveal.onclick();check("reveal receipt",imgs().length===1&&imgs()[0].src==="assets/phase3/v000005.svg"&&txt().includes("영수증"));ids.enabled.checked=false;ids.enabled.onchange();check("toggle off no image",imgs().length===0&&txt().includes("영수증"));ids.enabled.checked=true;ids.enabled.onchange();ids.fail.checked=true;ids.fail.onchange();const img=imgs()[0];check("failure source",img.src==="assets/missing-test.svg");img.listeners.error();check("fallback replaces img",imgs().length===0&&txt().includes("결제 단말기와 결제 직후 받은 종이 증빙"));ids.next.onclick();check("next resets",imgs().length===0&&!txt().includes("배송하다"));ids.learn.onclick();check("learning shows asset",imgs().length===1&&txt().includes("배송하다"));ids.reveal.onclick();check("recall return hides answer",imgs().length===0&&!txt().includes("배송하다"));ids.pick.value="0";ids.pick.onchange();ids.reveal.onclick();check("no asset word text fallback",imgs().length===0&&txt().includes("확인하다"));check("audit absent from learner view",!html.includes('id="audit"'));console.log(count+" checks");

const map=JSON.parse(fs.readFileSync(new URL('./visual-map.json',import.meta.url),'utf8'));
const entries=JSON.parse(js.match(/const entries=(\[[\s\S]*?\]);\nconst \$/)[1]);
const gate=new Function(js.match(/function visible\(state,enabled,item\)\{[^}]+\}/)[0]+';return visible')();
check("map and embedded entries exactly synchronized",JSON.stringify(map.entries)===JSON.stringify(entries));
check("24 stable IDs",entries.length===24&&entries.every((e,i)=>e.id==='v'+String(i+1).padStart(6,'0')));
check("all scores valid and totals recomputed",entries.every(e=>e.research.scores.length===6&&e.research.scores.every(x=>Number.isInteger(x)&&x>=0&&x<=2)&&e.research.total===e.research.scores.reduce((a,b)=>a+b,0)));
check("tier rules and text veto",entries.every(e=>{const r=e.research;return r.tier===(r.blocker||r.format==='text-only'||r.scores[3]===0||r.total<6?'text-only':r.total>=9?'priority-candidate':'experimental-candidate')}));
check("all senses pending, release held",entries.every(e=>e.research.senseAnchor===e.collocation&&e.research.semanticStatus==='pending-04'&&e.research.releaseEligible===false)&&map.researchPolicy.releaseStatus==='hold');
check("15 priority, 5 experimental, 4 text-only",['priority-candidate','experimental-candidate','text-only'].every((t,i)=>entries.filter(e=>e.research.tier===t).length===[15,5,4][i]));
check("eight asset candidates and review notes",entries.filter(e=>e.asset).length===8&&entries.filter(e=>e.asset).every(e=>e.research.assetQc==='phase3-candidate'&&e.research.assetReview&&e.alt&&e.caption));
check("gate rejects missing research, text, blocker and non-QC asset",!gate({learning:true},true,{asset:'x'})&&['text-only','blocked','unreviewed'].every(x=>{const e=JSON.parse(JSON.stringify(entries[4]));if(x==='text-only')e.research.tier='text-only';if(x==='blocked')e.research.blocker='sense-ambiguity';if(x==='unreviewed')e.research.assetQc='not-produced';return !gate({learning:true},true,e)}));
ids.fail.checked=false;ids.enabled.checked=true;
entries.forEach((e,i)=>{ids.pick.value=String(i);ids.pick.onchange();const hidden=()=>descend(ids.card).every(n=>!['img','figure','figcaption'].includes(n.tag)&&!n.alt&&!n.src)&&!txt().includes(e.meaning)&&!txt().includes(e.translation)&&!txt().includes(e.collocation);
ids.enabled.onchange();check(e.id+" recall no answer/asset/alt/caption",hidden());
ids.reveal.onclick();check(e.id+" post-reveal text always present and selective asset",txt().includes(e.meaning)&&txt().includes(e.translation)&&imgs().length===(e.asset?1:0));
ids.enabled.checked=false;ids.enabled.onchange();check(e.id+" text control retains text",imgs().length===0&&txt().includes(e.meaning)&&txt().includes(e.example));
ids.enabled.checked=true;ids.enabled.onchange();ids.reveal.onclick();check(e.id+" return hides all visual cues",hidden());});
console.log(count+" total checks");

check("asset revision pinned",entries.filter(e=>e.asset).every(e=>e.asset==='assets/phase3/'+e.id+'.svg'&&e.research.previousAsset==='assets/'+e.id+'.svg'));
check("stale image failure cannot mutate current card",(()=>{ids.pick.value='4';ids.pick.onchange();ids.reveal.onclick();const stale=imgs()[0];ids.next.onclick();stale.listeners.error();return imgs().length===0&&!txt().includes(entries[4].alt)})());
console.log(count+" total checks");

ids.fail.checked=false;ids.pick.value='4';ids.pick.onchange();ids.reveal.onclick();check("semantic figure and caption",descend(ids.card).filter(n=>n.tag==='figure').length===1&&descend(ids.card).filter(n=>n.tag==='figcaption').length===1&&imgs()[0].parentNode.tag==='figure');
console.log(count+" total checks");
