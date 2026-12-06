// Read-only recovery status. Never substitutes an invented time for the host clock.
// The durable command floor is conservative; a stored future timestamp is retained.
const valid=t=>Number.isSafeInteger(t)&&t>=0&&t<=8640000000000000;
export function clockStatus(snapshot,observedAtMs){
 if(!valid(observedAtMs))return {status:"invalid-clock",observedAtMs:null,resumeAtMs:snapshot?.lastCommandAtMs??null};
 const floor=snapshot?.lastCommandAtMs??null;
 if(floor!==null&&!valid(floor))throw Error("invalid-clock-projection");
 if(floor!==null&&observedAtMs<floor)return {status:"clock-hold",observedAtMs,resumeAtMs:floor};
 return {status:"ready",observedAtMs,resumeAtMs:floor};
}
