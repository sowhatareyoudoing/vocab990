import first from "../lexicon/general-candidates-01.json?raw";
import second from "../lexicon/general-candidates-02.json?raw";

const batches=[
  {raw:first,namespace:"a401",pin:"db1e67ca7b78a0485744ab8ca51afbea80d14705402dd3496d87be822cea9e53"},
  {raw:second,namespace:"a402",pin:"23cdab08da5e715d5a509c6e9f054f546efba9969f18d490ef21e1fe4ecd2aa0"}
];
// Each pinned batch reserves its own ID range. A reordered or edited batch needs explicit admission.
export async function candidateRows(sha){
  const rows=[];
  for(const {raw,namespace,pin} of batches){
    if(await sha(raw)!==pin)throw Error("candidate-batch-pin");
    const {entries}=JSON.parse(raw);
    if(entries.length!==12)throw Error("candidate-batch-count");
    for(const [index,[headword,pos,meaningKo,exampleEn,exampleKo,target]] of entries.entries()){
      const id=namespace+(index+1).toString(16).padStart(12,"0");
      rows.push({headword,pos,meaningKo,exampleEn,exampleKo,target,lexemeId:"lex_"+id,senseId:"sen_"+id});
    }
  }
  return {rows,hash:await sha(batches.map(batch=>batch.pin).join(":"))};
}
