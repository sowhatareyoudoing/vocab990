import {createScope} from '../cinema-01/lifecycle-scope.mjs';
const $=id=>document.getElementById(id),scope=createScope(),play=$('play'),skip=$('skip'),status=$('status'),motion=matchMedia('(prefers-reduced-motion: reduce)');
let phase='preparing',outcome=null,prepCancel=()=>{},seen=0;
function finish(reason,completed=false){if(phase==='done')return;phase='done';outcome={reason,completed,kind:'procedural'};scope.close();play.disabled=true;$('title').style.opacity='1';$('veil').style.opacity='1';status.textContent='개발용 · '+reason;}
const boot={scope,signal:scope.signal,get cancelled(){return scope.closed},get phase(){return phase},ready(){if(phase!=='preparing')return false;if(motion.matches||document.hidden){finish(motion.matches?'reduced':'background');return false;}prepCancel();phase='idle';play.disabled=false;status.textContent='개발용 · 재생 가능';return true;},begin(){if(phase!=='idle'||motion.matches||document.hidden)return false;phase='playing';play.disabled=true;scope.timeout(()=>finish('deadline'),14000);return true;},finish,mark(n){seen=n;}};
// Plain diagnostic snapshot, no retained scene/GPU references after terminal close.
window.cinemaLifecycle={snapshot:()=>({phase,outcome,seen,...scope.snapshot()})};
scope.listen(skip,'click',()=>finish('skip'));
scope.listen(document,'keydown',e=>{if(e.key==='Escape')finish('skip');});
scope.listen(document,'visibilitychange',()=>{if(document.hidden)finish('background');});
scope.listen(window,'pagehide',()=>finish('background'));
scope.listen(motion,'change',e=>{if(e.matches)finish('reduced');});
scope.listen(window,'error',()=>finish('error'));
if(motion.matches||document.hidden)finish(motion.matches?'reduced':'background');
else{prepCancel=scope.timeout(()=>finish('prepare-timeout'),5000);import('./preview.mjs').then(m=>{if(!scope.closed)return m.startPreview(boot);}).catch(()=>finish('error'));}
