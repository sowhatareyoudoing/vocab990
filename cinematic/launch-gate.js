/* UX-02 experimental launch gate. No persistence or app state mutation.
   Invoke once per document boot, not on visibilitychange/pageshow. */
function startCinematicLaunch({overlay, video, skip, finish, timeout=5000}) {
  let done=false, timer;
  const doc=overlay.ownerDocument, win=doc.defaultView;
  function end(reason) {
    if(done)return;
    done=true; win.clearTimeout(timer);
    video.removeEventListener('ended', ended);
    video.removeEventListener('error', failed);
    skip.removeEventListener('click', skipped);
    doc.removeEventListener('visibilitychange', hidden);
    doc.removeEventListener('keydown', key);
    try{video.pause()}catch(e){}
    overlay.hidden=true;
    finish(reason);
  }
  const ended=()=>end('ended'), failed=()=>end('media-error'), skipped=()=>end('skip');
  const hidden=()=>{if(doc.hidden)end('background')};
  const key=e=>{if(e.key==='Escape')end('skip')};
  if(win.matchMedia('(prefers-reduced-motion: reduce)').matches){end('reduced-motion');return end}
  if(doc.hidden){end('background');return end}
  video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=false;
  overlay.hidden=false;
  video.addEventListener('ended',ended);video.addEventListener('error',failed);
  skip.addEventListener('click',skipped);doc.addEventListener('visibilitychange',hidden);
  doc.addEventListener('keydown',key);
  timer=win.setTimeout(()=>end('timeout'),timeout);
  try{video.currentTime=0;Promise.resolve(video.play()).catch(failed)}catch(e){failed()}
  return end;
}
