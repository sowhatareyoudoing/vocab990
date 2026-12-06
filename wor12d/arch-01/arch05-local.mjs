// Explicit local-development adapter only. No production endpoint, no automatic
// database creation on missing existing file, no arbitrary clock or restore API.
import {openRevisionJournal} from "./src/arch05-revision/sqlite.mjs";
export function arch05Local({path,mode}){
 if(!path||!["create","existing"].includes(mode))throw Error("explicit-journal-path-mode");
 let db;
 return {name:"wor12d-arch05-local",apply:"serve",async configureServer(server){
  if(server.config.server.host!=="127.0.0.1")throw Error("arch05-loopback-only");
  db=openRevisionJournal(path,{mode});
  try{if(mode==="create")await db.init();else if(!await db.load())throw Error("journal-not-initialized");}catch(e){db.close();throw e;}
  server.httpServer?.once("close",()=>{db.close();db=null;});
  server.middlewares.use("/__wor12d_arch05",async(req,res)=>{
   res.setHeader("Content-Type","application/json");res.setHeader("Cache-Control","no-store");
   const respond=(status,value)=>{res.statusCode=status;res.end(JSON.stringify(value));};
   // Browser same-origin POST, explicit marker and loopback peer only.
   const origin=req.headers.origin,host=req.headers.host,peer=req.socket.remoteAddress;
   if(req.method!=="POST"||!/^127\.0\.0\.1:\d+$/.test(host||"")||origin!=="http://"+host||!["127.0.0.1","::ffff:127.0.0.1"].includes(peer)||req.headers["x-wor12d-local"]!=="synthetic-test"||req.headers["content-type"]!=="application/json")return respond(403,{ok:false,error:"local-only"});
   try{
    let raw="";for await(const chunk of req){raw+=chunk;if(raw.length>65536)throw Error("request-size");}const body=JSON.parse(raw),route=req.url;
    let value;
    if(route==="/load")value=await db.load();
    else if(route==="/execute"){if(!["start","end","expose","prepare","cancel","recall","world"].includes(body?.command?.kind))throw Error("local-command-scope");value=await db.execute(body.expected,body.command);}
    else if(route==="/readback")value=await db.readback(body.command);
    else if(route==="/export")value=await db.exportBackup();
    else return respond(404,{ok:false,error:"unknown-route"});
    if(route==="/load"&&!value)throw Error("journal-not-initialized");
    respond(200,{ok:true,value});
   }catch(e){respond(400,{ok:false,error:String(e.message||"journal-error")});}
  });
 }};
}
