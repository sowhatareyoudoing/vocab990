import fs from "node:fs";import path from "node:path";import assert from "node:assert/strict";import inventory from "./inventory.json" with {type:"json"};
const root="public/wor12d-web-preview-02";assert.equal(inventory.length,29);assert.equal(new Set(inventory).size,29);
if(fs.existsSync("public"))throw Error("Refuse existing public directory; use a fresh dummy-only folder.");
for(const p of inventory){assert(/^[A-Za-z0-9_./-]+$/.test(p)&&!p.includes(".."));const f=path.join(root,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,p==="index.html"?"<!doctype html><html lang=\"ko\"><meta charset=\"utf-8\"><title>WOR12D AUTH DUMMY</title><h1>WOR12D-AUTH-DUMMY-ONLY-01</h1><p>index.html · 실제 앱 아님</p></html>\n":"WOR12D-AUTH-DUMMY-ONLY-01 "+p+"\n");}
console.log("DUMMY_ONLY_29");
