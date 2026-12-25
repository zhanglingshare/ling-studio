/* First-open 2026 → 2027 entrance film for the v42 portal.
   - Plays once per browser tab session, only on the portal root route.
   - Add ?splash=1 to replay on demand.
   - BGM: tries sound autoplay first; if the browser blocks it, falls back
     to muted autoplay and reveals a one-tap "开启配乐" pill (or click anywhere).
   - Fully self-contained; does not replace or repurpose #lgVideo. */
(function(){
  var el=document.getElementById('lgOpening');
  if(!el)return;
  var video=document.getElementById('lgOpeningVideo');
  var skip=document.getElementById('lgOpeningSkip');
  var soundBtn=document.getElementById('lgOpeningSound');
  var soundText=document.getElementById('lgOpeningSoundText');
  var KEY='lgOpening2027Seen';
  var reduce=false;
  try{reduce=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  var force=false;
  try{force=new URLSearchParams(location.search).get('splash')==='1'}catch(e){}
  var finished=false;
  var safety=null;
  var settleTimer=null;

  function portalRoute(){
    return !location.hash||location.hash==='#portal';
  }
  function remember(){
    try{sessionStorage.setItem(KEY,'1')}catch(e){}
  }
  function clearTimers(){
    if(safety){clearTimeout(safety);safety=null}
    if(settleTimer){clearTimeout(settleTimer);settleTimer=null}
  }
  function uiNeedsSound(){
    el.classList.remove('is-sound-on','is-sound-settled');
    el.classList.add('is-needs-sound');
    if(soundBtn){
      soundBtn.hidden=false;
      soundBtn.setAttribute('aria-pressed','false');
      soundBtn.setAttribute('aria-label','开启配乐');
      if(soundText)soundText.textContent='轻点开启配乐';
    }
  }
  function uiSoundOn(){
    el.classList.remove('is-needs-sound');
    el.classList.add('is-sound-on');
    if(settleTimer){clearTimeout(settleTimer);settleTimer=null}
    if(soundBtn){
      soundBtn.hidden=false;
      soundBtn.setAttribute('aria-pressed','true');
      soundBtn.setAttribute('aria-label','配乐已开启');
      if(soundText)soundText.textContent='配乐已开启';
      settleTimer=setTimeout(function(){
        if(!finished)el.classList.add('is-sound-settled');
      },1500);
    }
  }
  function clearSoundUI(){
    el.classList.remove('is-needs-sound','is-sound-on','is-sound-settled');
    if(settleTimer){clearTimeout(settleTimer);settleTimer=null}
    if(soundBtn){
      soundBtn.hidden=true;
      soundBtn.setAttribute('aria-pressed','false');
    }
  }
  function finish(){
    if(finished)return;
    finished=true;
    clearTimers();
    remember();
    el.classList.add('is-leaving');
    document.documentElement.classList.remove('lg-opening-open');
    try{video.pause()}catch(e){}
    setTimeout(function(){
      el.hidden=true;
      clearSoundUI();
      try{video.removeAttribute('src');video.load()}catch(e){}
    },750);
  }
  function playMutedFallback(){
    if(finished)return;
    video.muted=true;
    uiNeedsSound();
    var p=null;
    try{p=video.play()}catch(e){finish();return}
    if(p&&typeof p.catch==='function'){
      p.catch(function(){
        /* Even muted autoplay is blocked: never leave the portal trapped. */
        finish();
      });
    }
  }
  function enableSound(e){
    if(e&&e.stopPropagation)e.stopPropagation();
    if(finished)return;
    video.muted=false;
    uiSoundOn();
    var p=null;
    try{p=video.play()}catch(err){video.muted=true;uiNeedsSound();return}
    if(p&&typeof p.catch==='function'){
      p.catch(function(){
        video.muted=true;
        uiNeedsSound();
      });
    }
  }
  function show(){
    finished=false;
    clearTimers();
    clearSoundUI();
    el.hidden=false;
    el.classList.remove('is-leaving');
    document.documentElement.classList.add('lg-opening-open');
    try{video.currentTime=0}catch(e){}
    try{skip.focus({preventScroll:true})}catch(e){}
    safety=setTimeout(finish,9000);
    /* Prefer sound when the browser permits it; otherwise fall back cleanly to muted autoplay. */
    video.muted=false;
    var p=null;
    try{p=video.play()}catch(err){playMutedFallback();return}
    if(p&&typeof p.catch==='function'){
      p.catch(function(){
        /* NotAllowedError with sound → muted autoplay is allowed. */
        playMutedFallback();
      });
    }
  }

  var seen=false;
  try{seen=sessionStorage.getItem(KEY)==='1'}catch(e){}
  var shouldShow=portalRoute()&&!reduce&&(force||!seen);
  if(shouldShow){show()}else{el.hidden=true}

  skip.addEventListener('click',function(e){e.stopPropagation();finish()});
  if(soundBtn){
    soundBtn.addEventListener('click',function(e){
      e.stopPropagation();
      if(finished)return;
      if(video.muted){enableSound()}else{
        video.muted=true;
        uiNeedsSound();
      }
    });
  }
  el.addEventListener('click',function(e){
    if(finished)return;
    if(e.target&&e.target.closest&&e.target.closest('#lgOpeningSkip,#lgOpeningSound'))return;
    if(video.muted)enableSound();
  });
  video.addEventListener('ended',finish);
  video.addEventListener('error',finish);
  addEventListener('hashchange',function(){
    if(!portalRoute()&&!el.hidden)finish();
  });
  addEventListener('pagehide',function(){
    clearTimers();
  });
})();