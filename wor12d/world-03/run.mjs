import {simulate,stageCosts,TASKS,xpAt} from './model.mjs';
console.log(JSON.stringify({costs:stageCosts(),jobs:TASKS.length,xp100:xpAt(100)}));
for(const units of [1,3,5,8,10])for(const premium of [false,true])console.log(JSON.stringify(simulate({units,premium})));
for(const units of [8,10])for(const premium of [false,true])for(const extra of [{missEvery:13},{slots:1},{instant:true}])console.log(JSON.stringify(simulate({units,premium,...extra})));
