/* 凌哥工作台 · 曜石主题 · 动效层（只加入场类，不触碰业务逻辑） */
(function(){
  try{
    var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduce) return;
    requestAnimationFrame(function(){document.body.classList.add('lx-enter');});
  }catch(e){}
})();