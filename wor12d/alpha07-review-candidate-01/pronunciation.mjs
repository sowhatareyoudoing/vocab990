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
    if(!available)stop();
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
      button.setAttribute("aria-pressed","true");
      message.textContent="음성 준비 중";
      const complete=error=>{
        if(active!==token)return;
        active=null;reset();
        if(error)message.textContent="영어 음성을 재생할 수 없습니다.";
      };
      utterance.onstart=()=>{
        if(active===token)message.textContent="음성 재생 중 · 같은 버튼을 누르면 멈춥니다.";
      };
      utterance.onend=()=>complete(false);utterance.onerror=()=>complete(true);
      try{api.speak(utterance);}
      catch{complete(true);}
    }
    for(const [label,text] of [["단어 듣기",headword],["문장 듣기",sentence]]){
      if(!text)continue;
      const button=document.createElement("button");
      button.type="button";button.textContent=label;
      button.setAttribute("aria-pressed","false");button.onclick=()=>play(button,text);
      buttons.push(button);panel.append(button);
    }
    panel.append(message);
    return panel;
  }
  return {controls,stop};
}
