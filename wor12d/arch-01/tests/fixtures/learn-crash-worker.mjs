// Test-only child process. Stop at a deterministic boundary without cleanup.
import {writeSync} from "node:fs";
import {openLearnSqlite} from "../../src/learn/sqlite-node.mjs";
const [path,mode]=process.argv.slice(2);
const clock=()=>1000000;
function stopAtBoundary(label){
 writeSync(1,label+"\n");
 Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0);
}
if(!["before-commit","after-commit"].includes(mode))throw Error("bad-mode");
const db=openLearnSqlite(path,{clock,afterPut:mode==="before-commit"?()=>stopAtBoundary("AFTER_PUT"):undefined});
const command=JSON.parse(process.env.WOR12D_CRASH_COMMAND);
await db.execute(3,command);
if(mode==="after-commit")stopAtBoundary("AFTER_COMMIT");
throw Error("boundary-not-reached");
