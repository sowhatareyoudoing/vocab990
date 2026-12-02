'use strict';
const {FSRS7Algorithm,FSRS7_DEFAULT_WEIGHTS,FSRS7_MODEL_BOUNDS}=require('../tests/reference/fsrs7-source.cjs');
const {assert}=require('./model-v2.cjs');
const core=new FSRS7Algorithm([...FSRS7_DEFAULT_WEIGHTS],FSRS7_MODEL_BOUNDS);
function valid(s){const b=FSRS7_MODEL_BOUNDS;assert(s&&Number.isFinite(s.stability)&&s.stability>=b.sMin&&s.stability<=b.sMax&&Number.isFinite(s.stabilityFast)&&s.stabilityFast>=b.stabilityFastMin&&s.stabilityFast<=b.stabilityFastMax&&Number.isFinite(s.difficulty)&&s.difficulty>=1&&s.difficulty<=10,'invalid state')}
function elapsed(t){assert(Number.isFinite(t)&&t>=0,'invalid elapsed')}
function step(s,g,t){elapsed(t);assert(Number.isInteger(g)&&g>=1&&g<=4,'grade');if(s!==null)valid(s);const v=core.next_state(s,t,g);valid(v);return v}
function recall(s,t){valid(s);elapsed(t);return core.curve(t,s).retrievability}
function interval(s,r){valid(s);assert(Number.isFinite(r)&&r>0&&r<1,'retention');return core.next_interval(s,r)}
module.exports={step,recall,interval,bounds:FSRS7_MODEL_BOUNDS,weights:FSRS7_DEFAULT_WEIGHTS};
