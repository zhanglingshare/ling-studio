/* V42 page 02 — daily value pulse board + live scan view */
(function(){
const vd={data:null,index:null,err:null,archDate:null};
const q=s=>document.getElementById(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const secs=ms=>{if(!ms&&ms!==0)return '—';const n=ms/1000;return n>=10?Math.round(n)+' 秒':n.toFixed(1)+' 秒'};
const tokens=a=>{const u=a&&a.usage;return u&&(u.total_tokens||u.totalTokens)?(u.total_tokens||u.totalTokens):0};

function vdSpark(hist){
 if(!hist||!hist.length)return '';
 const W=360,H=112,pad=14,base=82,bh=64,max=Math.max(...hist.map(h=>h.changes),1),n=hist.length,step=(W-pad*2)/n,bw=Math.max(10,step-7);
 let sv='';
 hist.forEach((h,i)=>{const x=pad+i*step+(step-bw)/2,hh=Math.max(2,bh*h.changes/max),last=i===n-1;const col=last?'#efc17e':'#2b5c73';
  sv+=`<rect x="${x.toFixed(1)}" y="${(base-hh).toFixed(1)}" width="${bw.toFixed(1)}" height="${hh.toFixed(1)}" rx="2.5" fill="${col}" style="transform-origin:${(x+bw/2).toFixed(1)}px ${base}px;animation:vdbar .7s cubic-bezier(.2,.8,.2,1) both;animation-delay:${i*55}ms"/>`;
  if(last||h.changes===max)sv+=`<text x="${(x+bw/2).toFixed(1)}" y="${(base-hh-4).toFixed(1)}" fill="${last?'#efc17e':'#77c9ee'}" font-size="10" text-anchor="middle">${h.changes}</text>`;
  if(n<=10||i%2===0||last)sv+=`<text x="${(x+bw/2).toFixed(1)}" y="${base+15}" fill="${last?'#efc17e':'#7b8b9c'}" font-size="9.5" text-anchor="middle">${E(h.label)}</text>`;
 });
 return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="近${n}次扫描变化"><line x1="${pad}" y1="${base}" x2="${W-pad}" y2="${base}" stroke="#2a3d4f" stroke-width="1"/>${sv}</svg>`;
}

function vdRenderBoard(d){
 vd.data=d; const s=d.scan,a=d.analysis||{};
 q('dKicker').textContent=`第 ${s.scans_total} 次扫描 · ${s.scan_time} 完成 · 线索 ${d.signals.total} 条`;
 const tm=(d.generated_at_display||'').split(' ')[1]||'';
 q('dDate').textContent=`${d.date.replace(/-/g,'.')} ${tm} 更新`;
 const srcLabel=a.source==='arkcli'?'Agent Plan 套餐':a.source==='api'?'方舟免费优先':'本地规则';
 q('dEngine').innerHTML=`<b>${E(a.engine||'火山方舟')}</b> · ${srcLabel}${tokens(a)?` · ${tokens(a)} tokens`:''}${a.elapsed_ms?` · ${secs(a.elapsed_ms)}`:''}`;
 q('dHeadline').textContent=a.headline||`${s.changes_today} 个项目今天有新提交`; q('dHeadline').classList.remove('dloading');
 q('dSummary').textContent=a.summary||''; q('dSummary').classList.remove('dloading');
 q('dTags').innerHTML=`<span class="gold">${E(a.verdict||'今日观察')}</span><span>${s.changes_today} 个项目有新提交</span><span>${s.repos_seen} 个公开仓库被扫描</span><span>${d.signals.total} 条外部线索</span>`;
 q('dStats').innerHTML=`
  <div><b>${s.repos_seen}</b><small>个公开仓库<br>今日完成扫描</small></div>
  <div><b>${s.changes_today}</b><small>个项目<br>今天有新提交</small></div>
  <div><b>${d.signals.total}</b><small>条公开线索<br>来自外部讨论</small></div>
  <div><b>${a.elapsed_ms?secs(a.elapsed_ms):'—'}</b><small>方舟分析耗时<br>${E(a.model||'本地规则')}</small></div>`;
 const img=q('dImage'); if(d.image&&d.image.src){img.src=d.image.src;img.alt='每日势能主视觉';img.style.display='block';img.onerror=()=>{img.style.display='none'}; q('dImgTag').textContent=`${(d.image.model||'每日主视觉')} · 每天更新`;} else {img.style.display='none';q('dImgTag').textContent='今日主视觉未生成';}
 q('dScanSub').textContent=`近 ${s.history.length} 次扫描发现的变化数 · 金色是今天 · ${s.scan_time}`;
 q('dSpark').innerHTML=vdSpark(s.history);
 q('dRepos').innerHTML=(s.active||[]).map(x=>`<span title="${E(x.desc+' · '+x.label)}">${E(x.name)}</span>`).join('')+(s.changes_today>(s.active||[]).length?`<span>另 ${s.changes_today-s.active.length} 个</span>`:'');
 q('dArkSub').textContent=`${a.engine||'火山方舟'} · ${a.source==='fallback'?'未接入，使用本地规则':'真实模型分析'}${tokens(a)?` · ${tokens(a)} tokens`:''}`;
 q('dMoves').innerHTML=(a.moves||[]).map(m=>`<div class="dmove"><b>${E(m.repo)}${m.label?' · '+E(m.label):''}</b><span>${E(m.meaning)}</span></div>`).join('');
 q('dWatch').innerHTML=(a.watch||[]).map(x=>`<span>${E(x)}</span>`).join('');
 const v=q('dVideo');
 if(d.video&&d.video.src){v.style.display='block';v.poster=d.video.poster||'';if(v.getAttribute('src')!==d.video.src&&v.src.indexOf(d.video.src)<0){v.src=d.video.src;}v.muted=true;v.loop=true;try{v.play().catch(()=>{})}catch(e){}
  q('dVideoSub').textContent=`${d.video.duration||7.5} 秒 · ${d.video.engine||'程序生成'}`;
  q('dVideoFoot').textContent='今天的数字、柱状图和项目名单都来自当天扫描；明天会跟着数据变成新短片。';
 }else{v.style.display='none';q('dVideoSub').textContent='今日短片未生成';q('dVideoFoot').textContent='';}
 const fn=d.function||{},im=d.image||{},vi=d.video||{};
 const steps=[
  ['扫描',s.scan_time,true],['分析',a.elapsed_ms?secs(a.elapsed_ms):'—',true],['函数',fn.elapsed_ms?secs(fn.elapsed_ms):'—',true],
  ['图片',(im.source==='arkcli'||im.source==='api'?'Seedream':'本地')+(im.elapsed_ms?' '+secs(im.elapsed_ms):''),true],
  ['视频',vi.duration?vi.duration+' 秒':'—',!!d.video],['页面',tm||'已更新',true]
 ];
 q('dPipe').innerHTML=steps.map(([k,v,ok])=>`<span class="${ok?'':'off'}"><i></i><b>${E(k)}</b><em>${E(v)}</em></span>`).join('');
 vdRenderArch();
}
function vdRenderArch(){
 const box=q('dArch'); const days=(vd.index&&vd.index.days)||[];
 if(!days.length){box.innerHTML='<span>数据存档：每天自动累积</span>';return;}
 box.innerHTML='<span>往期存档</span>'+days.slice(0,10).map(x=>`<button class="${vd.archDate===x.date?'on':''}" onclick="vdPick('${E(x.file)}','${E(x.date)}')">${E(x.date.slice(5).replace('-','.'))} · ${x.changes} 个更新</button>`).join('')+'<span class="dtodaytag">每日 15:50 自动更新</span>';
}
window.vdPick=async function(file,date){
 try{const r=await fetch('./data/value-daily/'+file+'?t='+Date.now(),{cache:'no-store'}); if(!r.ok)throw 0; const d=await r.json(); vd.archDate=date||d.date; vdRenderBoard(d); vdRenderTrack(); render(); }catch(e){}
};


function vdPhoneHist(hist){
 if(!hist||!hist.length)return '<text x="180" y="100" fill="#98a7b8" text-anchor="middle" font-size="13">暂无历史扫描记录</text>';
 const a=hist.slice(-7),base=155,plotH=104,x0=20,x1=340,step=(x1-x0)/a.length,bw=Math.min(34,step*.64),max=Math.max(1,...a.map(h=>Number(h.changes)||0));
 let out='<line x1="20" y1="155" x2="340" y2="155" stroke="#344353"/>';
 a.forEach((h,i)=>{let v=Number(h.changes)||0,x=x0+i*step+(step-bw)/2,hh=v/max*plotH,last=i===a.length-1,col=last?'#efc17e':'#34728b';
  out+='<rect x="'+x+'" y="'+(base-hh)+'" width="'+bw+'" height="'+hh+'" rx="3" fill="'+col+'"/><text x="'+(x+bw/2)+'" y="'+(base-hh-7)+'" fill="'+col+'" font-size="13" text-anchor="middle">'+v+'</text><text x="'+(x+bw/2)+'" y="174" fill="#a7b5c4" font-size="11" text-anchor="middle">'+E(h.label)+'</text>';
 });
 return '<text x="20" y="18" fill="#a7b5c4" font-size="12">最近 '+a.length+' 次扫描 · 有变化的项目</text>'+out+'<text x="340" y="196" fill="#efc17e" text-anchor="end" font-size="11">金色：选中日期的最新扫描</text>';
}

function vdHistSvg(hist){
 if(!hist||!hist.length)return '';
 const x0=60,x1=860,base=226,hmax=152,n=hist.length,max=Math.max(...hist.map(h=>h.changes),1),step=(x1-x0)/n,bw=Math.min(46,step-10);
 let sv=`<line x1="${x0}" y1="${base}" x2="${x1}" y2="${base}" stroke="#344353" stroke-width="1"/>`;
 hist.forEach((h,i)=>{const x=x0+i*step+(step-bw)/2,hh=Math.max(3,hmax*h.changes/max),last=i===n-1,col=last?'#efc17e':'#2b5f78';
  sv+=`<rect x="${x.toFixed(1)}" y="${(base-hh).toFixed(1)}" width="${bw.toFixed(1)}" height="${hh.toFixed(1)}" rx="3" fill="${col}" opacity="${last?1:.88}" style="transform-origin:${(x+bw/2).toFixed(1)}px ${base}px;animation:vdbar .75s cubic-bezier(.2,.8,.2,1) both;animation-delay:${i*60}ms"/>`;
  sv+=`<text x="${(x+bw/2).toFixed(1)}" y="${(base-hh-8).toFixed(1)}" fill="${last?'#efc17e':'#8fb3c7'}" font-size="13" text-anchor="middle">${h.changes}</text>`;
  sv+=`<text x="${(x+bw/2).toFixed(1)}" y="${base+22}" fill="${last?'#efc17e':'#8899aa'}" font-size="12" text-anchor="middle">${E(h.label)}</text>`;
  if(last)sv+=`<text x="${(x+bw/2).toFixed(1)}" y="${base+42}" fill="#efc17e" font-size="12" text-anchor="middle">今天</text>`;
 });
 sv+=`<text x="${x0}" y="22" fill="#98a7b8" font-size="12">每次扫描发现的变化数（近 ${n} 次）</text>`+`<text x="${x1}" y="22" fill="#efc17e" font-size="12" text-anchor="end">今天的扫描 · ${hist[n-1].at}</text>`;
 return sv;
}
window.dailyTrack=function(){
 stop();
 const d=vd.data; if(!d){setHead('今日扫描正在读取','每日自动更新');q('visual').innerHTML='<div class="chart">正在读取今天的公开扫描与方舟分析…</div>';return;}
 const s=d.scan,a=d.analysis||{},hist=s.history||[];
 setHead(a.headline||`今天，${s.changes_today} 个项目有新提交`,'每日扫描 · '+d.date.replace(/-/g,'.')+' · 第 '+s.scans_total+' 次');
 const active=s.active||[];
 const topNames=active.slice(0,2).map(x=>x.name).join('、')+(active.length>2?' 等':'');
 q('visual').innerHTML=`
  <div class="numbers"><strong class="old">${s.repos_seen}</strong><span>个公开仓库</span><span>→</span><strong class="now" id="vdBig">${s.changes_today}</strong><span>个项目今天有新提交</span><span class="delta">${d.date.slice(5).replace('-','.')} ${s.scan_time}</span></div>
  <div class="chart" style="min-height:220px"><svg id="vdHist" viewBox="0 0 900 268"></svg></div>
  <div class="states">
   <div><small>今日扫描</small><b style="color:var(--gold)">${s.changes_today} 个有新提交</b><small>${s.repos_seen} 个仓库 · ${s.unchanged} 个未变</small></div>
   <div><small>活跃焦点</small><b style="color:var(--blue)">${E(topNames||'暂无线索')}</b><small>共 ${active.length} 个项目</small></div>
   <div><small>外部线索</small><b style="color:var(--green)">${d.signals.total} 条</b><small>${Object.keys(d.signals.sources||{}).join(' / ')}</small></div>
   <div><small>方舟判断</small><b style="color:#b6a4ef">${E(a.verdict||'待观察')}</b><small>${a.source==='fallback'?'本地规则':'火山方舟'}${tokens(a)?' · '+tokens(a)+' tokens':''}</small></div>
  </div>`;
 const sv=q('vdHist'); if(sv){const phone=matchMedia('(max-width:760px)').matches;sv.setAttribute('viewBox',phone?'0 0 360 205':'0 0 900 268');if(phone)sv.classList.add('phoneHist02');sv.innerHTML=phone?vdPhoneHist(hist):vdHistSvg(hist);}
 footer(`公开 GitHub 扫描：${s.repos_seen} 个仓库 · ${s.changes_today} 个项目有新提交 · 代码更新 ≠ 成果已兑现`);
 insight(a.headline||'今日变化',a.summary||'','查看今日依据','vdShowEvidence()');
 q('replay').onclick=()=>{const el=q('vdBig');if(!el){window.dailyTrack();return}const target=s.changes_today,t0=performance.now(),dur=650;
  function tick(t){const p=Math.min(1,Math.max(0,(t-t0)/dur));el.textContent=Math.round(target*p);if(p<1)requestAnimationFrame(tick)}requestAnimationFrame(tick);};
};
window.vdShowEvidence=function(){
 const d=vd.data; if(!d)return; const s=d.scan,a=d.analysis||{};
 const repos=(s.active||[]).map(x=>`<p><a href="${E(x.url)}" target="_blank" rel="noopener">${E(x.name)}</a> · ${E(x.label)}（${E(x.time)}）<br><small>${E(x.desc)}</small></p>`).join('');
 const sig=(d.signals.top||[]).slice(0,3).map(x=>`<p><a href="${E(x.url)}" target="_blank" rel="noopener">${E(x.title)}</a><br><small>${E(x.source)} · ${E(x.region)}</small></p>`).join('');
 show(`<h2>${E(d.date)} 今日势能依据</h2><p>${E(a.summary||'')}</p>
  <h3>今日扫描</h3><p>第 ${s.scans_total} 次扫描，${E(s.scan_time)} 完成；扫描 ${s.repos_seen} 个公开仓库，发现 ${s.changes_today} 个有新提交，${s.unchanged} 个无变化。代码更新只代表在推进，不等于功能已经上线或产生收益。</p>${repos}
  <h3>火山方舟 · 今日解读</h3><p>${E(a.engine||'火山方舟')}${tokens(a)?` · ${tokens(a)} tokens`:''}${a.elapsed_ms?` · ${secs(a.elapsed_ms)}`:''}；判断：${E(a.verdict||'')}；结论：${E(a.source==='fallback'?'本地规则':'模型基于公开事实的克制解读')}。</p>
  <h3>外部线索样例</h3>${sig||'<p>暂无</p>'}
  <h3>每日图片与短片</h3><p>主视觉：${E(d.image&&d.image.model||'—')}；短片：${E(d.video&&d.video.engine||'—')}。所有内容按日归档在 <code>data/value-daily/</code>。</p>
  <p><small>自动生成：scripts/value_daily.py · 每日 15:50 由函数流水线重新计算。</small></p>`);
};

async function vdLoad(){
 try{
  const [r1,r2]=await Promise.all([fetch('./data/value-daily.json?t='+Date.now(),{cache:'no-store'}),fetch('./data/value-daily/index.json?t='+Date.now(),{cache:'no-store'}).catch(()=>null)]);
  if(!r1.ok)throw new Error('HTTP '+r1.status);
  const d=await r1.json(); vd.data=d; vd.archDate=d.date;
  if(r2&&r2.ok){try{vd.index=await r2.json()}catch(e){}}
  vdRenderBoard(d);
 }catch(e){
  vd.err=e.message||'读取失败';
  q('dKicker').textContent='今日数据暂未读取'; q('dHeadline').textContent='今日势能数据读取失败'; q('dSummary').textContent='可能是网络或静态数据尚未发布，请刷新重试。'; q('dHeadline').classList.remove('dloading'); q('dSummary').classList.remove('dloading');
 }
 try{window.dailyTrack&&window.dailyTrack()}catch(e){console.warn('dailyTrack',e)}
 try{render()}catch(e){console.warn('render after daily',e)}
}
const phoneQuery=matchMedia('(max-width:760px)');if(phoneQuery.addEventListener)phoneQuery.addEventListener('change',()=>{if(typeof tab!=='undefined'&&tab===0&&view===0&&vd.data)window.dailyTrack()});
vdLoad();
})();
