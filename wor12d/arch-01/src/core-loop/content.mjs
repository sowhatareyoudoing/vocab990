import {buildCatalog} from "../../../core/domain.mjs";
// Original synthetic fixtures only; no LEX research data or production IDs.
const pairs=[["orbit","궤도"],["discover","발견하다"],["signal","신호"],["planet","행성"],["energy","에너지"],["light","빛"],["map","지도"],["stone","돌"],["river","강"],["forest","숲"],["cloud","구름"],["bridge","다리"]];
export const FIXTURES=Object.freeze(pairs.map(([prompt,answer],i)=>{const id=(i+1).toString(16).padStart(16,"0");return Object.freeze({lexemeId:"lex_"+id,senseId:"sen_"+id,cardId:"crd_"+id,promptKind:"recognition",contentRevision:1,prompt,answer,status:"SYNTHETIC_TEST"});}));
export const catalog=buildCatalog(FIXTURES.map(({prompt,answer,status,...c})=>c));
export function assertPackage(mode,records=FIXTURES){
 if(mode!=="synthetic-test")throw Error("release-packaging-HOLD");
 if(!Array.isArray(records)||records.length!==FIXTURES.length||records.some((c,i)=>JSON.stringify(c)!==JSON.stringify(FIXTURES[i])))throw Error("unapproved-content");
 return true;
}
