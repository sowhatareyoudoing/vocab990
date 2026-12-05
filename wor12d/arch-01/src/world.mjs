// Synthetic rendering fixture only: WORLD-01 owns actual construction rules.
export const SIZE = 12;
export const initial = () => ({revision:0,buildings:[{id:"hub",x:5,z:5},{id:"lab",x:7,z:5},{id:"solar",x:5,z:7}]});
export function cell(x,z) {
  if (!Number.isFinite(x)||!Number.isFinite(z)) return null;
  const a=Math.floor(x),b=Math.floor(z);
  return a>=0&&a<SIZE&&b>=0&&b<SIZE?{x:a,z:b}:null;
}
export function validate(s) {
  if (!s || !Number.isSafeInteger(s.revision)||s.revision<0||!Array.isArray(s.buildings)) throw Error("invalid-snapshot");
  const ids=new Set(),cells=new Set();
  for (const b of s.buildings) {
    if (!b || !["hub","lab","solar"].includes(b.id)||ids.has(b.id)||!Number.isInteger(b.x)||!Number.isInteger(b.z)||!cell(b.x,b.z)||cells.has(b.x+":"+b.z)) throw Error("invalid-building");
    ids.add(b.id);cells.add(b.x+":"+b.z);
  }
  if(ids.size!==3) throw Error("missing-building");
  return s;
}
export function move(s,id,x,z) {
  validate(s);
  if (!s.buildings.some(b=>b.id===id)||!Number.isInteger(x)||!Number.isInteger(z)||!cell(x,z)||s.buildings.some(b=>b.id!==id&&b.x===x&&b.z===z)) throw Error("invalid-move");
  if(!Number.isSafeInteger(s.revision+1)) throw Error("revision-overflow");
  return validate({revision:s.revision+1,buildings:s.buildings.map(b=>b.id===id?{...b,x,z}:{...b})});
}
