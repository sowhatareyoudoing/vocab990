import {writeSync} from "node:fs";import {openRevisionJournal} from "../../src/arch05-revision/sqlite.mjs";
const [path,mode]=process.argv.slice(2);const stop=label=>{writeSync(1,label+"\n");Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0);};
const db=openRevisionJournal(path,{clock:()=>Number(process.env.NOW),checkpointEvery:1,afterWrite:mode==="before-commit"?()=>stop("AFTER_WRITE"):undefined});
await db.execute(Number(process.env.REV),JSON.parse(process.env.COMMAND));
if(mode==="after-commit")stop("AFTER_COMMIT");throw Error("boundary-not-reached");
