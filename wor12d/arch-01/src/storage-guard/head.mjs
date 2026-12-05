// Independent monotonic marker, not a cryptographic or external rollback anchor.
export const NEW=Object.freeze({version:1,status:"new"});
export const head=s=>({version:1,status:"initialized",revision:s.revision,worldRevision:s.world.revision,credits:s.world.credits,lastCommand:s.commands.at(-1)?.command??null});
export function inspect(marker,present,value,validate){
 if(!marker||marker.version!==1)throw Error("missing-or-invalid-marker");
 if(marker.status==="new"){
  if(Object.keys(marker).length!==2||present)throw Error("unexpected-snapshot");
  return null;
 }
 if(marker.status!=="initialized"||!present)throw Error("missing-or-invalid-snapshot");
 const s=validate(value);
 if(JSON.stringify(marker)!==JSON.stringify(head(s)))throw Error("snapshot-head-mismatch");
 return s;
}
