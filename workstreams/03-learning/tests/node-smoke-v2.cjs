'use strict';
const a=require('node:assert/strict');
const m=require('../simulator/model-v2.cjs');
const t=Date.UTC(2026,0,1);
a.deepEqual(m.step(null,3,0),{D:2.11810397,S:2.3065});
a.equal(m.step({D:1,S:.01},1,2).S,.00951728);
a.equal(m.schedule(null,1,t).due,t+600000);
a.equal(m.R(10,10),.9);
a.throws(()=>m.schedule({D:5,S:2,last:t},3,t-1));
a.throws(()=>m.step(null,0,0));
let count=0;
for(let id=0;id<4000;id++){let p=null;for(let j=0;j<30;j++){p=m.schedule(p,1+(id+j)%4,t+j*m.DAY);a.ok(p.due>p.last&&p.D>=1&&p.D<=10&&p.S>=.001&&p.S<=36500);count++}}
console.log(JSON.stringify({node:process.version,smokeAssertions:6,stressTransitions:count,status:'PASS'}));
