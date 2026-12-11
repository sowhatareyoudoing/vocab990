import first from "./supplement-8.json?raw";
import daily from "./daily-16.json?raw";
import remaining from "./beta-24.json?raw";

const catalogs={
  supplement:{raw:first,size:8,profile:"product03-supplement-8-local-v1",pin:"4e0aaaae6c7590e2311dba011ce7b97a32ec92195ba25adc543ef0f8d74e8525"},
  daily:{raw:daily,size:16,profile:"beta-daily-16-local-v1",pin:"1ad37015bb7a7ac62fdf598cdebe2ef3ea88f3b82a766c9ddbf037d2f9484969"},
  remaining:{raw:remaining,size:24,profile:"beta-additions-24-local-v1",pin:"0f1bda94d6d42de3535f0bd919eae636c54de591c5a6d5d736713df7937d1580"}
};
async function sha(raw){
  const bytes=new TextEncoder().encode(raw);
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),
    byte=>byte.toString(16).padStart(2,"0")).join("");
}
async function openSupplement(name){
  if(location.origin!=="http://127.0.0.1:18772")throw Error("supplement-local-only");
  if(!Object.hasOwn(catalogs,name))throw Error("supplement-catalog");
  const {raw,pin,profile,size}=catalogs[name];
  const hash=await sha(raw);
  if(hash!==pin)throw Error("supplement-pin");
  return makeTrial(profile,hash,JSON.parse(raw),size);
}

function makeTrial(profile,hash,rows,size){
  const cards=new Map();
  if(rows.length!==size)throw Error("supplement-count");
  for(const row of rows){
    const start=row.exampleEn.indexOf(row.target);
    if(start<0||start!==row.exampleEn.lastIndexOf(row.target))throw Error("supplement-target");
    const binding={
      lexemeId:row.lexemeId,senseId:row.senseId,cardId:row.cardId??"crd_"+row.senseId.slice(4),
      promptKind:"recognition",contentRevision:1
    };
    if(cards.has(binding.cardId))throw Error("supplement-card-collision");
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

async function openBeta(base){
  const parts=[base,...await Promise.all(["supplement","daily","remaining"].map(openSupplement))];
  const cards=new Map(),heads=new Set(),senses=new Set();
  for(const part of parts){
    for(const binding of part.bindings()){
      const head=part.begin(binding.cardId).view().cue.headword.toLowerCase();
      if(cards.has(binding.cardId)||heads.has(head)||senses.has(binding.senseId))throw Error("beta-catalog-collision");
      cards.set(binding.cardId,{part,binding});
      heads.add(head);senses.add(binding.senseId);
    }
  }
  if(cards.size!==72)throw Error("beta-catalog-count");
  return {
    profile:"beta-general-72-local-v1",
    packageSha256:await sha(parts.map(part=>part.packageSha256).join(":")),
    bindings:()=>Array.from(cards.values(),({binding})=>({...binding})),
    begin(id){
      const entry=cards.get(id);
      if(!entry)throw Error("beta-card");
      return entry.part.begin(id);
    }
  };
}
export async function openLocalCatalog(name,base){
  if((name==="candidates"||name==="topic-candidates")&&import.meta.env.MODE==="device-review"&&!import.meta.env.VITE_DEVICE_REVIEW_ORIGIN){
    if(location.origin!=="http://127.0.0.1:18772")throw Error("supplement-local-only");
    const {candidateRows}=await import("./candidate-deck.mjs");
    const {rows,hash}=await candidateRows(name,sha);
    const profile=name==="topic-candidates"?"topic-candidates-24-local-v1":"general-candidates-24-local-v1";
    return makeTrial(profile,hash,rows,24);
  }
  return name==="beta"?openBeta(base):openSupplement(name);
}
