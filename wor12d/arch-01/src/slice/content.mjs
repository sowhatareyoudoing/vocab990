import {buildCatalog} from "../../../core/domain.mjs";
// Test-only authored fixtures. No LEX HOLD records or release identifiers.
export const FIXTURES=Object.freeze([
 {lexemeId:"lex_0000000000000001",senseId:"sen_0000000000000001",cardId:"crd_0000000000000001",promptKind:"recognition",contentRevision:1,prompt:"orbit",answer:"궤도",status:"SYNTHETIC_TEST"},
 {lexemeId:"lex_0000000000000002",senseId:"sen_0000000000000002",cardId:"crd_0000000000000002",promptKind:"production",contentRevision:1,prompt:"발견하다",answer:"discover",status:"SYNTHETIC_TEST"}
].map(Object.freeze));
export const catalog=buildCatalog(FIXTURES.map(({prompt,answer,status,...c})=>c));
export function assertPackage(mode,records=FIXTURES){
 if(mode!=="synthetic-test")throw Error("release-packaging-HOLD");
 if(!Array.isArray(records)||records.length!==FIXTURES.length||records.some((c,i)=>JSON.stringify(c)!==JSON.stringify(FIXTURES[i])))throw Error("unapproved-content");
 return true;
}
