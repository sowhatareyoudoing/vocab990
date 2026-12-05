import assert from 'node:assert/strict';
import {run} from './simulation.mjs';
for(const cards of [20,900])for(const days of [30,90])for(const slots of [1,10,30])for(const mode of ['again','good','mixed']){
 const a=run({cards,days,slots,mode});
 assert.equal(a.attempts+a.emptySlots,a.opportunities);assert.equal(a.flat5,a.activeDays*5);assert.ok(a.cap3<=a.activeDays*3);
 console.log('WORLD02_MATCHED '+JSON.stringify(a));
}
