// Only resources owned by this preview; never register shared app resources.
export function createScope(){
 const controller=new AbortController(),before=new Set(),after=new Set(),resources=new Map(),disposed=new WeakSet(),timers=new Set(),frames=new Set(),images=new WeakSet();
 const stats={closed:false,disposed:{},listeners:0,errors:[],rendererReleased:false,contextLost:null,late:0};
 function attempt(fn){try{fn()}catch(e){stats.errors.push(String(e?.message||e));}}
 function release(x,kind){if(disposed.has(x))return;disposed.add(x);attempt(()=>x.dispose());stats.disposed[kind]=(stats.disposed[kind]||0)+1;
 if(kind==='texture'){const im=x.source?.data;if(im&&typeof im.close==='function'&&!images.has(im)){images.add(im);attempt(()=>im.close());}}}
 function own(x,kind){if(!x||typeof x.dispose!=='function')return x;if(disposed.has(x)||resources.has(x))return x;if(stats.closed){stats.late++;release(x,kind);}else resources.set(x,kind);return x;}
 function material(m){if(!m)return;for(const v of Object.values(m))if(v?.isTexture)own(v,'texture');for(const v of Object.values(m.uniforms||{})){const a=Array.isArray(v?.value)?v.value:[v?.value];for(const t of a)if(t?.isTexture)own(t,'texture');}own(m,'material');}
 function graph(root){root?.traverse(n=>{own(n.geometry,'geometry');for(const m of Array.isArray(n.material)?n.material:[n.material])material(m);if(n.isInstancedMesh)own(n,'instance');if(n.skeleton)own(n.skeleton,'skeleton');});return root;}
 function defer(fn,last=false){if(stats.closed){attempt(fn);return;} (last?after:before).add(fn);}
 function listen(target,event,fn,options){if(stats.closed)return;target.addEventListener(event,fn,options);stats.listeners++;defer(()=>{target.removeEventListener(event,fn,options);stats.listeners--;});}
 function timeout(fn,ms){if(stats.closed)return ()=>{};const id=setTimeout(()=>{timers.delete(id);if(!stats.closed)fn();},ms);timers.add(id);return ()=>{clearTimeout(id);timers.delete(id);};}
 function frame(fn){if(stats.closed)return;const id=requestAnimationFrame(t=>{frames.delete(id);if(!stats.closed)fn(t);});frames.add(id);}
 function renderer(r){defer(()=>{let gl;attempt(()=>{gl=r.getContext();});attempt(()=>r.dispose());attempt(()=>r.forceContextLoss());attempt(()=>r.domElement.remove());stats.rendererReleased=true;attempt(()=>{stats.contextLost=gl?gl.isContextLost():null;});},true);return r;}
 function close(){if(stats.closed)return;stats.closed=true;controller.abort();for(const id of timers)clearTimeout(id);timers.clear();for(const id of frames)cancelAnimationFrame(id);frames.clear();for(const fn of before)attempt(fn);before.clear();for(const [x,k] of resources)release(x,k);resources.clear();for(const fn of after)attempt(fn);after.clear();}
 function snapshot(){return {...stats,disposed:{...stats.disposed},errors:[...stats.errors],live:resources.size,timers:timers.size,frames:frames.size,cleanups:before.size+after.size,aborted:controller.signal.aborted};}
 return {get closed(){return stats.closed},signal:controller.signal,own,graph,defer,listen,timeout,frame,renderer,close,snapshot};
}
