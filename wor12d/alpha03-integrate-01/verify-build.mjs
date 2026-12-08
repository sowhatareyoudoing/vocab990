import fs from "node:fs";import assert from "node:assert/strict";
const all=dir=>fs.readdirSync(new URL(dir+"/",import.meta.url),{recursive:true}).filter(x=>x.endsWith(".js")).map(x=>fs.readFileSync(new URL(dir+"/"+x,import.meta.url),"utf8")).join("\n");
const normal=all("dist-production"),lex=all("dist-lex-pilot"),test=all("dist-owner-test");
assert(!normal.includes("synthetic-only")&&!normal.includes("window.trial")&&!normal.includes("alpha04-general-lex-refined-v1"));assert(test.includes("synthetic-only")&&test.includes("window.trial"));assert(lex.includes("alpha04-general-lex-refined-v1")&&!lex.includes("indexedDB")&&!lex.includes("wor12d-alpha03-conditional-time-v1-")&&!lex.includes("synthetic-only"));
assert(!normal.includes("alpha03-general-lex-pilot-v1")&&!test.includes("alpha04-general-lex-refined-v1")&&!test.includes("alpha03-general-lex-pilot-v1")&&!lex.includes("alpha03-general-lex-pilot-v1"));
console.log("ALPHA04_BUILD_ISOLATION_PASS");
