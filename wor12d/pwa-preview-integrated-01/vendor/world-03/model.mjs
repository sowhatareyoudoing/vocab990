// Inactive planning model. No production import or reward implementation.
export const DAY=1440;
const anchors=[[1,0],[3,30],[6,80],[7,110],[15,320],[16,350],[31,900],[51,1700],[76,2800],[100,4000]];
export function xpAt(l){if(!Number.isInteger(l)||l<1||l>100)throw Error('level');for(let i=1;i<anchors.length;i++){const [b,y]=anchors[i],[a,x]=anchors[i-1];if(l<=b)return Math.ceil(x+(y-x)*(l-a)/(b-a));}}
export const TYPES={command:[2,2,10],power:[2,2,10],data:[1,2,10],bio:[2,2,10],research:[2,1,10],hangar:[3,2,10],fabrication:[3,3,8],spaceport:[4,4,6],network:[null,null,5],shipyard:[null,null,5],ring:[null,null,5],dyson:[null,null,5],nexus:[null,null,5]};
export const SHIPS={probe:3,shuttle:3,explorer:5,constructor:5,flagship:5};
export const START=[['command',3,1],['power',0,1],['data',6,1],['bio',0,4],['research',3,4],['hangar',5,4]];
export const LAUNCH={width:12,depth:12,stage:2,levelCap:3,fabricationCap:1,standardStates:19,placements:[...START,['fabrication',1,8]]};
export const TASKS=[];
function task(id,stage,level,cost,minutes,depends=[],kind='build'){TASKS.push({id,stage,level,cost,minutes,depends,kind});}
function series(p,s,l,costs,first=[],last=[]){costs.forEach((c,i)=>task(p+(i+1),s,i===4&&s===6?100:l,c,[360,720,1440,2880,4320][i],i===0?first:[p+i,...(i===4?last:[])]));}
task('command2',2,3,20,5);task('power2',2,3,20,5);task('expand12',2,6,88,10);task('fab1',2,6,45,2,['expand12','command2','power2']);
task('command3',3,7,40,10);task('fab2',3,16,45,5);task('expand16',3,16,112,20);task('port1',3,16,80,2,['expand16','fab2','command3']);
task('probe1',4,31,20,5);task('shuttle1',4,31,30,10);task('moon1',4,31,0,30,['probe1'],'travel');task('regionA',4,31,60,360,['shuttle1']);task('regionB',4,31,60,360,['shuttle1']);series('network',4,31,[30,45,60,75,90],['regionA','regionB','moon1']);
series('shipyard',5,51,[40,60,80,100,120]);task('explorer1',5,51,50,60,['shipyard1']);task('constructor1',5,51,60,60,['shipyard1']);series('ring',5,51,[50,70,90,110,130],['constructor1']);
for(const id of ['moon2','moon3','planet2','planet3'])task(id,5,51,0,id.startsWith('moon')?30:120,['explorer1'],'travel');
for(const [id,t] of [['planet4',240],['planet5',480],['belt',240]])task(id,6,76,0,t,['explorer1'],'travel');
for(const id of ['planet2','planet3','planet4','planet5','belt'])task('develop-'+id,6,76,80,720,[id,'constructor1']);
series('dyson',6,76,[60,90,120,150,180],['constructor1']);
series('nexus',6,76,[50,80,110,140,170],['constructor1'],['flagship1',...['planet2','planet3','planet4','planet5','belt'].map(x=>'develop-'+x)]);
task('flagship1',6,76,80,120,['nexus1']);
export function validateGraph(){const map=new Map(TASKS.map(t=>[t.id,t]));if(map.size!==TASKS.length)throw Error('duplicate');const visited=new Set(),active=new Set();function visit(t){if(!t||active.has(t.id))throw Error('cycle/missing');if(visited.has(t.id))return;active.add(t.id);if(!Number.isSafeInteger(t.cost)||t.cost<0||!Number.isSafeInteger(t.minutes)||t.minutes<1||t.stage<2||t.stage>6)throw Error('task');xpAt(t.level);for(const d of t.depends){const p=map.get(d);if(!p||p.stage>t.stage||p.level>t.level)throw Error('dependency');visit(p);}active.delete(t.id);visited.add(t.id);}TASKS.forEach(visit);return true;}
export function duration(t,premium,instant=false){return instant?0:t.minutes*(premium&&t.kind!=='travel'?0.5:1);}
export function stageOf(done){let s=1;while(s<6&&TASKS.filter(t=>t.stage===s+1).every(t=>done.has(t.id)))s++;return s;}
export function canPlace(placements,width,depth){const cells=new Set();for(const [type,x,z,turn=0] of placements){let [w,d]=TYPES[type]??[];if(!w||!d||!Number.isInteger(x)||!Number.isInteger(z)||!Number.isInteger(turn)||turn<0||turn>3)return false;if(turn%2)[w,d]=[d,w];if(x<0||z<0||x+w>width||z+d>depth)return false;for(let a=x;a<x+w;a++)for(let b=z;b<z+d;b++){const k=a+','+b;if(cells.has(k))return false;cells.add(k);}}return true;}
export function simulate({units=8,premium=false,slots=3,missEvery=0,instant=false,weeks=104}={}){
 validateGraph();if(!Number.isSafeInteger(units)||units<0||units>100||![1,3].includes(slots)||!Number.isInteger(weeks)||weeks<1||weeks>520||!Number.isInteger(missEvery)||missEvery<0)throw Error('input');
 let balance=0,xp=0,spent=0,visits=0,queue=[],done=new Set(),started=new Set(),milestones={1:0},xpStalls=0,fundStalls=0,queueStalls=0;
 const settle=now=>{const due=queue.filter(j=>j.end<=now);queue=queue.filter(j=>j.end>now);for(const j of due)done.add(j.id);const s=stageOf(done);for(let i=2;i<=s;i++)if(milestones[i]===undefined)milestones[i]=now/DAY;};
 const available=()=>TASKS.filter(t=>!started.has(t.id)&&t.stage===stageOf(done)+1&&t.depends.every(d=>done.has(d)));
 for(let day=0;day<weeks*7;day++){const week=Math.floor(day/7)+1;if(day%7>=5||(missEvery&&week%missEvery===0))continue;const now=day*DAY;settle(now);visits++;balance+=units;xp+=units;
  while(queue.length<slots){const t=available().find(t=>xp>=xpAt(t.level)&&balance>=t.cost);if(!t)break;started.add(t.id);balance-=t.cost;spent+=t.cost;queue.push({id:t.id,end:now+duration(t,premium,instant)});settle(now);}
  const a=available();if(a.some(t=>xp<xpAt(t.level)))xpStalls++;if(a.some(t=>xp>=xpAt(t.level)&&balance<t.cost))fundStalls++;if(queue.length===slots&&a.some(t=>xp>=xpAt(t.level)&&balance>=t.cost))queueStalls++;
 }
 settle(weeks*7*DAY);if(balance!==xp-spent||balance<0)throw Error('conservation');
 return {units,premium,slots,missEvery,instant,weeks,visits,xp,balance,spent,completed:done.size,pending:queue.length,stage:stageOf(done),milestones,xpStalls,fundStalls,queueStalls};
}
export const stageCosts=()=>[2,3,4,5,6].map(stage=>({stage,cost:TASKS.filter(t=>t.stage===stage).reduce((s,t)=>s+t.cost,0),jobs:TASKS.filter(t=>t.stage===stage).length}));
