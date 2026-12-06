// Read-only display projection of server-verified synthetic catalog. The
// authoritative transaction, signatures, time and storage remain server-side.
export function journalCards(s){if(s.schema!==6||!Array.isArray(s.cards))throw Error("journal-view-schema");return s.cards.map(bytes=>{const o=JSON.parse(bytes);if(o.version!=="learn03-card-content-v1"||o.mode!=="synthetic-test")throw Error("journal-view-content");return {...o.card,prompt:o.content.cue,answer:o.content.answer,displayNote:o.content.displayNote};});}
export async function openJournalClient(){
 async function call(action,body={}){
  const res=await fetch("/__wor12d_arch05/"+action,{method:"POST",headers:{"Content-Type":"application/json","X-WOR12D-Local":"synthetic-test"},body:JSON.stringify(body),cache:"no-store"});
  const result=await res.json();if(!res.ok||!result.ok)throw Error(result.error||"journal-request");return result.value;
 }
 return {close(){},init:()=>call("load"),load:()=>call("load"),execute:(expected,command)=>call("execute",{expected,command}),readback:command=>call("readback",{command}),exportBackup:()=>call("export")};
}
