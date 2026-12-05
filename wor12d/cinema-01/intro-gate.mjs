// Host owns routing and durable metadata. This module never reads/writes storage or blocks app startup.
// prepare(signal) -> Promise<resource {release()}>; present(resource, callbacks) -> synchronous teardown function.
// present must not perform late async mounting without checking callbacks.signal; adapter owns actual DOM/video.
export function createIntroGate({prepare,present,onOutcome=()=>{},now=()=>performance.now(),schedule=setTimeout,unschedule=clearTimeout}){
 let phase='preparing',resource=null,teardown=null,timer=null,started=null,first=false,decided=false,outcome=null;
 const ctl=new AbortController(),released=new WeakSet();
 const safe=fn=>{try{fn()}catch{}};
 function release(x){if(x&&typeof x==='object'&&!released.has(x)){released.add(x);safe(()=>x.release?.());}}
 function finish(reason,completed=false){if(outcome)return outcome;phase='done';outcome=Object.freeze({reason,completed,kind:'media',elapsedMs:started===null?null:Math.max(0,now()-started)});ctl.abort();if(timer!==null){unschedule(timer);timer=null;}if(teardown){const f=teardown;teardown=null;safe(f);}release(resource);resource=null;safe(()=>onOutcome(outcome));return outcome;}
 function startPreparation(){if(phase!=='preparing'||ctl.signal.aborted)return;Promise.resolve().then(()=>{if(!ctl.signal.aborted)return prepare(ctl.signal);}).then(x=>{if(phase==='done'){release(x);return;}if(!x||typeof x.release!=='function'){finish('prepare-failed');return;}resource=x;phase='ready';},()=>finish('prepare-failed'));}
 startPreparation();
 function hostReady({eligible=false,safe:hostSafe=false,reduced=false,hidden=false}={}){
  if(decided||outcome)return outcome?.reason||phase;decided=true;
  if(!hostSafe||!eligible||reduced||hidden||phase!=='ready'){finish(!hostSafe?'host-stop':!eligible?'ineligible':reduced?'reduced':hidden?'background':'not-ready');return outcome.reason;}
  phase='playing';started=now();timer=schedule(()=>finish('deadline'),14000);
  const callbacks={signal:ctl.signal,firstFrame(){if(phase==='playing')first=true;},ended({mediaTime,duration}={}){if(phase!=='playing')return;const elapsed=now()-started;const ok=first&&Number.isFinite(mediaTime)&&Number.isFinite(duration)&&Math.abs(duration-12)<=0.15&&mediaTime>=duration-0.15&&mediaTime<=duration+0.15&&elapsed>=0&&elapsed<14000;finish(ok?'ended':'invalid-ended',ok);},failed(){finish('media-error');},skip(){finish('skip');}};
  try{const f=present(resource,callbacks);if(typeof f!=='function'){finish('adapter-error');return outcome.reason;}if(outcome)safe(f);else teardown=f;}catch{finish('adapter-error');}
  return outcome?.reason||'playing';
 }
 return {hostReady,stop(reason='host-stop'){return finish(['skip','host-stop','background','reduced','media-error'].includes(reason)?reason:'host-stop');},snapshot:()=>({phase,decided,outcome})};
}
