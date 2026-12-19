/*!
 * Ling Studio · Movie Kit
 * 01 / 02 页面共用的逐帧影片导出器。
 * 复用 03 探索空间已上线的 MP4 封装器（realm03/daily-export.js 暴露 window.Mp4Muxer），
 * 画面由各页面的 draw(ctx,t,W,H) 在 1920×1080 画布上确定性绘制，WebCodecs 逐帧编码。
 * 无网络请求、无模型调用、无额度消耗。
 */
(function(){
  'use strict';
  var SCRIPT_SRC = (document.currentScript && document.currentScript.src) || location.href;
  var FONT = '"Noto Sans SC","Noto Sans CJK SC","PingFang SC","Microsoft YaHei",system-ui,-apple-system,sans-serif';
  var MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
  var W = 1920, H = 1080;

  function clamp(v, a, b){ return v<a?a:v>b?b:v; }
  function lerp(a, b, p){ return a+(b-a)*p; }
  function easeOut(p){ p=clamp(p,0,1); return 1-Math.pow(1-p,3); }
  function easeInOut(p){ p=clamp(p,0,1); return p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2; }
  function ramp(t, start, dur){ return clamp((t-start)/(dur||1),0,1); }
  function fmt(n){ return Math.round(n).toLocaleString('en-US'); }
  function fmt1(n){ return (Math.round(n*10)/10).toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1}); }

  /* ---------------- canvas helpers ---------------- */
  function font(g, size, weight, mono){
    g.font = (weight||500)+' '+size+'px '+(mono?MONO:FONT);
  }
  function text(g, s, x, y, o){
    o = o || {};
    g.save();
    var baseA = g.globalAlpha;
    g.globalAlpha = baseA*(o.alpha==null?1:clamp(o.alpha,0,1));
    font(g, o.size||28, o.weight||500, o.mono);
    g.fillStyle = o.color||'#e8f0fa';
    g.textAlign = o.align||'left';
    g.textBaseline = o.baseline||'alphabetic';
    if(o.letterSpacing && 'letterSpacing' in g) g.letterSpacing = o.letterSpacing;
    if(o.shadow){ g.shadowColor=o.shadow; g.shadowBlur=o.shadowBlur||24; g.shadowOffsetY=0; }
    g.fillText(String(s==null?'':s), x, y);
    g.restore();
  }
  function wrap(g, s, maxWidth, o){
    o = o || {};
    g.save();
    font(g, o.size||28, o.weight||500, o.mono);
    var lines=[], line='', str=String(s==null?'':s);
    for(var i=0;i<str.length;i++){
      var ch=str[i];
      if(ch==='\n'){ lines.push(line); line=''; continue; }
      if(g.measureText(line+ch).width>maxWidth && line){ lines.push(line); line=ch; }
      else line+=ch;
    }
    if(line) lines.push(line);
    g.restore();
    return lines;
  }
  function rr(g, x, y, w, h, r){
    r = Math.min(r==null?12:r, w/2, h/2);
    g.beginPath();
    g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r);
    g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath();
  }
  function panel(g, x, y, w, h, o){
    o=o||{};
    g.save();
    rr(g,x,y,w,h,o.r==null?18:o.r);
    var grad=g.createLinearGradient(x,y,x+w,y+h);
    grad.addColorStop(0,o.fill0||'rgba(13,28,47,.86)');
    grad.addColorStop(1,o.fill1||'rgba(6,15,27,.82)');
    g.fillStyle=grad; g.fill();
    g.strokeStyle=o.stroke||'rgba(126,170,214,.22)'; g.lineWidth=o.lw||1.5; g.stroke();
    if(o.accent){
      g.save(); rr(g,x,y,w,h,o.r==null?18:o.r); g.clip();
      var strip=g.createLinearGradient(x,y,x+w,y);
      strip.addColorStop(0,o.accent); strip.addColorStop(.35,'rgba(255,255,255,0)');
      g.fillStyle=strip; g.globalAlpha=.16; g.fillRect(x,y,w,4); g.restore();
    }
    g.restore();
  }
  function bg(g, t, o){
    o=o||{};
    g.save();
    var base=g.createLinearGradient(0,0,W,H);
    base.addColorStop(0,o.top||'#07101c'); base.addColorStop(.55,o.mid||'#050b14'); base.addColorStop(1,o.bottom||'#040910');
    g.fillStyle=base; g.fillRect(0,0,W,H);
    /* soft radial glows */
    function glow(cx,cy,r,color,a){
      var rg=g.createRadialGradient(cx,cy,0,cx,cy,r);
      rg.addColorStop(0,color); rg.addColorStop(1,'rgba(0,0,0,0)');
      g.globalAlpha=a==null?1:a; g.fillStyle=rg; g.fillRect(cx-r,cy-r,r*2,r*2); g.globalAlpha=1;
    }
    glow(o.gx==null?W*.78:o.gx,o.gy==null?H*.28:o.gy,760,'rgba(255,157,66,.12)',1);
    glow(o.cx==null?W*.18:o.cx,o.cy==null?H*.82:o.cy,820,'rgba(64,178,255,.12)',1);
    /* grid */
    g.strokeStyle='rgba(120,160,210,.055)'; g.lineWidth=1;
    for(var x=0;x<=W;x+=80){ g.beginPath(); g.moveTo(x+.5,0); g.lineTo(x+.5,H); g.stroke(); }
    for(var y=0;y<=H;y+=80){ g.beginPath(); g.moveTo(0,y+.5); g.lineTo(W,y+.5); g.stroke(); }
    /* slow scanline sheen */
    var sx=((t*150)%(W+500))-250;
    var sg=g.createLinearGradient(sx,0,sx+260,0);
    sg.addColorStop(0,'rgba(127,228,255,0)'); sg.addColorStop(.5,'rgba(127,228,255,.035)'); sg.addColorStop(1,'rgba(127,228,255,0)');
    g.fillStyle=sg; g.fillRect(sx,0,260,H);
    /* vignette */
    var vg=g.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,H*.82);
    vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,.52)');
    g.fillStyle=vg; g.fillRect(0,0,W,H);
    g.restore();
  }
  function frame(g, t, left, right, note){
    g.save();
    g.strokeStyle='rgba(130,170,220,.16)'; g.lineWidth=1.5;
    g.strokeRect(42.5,42.5,W-85,H-85);
    /* corner ticks */
    g.strokeStyle='rgba(190,215,245,.5)'; g.lineWidth=2;
    [[42,42,1,1],[W-42,42,-1,1],[42,H-42,1,-1],[W-42,H-42,-1,-1]].forEach(function(c){
      g.beginPath(); g.moveTo(c[0]+c[2]*20,c[1]); g.lineTo(c[0],c[1]); g.lineTo(c[0],c[1]+c[3]*20); g.stroke();
    });
    text(g,left,84,88,{size:19,weight:800,color:'#9fb7d1',mono:true,letterSpacing:'2px'});
    text(g,right,W-84,88,{size:18,weight:600,color:'#6e86a3',mono:true,align:'right',letterSpacing:'1.5px'});
    if(note) text(g,note,W-84,H-76,{size:17,weight:500,color:'#6a809b',align:'right'});
    g.restore();
  }
  function imageCover(g, img, x, y, w, h, scale, focalY){
    var iw=img.naturalWidth||img.width, ih=img.naturalHeight||img.height;
    if(!iw||!ih) return;
    var s=Math.max(w/iw,h/ih)*(scale||1);
    var dw=iw*s, dh=ih*s;
    var dx=x+(w-dw)/2, dy=y+(h-dh)*(focalY==null?.5:focalY);
    g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip(); g.drawImage(img,dx,dy,dw,dh); g.restore();
  }
  function drawFit(g, img, x, y, w, h){
    var iw=img.naturalWidth||img.width, ih=img.naturalHeight||img.height;
    if(!iw||!ih) return;
    var s=Math.min(w/iw,h/ih);
    g.drawImage(img,x+(w-iw*s)/2,y+(h-ih*s)/2,iw*s,ih*s);
  }
  function pill(g, label, x, y, o){
    o=o||{};
    var size=o.size||19;
    g.save(); font(g,size,o.weight||700,o.mono);
    var tw=g.measureText(label).width, padX=o.padX==null?16:o.padX, h=o.h||40, w=tw+padX*2;
    var px = o.align==='center' ? x-w/2 : o.align==='right' ? x-w : x;
    rr(g,px,y,w,h,h/2);
    g.fillStyle=o.fill||'rgba(14,32,52,.82)'; g.fill();
    g.strokeStyle=o.stroke||'rgba(127,228,255,.34)'; g.lineWidth=1.5; g.stroke();
    g.fillStyle=o.color||'#bfe9f7'; g.textBaseline='middle'; g.textAlign='left';
    g.fillText(label,px+padX,y+h/2+1);
    g.restore();
    return w;
  }
  function line(g,x1,y1,x2,y2,color,w){
    g.save(); g.strokeStyle=color||'rgba(255,157,66,.7)'; g.lineWidth=w||2; g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); g.restore();
  }
  function spark(g,cx,cy,r,t,color,count){
    g.save();
    for(var i=0;i<(count||24);i++){
      var a=(i/(count||24))*Math.PI*2 + t*.08*(i%2?1:-1);
      var rr0=r*(.55+.45*Math.abs(Math.sin(t*.5+i*1.7)));
      g.beginPath(); g.arc(cx+Math.cos(a)*rr0,cy+Math.sin(a)*rr0*.86,1.6+(i%3)*.7,0,Math.PI*2);
      g.fillStyle=color||'rgba(255,180,105,.5)'; g.globalAlpha=.35+.45*Math.abs(Math.sin(t+i));
      g.fill();
    }
    g.restore();
  }

  /* ---------------- muxer + encoder ---------------- */
  var muxerPromise=null;
  function loadMuxer(){
    if(window.Mp4Muxer) return Promise.resolve(window.Mp4Muxer);
    if(muxerPromise) return muxerPromise;
    muxerPromise = new Promise(function(resolve,reject){
      var s=document.createElement('script');
      s.src=new URL('./realm03/daily-export.js',SCRIPT_SRC).href;
      s.onload=function(){ window.Mp4Muxer ? resolve(window.Mp4Muxer) : reject(new Error('MP4 封装器未就绪')); };
      s.onerror=function(){ reject(new Error('MP4 封装器加载失败，请检查网络后重试')); };
      document.head.appendChild(s);
    });
    return muxerPromise;
  }
  function loadImages(map){
    var keys=Object.keys(map||{});
    var out={};
    return Promise.all(keys.map(function(k){
      var img=new Image();
      return new Promise(function(resolve,reject){
        img.decoding='async';
        img.onload=function(){ resolve(); };
        img.onerror=function(){ reject(new Error('视觉素材读取失败：'+map[k])); };
        img.src=new URL(map[k],location.href).href;
      }).then(function(){ out[k]=img; });
    })).then(function(){ return out; });
  }
  function wait(ms){ return new Promise(function(r){ setTimeout(r,ms); }); }
  function assert(ok,msg){ if(!ok) throw new Error(msg); }
  function checkAbort(shouldCancel){
    if(shouldCancel && shouldCancel()) throw new DOMException('已取消导出','AbortError');
  }
  function validate(buffer,n,w,h){
    var v=new DataView(buffer);
    function u(p){ return v.getUint32(p,false); }
    function str(p){ return String.fromCharCode.apply(null,new Uint8Array(buffer,p,4)); }
    function box(name,outer){
      var p=outer==null?0:outer+8, end=outer==null?buffer.byteLength:outer+u(outer);
      while(p+8<=end){
        var len=u(p);
        assert(len>=8&&p+len<=end,'MP4 封装边界错误');
        if(str(p+4)===name) return p;
        p+=len;
      }
      throw new Error('MP4 缺少 '+name);
    }
    assert(str(4)==='ftyp','无效 MP4');
    box('mdat');
    var table=box('stbl',box('minf',box('mdia',box('trak',box('moov')))));
    assert(u(box('stsz',table)+16)===n,'MP4 帧数不匹配');
    var stsd=box('stsd',table);
    assert(str(stsd+20)==='avc1','不是 H.264 视频');
    assert(v.getUint16(stsd+48)===w&&v.getUint16(stsd+50)===h,'MP4 分辨率不符');
  }

  function run(spec, opts){
    opts=opts||{};
    var fps=spec.fps||60, duration=spec.duration, n=Math.round(duration*fps);
    var progress=opts.progress||function(){};
    var shouldCancel=opts.shouldCancel;
    var enc, busy=true;
    return (async function(){
      assert(window.isSecureContext&&window.VideoEncoder&&window.VideoFrame,'当前浏览器不支持 WebCodecs 逐帧渲染，请使用新版桌面 Chrome / Edge 打开本页');
      assert(Number.isInteger(n)&&n>0,'影片时长与帧率无效');
      progress(0,n,'加载视觉素材…');
      var images=await loadImages(spec.images||{});
      checkAbort(shouldCancel);
      progress(0,n,'加载 MP4 封装模块…');
      var Muxer=await loadMuxer();
      checkAbort(shouldCancel);
      var stamp=function(i){ return Math.round(i*1e6/fps); };
      var config=null, codecs=['avc1.64002a','avc1.4d402a','avc1.42002a'];
      for(var ci=0;ci<codecs.length;ci++){
        var c={codec:codecs[ci],width:W,height:H,framerate:fps,bitrate:spec.bitrate||12000000,avc:{format:'avc'},latencyMode:'quality'};
        try{ if((await VideoEncoder.isConfigSupported(c)).supported){ config=c; break; } }catch(e){}
      }
      assert(config,'设备没有可用的 H.264 编码器，请换用新版桌面 Chrome / Edge');
      var canvas=document.createElement('canvas'); canvas.width=W; canvas.height=H;
      var g=canvas.getContext('2d',{alpha:false});
      assert(g,'无法创建 1920×1080 合成画布');
      var target=new Muxer.ArrayBufferTarget();
      var mux=new Muxer.Muxer({target:target,video:{codec:'avc',width:W,height:H,frameRate:fps},fastStart:'in-memory',firstTimestampBehavior:'strict'});
      var count=0, error=null, seen=new Uint8Array(n);
      enc=new VideoEncoder({
        output:function(chunk,meta){
          if(error) return;
          try{
            var i=Math.round(chunk.timestamp*fps/1e6);
            assert(i>=0&&i<n&&!seen[i]&&Math.abs(chunk.timestamp-stamp(i))<=2,'异常视频帧时间戳');
            var bytes=new Uint8Array(chunk.byteLength); chunk.copyTo(bytes);
            if(!count) assert(chunk.type==='key'&&meta&&meta.decoderConfig&&meta.decoderConfig.description&&meta.decoderConfig.description.byteLength>6,'H.264 初始化失败');
            mux.addVideoChunkRaw(bytes,chunk.type,stamp(i),stamp(i+1)-stamp(i),meta,stamp(i)-stamp(count));
            seen[i]=1; count++;
          }catch(e){ error=e; }
        },
        error:function(e){ error=e; }
      });
      enc.configure(config);
      var lastReport=0, t0=performance.now();
      for(var i=0;i<n;i++){
        checkAbort(shouldCancel);
        if(error) throw error;
        while(enc.encodeQueueSize>5){ checkAbort(shouldCancel); if(error) throw error; await wait(4); }
        var t=i/fps;
        g.save();
        g.setTransform(1,0,0,1,0,0);
        g.globalAlpha=1;
        g.fillStyle='#050a12';
        g.fillRect(0,0,W,H);
        spec.draw(g,t,W,H,{images:images,duration:duration,fps:fps,frame:i,total:n});
        g.restore();
        var vf=new VideoFrame(canvas,{timestamp:stamp(i),duration:stamp(i+1)-stamp(i)});
        try{ enc.encode(vf,{keyFrame:i%fps===0}); }finally{ vf.close(); }
        if(i===0){ await enc.flush(); if(error) throw error; assert(count===1,'编码器未生成首帧'); }
        var now=performance.now();
        if(now-lastReport>140 || i===n-1){
          lastReport=now;
          progress(i+1,n,(spec.phase||'逐帧渲染')+' · '+Math.floor((i+1)*100/n)+'%');
          await wait(0);
        } else if(i%12===0){ await wait(0); }
      }
      await enc.flush();
      checkAbort(shouldCancel);
      if(error) throw error;
      assert(count===n&&seen.every(function(x){return x===1;}),'导出帧不完整');
      progress(n,n,'封装并校验 MP4…');
      mux.finalize();
      validate(target.buffer,n,W,H);
      return new Blob([target.buffer],{type:'video/mp4'});
    })().finally(function(){
      if(enc&&enc.state!=='closed'){ try{ enc.close(); }catch(e){} }
      busy=false;
    });
  }

  /* ---------------- modal ---------------- */
  var cssInjected=false;
  function injectCSS(){
    if(cssInjected) return; cssInjected=true;
    var st=document.createElement('style');
    st.id='lx-movie-css';
    st.textContent=[
      '.lx-dialog{border:0;padding:0;margin:auto;background:transparent;color:#e8f0fa;width:min(480px,calc(100vw - 36px));max-width:480px}',
      '.lx-dialog::backdrop{background:rgba(2,6,12,.76);backdrop-filter:blur(7px)}',
      '.lx-card{position:relative;padding:24px 24px 20px;border:1px solid rgba(126,170,214,.3);border-radius:20px;background:linear-gradient(160deg,#0d1c2f,#07111f 60%,#050b14);box-shadow:0 40px 120px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.03) inset;overflow:hidden}',
      '.lx-card:before{content:"";position:absolute;left:0;top:0;right:0;height:2px;background:linear-gradient(90deg,#ffc27a,#7fe4ff 55%,transparent)}',
      '.lx-top{display:flex;align-items:flex-start;justify-content:space-between;gap:14px}',
      '.lx-kicker{font:700 10px/1.2 ui-monospace,Menlo,monospace;letter-spacing:.18em;color:#ffc27a;margin-bottom:8px}',
      '.lx-title{font-size:22px;font-weight:850;letter-spacing:-.01em;margin:0}',
      '.lx-x{flex:none;width:34px;height:34px;border-radius:50%;border:1px solid rgba(126,170,214,.3);background:transparent;color:#9fb7d1;cursor:pointer;font-size:15px;line-height:1;transition:.2s}',
      '.lx-x:hover{border-color:#ff9d42;color:#ff9d42}',
      '.lx-x:disabled{opacity:.35;cursor:not-allowed}',
      '.lx-desc{font-size:12.5px;line-height:1.75;color:#8fa6c0;margin:12px 0 14px}',
      '.lx-chips{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:16px}',
      '.lx-chip{font:700 10px/1 ui-monospace,Menlo,monospace;letter-spacing:.06em;color:#a8c4de;border:1px solid rgba(126,170,214,.24);background:rgba(10,24,40,.7);border-radius:999px;padding:6px 10px}',
      '.lx-progress{height:6px;border-radius:999px;background:rgba(126,170,214,.16);overflow:hidden}',
      '.lx-progress i{display:block;height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,#ffc27a,#7fe4ff);transition:width .12s linear}',
      '.lx-status-row{display:flex;justify-content:space-between;gap:12px;margin-top:9px;font-size:11px;color:#8fa6c0;min-height:16px}',
      '.lx-pct{font:700 11px/1 ui-monospace,Menlo,monospace;color:#ffc27a;font-variant-numeric:tabular-nums}',
      '.lx-actions{display:flex;gap:10px;margin-top:18px}',
      '.lx-btn{flex:1;height:44px;border-radius:12px;border:1px solid rgba(126,170,214,.3);background:rgba(13,30,50,.7);color:#cfe1f4;font-size:13px;font-weight:800;cursor:pointer;transition:.2s;display:flex;align-items:center;justify-content:center;text-decoration:none}',
      '.lx-btn:hover{border-color:#7fe4ff;color:#fff}',
      '.lx-btn.primary{border-color:rgba(255,194,122,.55);background:linear-gradient(135deg,#ffe2b4,#ffb454);color:#0a1826;box-shadow:0 12px 30px rgba(255,180,110,.18)}',
      '.lx-btn.primary:hover{filter:brightness(1.06);color:#08131f}',
      '.lx-btn[hidden]{display:none}',
      '.lx-note{font-size:10.5px;color:#637994;line-height:1.65;margin-top:13px}',
      '.lx-err{color:#ff9d84 !important}',
      '.lx-ok{color:#7fe0b0 !important}',
      '@media(max-width:520px){.lx-card{padding:20px 18px 16px}.lx-title{font-size:20px}}'
    ].join('\n');
    document.head.appendChild(st);
  }
  var active={busy:false,abort:false,url:null,spec:null,dialog:null,els:null};
  function buildDialog(){
    injectCSS();
    var d=document.createElement('dialog');
    d.className='lx-dialog';
    d.innerHTML='<div class="lx-card">'+
      '<div class="lx-top"><div><div class="lx-kicker">MOVIE EXPORT · 1080P60</div><h3 class="lx-title">导出视频</h3></div><button class="lx-x" type="button" aria-label="关闭">✕</button></div>'+
      '<p class="lx-desc"></p>'+
      '<div class="lx-chips"></div>'+
      '<div class="lx-progress"><i></i></div>'+
      '<div class="lx-status-row"><span class="lx-status">准备就绪</span><span class="lx-pct">0%</span></div>'+
      '<div class="lx-actions"><button class="lx-btn primary lx-render" type="button">开始渲染</button><a class="lx-btn primary lx-save" hidden download>保存 MP4</a></div>'+
      '<p class="lx-note">WebCodecs 逐帧渲染 + 本地 H.264 MP4 封装，全部在浏览器内完成；不调用模型、不产生 Tokens 或额度消耗。若浏览器不支持 WebCodecs，将给出提示，不降级、不录屏。</p>'+
    '</div>';
    document.body.appendChild(d);
    active.dialog=d;
    active.els={
      desc:d.querySelector('.lx-desc'), chips:d.querySelector('.lx-chips'),
      bar:d.querySelector('.lx-progress i'), status:d.querySelector('.lx-status'), pct:d.querySelector('.lx-pct'),
      render:d.querySelector('.lx-render'), save:d.querySelector('.lx-save'), note:d.querySelector('.lx-note'), x:d.querySelector('.lx-x')
    };
    active.els.x.addEventListener('click',function(){ if(!active.busy) d.close(); });
    d.addEventListener('cancel',function(e){ if(active.busy) e.preventDefault(); });
    active.els.render.addEventListener('click',onRender);
    d.addEventListener('close',function(){ if(!active.busy) cleanupURL(); });
  }
  function cleanupURL(){
    if(active.url){ try{ URL.revokeObjectURL(active.url); }catch(e){} active.url=null; }
  }
  function setStatus(msg,cls){
    if(!active.els) return;
    active.els.status.textContent=msg||'';
    active.els.status.className='lx-status'+(cls?' '+cls:'');
  }
  function setProgress(p){
    if(!active.els) return;
    var v=clamp(p,0,1);
    active.els.bar.style.width=(v*100).toFixed(1)+'%';
    active.els.pct.textContent=Math.round(v*100)+'%';
  }
  function onRender(){
    if(!active.spec) return;
    if(active.busy){ active.abort=true; setStatus('正在取消…'); return; }
    startRun();
  }
  async function startRun(){
    var spec=active.spec, els=active.els;
    cleanupURL();
    active.busy=true; active.abort=false;
    els.render.textContent='取消渲染';
    els.save.hidden=true;
    els.x.disabled=true;
    els.status.className='lx-status';
    setStatus('检查渲染环境…'); setProgress(0);
    try{
      if(!window.isSecureContext||!window.VideoEncoder||!window.VideoFrame){
        throw new Error('当前浏览器不支持 WebCodecs 逐帧渲染，请使用新版桌面 Chrome / Edge 打开本页');
      }
      var blob=await run(spec,{
        progress:function(i,n,label){ setProgress(i/n); setStatus(label); },
        shouldCancel:function(){ return active.abort; }
      });
      if(!active.dialog || !active.dialog.open){ cleanupURL(); return; }
      active.url=URL.createObjectURL(blob);
      els.save.href=active.url;
      els.save.download=spec.fileName||'ling-studio-1080p60.mp4';
      els.save.hidden=false;
      els.render.textContent='重新渲染';
      var mb=(blob.size/1048576).toFixed(1);
      setStatus('渲染完成 · '+mb+' MB · 已校验帧数与分辨率','lx-ok');
      setProgress(1);
    }catch(e){
      if(e && e.name==='AbortError'){
        els.render.textContent='开始渲染';
        setStatus('已取消。');
        setProgress(0);
      }else{
        els.render.textContent='重新渲染';
        setStatus('导出失败：'+((e&&e.message)||e),'lx-err');
        console.error('[LingExport]',e);
      }
    }finally{
      active.busy=false; active.abort=false;
      els.x.disabled=false;
    }
  }
  function open(spec){
    if(!active.dialog) buildDialog();
    cleanupURL();
    active.spec=spec; active.busy=false; active.abort=false;
    var els=active.els;
    els.desc.textContent=spec.description||'';
    els.chips.innerHTML='';
    (spec.chips||['1920 × 1080','60 fps','H.264 MP4','无配音']).forEach(function(c){
      var s=document.createElement('span'); s.className='lx-chip'; s.textContent=c; els.chips.appendChild(s);
    });
    els.render.textContent='开始渲染';
    els.save.hidden=true;
    els.x.disabled=false;
    els.status.className='lx-status'; setStatus('准备就绪');
    setProgress(0);
    els.note.textContent=spec.note||'WebCodecs 逐帧渲染 + 本地 H.264 MP4 封装，全部在浏览器内完成；不调用模型、不产生 Tokens 或额度消耗。若浏览器不支持 WebCodecs，将给出提示，不降级、不录屏。';
    if(!active.dialog.open) active.dialog.showModal();
  }

  window.LingExport={
    open:open,
    run:run,
    version:'1.0',
    util:{clamp:clamp,lerp:lerp,easeOut:easeOut,easeInOut:easeInOut,ramp:ramp,fmt:fmt,fmt1:fmt1,
      font:font,text:text,wrap:wrap,rr:rr,panel:panel,bg:bg,frame:frame,imageCover:imageCover,drawFit:drawFit,pill:pill,line:line,spark:spark}
  };
})();