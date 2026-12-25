/* First-open 2026 → 2027 entrance film for the v42 portal.
   - Plays once per browser tab session, only on the portal root route.
   - Add ?splash=1 to replay on demand.
   - Fully self-contained; does not replace or repurpose #lgVideo. */
(function(){
  var el=document.getElementById('lgOpening');
  if(!el)return;
  var video=document.getElementById('lgOpeningVideo');
  var skip=document.getElementById('lgOpeningSkip');
  var KEY='lgOpening2027Seen';
  var reduce=false;
  try{reduce=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  var force=false;
  try{force=new URLSearchParams(location.search).get('splash')==='1'}catch(e){}
  var finished=false;
  var safety=null;

  function portalRoute(){
    return !location.hash||location.hash==='#portal';
  }
  function remember(){
    try{sessionStorage.setItem(KEY,'1')}catch(e){}
  }
  function finish(){
    if(finished)return;
    finished=true;
    if(safety){clearTimeout(safety);safety=null}
    remember();
    el.classList.add('is-leaving');
    document.documentElement.classList.remove('lg-opening-open');
    try{video.pause()}catch(e){}
    setTimeout(function(){
      el.hidden=true;
      try{video.removeAttribute('src');video.load()}catch(e){}
    },750);
  }
  function show(){
    finished=false;
    el.hidden=false;
    el.classList.remove('is-leaving');
    document.documentElement.classList.add('lg-opening-open');
    try{video.currentTime=0}catch(e){}
    video.muted=true;
    var p=null;
    try{p=video.play()}catch(e){finish();return}
    if(p&&typeof p.catch==='function'){
      p.catch(function(){
        /* Autoplay can be blocked on unusual browsers; never leave the portal trapped. */
        finish();
      });
    }
    try{skip.focus({preventScroll:true})}catch(e){}
    safety=setTimeout(finish,9000);
  }

  var seen=false;
  try{seen=sessionStorage.getItem(KEY)==='1'}catch(e){}
  var shouldShow=portalRoute()&&!reduce&&(force||!seen);
  if(shouldShow){show()}else{el.hidden=true}

  skip.addEventListener('click',finish);
  video.addEventListener('ended',finish);
  video.addEventListener('error',finish);
  addEventListener('hashchange',function(){
    if(!portalRoute()&&!el.hidden)finish();
  });
  addEventListener('pagehide',function(){
    if(safety){clearTimeout(safety);safety=null}
  });
})();