/* The home route lives in V42. Movie and sound are loaded only on demand. */
(() => {
  'use strict';
  const $ = id=>document.getElementById(id);
  const portal = $('portal29'), dialog = $('lgDialog');
  const video = $('lgVideo'), sound = $('lgAudio'), screen = $('lgScreen');
  const panes = Array.from(dialog.querySelectorAll('[data-pane]'));
  const lines = [
    ['序章','如果能力不再是边界，','你会创造怎样的世界？'],
    ['使命','理解复杂世界','创造更多可能'],
    ['信念','人的潜力','不由今天的能力定义'],
    ['反对','不把复杂留给专家','不只把结论留给普通人'],
    ['时代','AI改变的不只是效率','更是一个人能够做什么'],
    ['愿景','从使用别人的工具','到创造自己的世界']
  ];
  let chapter=0, paused=true, done=false, timer=0, session=0, fallback=false;
  const marks=lines.map(([label],i)=>{
    const b=document.createElement('button');
    b.setAttribute('aria-label',label);
    b.onclick=()=>playIntro(i);
    $('lgMarks').append(b);
    return b;
  });
  function stop(){
    ++session;
    clearTimeout(timer);
    paused=true;
    sound.pause();video.pause();
    if(screen.firstChild){
      const movie=screen.querySelector('video');
      if(movie){
        movie.pause();
        movie.removeAttribute('src');
        movie.load();
      }
      jumps.forEach(b=>b.onclick=null);
      screen.replaceChildren();
    }
  }
  function advance(){
    if(paused)return;
    if(chapter<lines.length-1) playIntro(chapter+1);
    else {
      paused=done=true;
      video.pause(); $('lgHold').textContent='再看';
    }
  }
  function fallbackText(id){
    if(id!==session||paused||fallback)return;
    fallback=true;
    $('lgNotice').textContent='旁白暂时无法播放，已切换为字幕。';
    $('lgNotice').hidden=false;
    timer=setTimeout(advance,4300);
  }
  function resume(){
    const id=++session;
    paused=false;
    $('lgHold').textContent='暂停';
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)video.play().catch(()=>{});
    else if(video.readyState<2){video.preload='metadata';video.currentTime=.4}
    if(fallback)timer=setTimeout(advance,4300);
    else{
      sound.onended=()=>{if(!paused&&id===session)timer=setTimeout(advance,450)};
      sound.onerror=()=>fallbackText(id);
      sound.play().catch(()=>fallbackText(id));
    }
  }
  function playIntro(i){
    clearTimeout(timer);
    done=false;fallback=false;
    chapter=(i+lines.length)%lines.length;
    const [title,a,b]=lines[chapter];
    $('lgCount').textContent='0'+(chapter+1)+' / 06';
    $('lgChapter').textContent=title;
    $('lgLine').textContent=a+'\n'+b;
    $('lgNotice').hidden=true;
    marks.forEach((mark,j)=>mark.setAttribute('aria-current',j===chapter?'step':'false'));
    sound.src='./media/vo/vo'+(chapter+1)+'.mp3';
    resume();
  }
  function pause(){
    ++session;clearTimeout(timer);paused=true;
    sound.pause();video.pause();
    $('lgHold').textContent='继续';
  }
  $('lgPrev').onclick=()=>playIntro(chapter-1);
  $('lgNext').onclick=()=>playIntro(chapter+1);
  $('lgReplay').onclick=()=>{video.currentTime=0;playIntro(0)};
  $('lgHold').onclick=()=>{
    if(done)playIntro(0);
    else if(!paused)pause();
    else if(sound.ended){paused=false;advance()}
    else resume();
  };
  $('lgMute').onclick=e=>{
    sound.muted=!sound.muted;
    e.currentTarget.setAttribute('aria-pressed',String(sound.muted));
    e.currentTarget.setAttribute('aria-label',sound.muted?'恢复声音':'关闭声音');
  };
  function canPlay3D(){
    try{
      const c=document.createElement('canvas');
      const gl=c.getContext('webgl2')||c.getContext('webgl');
      if(!gl)return false;
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return true;
    }catch{return false}
  }
  const interactive=$('lgInteractive'), chapters=$('lgChapters');
  const jumps=Array.from(chapters.querySelectorAll('[data-scene]'));
  $('lgCopyRace').onclick=async e=>{
    const button=e.currentTarget;
    const url=new URL('./f1/',location.href).href;
    try{await navigator.clipboard.writeText(url);button.textContent='已复制试玩链接'}
    catch{button.textContent=url}
  };
  $('lgShare').onclick=async e=>{
    const button=e.currentTarget;
    const url=new URL('./entrance/story.mp4',location.href).href;
    try{await navigator.clipboard.writeText(url);button.textContent='链接已复制'}
    catch{window.prompt('复制短片链接',url)}
  };
  function story(offset,race){
    const id=session;
    $('lgShare').hidden=race;
    $('lgShare').textContent='复制短片链接';
    const title=race?'F1 夜间换胎':'凌哥的世界';
    $('lgStoryName').textContent=title;
    dialog.setAttribute('aria-label',title);
    chapters.hidden=race;
    interactive.href=race?'./f1/':'./realm03/';
    interactive.textContent=race?'进入互动版':'3D 原版';
    interactive.hidden=!race&&!canPlay3D();
    $('lgRaceHint').hidden=!race;
    $('lgCopyRace').textContent='复制试玩链接';
    $('lgScreenError').hidden=true;
    const movie=document.createElement('video');
    movie.controls=true;
    movie.playsInline=true;
    movie.setAttribute('aria-label',race?'F1 进站换胎演示':'凌哥的世界，机械工坊与航空基地，57 秒');
    movie.src=race?'./entrance/pit.mp4':'./entrance/story.mp4'+(offset?'#t='+offset:'');
    $('lgScreenError').querySelector('a').href=movie.src;
    function play(){movie.play().catch(()=>{/* Native playback controls stay available. */})}
    function mark(t){
      jumps.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.scene)===(t>=30?30:0))));
    }
    jumps.forEach(b=>b.onclick=()=>{
      const t=Number(b.dataset.scene);
      movie.currentTime=t;
      mark(t);
      play();
    });
    movie.addEventListener('timeupdate',()=>{
      if(id!==session)return;
      if(!race)mark(movie.currentTime);
    });
    movie.addEventListener('error',()=>{
      if(id===session)$('lgScreenError').hidden=false;
    });
    screen.append(movie);
    mark(offset);
    play();
  }
  function openPane(key,offset=0){
    stop();
    const race=key==='race';
    if(race)key='story';
    const section=panes.find(p=>p.dataset.pane===key);
    if(!section)return;
    panes.forEach(p=>p.hidden=p!==section);
    dialog.dataset.open=key;
    dialog.setAttribute('aria-label',(section.querySelector('h2,.lg-viewhead b')?.textContent||'门户'));
    if(!dialog.open)dialog.showModal();
    document.documentElement.classList.add('lg-locked');
    dialog.scrollTop=0;
    dialog.querySelector('.lg-close').focus({preventScroll:true});
    if(key==='story')story(offset,race);
    if(key==='intro')playIntro(0);
  }
  function handle(e){
    const control=e.target.closest('[data-lg]');
    if(control&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){
      if(control.dataset.lg==='race'&&canPlay3D())return;
      e.preventDefault();
      openPane(control.dataset.lg,Number(control.dataset.offset)||0);
    }else if(dialog.open&&e.target.closest('a'))dialog.close();
  }
  portal.addEventListener('click',handle);
  dialog.addEventListener('click',e=>{
    if(e.target===dialog || e.target.closest('.lg-close'))dialog.close();
    else handle(e);
  });
  dialog.addEventListener('close',()=>{
    stop();document.documentElement.classList.remove('lg-locked');
  });
  function route(){
    if(dialog.open)dialog.close();
    const on=!location.hash||location.hash==='#portal';
    document.documentElement.classList.toggle('portal29',on);
    if(on){document.title='凌哥工作台 · 张凌';window.scrollTo(0,0)}
  }
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden||!dialog.open)return;
    if(dialog.dataset.open==='intro'&&!paused)pause();
    screen.querySelector('video')?.pause();
  });
  addEventListener('pagehide',()=>{if(dialog.open){stop();dialog.close()}});
  addEventListener('hashchange',route);
  route();
})();
