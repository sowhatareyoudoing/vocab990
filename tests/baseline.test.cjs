const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(process.env.VOCAB_SOURCE||'index.html','utf8');
const NOW=Date.UTC(2026,11,1,8), KEY='vocab990-v3';
const words='confirm attend purchase available receipt deliver eligible complimentary mandatory inventory reimburse renovate allocate waive expedite adhere prospective discrepancy contingent stipulate commensurate rectify mitigate prerequisite'.split(' ');
function between(a,b){const i=source.indexOf(a),j=source.indexOf(b,i+1);assert.ok(i>=0&&j>i,'baseline source anchors');return source.slice(i,j)}
const core=between('const data=[','const artwork=[')+between('async function restore(el)','if(document.addEventListener)');
function app(raw=null,opts={}){
 const store=opts.store||{value:raw};let writes=0;const alerts=[];
 class Clock extends Date{constructor(...args){super(...(args.length?args:[NOW]))}static now(){return NOW}}
 const ctx=vm.createContext({Date:Clock,localStorage:{getItem:k=>{assert.equal(k,KEY);return store.value},setItem:(k,v)=>{assert.equal(k,KEY);if(++writes===opts.failAt)throw Error('quota');store.value=v}},alert:m=>alerts.push(m),confirm:()=>opts.confirm!==false,render:()=>{}});
 vm.runInContext(core,ctx);const run=s=>vm.runInContext(s,ctx);
 return {run,state:()=>JSON.parse(run('JSON.stringify(S)')),stored:()=>store.value,alerts,restore:async value=>{ctx.file={files:[{text:async()=>value}]};await run('restore(file)')}};
}
const seed=(o={})=>JSON.stringify({goal:10,target:990,exam:'',r:{},days:{},session:null,introDone:true,visuals:true,...o});
test('baseline: 24 ordered IDs and key',()=>{const a=app();assert.deepEqual(JSON.parse(a.run('JSON.stringify(W.map(w=>[w.id,w.w]))')),words.map((w,i)=>[i,w]));assert.equal(a.run('K'),KEY)});
test('baseline: defaults and existing settings',()=>{assert.equal(app().state().goal,10);assert.equal(app(seed({goal:7,visuals:false})).state().visuals,false)});
test('baseline: skim known, learn, pause/reload',()=>{const a=app(seed());a.run("start('skim');answer(true);answer(false);pause()");const s=a.state();assert.equal(s.r[0].state,'known');assert.equal(s.r[1].state,'learn');assert.equal(s.r[1].due,NOW);assert.equal(s.session.i,2);assert.deepEqual(app(a.stored()).state(),s)});
test('baseline: skim goal and learn/review transitions',()=>{const a=app(seed({goal:1}));a.run("start('skim');answer(false)");assert.equal(a.state().session.mode,'learn');a.run('answer(true)');assert.equal(a.state().session.mode,'review');assert.equal(a.state().r[0].seen,true);a.run('reveal();answer(true)');assert.equal(a.state().session,null);assert.equal(Object.values(a.state().days)[0],2)});
test('baseline: review schedule 1..60 days and lapse',()=>{let n=0;for(const expected of [1,2,4,8,16,32,60,60]){const a=app(seed({r:{0:{state:'learn',due:NOW,interval:n}}}));a.run("start('review');answer(true);reveal();answer(true)");assert.equal(a.state().r[0].interval,expected);assert.equal(a.state().r[0].due,NOW+expected*86400000);assert.equal(a.state().r[0].correct,1);n=expected}const a=app(seed({r:{0:{state:'learn',due:NOW,interval:60}}}));a.run("start('review');reveal();answer(false)");assert.equal(a.state().r[0].due,NOW+600000);assert.equal(a.state().r[0].interval,0);assert.equal(a.state().r[0].miss,1)});
test('baseline: undo and bookmark',()=>{const a=app(seed());a.run("start('skim');mark(0)");const old=a.state();a.run('answer(true);undo()');assert.deepEqual(a.state(),old)});
test('baseline: valid restore, canceled restore, malformed JSON',async()=>{const raw=seed({goal:4});const a=app(seed());await a.restore(raw);assert.equal(a.stored(),raw);const b=app(seed(),{confirm:false});await b.restore(raw);assert.equal(b.stored(),seed());await a.restore('{');assert.equal(a.stored(),raw);assert.equal(a.alerts.length,1)});
test('baseline: empty review queue does not start',()=>{const a=app(seed());a.run("start('review')");assert.equal(a.state().session,null);assert.equal(a.alerts.length,1)});
// Reproduction tests assert the specific broken state, not a blanket catch/skip.
// A passing reproduction means the defect is present; after repair replace it with a safety assertion.
test('KNOWN DATA-02: corrupted storage is overwritten',()=>{const a=app('{bad');a.run('mark(0)');assert.notEqual(a.stored(),'{bad}');assert.equal(a.state().r[0].star,true)});
test('KNOWN DATA-02: invalid future backup accepted',async()=>{const a=app(seed());const raw=seed({schemaVersion:999,r:{99:{state:'learn'}},session:{mode:'review',ids:[99],i:1,picked:[],goal:10}});await a.restore(raw);assert.equal(a.stored(),raw)});
test('KNOWN QA-01: failed second save leaves out-of-range cursor',()=>{const a=app(seed({session:{mode:'review',ids:[0],i:0,picked:[],goal:1}}),{failAt:2});a.run('reveal();answer(true)');const s=JSON.parse(a.stored());assert.equal(s.session.i,s.session.ids.length);assert.equal(a.state().session,null);assert.equal(a.alerts.length,1)});
test('KNOWN DATA-02: storage failure leaves changed memory',()=>{const raw=seed();const a=app(raw,{failAt:1});a.run('mark(0)');assert.equal(a.state().r[0].star,true);assert.equal(a.stored(),raw);assert.equal(a.alerts.length,1)});
test('KNOWN DATA-02: stale writer drops other tab changes',()=>{const store={value:seed()},a=app(null,{store}),b=app(null,{store});a.run('mark(0)');assert.equal(JSON.parse(store.value).r[0].star,true);b.run('mark(1)');assert.equal(JSON.parse(store.value).r[0],undefined);assert.equal(JSON.parse(store.value).r[1].star,true)});
