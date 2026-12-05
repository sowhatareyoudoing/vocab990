import {openJournal} from "../../src/arch05-journal/sqlite.mjs";
const db=openJournal(process.argv[2],{clock:()=>now});let now=0;
process.once("message",async({rev,command,now:time})=>{now=time;let result;try{const r=await db.execute(rev,command);result={kind:"result",status:r.status};}catch(e){result={kind:"result",error:e.message};}finally{db.close();}process.send(result,()=>process.disconnect());});
process.send({kind:"ready"});
