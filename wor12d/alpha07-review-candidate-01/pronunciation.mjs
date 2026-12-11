export function createPronunciation(){
  const api=globalThis.speechSynthesis;
  const Utterance=globalThis.SpeechSynthesisUtterance;
  let active;
  function stop(){
    const current=active;
    active=null;
    if(!current)return;
    current.reset();
    api.cancel();
  }
  const voice=()=>{
    const voices=api?.getVoices().filter(v=>v.localService===true&&/^en(?:[-_]|$)/i.test(v.lang))??[];
    return voices.find(v=>v.lang.toLowerCase()==="en-us")??voices[0];
  };
  function refresh(){
    const available=Boolean(Utterance&&voice());
    for(const panel of document.querySelectorAll(".pronunciation"))panel.hidden=!available;
  }
  api?.addEventListener("voiceschanged",refresh);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
  window.addEventListener("pagehide",stop);
  function controls(headword,sentence){
    const panel=document.createElement("div"),message=document.createElement("span");
    const buttons=[];
    panel.className="pronunciation";
    panel.hidden=!Utterance||!voice();
    message.setAttribute("role","status");
    function reset(){
      for(const button of buttons){
        button.textContent=button.dataset.label;
        button.setAttribute("aria-pressed","false");
      }
      message.textContent="";
    }
    function play(button,text){
      if(active?.button===button){stop();return;}
      const local=voice();
      if(!local||!Utterance){refresh();return;}
      stop();
      const utterance=new Utterance(text);
      utterance.voice=local;utterance.lang=local.lang;utterance.rate=.85;
      const token={button,reset,utterance};
      active=token;
      button.textContent="멈추기";button.setAttribute("aria-pressed","true");
      const complete=error=>{
        if(active!==token)return;
        active=null;reset();
        if(error)message.textContent="영어 음성을 재생할 수 없습니다.";
      };
      utterance.onend=()=>complete(false);utterance.onerror=()=>complete(true);
      try{api.speak(utterance);}
      catch{complete(true);}
    }
    for(const [label,text] of [["단어 듣기",headword],["문장 듣기",sentence]]){
      if(!text)continue;
      const button=document.createElement("button");
      button.type="button";button.textContent=label;button.dataset.label=label;
      button.setAttribute("aria-pressed","false");button.onclick=()=>play(button,text);
      buttons.push(button);panel.append(button);
    }
    panel.append(message);
    return panel;
  }
  return {controls,stop};
}
