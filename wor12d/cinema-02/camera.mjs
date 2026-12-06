import {sample as baseline} from '../cinema-01/timeline.mjs';
// Original cut boundaries, 12s duration, easing and fade retained. Only camera paths changed.
const paths={
space:{eye:[[28,14,90],[18,10,69]],target:[[0,0,0],[0,1,0]]},
fleet:{eye:[[31,25,79],[19,18,58]],target:[[0,3,0],[0,3,0]]},
frontier:{eye:[[20,12,58],[9,7,44]],target:[[0,0,0],[0,0,0]]},
landing:{eye:[[49,42,85],[40,32,77]],target:[[16,3,14],[16,3,14]]},
logo:{eye:[[40,32,77],[40,32,77]],target:[[16,3,14],[16,3,14]]}};
export function sample(t){const p=baseline(t),a=paths[p.id],e=p.u*p.u*(3-2*p.u),mix=(v,w)=>v.map((x,i)=>x+(w[i]-x)*e);return {...p,eye:mix(...a.eye),target:mix(...a.target)};}
