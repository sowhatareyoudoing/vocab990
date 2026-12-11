const DAY=86400000;
const KOREA_OFFSET=9*3600000;
const time=new Intl.DateTimeFormat("ko",{hour:"numeric",minute:"2-digit",timeZone:"Asia/Seoul"});
const date=new Intl.DateTimeFormat("ko",{month:"short",day:"numeric",weekday:"short",timeZone:"Asia/Seoul"});
const parts={noun:"명사",verb:"동사",adjective:"형용사",adverb:"부사"};
const searchable=text=>text.normalize("NFKC").trim().toLocaleLowerCase("ko");

export function markedExample({contextEn,target:{start,end}}){
  const example=document.createElement("p");
  example.lang="en";
  const mark=document.createElement("mark");
  mark.textContent=contextEn.slice(start,end);
  example.append(contextEn.slice(0,start),mark,contextEn.slice(end));
  return example;
}

export function attachCandidatePreview(trial){
  const panel=document.querySelector("#candidate-preview");
  const list=document.querySelector("#candidate-preview-list");
  const search=document.querySelector("#candidate-preview-search");
  const status=document.querySelector("#candidate-preview-count");
  const entries=[];
  function filter(){
    const query=searchable(search.value);
    let count=0;
    for(const {item,terms} of entries){
      item.hidden=!terms.some(term=>term.includes(query));
      if(!item.hidden)count++;
    }
    status.textContent=count?"검토 후보 "+count+"개":"검색 결과가 없습니다.";
  }
  search.addEventListener("input",filter);
  panel.addEventListener("toggle",()=>{
    if(!panel.open||panel.hidden||list.children.length)return;
    for(const {cardId} of trial.bindings()){
      const lesson=trial.begin(cardId);
      const {cue}=lesson.view(),{reveal}=lesson.reveal();
      const item=document.createElement("li"), title=document.createElement("strong");
      title.lang="en";
      title.textContent=cue.headword;
      const meaning=document.createElement("p"),translation=document.createElement("p");
      meaning.textContent=(parts[cue.pos]??cue.pos)+" · "+reveal.displayGlossKo;
      translation.textContent=reveal.exampleKo;
      item.append(title,meaning,markedExample(cue),translation);
      entries.push({item,terms:[cue.headword,reveal.displayGlossKo].map(searchable)});
      list.append(item);
    }
    filter();
  });
  return pending=>{
    panel.hidden=Boolean(pending);
    if(pending)panel.open=false;
  };
}

export function whenDue(due,now,timed){
  if(due<=now)return "복습 대기";
  const days=Math.floor((due+KOREA_OFFSET)/DAY)-Math.floor((now+KOREA_OFFSET)/DAY);
  if(!days)return (timed?"오늘 ":"시험일 ")+time.format(due);
  if(!timed)return days+"일 뒤";
  return date.format(due)+" "+time.format(due);
}

export function attachWordJournal(trial,audio){
  const panel=document.querySelector("#word-journal");
  const input=document.querySelector("#word-filter"), list=document.querySelector("#word-list");
  const reviewFilter=document.querySelector("#word-review-filter");
  const dueOption=reviewFilter.querySelector('[value="due"]');
  const count=document.querySelector("#word-count");
  const expandedCards=new Set();
  let rows=[],now=0,timed=false,readOnly=false;
  const content=new Map();
  const element=(tag,value)=>{
    const node=document.createElement(tag);node.textContent=value;return node;
  };
  function getCard(id){
    if(!content.has(id)){
      const question=trial.begin(id);
      const {cue}=question.view();
      const {reveal}=question.reveal();
      content.set(id,{cue,reveal});
    }
    return content.get(id);
  }
  function filter(){
    if(!panel.open||panel.hidden)return;
    for(const entry of list.querySelectorAll("details[data-card]")){
      if(entry.open)expandedCards.add(entry.dataset.card);
      else expandedCards.delete(entry.dataset.card);
    }
    audio.stop();
    const query=searchable(input.value);
    const mode=reviewFilter.value;
    const matching=rows.filter(({cardId,due,lastGrade})=>{
      if(mode==="due"&&(readOnly||due>now))return false;
      if(mode==="again"&&lastGrade!=="again")return false;
      const {cue,reveal}=getCard(cardId);
      return !query||[cue.headword,reveal.displayGlossKo].some(value=>searchable(value).includes(query));
    });
    count.textContent=matching.length?"단어 "+matching.length+"개":
      query?"검색 결과가 없습니다.":mode==="due"?"복습 대기 단어가 없습니다.":"다시 학습으로 평가한 단어가 없습니다.";
    list.replaceChildren(...matching.map(state=>{
      const {cue,reveal}=getCard(state.cardId);
      const li=document.createElement("li"), entry=document.createElement("details");
      entry.dataset.card=state.cardId;
      entry.open=expandedCards.has(state.cardId);
      const heading=document.createElement("summary");
      const word=element("strong",cue.headword),due=element("small",readOnly?"저장된 단어":whenDue(state.due,now,timed));
      word.lang="en";
      heading.append(word,due);
      const first=element("p",(parts[cue.pos]??cue.pos)+" · "+reveal.displayGlossKo);
      const example=markedExample(cue);
      const translation=element("small",reveal.exampleKo);
      const history=element("p","자기평가 · "+(state.lastGrade==="good"?"기억함":"다시 학습")+" · 회상 "+state.reps+"회");
      history.className="word-history";
      entry.append(heading,first,example,translation,audio.controls(cue.headword,cue.contextEn),history);
      entry.addEventListener("toggle",()=>{if(!entry.open)audio.stop();});
      li.append(entry);
      return li;
    }));
  }
  input.addEventListener("input",filter);
  reviewFilter.addEventListener("change",filter);
  document.querySelector("#dashboard-show-due").onclick=()=>{
    if(panel.hidden||readOnly)return;
    input.value="";
    reviewFilter.value="due";
    if(panel.open)filter();
    else panel.open=true;
    reviewFilter.focus();
  };
  panel.addEventListener("toggle",()=>{if(panel.open)filter();else audio.stop();});
  return (snapshot,at,deviceTime,locked)=>{
    rows=Object.values(snapshot.states).sort((a,b)=>a.due-b.due||a.cardId.localeCompare(b.cardId));
    now=at;timed=deviceTime;readOnly=locked;
    dueOption.disabled=Boolean(locked);
    if(locked&&reviewFilter.value==="due")reviewFilter.value="all";
    panel.hidden=Boolean(snapshot.pending)||rows.length===0;
    if(panel.hidden){panel.open=false;expandedCards.clear();list.replaceChildren();return;}
    filter();
  };
}
