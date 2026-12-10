import first from "./supplement-8.json?raw";
import daily from "./daily-16.json?raw";

const catalogs={
  supplement:{raw:first,size:8,profile:"product03-supplement-8-local-v1",pin:"4e0aaaae6c7590e2311dba011ce7b97a32ec92195ba25adc543ef0f8d74e8525"},
  daily:{raw:daily,size:16,profile:"beta-daily-16-local-v1",pin:"1ad37015bb7a7ac62fdf598cdebe2ef3ea88f3b82a766c9ddbf037d2f9484969"}
};
export async function openSupplement(name){
  if(location.origin!=="http://127.0.0.1:18772")throw Error("supplement-local-only");
  if(!Object.hasOwn(catalogs,name))throw Error("supplement-catalog");
  const {raw,pin,profile,size}=catalogs[name];
  const bytes=new TextEncoder().encode(raw);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),
    byte=>byte.toString(16).padStart(2,"0")).join("");
  if(hash!==pin)throw Error("supplement-pin");
  const rows=JSON.parse(raw), cards=new Map();
  if(rows.length!==size)throw Error("supplement-count");
  for(const row of rows){
    const start=row.exampleEn.indexOf(row.target);
    if(start<0||start!==row.exampleEn.lastIndexOf(row.target))throw Error("supplement-target");
    const binding={
      lexemeId:row.lexemeId,senseId:row.senseId,cardId:"crd_"+row.senseId.slice(4),
      promptKind:"recognition",contentRevision:1
    };
    cards.set(binding.cardId,{row,binding,target:{start,end:start+row.target.length}});
  }
  return {
    profile,packageSha256:hash,
    bindings:()=>Array.from(cards.values(),x=>({...x.binding})),
    begin(cardId){
      const entry=cards.get(cardId);
      if(!entry)throw Error("supplement-card");
      const {row,binding,target}=entry;
      let phase="RECALL";
      return {
        view(){
          return {cue:{headword:row.headword,pos:row.pos,contextEn:row.exampleEn,target},
            instructionKo:"문장에서 강조한 단어의 뜻을 떠올리세요."};
        },
        reveal(){
          if(phase!=="RECALL")throw Error("supplement-reveal");
          phase="REVEALED";
          return {reveal:{displayGlossKo:row.meaningKo,exampleKo:row.exampleKo,senseScopeKo:row.senseScopeKo}};
        },
        selfReport(grade){
          if(phase!=="REVEALED"||!["again","good"].includes(grade))throw Error("supplement-grade");
          phase="GRADED";
          return {...binding,grade};
        }
      };
    }
  };
}
