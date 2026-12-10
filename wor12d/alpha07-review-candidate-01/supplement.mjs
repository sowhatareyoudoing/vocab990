import raw from "./supplement-8.json?raw";

export async function openSupplement(){
  if(location.origin!=="http://127.0.0.1:18772")throw Error("supplement-local-only");
  const bytes=new TextEncoder().encode(raw);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),
    byte=>byte.toString(16).padStart(2,"0")).join("");
  if(hash!=="4e0aaaae6c7590e2311dba011ce7b97a32ec92195ba25adc543ef0f8d74e8525")throw Error("supplement-pin");
  const rows=JSON.parse(raw), cards=new Map();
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
    profile:"product03-supplement-8-local-v1",packageSha256:hash,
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
