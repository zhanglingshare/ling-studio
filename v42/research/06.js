/* 06 · 让儿子爱上数学
 * 数据源：v42/data/math-project/latest.json（+ 内嵌最新快照兜底）
 * 实时更新：每 30s 轮询静态快照；密码门后读取 GitHub main 最新提交
 * 导出视频：复用 movie-kit.js（WebCodecs 本地逐帧渲染，不调用模型）
 */
(function(){
  'use strict';

  var $ = function(s, root){ return (root || document).querySelector(s); };
  var $$ = function(s, root){ return Array.prototype.slice.call((root || document).querySelectorAll(s)); };
  var PASS_HASH = '53b041daec408324d69ffa5390857ca5b46fbae2f73dee5d6756c8ebbc0cf816';
  var SESSION_KEY = 'ling06.liveUnlocked.v1';

  var FALLBACK = {
      "schema": "ling.math.project.live.v1",
      "project": "峰玮的数学世界",
      "repo": "zhanglingshare/grade7-math-visualized",
      "branch": "main",
      "updated_at": "2027-01-01T09:40:00+08:00",
      "source": "github_snapshot",
      "baseline": {
          "commit": "00714f6",
          "title": "ch1: 第一章12关底图按CC0真实资产+HDRI新管线重渲，叠层统一为暖色卡片；第一至六章全部更新",
          "time": "2027-01-01T08:17:50+08:00"
      },
      "stats": {
          "labs14": 45,
          "chapter5": 19,
          "chapter5Scenes": 12,
          "chapter5Links": 48,
          "chapter6": 12,
          "chapter6Mistakes": 11,
          "chapter6Papers": 10,
          "mistakes": 60,
          "everydayChapters": 6
      },
      "links": {
          "portal": "https://zhanglingshare.github.io/grade7-math-visualized/",
          "hub": "https://zhanglingshare.github.io/grade7-math-visualized/hub.html",
          "chapter5": "https://zhanglingshare.github.io/grade7-math-visualized/lin-classroom/ct1128-chapter5/",
          "chapter5Challenge": "https://zhanglingshare.github.io/grade7-math-visualized/lin-classroom/ct1128-chapter5/challenge.html",
          "chapter6": "https://zhanglingshare.github.io/grade7-math-visualized/lin-classroom/ct1212-chapter6/",
          "chapter63d": "https://zhanglingshare.github.io/grade7-math-visualized/lin-classroom/ct1217-chapter6-3d/",
          "semester1": "https://zhanglingshare.github.io/grade7-math-visualized/lin-classroom/semester1/",
          "mistakes": "https://zhanglingshare.github.io/grade7-math-visualized/lin-classroom/mistakes/",
          "everyday": "https://zhanglingshare.github.io/grade7-math-visualized/lin-classroom/everyday/",
          "engine": "https://zhanglingshare.github.io/grade7-math-visualized/learning-engine-fengwei/",
          "repo": "https://github.com/zhanglingshare/grade7-math-visualized"
      },
      "releases": [
          {
              "id": "ch6",
              "tag": "最新上线",
              "title": "第六章 · 几何图形初步",
              "sub": "12 个生活实验 · 11 道易错题 · 两卷 10 道几何讲题",
              "note": "折纸盒 / 转积木 / 打印零件等生活场景，拖一拖看几何关系",
              "image": "./06-assets/ch6-home.jpg",
              "url": "https://zhanglingshare.github.io/grade7-math-visualized/lin-classroom/ct1212-chapter6/",
              "kind": "thumb",
              "time": "2027-01-01"
          },
          {
              "id": "ch5",
              "tag": "第五章重做",
              "title": "第五章 · 一元一次方程",
              "sub": "解方程实验室 19 关 · 应用题实验室 5 个场景",
              "note": "7 个小节 · 48 条题目直达 · 全章易错题与期末卷一/卷二",
              "image": "./06-assets/ch5-home.jpg",
              "url": "https://zhanglingshare.github.io/grade7-math-visualized/lin-classroom/ct1128-chapter5/",
              "kind": "thumb",
              "time": "2027-01-01"
          },
          {
              "id": "hub",
              "tag": "总入口",
              "title": "峰玮的数学世界 · Hub",
              "sub": "六章同步 · 期末讲题 · 易错复习 · 生活里的数学",
              "note": "第五章 19 个真实场景 · 第六章从生活出发",
              "image": "./06-assets/hub-home.jpg",
              "url": "https://zhanglingshare.github.io/grade7-math-visualized/hub.html",
              "kind": "thumb",
              "time": "2027-01-01"
          },
          {
              "id": "everyday6",
              "tag": "生活数学",
              "title": "生活里的数学 · 第六章",
              "sub": "桌面上的钟：从 3 点拨到 3 点半，夹角为什么不是直角？",
              "note": "七上六章 · 可拖动实物实验 · 同步板书 · 易错对照",
              "image": "./06-assets/everyday6.jpg",
              "url": "https://zhanglingshare.github.io/grade7-math-visualized/lin-classroom/everyday/?c=6",
              "kind": "thumb",
              "time": "2027-01-01"
          },
          {
              "id": "mistakes",
              "tag": "易错复习",
              "title": "易错题复习 · 60 题",
              "sub": "手动实操 + 原题讲解 + 情境试算",
              "note": "动手拆箱、追分、算球费 · 覆盖六章 60 道易错题",
              "image": "./06-assets/mistakes.jpg",
              "url": "https://zhanglingshare.github.io/grade7-math-visualized/lin-classroom/mistakes/",
              "kind": "thumb",
              "time": "2027-01-01"
          }
      ],
      "commits": [
          {
              "hash": "00714f6",
              "time": "2027-01-01T08:17:50+08:00",
              "tag": "第一章 · 3D重渲",
              "msg": "第一章 12 关底图按 CC0 真实资产 + HDRI 新管线重渲，叠层统一为暖色卡片"
          },
          {
              "hash": "b34497e",
              "time": "2027-01-01T07:10:06+08:00",
              "tag": "第二至四章 · 3D",
              "msg": "第二至四章实验室共 33 关升级为本地 Blender 渲染真实 3D 生活/工程场景，叠加暖色读数卡与选项卡"
          },
          {
              "hash": "9a27aae",
              "time": "2027-01-01T04:42:46+08:00",
              "tag": "第一章 · 3D",
              "msg": "第一章有理数实验室 12 关升级为本地 Blender 渲染的真实 3D 生活场景，SVG 交互层叠加读数与数卡"
          },
          {
              "hash": "12e5a09",
              "time": "2027-01-01T03:36:17+08:00",
              "tag": "第一章 · 场景化",
              "msg": "第一章实验室 5 个抽象关卡重画为真实场景：超市冷冻柜、冷库大门、冷链车、湖盆剖面、教室猜数"
          },
          {
              "hash": "1cf2dd0",
              "time": "2027-01-01T02:41:35+08:00",
              "tag": "第一至四章 · 重做",
              "msg": "第一至四章按第五章暖色新形式重做：新增有理数/运算/代数式/整式四个生活场景实验室，共 45 关"
          },
          {
              "hash": "a99bc4c",
              "time": "2027-01-01T02:13:07+08:00",
              "tag": "第六章 · 最新",
              "msg": "第六章只保留认识几何体与三种学习方式：12 个生活实验、11 道易错题、两卷 10 道几何讲题"
          },
          {
              "hash": "ddecd09",
              "time": "2027-01-01T02:12:35+08:00",
              "tag": "生活数学",
              "msg": "生活里的数学按章节收口：带 ?c=N 进入时只用本章实验，第五章回本课改回新第五章首页"
          },
          {
              "hash": "d4db7cc",
              "time": "2027-01-01T02:05:49+08:00",
              "tag": "第五章 · 新课表",
              "msg": "第五章入口页补回小节与逐题导航：5.1.1–5.3 共 7 个小节、48 条题目直达"
          },
          {
              "hash": "9a88bc9",
              "time": "2027-01-01T01:51:50+08:00",
              "tag": "第五章 · 19关",
              "msg": "解方程实验室补 3 关到 19 关：概念辨析、合唱节括号前变号、零件车间分数分子去分母"
          },
          {
              "hash": "486fab6",
              "time": "2026-12-31T22:43:01+08:00",
              "tag": "第五章 · 换新",
              "msg": "第五章旧课堂彻底下线，入口改暖色新卡片页：生活里的数学·解方程实验室·应用题实验室·易错题·期末卷"
          }
      ]
  };

  var EV = [
    {id:'interleave',label:'交错练习 · 初中数学',short:'交错练习',d:0.83,lo:null,hi:null,tag:'初中 RCT',measure:'d',color:'#f2c36a',
      title:'交错练习 vs 分块练习',
      desc:'54 个七年级班级的随机对照试验：1 个月后混合练习 61% vs 分块练习 38%（d=0.83）；另一项研究 72% vs 38%（d=1.05）。对应 06 的 EXP-02 与训练大厅混合出题。',
      src:'Rohrer et al. 2020 · JEP: Applied（ERIC 全文）'},
    {id:'ai',label:'AI 辅导 · 跨学科物理',short:'AI 辅导',d:0.63,lo:null,hi:null,tag:'物理 · 机制借鉴',measure:'≈SD',color:'#b5a1ff',
      title:'AI 辅导：逐步引导 + 独立复测',
      desc:'Kestin et al.：AI 辅导大学物理，中位学习增益超过 2 倍、约 0.63 SD；49 分钟 vs 约 60 分钟，参与与动机更高。非初中数学证据，只借机制：不直接给答案，梯度提示 + 独立复测。',
      src:'Kestin et al. 2024/2025 · Scientific Reports（物理 · 跨学科机制借鉴）'},
    {id:'coop',label:'合作学习 · 数学',short:'合作学习',d:0.59,lo:0.38,hi:0.80,tag:'数学元分析',measure:'d',color:'#f2c36a',
      title:'数学合作学习：共同目标 + 角色分工',
      desc:'26 项数学合作学习研究：学业成绩 d=0.59 [0.38, 0.80]，学习态度 d=0.16。对应好友世界·双轨同频：角色分工、共同目标、服务器结算，而不是“两个人一起看屏幕”。',
      src:'Üstün & Eryılmaz 2014 · ERIC EJ1060189'},
    {id:'worked',label:'正确范例学习',short:'正确范例',d:0.48,lo:0.36,hi:0.60,tag:'学习科学',measure:'g',color:'#65e6f5',
      title:'正确范例优于错误/混合范例',
      desc:'55 项研究、181 个效应量的元分析：正确范例 g=0.48 [0.36, 0.60]；正确范例优于错误/混合范例，叠加自我解释提示反而出现负向调节。对应爸爸动作：先看对一题，再渐隐仿做。',
      src:'Barbieri et al. 2023 · Educational Psychology Review'},
    {id:'scaffold',label:'有支架的数学游戏',short:'有支架数学游戏',d:0.40,lo:null,hi:null,tag:'游戏 · 机制借鉴',measure:'d',color:'#65e6f5',
      title:'游戏不是魔法，支架才是',
      desc:'游戏化学习总体效应不大，但有教学支架的数学游戏 d≈0.40（Wouters 2013 综述）。清晰目标、挑战—技能平衡、及时反馈与教学支架，缺一个都可能只剩热闹。',
      src:'Wouters et al. 2013 综述 · Frontiers 2022'},
    {id:'failure',label:'生产性失败',short:'先失败再讲',d:0.36,lo:0.20,hi:0.51,tag:'学习科学元分析',measure:'d',color:'#65e6f5',
      title:'先尝试，再接受讲解',
      desc:'166 项对比、12,000+ 人：先尝试再接受讲解，概念理解与迁移 d=0.36 [0.20, 0.51]；高保真条件下最高 d=0.58。对应 EXP-01「先试后讲 vs 先看范例」。',
      src:'Sinha & Kapur 2021 · Educational Psychology Review'},
    {id:'game',label:'游戏化数学（总体）',short:'游戏化数学',d:0.13,lo:0.02,hi:0.24,tag:'数学元分析',measure:'d',color:'#65e6f5',
      title:'游戏化数学：小效应，不是万灵药',
      desc:'24 项研究：游戏化数学干预 d=0.13 [0.02, 0.24]，属于小效应。对应 06 底线：不拿“孩子爱玩”替代学习证据，每轮实验都看真实迁移。',
      src:'Tokac et al. 2019 · Journal of Computer Assisted Learning'},
    {id:'mindset',label:'成长型思维 · 九年级',short:'成长型思维',d:0.11,lo:null,hi:null,tag:'全国实验',measure:'SMD',color:'#7de3b0',
      title:'成长型思维：小幅但真实的改变',
      desc:'12,000+ 九年级学生全国实验：低成就组核心课 GPA +0.10（SMD 0.11），10 年级选修高阶数学 +3%；高成就组分数不变但更愿选难课；效果依赖学校同伴规范。对应：表扬策略与坚持，不贴“聪明/笨”标签。',
      src:'Yeager et al. 2019 · Nature'}
  ];

  var DAD = [
    {t:'先试后讲',d:'给他 15 分钟独立卡住，再一起复盘；别抢过笔先讲。',e:'生产性失败',ev:'d=0.36'},
    {t:'正确范例渐隐',d:'先完整示范一题 → 一起做一题 → 他自己做一题；不想明白不求妙解。',e:'范例学习',ev:'g=0.48'},
    {t:'交错 + 隔周复测',d:'别按同一题型一口气刷 20 题；隔周混着测，逼他先判断“这是哪类”。',e:'初中数学 RCT',ev:'d=0.83'},
    {t:'AI 只做脚手架',d:'向林老师要“提示”而不是“答案”；每次求助后必须做一道独立复测。',e:'AI 辅导 · 物理',ev:'≈0.63 SD'},
    {t:'表扬策略与坚持',d:'说“你换了第二种方法，还卡住没放弃”，不说“你真聪明”。',e:'成长型思维',ev:'SMD 0.11'},
    {t:'给选择权',d:'今天先玩哪关、想用哪种方法，让他选；只在安全边界内给自主。',e:'自我决定 · 自主支持',ev:'r≈.23'},
    {t:'给真实搭子',d:'和同学合作通关，而不是在旁边抢答；每轮换角色、共同结算。',e:'合作学习',ev:'d=0.59'},
    {t:'生活建模',d:'超市比价、电话计费、游戏伤害公式，都是“先猜再算”的流动题。',e:'迁移与意义',ev:'机制借鉴'}
  ];

  var PLAYS = [
    {t:'出题家模式',n:'01 · 输出倒逼理解',d:'让峰玮出 1 道有陷阱的题考爸爸；<b>他必须同时给出标准答案、错误答案和错因</b>。出题比刷题更能暴露“到底懂没懂”。'},
    {t:'一题多解拍卖会',n:'02 · 发散再收敛',d:'同一方程用 3 种方法解；<b>方法越不同越值钱</b>，最后评“最优雅思路”和“最容易错的一步”，不评谁算得快。'},
    {t:'15 分钟先失败挑战',n:'03 · 生产性失败',d:'计时 15 分钟独立闯，卡住只写“我卡在哪一步”；<b>先失败再给提示</b>，结束后重做一道同类题验证真的会了。'},
    {t:'错题博物馆',n:'04 · 提取与反思',d:'每周只选 1 道“最有价值的错题”入馆，亲自写一句错因与“下次信号”；<b>月底重展再做一遍</b>，对了才撤展。'},
    {t:'真实数据实验室',n:'05 · 跨学科建模',d:'用零花钱、步数、游戏伤害公式建一次函数/方程，<b>算给爸爸看并预测下一周</b>；算错不可怕，敢用模型才重要。'},
    {t:'规则共创官',n:'06 · 自主与元认知',d:'让峰玮改一条规则（提示次数/奖励方式/失败惩罚），<b>先写下预测再试玩一轮</b>：更想学了吗？还是只是更容易赢？'}
  ];

  var FW = [
    {n:'01 / LIVE',t:'上线即实拍',d:'每次数学项目有新提交，首屏自动更新真实缩略图、上线时间与验收状态；没有实拍，不允许进馆。'},
    {n:'02 / SIGNAL',t:'成长信号',d:'只保留 6 个轻量信号：主动回来、卡住坚持、提示依赖、错因分布、一周后迁移、能否讲清。数据只在本机，由峰玮自愿导出摘要，公开页不展示。'},
    {n:'03 / REVIEW',t:'15 分钟周复盘',d:'父子一起看：这周什么最好玩？哪一关最难？爸爸只问三个问题——“你用了什么办法”“哪里卡住”“下次先做什么”，不趁机说教。'},
    {n:'04 / EXPERIMENT',t:'单变量实验',d:'一周只改一个玩法，提前写清预测与判据。先跑 EXP-01 先试后讲，再跑 EXP-02 交错练习，最后试 EXP-03 周末出题家。'},
    {n:'05 / EVIDENCE',t:'证据评审',d:'对照原始目标：是“更愿意想、更敢试、更能讲清”，还是只变得更热闹？看一周后迁移题，不看当天分数和刷题量。'},
    {n:'06 / LIVE OR KILL',t:'上线或下架',d:'有增益才进主页并保留；两轮无改善就撤回，不恋战。06 的判断不是“爸爸觉得好”，而是可观察的小样本变化。'}
  ];

  var state = {
    snapshot:null, live:null, current:null, sourceLabel:'内嵌快照',
    unlocked:false, pendingGithub:false, githubBusy:false, loading:false,
    firstApplied:false, activeEvidence:'interleave', activeFw:0,
    lastErrLog:0, lbIndex:0, countersDone:false
  };

  /* ---------------- utils ---------------- */
  function clone(o){ return JSON.parse(JSON.stringify(o)); }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function pad2(n){ return n<10?'0'+n:''+n; }
  function fmtTime(iso){
    if(!iso) return '';
    var d = new Date(iso);
    if(isNaN(d.getTime())) return String(iso);
    var u = new Date(d.getTime()+8*3600000);
    return u.getUTCFullYear()+'-'+pad2(u.getUTCMonth()+1)+'-'+pad2(u.getUTCDate())+' '+pad2(u.getUTCHours())+':'+pad2(u.getUTCMinutes());
  }
  function shortTime(iso){
    var s = fmtTime(iso); return s ? s.slice(11) : '';
  }
  function nowHM(){
    var d = new Date(); return pad2(d.getHours())+':'+pad2(d.getMinutes())+':'+pad2(d.getSeconds());
  }
  function normData(d){
    if(!d || !d.baseline || !d.releases) return null;
    var out = clone(d);
    out.stats = out.stats || {};
    out.links = out.links || {};
    out.commits = Array.isArray(out.commits) ? out.commits : [];
    out.releases = Array.isArray(out.releases) ? out.releases : [];
    return out;
  }
  function dataKey(d){
    if(!d) return '';
    return [d.baseline && d.baseline.commit, d.updated_at, (d.commits||[]).length].join('|');
  }
  function truncate(s,n){ s=String(s||''); return s.length>n ? s.slice(0,n)+'…' : s; }

  var toastTimer = null;
  function toast(msg){
    var t = $('#toast'); if(!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ t.classList.remove('show'); }, 2600);
  }
  function addSyncLog(msg, cls){
    var box = $('#syncLog'); if(!box) return;
    var row = document.createElement('div');
    var tm = document.createElement('time'); tm.textContent = nowHM();
    var sp = document.createElement('span'); sp.textContent = msg; if(cls) sp.className = cls;
    row.appendChild(tm); row.appendChild(sp);
    box.appendChild(row);
    while(box.children.length > 24) box.removeChild(box.firstChild);
    box.scrollTop = box.scrollHeight;
  }
  function addConsoleLog(msg, cls){
    var box = $('#consoleLog'); if(!box) return;
    var row = document.createElement('div');
    var tm = document.createElement('time'); tm.textContent = nowHM(); tm.style.color = 'var(--dim)'; tm.style.marginRight = '8px';
    var sp = document.createElement('span'); sp.textContent = msg; if(cls) sp.className = cls;
    row.appendChild(tm); row.appendChild(sp);
    box.appendChild(row);
    while(box.children.length > 40) box.removeChild(box.firstChild);
    box.scrollTop = box.scrollHeight;
  }
  function setPill(kind, text){
    var pill = $('#syncPill'); if(!pill) return;
    pill.classList.remove('busy','warn'); if(kind) pill.classList.add(kind);
    var tx = $('#syncPillText'); if(tx) tx.textContent = text;
  }
  function setRadarState(text, warn){
    var el = $('#radarState'); if(!el) return;
    el.classList.toggle('warn', !!warn);
    var sp = el.querySelector('span'); if(sp) sp.textContent = text;
  }

  /* ---------------- data binding ---------------- */
  function metricEls(){ return $$('.metric .num'); }
  function setMetrics(stats){
    var vals = [stats.actions, stats.chapter5, stats.coopWaves, stats.exercises];
    metricEls().forEach(function(el,i){
      if(vals[i] == null) return;
      var suffix = el.getAttribute('data-suffix') || '';
      el.setAttribute('data-count', vals[i]);
      el.textContent = vals[i] + suffix;
    });
  }
  function animateCounters(){
    if(state.countersDone) return; state.countersDone = true;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    metricEls().forEach(function(el){
      var target = parseFloat(el.getAttribute('data-count'));
      if(!isFinite(target)) return;
      var suffix = el.getAttribute('data-suffix') || '';
      if(reduced){ el.textContent = target + suffix; return; }
      var dur = 1000, t0 = performance.now();
      function step(now){
        var p = Math.min(1, (now-t0)/dur);
        var e = 1 - Math.pow(1-p, 3);
        el.textContent = Math.round(target*e) + suffix;
        if(p < 1) requestAnimationFrame(step); else el.textContent = target + suffix;
      }
      el.textContent = '0' + suffix;
      requestAnimationFrame(step);
    });
  }

  function renderShowcase(data){
    var grid = $('#showcaseGrid'); if(!grid) return;
    var rels = data.releases || [];
    var classes = ['wide','small','small','half','half'];
    grid.innerHTML = rels.map(function(r,i){
      var cls = classes[i] || 'half';
      var tagCls = (r.kind === 'video' || i === 0) ? ' tag gold' : ' tag';
      var play = r.kind === 'video' ? '<span class="play" aria-hidden="true">▶</span>' : '';
      return '<button type="button" class="rel-card '+cls+'" data-rel="'+i+'" aria-label="查看实拍：'+esc(r.title)+'">'+
        '<img src="'+esc(r.image)+'" alt="'+esc(r.title)+' 线上实拍" loading="'+(i===0?'eager':'lazy')+'" onerror="this.style.opacity=.25">'+
        '<span class="'+tagCls.trim()+'">'+esc(r.tag||'实拍')+'</span>'+
        '<span class="open-arrow" aria-hidden="true">↗</span>'+ play +
        '<span class="cap"><span class="t">'+esc(r.title)+'</span><span class="s">'+esc(r.sub||'')+'</span><span class="m">'+esc((r.note||'')+(r.time?' · '+r.time:''))+'</span></span>'+
      '</button>';
    }).join('');
    // spans inside button need block display
    $$('.rel-card .cap > span', grid).forEach(function(s){ s.style.display = 'block'; });
    $$('.rel-card', grid).forEach(function(btn){
      btn.addEventListener('click', function(){ openLightbox(parseInt(btn.getAttribute('data-rel'),10) || 0); });
    });
  }

  function renderCommits(data){
    var box = $('#commitList'); if(!box) return;
    var cs = data.commits || [];
    box.innerHTML = cs.map(function(c,i){
      var badge = c.tag ? '<span class="badge">'+esc(c.tag)+'</span>' : '';
      var tm = shortTime(c.time);
      return '<div class="commit-item">'+
        '<div class="commit-time">'+esc(tm || (i===0?'最新':'—'))+'</div>'+
        '<div class="commit-body"><b>'+esc(c.msg||'')+'</b>'+
        '<div class="meta">'+badge+'<span class="hash">'+esc(c.hash||'')+'</span><span>'+(i===0?'HEAD':'main')+'</span></div></div>'+
      '</div>';
    }).join('');
  }

  function renderTicker(data){
    var box = $('#tickerTrack'); if(!box) return;
    var cs = (data.commits || []).slice(0, 6);
    var items = cs.map(function(c){
      return '<span><i></i><b>'+esc(c.hash||'')+'</b> '+esc(truncate((c.msg||'').split(/[，,：:；;]/)[0], 28))+'</span>';
    });
    if(!items.length) items = ['<span><i></i><b>数学项目</b> 等待下一次提交</span>'];
    box.innerHTML = items.join('') + items.join('');
  }

  function applyData(data, sourceLabel, opts){
    opts = opts || {};
    data = normData(data); if(!data) return;
    state.current = data;
    state.sourceLabel = sourceLabel || state.sourceLabel;
    var b = data.baseline || {}, s = data.stats || {};
    var isGithub = sourceLabel === 'GitHub 实时';
    var snap = state.snapshot || data;

    var baseCommit = $('#baseCommit'); if(baseCommit) baseCommit.textContent = b.commit || '—';
    var baseTime = $('#baseTime'); if(baseTime) baseTime.textContent = fmtTime(b.time || data.updated_at);
    var snapTime = $('#snapTime'); if(snapTime) snapTime.textContent = fmtTime(data.updated_at) + (isGithub ? ' · 已实时刷新' : '');
    var commitHash = $('#commitHash'); if(commitHash) commitHash.textContent = b.commit || '—';
    var commitTitle = $('#commitTitle'); if(commitTitle) commitTitle.textContent = b.title || '—';
    var commitTime = $('#commitTime'); if(commitTime) commitTime.textContent = fmtTime(b.time || data.updated_at);
    var commitSource = $('#commitSource');
    if(commitSource) commitSource.textContent = isGithub ? '数据源：GitHub main 实时读取' : '数据源：' + (state.sourceLabel || '静态快照') + ' · 每 30s 自动核对';
    var footUpdated = $('#footUpdated'); if(footUpdated) footUpdated.textContent = '数据快照：' + fmtTime(data.updated_at) + ' · ' + (b.commit || '') + ' · ' + (isGithub ? 'GitHub 实时' : '静态快照');

    // console current
    var cc = $('#consoleCommit'); if(cc) cc.textContent = (b.commit || '') + ' · ' + (b.title || '');
    var cm = $('#consoleMeta'); if(cm) cm.textContent = fmtTime(b.time || data.updated_at) + ' · ' + (isGithub ? 'GitHub 实时读取' : '静态快照') + ' · 快照更新 ' + fmtTime(data.updated_at);

    // metrics
    if(!state.firstApplied){
      setMetrics(s);
      state.firstApplied = true;
    } else if(!opts.keepMetrics){
      setMetrics(s);
    }
    var m06a=$('#m06Actions'),m06c=$('#m06Chapter5'),m06x=$('#m06Chapter6'),m06l=$('#m06Labs14');
    if(m06a&&s.actions!=null)m06a.textContent=s.actions;
    if(m06c&&s.chapter5!=null)m06c.textContent=s.chapter5;
    if(m06x&&s.chapter6!=null)m06x.textContent=s.chapter6;
    if(m06l&&s.labs14!=null)m06l.textContent=s.labs14;

    // integrity strip labels from stats where available
    var integ = $$('.integrity');
    if(integ.length >= 4){
      var checks = String(s.checks || '');
      var tr = (checks.match(/verify_train\s+([\d]+\/[\d]+)/) || [])[1];
      var co = (checks.match(/verify_coop\s+([\d]+\/[\d]+)/) || [])[1];
      var ai = (checks.match(/verify_ai\s+([\d]+\/[\d]+)/) || [])[1];
      if(tr) integ[0].querySelector('b').textContent = tr.replace('/', ' / ');
      if(co) integ[1].querySelector('b').textContent = co.replace('/', ' / ');
      if(ai) integ[2].querySelector('b').textContent = ai.replace('/', ' / ');
      integ[3].querySelector('b').textContent = (data.branch || 'main') + ' ' + (b.commit || '');
      integ[3].querySelector('span').textContent = fmtTime(b.time || data.updated_at) + ' · 公开仓库';
    }

    renderShowcase(data);
    renderCommits(data);
    renderTicker(data);
    if(isGithub) syncConsole();
  }

  /* ---------------- lightbox ---------------- */
  function openLightbox(i){
    var rels = (state.current && state.current.releases) || [];
    if(!rels.length) return;
    state.lbIndex = (i + rels.length) % rels.length;
    var r = rels[state.lbIndex];
    $('#lbTitle').textContent = r.title || '真实上线实拍';
    $('#lbCount').textContent = (state.lbIndex+1) + ' / ' + rels.length;
    var img = $('#lbImg'); img.src = r.image; img.alt = (r.title || '') + ' 线上实拍';
    var desc = $('#lbDesc'); desc.innerHTML = '';
    desc.appendChild(document.createTextNode((r.sub ? r.sub + ' · ' : '') + (r.note ? r.note + ' · ' : '') + '实拍非概念图 · 实拍时间 ' + (r.time || '—') + ' · 来源：线上页面真实截图  '));
    if(r.url){
      var a = document.createElement('a'); a.href = r.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = '打开线上页面 ↗';
      desc.appendChild(a);
    }
    openOverlay('lightbox');
  }
  function lbStep(d){ openLightbox(state.lbIndex + d); }

  /* ---------------- overlays ---------------- */
  function openOverlay(id){
    var el = document.getElementById(id); if(!el) return;
    el.classList.add('open'); document.body.style.overflow = 'hidden';
  }
  function closeOverlay(id){
    var el = document.getElementById(id); if(!el) return;
    el.classList.remove('open');
    if(!$$('.overlay.open').length) document.body.style.overflow = '';
  }

  /* ---------------- evidence chart ---------------- */
  function renderEvidenceDetail(){
    var e = EV.filter(function(x){ return x.id === state.activeEvidence; })[0] || EV[0];
    var ci = (e.lo != null && e.hi != null) ? '95% CI ['+e.lo.toFixed(2)+', '+e.hi.toFixed(2)+']' : (e.measure + ' · ' + e.tag);
    var box = $('#evidenceDetail'); if(!box) return;
    box.innerHTML = '<div><h4>'+esc(e.title)+' <span style="font-size:10px;color:var(--cyan);font-family:var(--mono);margin-left:6px">'+esc(e.tag)+'</span></h4>'+
      '<p>'+esc(e.desc)+'</p><div class="src">'+esc(e.src)+'</div></div>'+
      '<div class="val">'+e.d.toFixed(2)+'<small>'+esc(ci)+'</small></div>';
  }
  function selectEvidence(id){
    state.activeEvidence = id;
    $$('#evidenceChart .ev-row').forEach(function(g){
      var on = g.getAttribute('data-id') === id;
      var bg = g.querySelector('.row-bg'); if(bg) bg.setAttribute('fill', on ? 'rgba(101,230,245,.085)' : 'transparent');
      g.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    renderEvidenceDetail();
  }
  function buildEvidenceChart(){
    var host = $('#evidenceChart'); if(!host) return;
    var VW = 780, TOP = 34, RH = 42, PX = 224, PW = 498, END = PX + PW;
    var VH = TOP + EV.length*RH + 34;
    function xOf(d){ return PX + d*PW; }
    var parts = [];
    parts.push('<svg class="chart-svg" viewBox="0 0 '+VW+' '+VH+'" role="img" aria-label="证据效应量谱：8 项研究锚点">');
    parts.push('<defs><linearGradient id="evTrack" x1="0" x2="1"><stop offset="0" stop-color="rgba(125,208,228,.18)"/><stop offset="1" stop-color="rgba(242,195,106,.18)"/></linearGradient></defs>');
    [0,.2,.4,.6,.8,1].forEach(function(v){
      var x = xOf(v);
      parts.push('<line x1="'+x+'" y1="'+(TOP-12)+'" x2="'+x+'" y2="'+(TOP+EV.length*RH)+'" stroke="rgba(125,208,228,'+(v===0?.28:.1)+')" stroke-width="1" '+(v>0?'stroke-dasharray="2 5"':'')+'/>');
      parts.push('<text x="'+x+'" y="'+(TOP+EV.length*RH+20)+'" text-anchor="middle" font-size="10" fill="#5f7a8e" font-family="DejaVu Sans Mono,monospace">'+v.toFixed(1)+'</text>');
    });
    parts.push('<text x="'+PX+'" y="14" font-size="9.5" fill="#5f7a8e" font-family="DejaVu Sans Mono,monospace" letter-spacing=".06em">效应量 d / g / SMD（0 = 无差异）</text>');
    EV.forEach(function(e,i){
      var y0 = TOP + i*RH, yc = y0 + RH/2;
      var x = xOf(e.d);
      parts.push('<g class="ev-row" data-id="'+esc(e.id)+'" tabindex="0" role="button" aria-pressed="false" aria-label="'+esc(e.label+'，效应量 '+e.d.toFixed(2))+'">');
      parts.push('<rect class="row-bg" x="4" y="'+(y0+2)+'" width="'+(VW-8)+'" height="'+(RH-4)+'" rx="4" fill="transparent"/>');
      parts.push('<text x="196" y="'+(yc+4)+'" text-anchor="end" font-size="12" font-weight="600" fill="#dceef7">'+esc(e.label)+'</text>');
      parts.push('<line x1="'+PX+'" y1="'+yc+'" x2="'+END+'" y2="'+yc+'" stroke="rgba(125,208,228,.12)" stroke-width="2"/>');
      if(e.lo != null && e.hi != null){
        var x1 = xOf(e.lo), x2 = xOf(e.hi);
        parts.push('<line x1="'+x1+'" y1="'+yc+'" x2="'+x2+'" y2="'+yc+'" stroke="'+e.color+'" stroke-width="3" stroke-linecap="round" opacity=".5"/>');
        parts.push('<line x1="'+x1+'" y1="'+(yc-5)+'" x2="'+x1+'" y2="'+(yc+5)+'" stroke="'+e.color+'" stroke-width="1.6" opacity=".7"/>');
        parts.push('<line x1="'+x2+'" y1="'+(yc-5)+'" x2="'+x2+'" y2="'+(yc+5)+'" stroke="'+e.color+'" stroke-width="1.6" opacity=".7"/>');
      }
      parts.push('<circle cx="'+x+'" cy="'+yc+'" r="5.8" fill="'+e.color+'" stroke="#061019" stroke-width="2"/>');
      parts.push('<text x="'+(VW-8)+'" y="'+(yc+4)+'" text-anchor="end" font-size="11.5" font-weight="700" fill="'+e.color+'" font-family="DejaVu Sans Mono,monospace">'+e.d.toFixed(2)+'</text>');
      parts.push('</g>');
    });
    parts.push('</svg>');
    host.innerHTML = parts.join('');
    $$('.ev-row', host).forEach(function(g){
      g.addEventListener('click', function(){ selectEvidence(g.getAttribute('data-id')); });
      g.addEventListener('keydown', function(ev){
        if(ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); selectEvidence(g.getAttribute('data-id')); }
      });
    });
    selectEvidence(state.activeEvidence);
  }

  function buildPlaybook(){
    var dad = $('#dadActions');
    if(dad){
      dad.innerHTML = DAD.map(function(a,i){
        return '<div class="action-row">'+
          '<div class="idx">'+pad2(i+1)+'</div>'+
          '<div><div class="act">'+esc(a.t)+'</div><div class="do">'+esc(a.d)+'</div></div>'+
          '<div class="es"><b>'+esc(a.e)+'</b>'+esc(a.ev)+'</div>'+
        '</div>';
      }).join('');
    }
    var plays = $('#proPlays');
    if(plays){
      plays.innerHTML = PLAYS.map(function(p){
        return '<div class="play-card"><div class="pt"><h4>'+esc(p.t)+'</h4><span class="pn">'+esc(p.n)+'</span></div><p>'+p.d+'</p></div>';
      }).join('');
    }
  }

  /* ---------------- flywheel ---------------- */
  function setFlywheel(i, user){
    state.activeFw = i;
    $$('.fly-node').forEach(function(n){
      var on = parseInt(n.getAttribute('data-fw'),10) === i;
      n.classList.toggle('active', on);
      n.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var f = FW[i] || FW[0];
    var tt = $('#fwTitle'), dd = $('#fwDesc');
    if(tt) tt.textContent = f.n.replace(' / ', ' / ') + ' · ' + f.t;
    if(dd) dd.textContent = f.d;
    if(user){ clearInterval(state.fwTimer); state.fwTimer = setInterval(function(){ setFlywheel((state.activeFw+1)%FW.length, false); }, 6500); }
  }
  function initFlywheel(){
    $$('.fly-node').forEach(function(n){
      n.addEventListener('click', function(){ setFlywheel(parseInt(n.getAttribute('data-fw'),10) || 0, true); });
    });
    setFlywheel(0, false);
    state.fwTimer = setInterval(function(){ setFlywheel((state.activeFw+1)%FW.length, false); }, 6500);
    var svg = $('#flyStage svg.fly-lines');
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(svg && !reduced){
      var ns = 'http://www.w3.org/2000/svg';
      var dot = document.createElementNS(ns, 'circle');
      dot.setAttribute('r','4.5'); dot.setAttribute('fill','#f2c36a'); dot.setAttribute('style','filter:drop-shadow(0 0 6px rgba(242,195,106,.9))');
      svg.appendChild(dot);
      var t0 = performance.now();
      function tick(now){
        if(window.innerWidth > 600 && !document.hidden){
          var a = ((now - t0)/1000)*0.62 - Math.PI/2;
          dot.setAttribute('cx', (320 + Math.cos(a)*168).toFixed(1));
          dot.setAttribute('cy', (220 + Math.sin(a)*168).toFixed(1));
          dot.setAttribute('opacity', '1');
        } else {
          dot.setAttribute('opacity', '0');
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
  }

  /* ---------------- hero canvas ---------------- */
  function initField(){
    var cv = $('#field'); if(!cv) return;
    var ctx = cv.getContext('2d'); if(!ctx) return;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var w = 0, h = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
    var pts = [];
    function resize(){
      var rect = cv.parentElement.getBoundingClientRect();
      w = Math.max(1, rect.width); h = Math.max(1, rect.height);
      cv.width = Math.round(w*dpr); cv.height = Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      var n = Math.min(54, Math.max(16, Math.round(w/34)));
      pts = [];
      for(var i=0;i<n;i++){
        pts.push({x:Math.random()*w, y:Math.random()*h, vx:(Math.random()-.5)*.22, vy:(Math.random()-.5)*.22, r:.7+Math.random()*1.4, c:Math.random()<.2?'242,195,106':'101,230,245', a:.18+Math.random()*.38});
      }
      if(reduced) draw(0);
    }
    function draw(t){
      ctx.clearRect(0,0,w,h);
      // faint diagonal beams
      ctx.save();
      var beam = ctx.createLinearGradient(0,0,w,h);
      beam.addColorStop(0,'rgba(101,230,245,0)'); beam.addColorStop(.55,'rgba(101,230,245,.045)'); beam.addColorStop(1,'rgba(101,230,245,0)');
      ctx.fillStyle = beam; ctx.fillRect(0,0,w,h);
      ctx.restore();
      for(var i=0;i<pts.length;i++){
        var p = pts[i];
        if(!reduced){ p.x += p.vx; p.y += p.vy; if(p.x<-10)p.x=w+10; if(p.x>w+10)p.x=-10; if(p.y<-10)p.y=h+10; if(p.y>h+10)p.y=-10; }
        for(var j=i+1;j<pts.length;j++){
          var q = pts[j], dx = p.x-q.x, dy = p.y-q.y, dist = Math.sqrt(dx*dx+dy*dy);
          if(dist < 128){
            ctx.strokeStyle = 'rgba(101,230,245,'+(0.11*(1-dist/128))+')';
            ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(q.x,q.y); ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba('+p.c+','+p.a+')';
        ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill();
      }
    }
    resize();
    var resizeTimer = null;
    window.addEventListener('resize', function(){ clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 160); });
    if(reduced) return;
    function loop(t){ if(!document.hidden) draw(t); requestAnimationFrame(loop); }
    requestAnimationFrame(loop);
  }

  /* ---------------- scroll & reveal ---------------- */
  function initScrollFx(){
    var bar = $('#scrollBar');
    function onScroll(){
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      if(bar) bar.style.width = (p*100).toFixed(2)+'%';
    }
    window.addEventListener('scroll', onScroll, {passive:true}); window.addEventListener('resize', onScroll); onScroll();

    var items = $$('.reveal');
    if(!('IntersectionObserver' in window)){
      items.forEach(function(el){ el.classList.add('in'); }); return;
    }
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
    }, {threshold:.06, rootMargin:'0px 0px -36px 0px'});
    items.forEach(function(el){ io.observe(el); });
  }

  /* ---------------- static snapshot polling ---------------- */
  var POLL_SEC = 30;
  var pollLeft = POLL_SEC;
  function resetPollCountdown(){ pollLeft = POLL_SEC; renderCountdown(); }
  function renderCountdown(){
    var el = $('#pollCountdown'); if(!el) return;
    var cb = $('#autoPoll');
    el.textContent = (cb && !cb.checked) ? '已暂停' : (pollLeft + 's');
  }
  function tickPoll(){
    var cb = $('#autoPoll');
    if(cb && !cb.checked){ renderCountdown(); return; }
    pollLeft--;
    if(pollLeft <= 0){ pollLeft = POLL_SEC; loadSnapshot(false); }
    renderCountdown();
  }

  function loadSnapshot(manual){
    if(state.loading){ if(manual) toast('正在检查快照，请稍候…'); return; }
    state.loading = true;
    setPill('busy', '检查快照中…');
    var btn = $('#radarRefresh'); if(btn && manual){ btn.disabled = true; btn.style.opacity = '.65'; }
    var prevKey = dataKey(state.current);
    fetch('../data/math-project/latest.json?t=' + Date.now(), {cache:'no-store'})
      .then(function(res){
        if(!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function(json){
        var d = normData(json);
        if(!d) throw new Error('数据格式不完整');
        state.snapshot = d;
        if(state.live){
          setPill('ok', '在线 · 已同步');
          setRadarState('在线 · 已同步', false);
          if(manual){ addSyncLog('静态快照已检查（当前显示 GitHub 实时结果）','ok'); toast('静态快照已检查'); }
          return;
        }
        applyData(d, '静态快照');
        var newKey = dataKey(d);
        if(newKey !== prevKey){
          addSyncLog('静态快照已更新 · ' + (d.baseline && d.baseline.commit || '') + ' · ' + fmtTime(d.updated_at), 'ok');
          if(!state.firstSnapshotLogged) toast('静态快照已更新到 ' + (d.baseline && d.baseline.commit || '最新'));
        } else if(manual){
          addSyncLog('已检查 · 快照无新增变更','ok'); toast('已检查，无新增');
        } else if(!state.firstSnapshotLogged){
          addSyncLog('静态快照读取成功 · 更新于 ' + fmtTime(d.updated_at), 'ok');
        }
        state.firstSnapshotLogged = true;
        state.lastErrLog = 0;
        setPill('ok', '在线 · 已同步'); setRadarState('在线 · 已同步', false);
      })
      .catch(function(err){
        var msg = (err && err.message) || String(err);
        setPill('warn', '离线快照'); setRadarState('离线快照 · 使用内嵌基线', true);
        var now = Date.now();
        if(now - state.lastErrLog > 60000){
          addSyncLog('静态快照读取失败，继续使用内嵌基线：' + msg, 'warn');
          state.lastErrLog = now;
        }
        if(manual) toast('快照读取失败，继续使用内嵌基线');
      })
      .finally(function(){
        state.loading = false;
        if(btn){ btn.disabled = false; btn.style.opacity = ''; }
        resetPollCountdown();
      });
  }

  function initPolling(){
    var cb = $('#autoPoll');
    if(cb){
      cb.addEventListener('change', function(){
        if(cb.checked){ resetPollCountdown(); addSyncLog('自动轮询已开启 · 每 30 秒检查静态快照','ok'); }
        else { renderCountdown(); addSyncLog('自动轮询已暂停 · 可手动刷新','warn'); }
      });
    }
    setInterval(tickPoll, 1000);
    resetPollCountdown();
    // initial check (fallback snapshot already rendered)
    setTimeout(function(){ loadSnapshot(false); }, 350);
  }

  /* ---------------- lock + live GitHub ---------------- */
  function sha256Hex(str){
    if(window.crypto && crypto.subtle && window.TextEncoder){
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function(buf){
        return Array.prototype.map.call(new Uint8Array(buf), function(b){ return b.toString(16).padStart(2,'0'); }).join('');
      });
    }
    return Promise.reject(new Error('当前环境不支持安全哈希，请通过 https 或 localhost 打开'));
  }
  function syncConsole(){
    var d = state.live || state.current || state.snapshot; if(!d) return;
    var b = d.baseline || {};
    var cc = $('#consoleCommit'); if(cc) cc.textContent = (b.commit || '') + ' · ' + (b.title || '');
    var cm = $('#consoleMeta'); if(cm) cm.textContent = fmtTime(b.time || d.updated_at) + ' · ' + (state.live ? 'GitHub 实时读取' : '静态快照') + ' · 快照更新 ' + fmtTime(d.updated_at);
  }
  function setLockUI(unlocked){
    var lp = $('#lockPane'), cp = $('#consolePane');
    if(lp) lp.hidden = !!unlocked;
    if(cp) cp.hidden = !unlocked;
    if(unlocked) syncConsole();
  }
  function openLock(autoGithub){
    state.pendingGithub = !!autoGithub;
    openOverlay('lockModal');
    if(state.unlocked){
      setLockUI(true);
      if(autoGithub){ state.pendingGithub = false; fetchGithubLive(); }
    } else {
      setLockUI(false);
      var err = $('#passErr'); if(err) err.textContent = '';
      var inp = $('#passInput'); if(inp){ inp.value = ''; setTimeout(function(){ try{ inp.focus(); }catch(e){} }, 140); }
    }
  }
  function toggleUnlock(ok){
    state.unlocked = !!ok;
    setLockUI(state.unlocked);
  }
  async function onPassSubmit(ev){
    ev.preventDefault();
    var inp = $('#passInput'); var err = $('#passErr'); var btn = $('#passSubmit');
    if(!inp) return;
    var val = inp.value.trim();
    if(!val){ if(err) err.textContent = '请输入访问密码'; inp.focus(); return; }
    if(btn){ btn.disabled = true; btn.textContent = '验证中…'; }
    try{
      var h = await sha256Hex(val);
      if(h !== PASS_HASH){
        if(err) err.textContent = '密码不正确，请重试';
        inp.value = ''; inp.focus(); return;
      }
      try{ sessionStorage.setItem(SESSION_KEY, '1'); }catch(e){}
      if(err) err.textContent = '';
      inp.value = '';
      toggleUnlock(true);
      addConsoleLog('密码验证通过 · 实时更新控制台已解锁（本会话有效）','ok');
      toast('已解锁实时更新控制台');
      if(state.pendingGithub){ state.pendingGithub = false; fetchGithubLive(); }
      else { var gf = $('#githubFetch'); if(gf) setTimeout(function(){ try{ gf.focus(); }catch(e){} }, 120); }
    }catch(e){
      if(err) err.textContent = '验证失败：' + ((e && e.message) || e);
    }finally{
      if(btn){ btn.disabled = false; btn.textContent = '解锁'; }
    }
  }
  async function fetchGithubLive(){
    if(!state.unlocked){ openLock(true); return; }
    if(state.githubBusy) return;
    state.githubBusy = true;
    var btn = $('#githubFetch'); if(btn){ btn.disabled = true; btn.textContent = '读取中…'; }
    addConsoleLog('正在读取 GitHub main 最新提交…');
    try{
      var nowIso = new Date().toISOString();
      var commits = null, via = 'GitHub API', apiErr = null;
      try{
        var res = await fetch('https://api.github.com/repos/zhanglingshare/grade7-math-visualized/commits?sha=main&per_page=10', {
          headers:{'Accept':'application/vnd.github+json'}, cache:'no-store'
        });
        if(!res.ok) throw new Error('HTTP ' + res.status + (res.status === 403 ? '（匿名限流）' : ''));
        var arr = await res.json();
        if(!Array.isArray(arr) || !arr.length) throw new Error('返回为空');
        commits = arr.map(function(x, i){
          var sha = String(x.sha || '').slice(0,8);
          var msg = String((x.commit && x.commit.message) || '').split('\n')[0];
          var iso = (x.commit && x.commit.author && x.commit.author.date) || nowIso;
          return {hash:sha, time:iso, tag:i===0?'LATEST':'', msg:msg};
        });
      }catch(e1){ apiErr = e1; }
      if(!commits){
        addConsoleLog('GitHub API 不可用：' + ((apiErr && apiErr.message) || apiErr) + '，尝试公开 Atom 提交源…', 'warn');
        var feedUrl = 'https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent('https://github.com/zhanglingshare/grade7-math-visualized/commits/main.atom') + '&count=10';
        var fr = await fetch(feedUrl, {cache:'no-store'});
        if(!fr.ok) throw new Error('Atom 源 HTTP ' + fr.status);
        var fd = await fr.json();
        if(!fd || fd.status !== 'ok' || !Array.isArray(fd.items) || !fd.items.length) throw new Error('Atom 源返回为空');
        commits = fd.items.slice(0,10).map(function(it, i){
          var full = String(it.guid || '').split('/').pop() || String(it.link || '').split('/').pop() || '';
          var raw = String(it.pubDate || '').trim();
          var dt = new Date(raw.replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(raw) ? '' : 'Z'));
          if(isNaN(dt.getTime())) dt = new Date(nowIso);
          return {hash: full.slice(0,8), time: dt.toISOString(), tag:i===0?'LATEST':'', msg: String(it.title || '').trim()};
        });
        via = '公开 Atom 提交源（API 限流回退）';
      }
      addConsoleLog('读取通道：' + via, 'ok');
      var live = clone(state.live || state.snapshot || FALLBACK);
      live.updated_at = nowIso; live.source = 'github_live';
      live.baseline = {commit:commits[0].hash, title:commits[0].msg, time:commits[0].time};
      live.commits = commits;
      // stats remain from latest captured snapshot; explicitly note it
      live.stats_note = '章节/验收统计沿用最近一次实拍快照；提交信息为 GitHub 实时读取';
      state.live = live;
      applyData(live, 'GitHub 实时', {keepMetrics:true});
      var baseHash = state.snapshot && state.snapshot.baseline && state.snapshot.baseline.commit;
      addConsoleLog('GitHub 最新：' + commits[0].hash + ' · ' + truncate(commits[0].msg, 34), 'ok');
      if(commits[0].hash === baseHash) addConsoleLog('与静态快照基线一致 · 无新增提交','ok');
      else addConsoleLog('与静态快照基线不同 · 已更新当前页面（章节统计沿用快照，永久生效仍需提交 latest.json）','warn');
      addConsoleLog('页面基线已切到 GitHub 实时结果 · 可下载最新 JSON','ok');
      toast('已读取 GitHub 最新：' + commits[0].hash);
    }catch(e){
      var msg = (e && e.message) || String(e);
      addConsoleLog('GitHub 读取失败：' + msg + '；保留当前数据','err');
      toast('GitHub 读取失败，保留当前数据');
    }finally{
      state.githubBusy = false;
      if(btn){ btn.disabled = false; btn.textContent = '↻ 读取 GitHub 最新提交'; }
    }
  }
  function downloadSnapshot(){
    if(!state.unlocked){ openLock(false); return; }
    var data = state.live || state.snapshot || state.current;
    if(!data){ toast('暂无可下载快照'); return; }
    try{
      var text = JSON.stringify(data, null, 2);
      var blob = new Blob([text], {type:'application/json'});
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = 'math-project-latest.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
      addConsoleLog('已下载 math-project-latest.json（' + Math.round(text.length/1024) + ' KB）· 替换 v42/data/math-project/latest.json 并提交后对所有访客生效','ok');
      toast('已下载最新快照 JSON');
    }catch(e){
      addConsoleLog('下载失败：' + ((e && e.message) || e), 'err');
      toast('下载失败');
    }
  }
  function resetSnapshot(){
    if(!state.unlocked){ openLock(false); return; }
    state.live = null;
    var base = state.snapshot || state.current || FALLBACK;
    applyData(base, '静态快照');
    addConsoleLog('已恢复静态快照基线 · ' + ((base.baseline && base.baseline.commit) || ''),'ok');
    toast('已恢复静态快照基线');
  }
  function lockAgain(){
    try{ sessionStorage.removeItem(SESSION_KEY); }catch(e){}
    toggleUnlock(false);
    state.live = null;
    if(state.snapshot) applyData(state.snapshot, '静态快照');
    addConsoleLog('已重新锁定 · 本会话更新权限已关闭');
    toast('已重新锁定');
  }
  function initLock(){
    try{ if(sessionStorage.getItem(SESSION_KEY) === '1') state.unlocked = true; }catch(e){}
    setLockUI(state.unlocked);
    var form = $('#passForm'); if(form) form.addEventListener('submit', onPassSubmit);
    var la = $('#lockAgain'); if(la) la.addEventListener('click', lockAgain);
    var gf = $('#githubFetch'); if(gf) gf.addEventListener('click', fetchGithubLive);
    var dl = $('#downloadSnapshot'); if(dl) dl.addEventListener('click', downloadSnapshot);
    var rs = $('#resetSnapshot'); if(rs) rs.addEventListener('click', resetSnapshot);
    var liveBtn = $('#liveBtn'); if(liveBtn) liveBtn.addEventListener('click', function(){ openLock(false); });
    var radarGithub = $('#radarGithub'); if(radarGithub) radarGithub.addEventListener('click', function(){ openLock(true); });
    var radarRefresh = $('#radarRefresh'); if(radarRefresh) radarRefresh.addEventListener('click', function(){ loadSnapshot(true); });
  }

  /* ---------------- movie export ---------------- */
  function makeMovieSpec(){
    var E = window.LingExport, U = E && E.util;
    if(!E || !U) throw new Error('movie-kit.js 未加载');
    var W = 1920, H = 1080, FPS = 60, DUR = 28;
    var CY = '#65e6f5', GD = '#f2c36a', GR = '#7de3b0', VI = '#b5a1ff', INK = '#eff8fd', MUT = '#93adbe', DIM = '#5f7a8e';
    var scenes = [
      {s:0, e:4.4, fn:sceneOpen},
      {s:4.4, e:9.8, fn:sceneShowcase},
      {s:9.8, e:14.6, fn:sceneRadar},
      {s:14.6, e:19.8, fn:sceneEvidence},
      {s:19.8, e:24.4, fn:scenePlaybook},
      {s:24.4, e:28, fn:sceneGrowth}
    ];
    function bg06(g,t){
      U.bg(g,t,{top:'#07131f',mid:'#050c15',bottom:'#040810',gx:W*.84,gy:H*.2,cx:W*.12,cy:H*.86});
      g.save();
      var rg = g.createRadialGradient(W*.84,H*.2,0,W*.84,H*.2,620);
      rg.addColorStop(0,'rgba(101,230,245,.14)'); rg.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(0,0,W,H);
      var rg2 = g.createRadialGradient(W*.12,H*.86,0,W*.12,H*.86,600);
      rg2.addColorStop(0,'rgba(242,195,106,.08)'); rg2.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle = rg2; g.fillRect(0,0,W,H);
      g.restore();
    }
    function gradText(g,s,x,y,size,weight,c1,c2,align,alpha){
      g.save(); U.font(g,size,weight); g.globalAlpha = alpha==null?1:alpha; g.textAlign = align||'left'; g.textBaseline='alphabetic';
      var tw = g.measureText(s).width;
      var x0 = (align==='center') ? x-tw/2 : (align==='right' ? x-tw : x);
      var gr = g.createLinearGradient(x0,0,x0+tw,0);
      gr.addColorStop(0,c1); gr.addColorStop(1,c2);
      g.fillStyle = gr; g.fillText(s,x,y); g.restore();
    }
    function kicker(g,label,y,color){ U.text(g,label,110,y,{size:20,weight:800,color:color||CY,mono:true,letterSpacing:'2.4px'}); }
    function sceneOpen(g,sc,c){
      var p0 = U.easeOut(U.ramp(sc,.05,.7));
      g.save(); g.globalAlpha = p0;
      U.pill(g,'06 / MATH PROJECT CONTROL ROOM',110,206,{size:20,h:46,padX:20,fill:'rgba(101,230,245,.08)',stroke:'rgba(101,230,245,.42)',color:CY});
      U.text(g,'让儿子',108,432+(1-p0)*18,{size:118,weight:900,color:INK});
      gradText(g,'爱上数学',108,568+(1-p0)*18,132,900,'#ffffff',CY,'left',p0);
      U.text(g,'给爸爸看的项目作战室：最新上线实拍、研究证据、',112,650,{size:30,weight:600,color:'#c4d8e6'});
      U.text(g,'父子玩法与成长信号，都在这里持续更新。',112,696,{size:30,weight:600,color:'#c4d8e6'});
      U.pill(g,'孩子只进入三岛门户，不进入 06',112,742,{size:23,h:48,padX:18,fill:'rgba(242,195,106,.09)',stroke:'rgba(242,195,106,.48)',color:GD});
      var vals = [['26','单人行动'],['14','第五章'],['3 波','双人联机'],['688 题','180 主题']];
      vals.forEach(function(v,i){
        var pp = U.easeOut(U.ramp(sc,.55+i*.12,.6)); if(pp<=0) return;
        var x = 112 + i*198, y = 868+(1-pp)*12;
        U.text(g,v[0],x,y,{size:i===3?42:56,weight:800,color:i%2?GD:CY,mono:true,alpha:pp});
        U.text(g,v[1],x,y+34,{size:20,weight:650,color:'#dceef7',alpha:pp});
        if(i>0){ g.save(); g.globalAlpha = pp*.35; g.strokeStyle='rgba(125,208,228,.4)'; g.beginPath(); g.moveTo(x-20,y-54); g.lineTo(x-20,y+38); g.stroke(); g.restore(); }
      });
      g.restore();
      // real screenshot card
      var q = U.easeOut(U.ramp(sc,.28,.85));
      if(q>0 && c.images.portal){
        g.save(); g.globalAlpha = q;
        var px = 1050 + (1-q)*44, py = 190, pw = 760, ph = 676;
        U.panel(g,px,py,pw,ph,{r:20,fill0:'rgba(10,24,38,.94)',fill1:'rgba(5,12,20,.94)',stroke:'rgba(101,230,245,.36)',accent:CY});
        U.text(g,'LIVE FEED · 三岛学习门户',px+24,py+44,{size:18,weight:800,color:MUT,mono:true,letterSpacing:'1.5px'});
        U.text(g,'● 真实上线实拍',px+pw-24,py+44,{size:18,weight:750,color:GR,align:'right'});
        g.save(); U.rr(g,px+20,py+64,pw-40,ph-132,12); g.clip(); g.fillStyle='#060f19'; g.fillRect(px+20,py+64,pw-40,ph-132); U.drawFit(g,c.images.portal,px+20,py+64,pw-40,ph-132); g.restore();
        g.strokeStyle='rgba(125,208,228,.24)'; g.lineWidth=1.5; U.rr(g,px+20,py+64,pw-40,ph-132,12); g.stroke();
        U.text(g,'第五章 14 行动 · 行动 26–31 已上线 · 公开仓库 main 10109015',px+26,py+ph-24,{size:20,weight:650,color:'#cfe8f4'});
        g.restore();
      }
    }
    function shotCard(g,img,x,y,w,h,label,sub,p,opt){
      opt = opt||{};
      if(p<=0 || !img) return;
      g.save(); g.globalAlpha = p;
      var yy = y + (1-p)*26;
      U.panel(g,x,yy,w,h,{r:16,fill0:'rgba(10,24,38,.94)',fill1:'rgba(5,12,20,.94)',stroke:'rgba(125,208,228,.28)'});
      g.save(); U.rr(g,x+8,yy+8,w-16,h-16,10); g.clip(); g.fillStyle='#060f19'; g.fillRect(x+8,yy+8,w-16,h-16); U.drawFit(g,img,x+8,yy+8,w-16,h-16); g.restore();
      var sg = g.createLinearGradient(0,yy+h*.35,0,yy+h); sg.addColorStop(0,'rgba(4,9,15,0)'); sg.addColorStop(1,'rgba(4,9,15,.9)');
      g.save(); U.rr(g,x+8,yy+8,w-16,h-16,10); g.clip(); g.fillStyle=sg; g.fillRect(x+8,yy+8,w-16,h-16); g.restore();
      U.pill(g,label,x+22,yy+20,{size:15,h:32,padX:11,fill:'rgba(5,12,19,.78)',stroke:'rgba(101,230,245,.45)',color:CY});
      U.text(g,sub,x+22,yy+h-46,{size:opt.titleSize||27,weight:800,color:'#f4fbff'});
      if(opt.note) U.text(g,opt.note,x+22,yy+h-18,{size:16,weight:550,color:'#b6ccda'});
      g.restore();
    }
    function sceneShowcase(g,sc,c){
      kicker(g,'01 / LIVE SHOWCASE',166,CY);
      U.text(g,'上线即入馆，不是概念图',108,244,{size:62,weight:900,color:INK});
      U.text(g,'每一次数学项目新提交，首屏自动更新真实缩略图、上线时间与验收状态；全部画面为线上实拍。',110,290,{size:23,weight:550,color:MUT});
      shotCard(g,c.images.portal,110,326,760,596,'LATEST · 实拍','三岛学习门户',U.easeOut(U.ramp(sc,.08,.7)),{focal:.05,titleSize:36,note:'林老师的教室 · 数学造物工坊 · 数学冒险岛'});
      var cards = [
        ['engine','ENGINE · 实拍','峰玮学习引擎','第五章主线 · 14 行动'],
        ['deck','TRAIN · 实拍','第五章训练大厅','补完计划 · 行动 13–20 / 26–31'],
        ['coop','COOP · 真实联机','好友世界·双轨同频','2 人实时联机 · 3 波工程'],
        ['actions','NEW · 今日新增','苍穹行动 26–31','6 关 18 波 · 独立验算']
      ];
      var imgs = {engine:c.images.engine,deck:c.images.deck,coop:c.images.coop,actions:c.images.actions};
      cards.forEach(function(cd,i){
        var col = i%2, row = Math.floor(i/2);
        var x = 890 + col*460, y = 326 + row*308, w = 438, h = 288;
        var p = U.easeOut(U.ramp(sc,.22+i*.12,.65));
        shotCard(g,imgs[cd[0]],x,y,w,h,cd[1],cd[2],p,{titleSize:25,note:cd[3],focal:.08});
      });
      U.text(g,'实拍时间 2026-12-19 · 公开仓库 main 10109015 · 行动 26–31 于 15:12 上线',112,974,{size:20,weight:550,color:DIM});
    }
    function sceneRadar(g,sc,c){
      kicker(g,'02 / PROJECT RADAR · LIVE',166,GD);
      U.text(g,'实时更新，不是手动贴图',108,244,{size:62,weight:900,color:INK});
      U.text(g,'页面每 30 秒无缓存检查静态快照；输入访问密码后，可打开控制台读取 GitHub 最新提交并下载快照。',110,290,{size:23,weight:550,color:MUT});
      var p1 = U.easeOut(U.ramp(sc,.08,.7));
      g.save(); g.globalAlpha = p1;
      U.panel(g,110,330,790,580,{r:18,accent:CY});
      // orb
      g.save(); g.strokeStyle='rgba(101,230,245,.35)'; g.lineWidth=2; g.beginPath(); g.arc(166,392,30,0,Math.PI*2); g.stroke();
      var og = g.createRadialGradient(158,384,2,166,392,22); og.addColorStop(0,'#c7fbff'); og.addColorStop(.5,CY); og.addColorStop(1,'rgba(42,185,211,.18)');
      g.fillStyle = og; g.beginPath(); g.arc(166,392,19,0,Math.PI*2); g.fill(); g.restore();
      U.text(g,'数学项目雷达',212,388,{size:27,weight:800,color:INK});
      U.text(g,'实时监听 · 峰玮的数学世界',212,420,{size:18,weight:550,color:MUT,mono:true});
      U.pill(g,'● 在线 · 已同步',736,364,{size:16,h:34,padX:12,fill:'rgba(125,227,176,.08)',stroke:'rgba(125,227,176,.4)',color:GR});
      g.strokeStyle='rgba(125,208,228,.16)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(136,452); g.lineTo(874,452); g.stroke();
      U.text(g,'main 10109015',138,498,{size:22,weight:800,color:CY,mono:true});
      U.text(g,'第五章：修正风暴救援全程，五步解码改为手写等式，',138,552,{size:29,weight:800,color:'#f2fbff'});
      U.text(g,'加入行动 26–31 与独立验算',138,592,{size:29,weight:800,color:'#f2fbff'});
      U.text(g,'2026-12-19 15:12 · 数据源：项目静态快照 · 每 30s 自动核对',138,632,{size:18,weight:550,color:MUT});
      var chips = [['259 / 259','verify_train'],['78 / 78','verify_coop'],['58 / 58','verify_ai']];
      chips.forEach(function(ch,i){
        var x = 138 + i*246;
        U.panel(g,x,682,228,102,{r:10,fill0:'rgba(7,17,27,.92)',fill1:'rgba(7,17,27,.92)',stroke:'rgba(125,208,228,.22)'});
        U.text(g,ch[0],x+18,728,{size:32,weight:800,color:CY,mono:true});
        U.text(g,ch[1],x+18,760,{size:17,weight:550,color:MUT,mono:true});
      });
      U.text(g,'每 30 秒轮询静态快照 · 密码门保护 GitHub 实时读取与快照下载',138,856,{size:19,weight:600,color:GD});
      U.text(g,'下载的 JSON 需手动提交到仓库，永久更新才生效。',138,888,{size:17,weight:550,color:DIM});
      g.restore();
      // timeline
      var p2 = U.easeOut(U.ramp(sc,.28,.75));
      g.save(); g.globalAlpha = p2;
      U.panel(g,930,330,880,580,{r:18,accent:GD});
      U.text(g,'12.19 真实提交时间线',960,386,{size:26,weight:800,color:INK});
      U.text(g,'来自公开仓库 main · 实拍快照',1782,386,{size:17,weight:550,color:DIM,mono:true,align:'right'});
      var comms = (state.current && state.current.commits ? state.current.commits : FALLBACK.commits).slice(0,8);
      comms.forEach(function(cm,i){
        var pp = U.easeOut(U.ramp(sc,.42+i*.07,.45)); if(pp<=0) return;
        var y = 442 + i*56;
        g.save(); g.globalAlpha = pp;
        U.text(g,shortTime(cm.time),962,y,{size:19,weight:700,color:i===0?GD:DIM,mono:true});
        g.fillStyle = i===0?GD:CY; g.beginPath(); g.arc(1044,y-6,4.2,0,Math.PI*2); g.fill();
        if(i<comms.length-1){ g.strokeStyle='rgba(125,208,228,.18)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(1044,y); g.lineTo(1044,y+44); g.stroke(); }
        U.text(g,cm.hash,1064,y,{size:18,weight:750,color:CY,mono:true});
        U.text(g,truncate(cm.msg,32),1182,y,{size:20,weight:i===0?750:600,color:i===0?'#ffffff':'#cfe4f0'});
        g.restore();
      });
      g.restore();
    }
    function sceneEvidence(g,sc,c){
      kicker(g,'03 / RESEARCH → PLAYBOOK',166,CY);
      U.text(g,'不是拍脑袋：让峰玮爱上数学',108,244,{size:62,weight:900,color:INK});
      U.text(g,'学习科学、认知心理学、动机科学、游戏研究、AI 教育与协作学习 → 爸爸今天就能做的动作。',110,290,{size:23,weight:550,color:MUT});
      var p1 = U.easeOut(U.ramp(sc,.08,.7));
      g.save(); g.globalAlpha = p1;
      U.panel(g,110,330,1140,600,{r:18,accent:CY});
      U.text(g,'证据效应量谱 · 8 项研究锚点',140,388,{size:26,weight:800,color:INK});
      U.text(g,'不同研究 / 学段 / 结果不可直接相加或排名',1222,388,{size:17,weight:550,color:DIM,align:'right',mono:true});
      var PX = 390, PW = 730, END = PX+PW, TOP = 468, RH = 54;
      [0,.2,.4,.6,.8,1].forEach(function(v){
        var x = PX + v*PW;
        g.strokeStyle = 'rgba(125,208,228,'+(v===0?.3:.12)+')'; g.lineWidth=1.4; g.setLineDash(v>0?[4,7]:[]);
        g.beginPath(); g.moveTo(x,TOP-26); g.lineTo(x,TOP+EV.length*RH-8); g.stroke(); g.setLineDash([]);
        U.text(g,v.toFixed(1),x,TOP+EV.length*RH+18,{size:16,weight:650,color:DIM,mono:true,align:'center'});
      });
      EV.forEach(function(e,i){
        var pp = U.easeOut(U.ramp(sc,.22+i*.08,.55)); if(pp<=0) return;
        var yc = TOP + i*RH + 12;
        g.save(); g.globalAlpha = pp;
        if(i<3){ g.fillStyle='rgba(101,230,245,.045)'; U.rr(g,140,yc-22,1080,44,8); g.fill(); }
        U.text(g,e.label,370,yc+7,{size:22,weight:650,color:'#e2f3fb',align:'right'});
        g.strokeStyle='rgba(125,208,228,.12)'; g.lineWidth=2; g.beginPath(); g.moveTo(PX,yc); g.lineTo(END,yc); g.stroke();
        var x = PX + e.d*PW;
        if(e.lo!=null){
          var x1 = PX + e.lo*PW, x2 = PX + e.hi*PW;
          g.strokeStyle = e.color; g.globalAlpha = pp*.55; g.lineWidth=5; g.lineCap='round';
          g.beginPath(); g.moveTo(x1,yc); g.lineTo(x2,yc); g.stroke();
          g.globalAlpha = pp*.8; g.lineWidth=2.4;
          g.beginPath(); g.moveTo(x1,yc-8); g.lineTo(x1,yc+8); g.moveTo(x2,yc-8); g.lineTo(x2,yc+8); g.stroke();
          g.globalAlpha = pp;
        }
        g.fillStyle = e.color; g.beginPath(); g.arc(x,yc,8,0,Math.PI*2); g.fill();
        g.strokeStyle = '#061019'; g.lineWidth = 2.5; g.stroke();
        U.text(g,e.d.toFixed(2),1220,yc+7,{size:24,weight:800,color:e.color,mono:true,align:'right'});
        g.restore();
      });
      g.restore();
      // right cards
      var p2 = U.easeOut(U.ramp(sc,.34,.75));
      g.save(); g.globalAlpha = p2;
      U.panel(g,1280,330,530,600,{r:18,accent:GD});
      U.text(g,'交叉学科透镜',1312,388,{size:26,weight:800,color:INK});
      var lenses = ['学习科学','认知心理学','动机科学','游戏研究','AI 教育','协作学习'];
      lenses.forEach(function(l,i){
        var col = i%2, row = Math.floor(i/2);
        var x = 1312 + col*242, y = 418 + row*68;
        U.panel(g,x,y,224,52,{r:10,fill0:'rgba(101,230,245,.055)',fill1:'rgba(101,230,245,.025)',stroke:'rgba(125,208,228,.24)'});
        U.text(g,l,x+16,y+34,{size:23,weight:750,color:'#e6f6fc'});
      });
      U.text(g,'三条底线',1312,664,{size:22,weight:800,color:GD});
      U.text(g,'① 不用外部奖励绑架兴趣',1312,702,{size:20,weight:550,color:'#c4d8e6'});
      U.text(g,'② 不把分数当唯一 KPI',1312,736,{size:20,weight:550,color:'#c4d8e6'});
      U.text(g,'③ 两轮无增益就下架',1312,770,{size:20,weight:550,color:'#c4d8e6'});
      g.strokeStyle='rgba(125,208,228,.18)'; g.beginPath(); g.moveTo(1312,796); g.lineTo(1778,796); g.stroke();
      U.text(g,'AI 与游戏证据多来自其他学段 / 学科，',1312,838,{size:19,weight:600,color:'#bfe9f7'});
      U.text(g,'这里只借可迁移机制，让峰玮的真实行为说话。',1312,870,{size:19,weight:600,color:'#bfe9f7'});
      U.text(g,'Barbieri 2023 · Rohrer 2020 · Sinha & Kapur 2021',1312,906,{size:14,weight:550,color:DIM,mono:true});
      g.restore();
    }
    function scenePlaybook(g,sc,c){
      kicker(g,'04 / 父子玩法',166,GD);
      U.text(g,'爸爸的 8 条动作 × 高手的新玩法',108,244,{size:62,weight:900,color:INK});
      U.text(g,'不是再买一套题，而是换一种陪法：先试后讲、正确范例、交错复测、AI 只做脚手架。',110,290,{size:23,weight:550,color:MUT});
      var p1 = U.easeOut(U.ramp(sc,.08,.7));
      g.save(); g.globalAlpha = p1;
      U.panel(g,110,330,820,610,{r:18,accent:CY});
      U.text(g,'爸爸的 8 条动作',140,388,{size:27,weight:800,color:INK});
      U.text(g,'DO THIS, NOT THAT',898,388,{size:16,weight:650,color:DIM,mono:true,align:'right'});
      DAD.forEach(function(a,i){
        var pp = U.easeOut(U.ramp(sc,.18+i*.06,.45)); if(pp<=0) return;
        var col = i%2, row = Math.floor(i/2);
        var x = 138 + col*400, y = 414 + row*124;
        g.save(); g.globalAlpha = pp;
        U.panel(g,x,y,384,108,{r:12,fill0:'rgba(8,20,32,.92)',fill1:'rgba(8,20,32,.92)',stroke:'rgba(125,208,228,.2)'});
        U.text(g,pad2(i+1),x+16,y+32,{size:18,weight:750,color:CY,mono:true});
        U.text(g,a.t,x+54,y+34,{size:24,weight:800,color:'#f1faff'});
        var lines = U.wrap(g,a.d,350,{size:16.5,weight:550});
        lines.slice(0,2).forEach(function(ln,j){ U.text(g,ln,x+16,y+64+j*23,{size:16.5,weight:550,color:MUT}); });
        U.text(g,a.ev,x+368,y+31,{size:12.5,weight:700,color:GD,mono:true,align:'right'});
        g.restore();
      });
      g.restore();
      var p2 = U.easeOut(U.ramp(sc,.3,.75));
      g.save(); g.globalAlpha = p2;
      U.panel(g,960,330,850,610,{r:18,accent:GD});
      U.text(g,'高手的新玩法',992,388,{size:27,weight:800,color:INK});
      U.text(g,'NEXT-LEVEL PLAY',1778,388,{size:16,weight:650,color:DIM,mono:true,align:'right'});
      PLAYS.forEach(function(p,i){
        var pp = U.easeOut(U.ramp(sc,.4+i*.09,.5)); if(pp<=0) return;
        var col = i%2, row = Math.floor(i/2);
        var x = 990 + col*402, y = 416 + row*170;
        g.save(); g.globalAlpha = pp;
        U.panel(g,x,y,386,154,{r:12,fill0:'rgba(242,195,106,.06)',fill1:'rgba(242,195,106,.02)',stroke:'rgba(242,195,106,.28)'});
        g.fillStyle = GD; g.fillRect(x,y+18,3,118);
        U.text(g,p.n,x+18,y+32,{size:14,weight:700,color:GD,mono:true,letterSpacing:'.5px'});
        U.text(g,p.t,x+18,y+70,{size:25,weight:800,color:'#f4fbff'});
        var plain = p.d.replace(/<[^>]+>/g,'');
        var lines = U.wrap(g,plain,350,{size:15.5,weight:550});
        lines.slice(0,3).forEach(function(ln,j){ U.text(g,ln,x+18,y+98+j*20,{size:15.5,weight:550,color:MUT}); });
        g.restore();
      });
      g.restore();
    }
    function sceneGrowth(g,sc,c){
      kicker(g,'05 / CONTINUOUS GROWTH',166,CY);
      U.text(g,'持续改进：每周只跑一个变量',108,244,{size:62,weight:900,color:INK});
      U.text(g,'上线即实拍 → 成长信号 → 15 分钟周复盘 → 单变量实验 → 证据评审 → 上线或下架。',110,290,{size:23,weight:550,color:MUT});
      var p1 = U.easeOut(U.ramp(sc,.08,.7));
      g.save(); g.globalAlpha = p1;
      U.panel(g,110,330,900,600,{r:18,accent:CY});
      U.text(g,'成长飞轮 · 六步闭环',140,388,{size:27,weight:800,color:INK});
      U.text(g,'点击节点看动作',980,388,{size:16,weight:650,color:DIM,mono:true,align:'right'});
      var cx = 560, cy = 648, R = 208;
      g.save(); g.strokeStyle='rgba(101,230,245,.2)'; g.lineWidth=2; g.beginPath(); g.arc(cx,cy,R,0,Math.PI*2); g.stroke();
      var sweep = U.easeInOut(U.ramp(sc,.25,1.4));
      g.strokeStyle = 'rgba(242,195,106,.8)'; g.lineWidth=5; g.lineCap='round';
      g.beginPath(); g.arc(cx,cy,R-24,-Math.PI/2,-Math.PI/2 + Math.PI*2*sweep); g.stroke();
      U.text(g,'CORE QUESTION',cx,cy-66,{size:15,weight:800,color:GD,mono:true,align:'center',letterSpacing:'1.5px'});
      U.text(g,'更愿意想',cx,cy-18,{size:31,weight:900,color:INK,align:'center'});
      U.text(g,'更敢试错',cx,cy+20,{size:31,weight:900,color:INK,align:'center'});
      U.text(g,'更能讲清',cx,cy+58,{size:31,weight:900,color:CY,align:'center'});
      g.restore();
      var shortNames = ['上线即实拍','成长信号','15 分钟复盘','单变量实验','证据评审','上线 / 下架'];
      shortNames.forEach(function(nm,i){
        var pp = U.easeOut(U.ramp(sc,.3+i*.1,.5)); if(pp<=0) return;
        var a = -Math.PI/2 + i*Math.PI/3;
        var x = cx + Math.cos(a)*(R+62), y = cy + Math.sin(a)*(R+16);
        g.save(); g.globalAlpha = pp;
        U.pill(g,nm,x,y-18,{size:20,h:42,padX:15,align:'center',fill:'rgba(8,18,28,.95)',stroke:'rgba(101,230,245,.4)',color:i===0?GD:'#dff3fb'});
        g.restore();
      });
      U.text(g,'数据边界：只在本机 localStorage；06 只读取自愿导出的摘要，不排名、不监控、不展示峰玮个人学习数据。',140,908,{size:17,weight:550,color:DIM});
      g.restore();
      var p2 = U.easeOut(U.ramp(sc,.32,.75));
      g.save(); g.globalAlpha = p2;
      U.panel(g,1040,330,770,600,{r:18,accent:GD});
      U.text(g,'06 看这 6 个成长信号',1072,388,{size:26,weight:800,color:INK});
      var sigs = ['主动回来率','卡住坚持时长','提示依赖率','错因分布','一周后迁移题','能否讲清楚'];
      sigs.forEach(function(s,i){
        var col = i%2, row = Math.floor(i/2);
        var x = 1072 + col*356, y = 414 + row*58;
        U.panel(g,x,y,338,44,{r:9,fill0:'rgba(101,230,245,.05)',fill1:'rgba(101,230,245,.02)',stroke:'rgba(125,208,228,.24)'});
        U.text(g,'0'+(i+1),x+14,y+29,{size:16,weight:750,color:CY,mono:true});
        U.text(g,s,x+50,y+29,{size:21,weight:700,color:'#e6f6fc'});
      });
      U.text(g,'下一轮实验',1072,622,{size:23,weight:800,color:GD});
      var exps = [
        ['EXP-01','先试后讲 vs 先看范例','比较坚持时长与一周后迁移题'],
        ['EXP-02','交错练习 vs 分块练习','一周后混合小测，先判断题型'],
        ['EXP-03','周末出题家','峰玮出 1 道陷阱题并讲清错因']
      ];
      exps.forEach(function(ex,i){
        var y = 652 + i*48;
        U.text(g,ex[0],1072,y,{size:16,weight:750,color:GD,mono:true});
        U.text(g,ex[1],1152,y,{size:20,weight:700,color:'#e2f3fb'});
        U.text(g,ex[2],1688,y,{size:15.5,weight:550,color:MUT,align:'right'});
      });
      var pc = U.easeOut(U.ramp(sc,1.9,.8));
      g.save(); g.globalAlpha = pc;
      U.panel(g,1072,812,706,82,{r:12,fill0:'rgba(101,230,245,.1)',fill1:'rgba(101,230,245,.04)',stroke:'rgba(101,230,245,.42)'});
      U.text(g,'孩子只进三岛门户，爸爸用 06 看全局；两轮无增益就下架。',1425,862,{size:25,weight:800,color:'#f2fbff',align:'center'});
      g.restore();
      g.restore();
    }
    function draw(g,t,W,H,c){
      bg06(g,t);
      var sc = 0, active = scenes[0], endT = 0;
      for(var i=0;i<scenes.length;i++){
        if(t >= scenes[i].s && t < scenes[i].e){ active = scenes[i]; break; }
      }
      sc = t - active.s; endT = active.e;
      active.fn(g, sc, c);
      // boundary fade
      var fade = 0;
      if(sc < .22) fade = 1 - sc/.22;
      if(endT - t < .22) fade = 1 - (endT - t)/.22;
      if(fade > 0){ g.fillStyle = 'rgba(4,9,15,' + Math.min(1,fade).toFixed(3) + ')'; g.fillRect(0,0,W,H); }
      U.frame(g,t,'凌哥工作台 / 06 · MATH CONTROL ROOM','2026-12-19 · main 10109015','真实上线实拍 · 本地逐帧导出 · 0 模型调用');
    }
    return {
      duration:DUR, fps:FPS, bitrate:12000000, phase:'06 逐帧渲染',
      images:{
        portal:'./06-assets/portal.jpg',
        engine:'./06-assets/engine-home.jpg',
        deck:'./06-assets/ch5-deck.jpg',
        coop:'./06-assets/coop.jpg',
        actions:'./06-assets/ch5-actions.jpg'
      },
      fileName:'凌哥工作台_06_让儿子爱上数学_1080p60.mp4',
      description:'28 秒 1080p60 逐帧影片：让儿子爱上数学开场、真实上线展厅、实时项目雷达、研究证据、父子玩法与成长飞轮。',
      chips:['1920 × 1080','60 fps','28 秒','真实上线实拍','0 模型调用'],
      note:'画面全部由浏览器内逐帧绘制并封装为 H.264 MP4；图片来自 2026-12-19 线上页面实拍，数据来自 v42/data/math-project/latest.json；导出过程不调用模型、不产生 Tokens 或额度消耗，无配音。',
      draw:draw
    };
  }
  var movieOpening = false;
  function openMovie(){
    if(movieOpening) return;
    movieOpening = true;
    try{
      if(!window.LingExport || !window.LingExport.open) throw new Error('movie-kit.js 未加载');
      window.LingExport.open(makeMovieSpec());
    }catch(err){
      toast('导出模块加载失败：' + ((err && err.message) || err));
    }finally{
      movieOpening = false;
    }
  }
  function initMovie(){
    ['#movieBtn','#heroMovieBtn','#showcaseMovieBtn','#radarMovie'].forEach(function(sel){
      var b = $(sel); if(b) b.addEventListener('click', function(ev){ ev.preventDefault(); openMovie(); });
    });
  }

  /* ---------------- init ---------------- */
  function init(){
    var jsData = normData(window.MATH_PROJECT_LIVE) || normData(FALLBACK);
    state.snapshot = jsData;
    state.current = jsData;
    applyData(jsData, '静态快照', {keepMetrics:true});

    // keep active nav item visible in horizontally scrollable mobile nav
    var xnav = $('.xnav'), xactive = $('.xnav a.active');
    if(xnav && xactive && window.innerWidth <= 860){
      xnav.scrollLeft = Math.max(0, xactive.offsetLeft - xnav.clientWidth/2 + xactive.clientWidth/2);
    }
    buildPlaybook();
    buildEvidenceChart();
    initFlywheel();
    initField();
    initScrollFx();
    initLock();
    initMovie();
    initPolling();

    // lightbox controls
    var lb = $('#lightbox');
    if(lb){
      lb.addEventListener('click', function(e){ if(e.target === lb) closeOverlay('lightbox'); });
    }
    $$('[data-lightbox]').forEach(function(b){
      b.addEventListener('click', function(){ openLightbox(parseInt(b.getAttribute('data-lightbox'),10) || 0); });
    });
    var lp = $('#lbPrev'); if(lp) lp.addEventListener('click', function(){ lbStep(-1); });
    var ln = $('#lbNext'); if(ln) ln.addEventListener('click', function(){ lbStep(1); });
    $$('[data-close]').forEach(function(b){
      b.addEventListener('click', function(){ closeOverlay(b.getAttribute('data-close')); });
    });
    ['lightbox','lockModal'].forEach(function(id){
      var el = document.getElementById(id);
      if(el) el.addEventListener('click', function(e){ if(e.target === el) closeOverlay(id); });
    });
    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape'){
        var open = $$('.overlay.open');
        if(open.length){ closeOverlay(open[open.length-1].id); }
      } else if($('#lightbox').classList.contains('open')){
        if(e.key === 'ArrowLeft') lbStep(-1);
        if(e.key === 'ArrowRight') lbStep(1);
      }
    });

    // initial sync log
    setTimeout(function(){
      addSyncLog('页面基线 ' + (jsData.baseline && jsData.baseline.commit || '') + ' · 快照 ' + fmtTime(jsData.updated_at), 'ok');
      addSyncLog('每 30 秒无缓存检查静态快照', 'ok');
      animateCounters();
    }, 80);
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();