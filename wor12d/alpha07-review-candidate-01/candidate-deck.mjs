import first from "../lexicon/general-candidates-01.json?raw";
import second from "../lexicon/general-candidates-02.json?raw";
import travel from "../lexicon/general-candidates-03.json?raw";
import cooking from "../lexicon/general-candidates-04.json?raw";
import pins from "../lexicon/candidate-pins.json";
import {candidateIdentity} from "../lexicon/candidate-identity.mjs";

const everyday=[
  {raw:first,...pins["general-candidates-01.json"]},
  {raw:second,...pins["general-candidates-02.json"]}
];
const topics=[
  {raw:travel,...pins["general-candidates-03.json"]},
  {raw:cooking,...pins["general-candidates-04.json"]}
];
// Each pinned batch reserves its own ID range. A reordered or edited batch needs explicit admission.
export async function candidateRows(name,sha){
  const batches=name==="topic-candidates"?topics:everyday;
  const rows=[];
  for(const {raw,namespace,pin} of batches){
    if(await sha(raw)!==pin)throw Error("candidate-batch-pin");
    const {entries}=JSON.parse(raw);
    if(entries.length!==12)throw Error("candidate-batch-count");
    for(const [index,[headword,pos,meaningKo,exampleEn,exampleKo,target]] of entries.entries()){
      rows.push({headword,pos,meaningKo,exampleEn,exampleKo,target,...candidateIdentity(namespace,index)});
    }
  }
  return {rows,hash:await sha(batches.map(batch=>batch.pin).join(":"))};
}
