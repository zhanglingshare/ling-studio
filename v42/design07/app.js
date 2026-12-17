'use strict';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const API_BASE=String((window.DESIGN07_API||'')).replace(/\/$/,'');
const apiURL=p=>API_BASE?API_BASE+p:p;
const refs={art:['Impeccable / Paul Bakaus','https://github.com/pbakaus/impeccable'],ui:['Refactoring UI','https://www.refactoringui.com/'],system:['Interface Design','https://github.com/Dammyjay93/interface-design'],comp:['Paul Rand / 瑞士国际主义排版','https://www.paulrand.design/'],light:['James Turrell / 光线作为材料','https://jamesturrell.com/'],motion:['Emil Kowalski / Design Engineering','https://github.com/emilkowalski/skills'],detail:['Jakub Krehel / Skills','https://github.com/jakubkrehel/skills'],morph:['Pomax / 形变与插值','https://pomax.github.io/bezierinfo/'],spring:['Apple / Designing Fluid Interfaces','https://developer.apple.com/videos/play/wwdc2018/803/'],stagger:['Anime.js / Stagger','https://animejs.com/documentation/'],science:['Edward Lorenz / 确定性混沌','https://en.wikipedia.org/wiki/Lorenz_system']};
const methods={
art:[
 {title:'消除AI廉价感',short:'视觉重心',desc:'新旧构图对照',ref:refs.art,control:'旧构图占比',initial:0,prompt:'审查当前页面，识别模板化卡片、无意义发光、重复构图和混乱的视觉层级。重建真正的视觉重心，保留旧版优质资产。只处理当前页面，使用同尺寸实际截图对比；没有实质提升不得覆盖。',target:'02、04、05：信息密度过高、主角不突出',accept:'同任务、同数据、同尺寸截图；主信息更清晰且原有功能不退化。'},
 {title:'建立清晰视觉层级',short:'信息提纯',desc:'突出主次关系',ref:refs.ui,control:'层级强化',initial:72,prompt:'从真实任务确定主信息、辅助信息和背景信息。通过尺度、字重、对比、对齐与留白建立明确层级，不增加无意义容器。保留重要数据及功能。对比桌面和手机实际渲染。',target:'02、10：复杂模型与科学图形',accept:'用户能快速辨认主指标、因果链与证据状态；次要内容仍可读取。'},
 {title:'统一语言，保留独特构图',short:'美术统一',desc:'不同空间共用基因',ref:refs.system,control:'品牌基因',initial:80,prompt:'以00页提炼字体、品牌色、空间尺度、线条、控件状态与材质规则。统一的是设计语言，而不是构图。保留三维场景、动态科学可视化和电影镜头的独立表现，不以卡片替代。仅改当前页面。',target:'全站：UI风格断裂',accept:'新旧对比中保持页面特有功能、场景及视觉复杂度；共用规则可复用。'},
 {title:'构图演变：同一内容的三种秩序',short:'构图演变',desc:'对称 / 编辑 / 对角',ref:refs.comp,control:'构图阶段',initial:0,play:true,prompt:'只针对当前这一个页面或海报，用同一组内容（同一个主视觉块、同一句主标题、同一组辅助信息、同一个强调元素）做三种构图状态：A 居中对称、B 左右编辑式非对称、C 对角线动势。三种状态共用同一套字体、色彩、间距与圆角规则，只改变位置、比例、旋转和留白。状态之间用 400–600ms 的连续位移过渡，不用淡入淡出掩盖跳变；每个元素保持身份，不允许重排后错位。保留原页面功能与真实数据，只改当前模块。输出桌面与手机实际截图对比，说明哪一种更适合当前任务语境。',target:'02 价值势能首屏、04 海报、活动主视觉：画面单调或所有页面长得一样',accept:'同一内容在三个阶段都能读清主次；切换连续无跳变；选定方案有实际截图对比且不破坏响应式。'},
 {title:'材质与光影对照：让光解释体积',short:'材质光影',desc:'同一主光，两种材质',ref:refs.light,control:'主光角度',initial:32,play:true,prompt:'在当前页面选一个真正需要体积感的主角（标题、产品、数据核心或主视觉容器），只调整这个主角的材质与光影。固定同一相机与构图，用一盏可移动主光同时照亮两种材质（例如哑光陶瓷与拉丝黄铜）：高光位置、阴影方向、粗糙度反射必须随主光角度一致变化；背景保持克制，不增加无意义发光和装饰粒子。所有光影用代码（CSS/SVG/Canvas/着色器）实现，不用静态滤镜图冒充实时。保留文字可读性，主体不得遮挡核心数据与操作。给出主光在不同角度的截图对比。',target:'00 门户、04/05 首屏主视觉、数据产品封面：物件像贴纸、缺少质感',accept:'拖动主光时两种材质的高光与阴影方向一致且连续；主角不与文字/按钮冲突；移动端不糊、不超框。'}
],
motion:[
 {title:'路径跟随与同源状态',short:'路径跟随',desc:'位置与进度同步',ref:refs.motion,control:'路径进度',initial:36,play:true,prompt:'建立唯一进度状态。位置沿真实绘制的路径计算，进度、标签、数值与相关图形同步更新。新操作立即打断旧动画；拖动时保持即时反馈，不允许节点脱离路径。保留键盘和减少动态效果支持。',target:'02、03、06：价值传导、空间移动、动点',accept:'拖动0—100并快速往返，节点始终贴合轨迹，相关显示一致。'},
 {title:'空间拆解与连续形变',short:'空间拆解',desc:'合拢与分层联动',ref:refs.motion,control:'拆解程度',initial:60,play:true,prompt:'为复杂对象建立稳定的分层身份、真实结构关系及统一拆解状态。拖动时连续改变各层位置，保留对应标注及连接；合拢后恢复原结构。动画可打断，不以无意义的3D旋转代替解释。',target:'02价值剖面、工业设备、几何图形',accept:'0%精确合拢、100%完全拆解，快速反向操作不跳层或丢失对应关系。'},
 {title:'滑块联动与物理反馈',short:'同源联动',desc:'操作驱动几何变化',ref:refs.detail,control:'角度变化',initial:45,play:true,prompt:'把几何参数、数字标注、图形位置、选中状态全部绑定同一个输入变量。数学关系由公式计算，不由视觉估算。即时响应滑块，允许键盘操作；变化动画只帮助理解，不额外延迟。',target:'林老师第六章：动角与几何可视化',accept:'检查边界值及连续拖动；角度、坐标和图形严格一致。'},
 {title:'连续形变：形状之间不跳切',short:'连续形变',desc:'方 / 星 / 流体',ref:refs.morph,control:'形变进度',initial:25,play:true,prompt:'只针对当前画面中需要形状变化的一个元素，用同一组点数建立闭合路径，在圆角方形、五角星与流体有机形之间连续插值。形变只由一个进度变量驱动，进度条、读数与轮廓严格同步。轮廓上选取 3 个特征点作为轨道粒子，位置随轮廓参数同步计算；支持 0% 与 100% 精确定格，支持键盘拖动和 prefers-reduced-motion。不要用三张静态 SVG 交叉淡入来伪装形变，不要给无意义旋转。',target:'06 关卡切换、按钮状态、数据粒子、品牌图形',accept:'拖动经过方→星→流体三段无跳帧、无尖端断裂；快速反向拖动不残留；三个轨道点始终在轮廓上。'},
 {title:'弹性反馈：拖动、释放、回弹',short:'弹性反馈',desc:'拉伸与阻尼回弹',ref:refs.spring,control:'拉伸位移',initial:55,play:true,prompt:'给一个可拖拽或可拉伸的控件建立单一拉伸状态：拖动时主体跟随手指位移，连接带被拉长，后随粒子产生滞后，主体轻微横向拉伸；释放后用真实弹簧物理（stiffness≈260，damping≈18）回到静止位，产生 1–2 次可见但克制的余振。新拖动立即接管当前速度，不重置到起点。按钮与滑块的点击热区不能小于 44px，移动端不能与页面滚动冲突。保留减少动态效果模式。',target:'03/06 交互控件、移动端抽屉、按钮确认反馈',accept:'连续拖动 3 次并中途释放，无跳回起点；松手后 600ms 内稳定；触屏方向锁定正确；余振不影响读数。'},
 {title:'交错动画：让队列有呼吸',short:'交错节奏',desc:'同一进度不同起跑线',ref:refs.stagger,control:'交错进度',initial:35,play:true,prompt:'对同一组重复元素（数据点、卡片、菜单项或棋子）只用一个进度变量驱动，按行列对角线计算每个元素的延迟，形成从左上到右下的交错入场。每个元素位移不超过自身高度的 60%，透明度从 0.25 到 1，缓动使用 cubic-bezier(0.2,0.8,0.2,1)，不要弹跳、不要无限循环。进度回拉时元素沿原路径退回，保持网格对齐；允许减少动态效果时直接显示最终态。',target:'05 矩阵、06 关卡列表、导航或统计格',accept:'拖动进度时逐个起跑清晰可辨；最终态完全对齐；回拉无残留；移动端不横向溢出。'},
 {title:'动态科学可视化：让参数可见',short:'动态科学',desc:'洛伦兹吸引子生长',ref:refs.science,control:'演化步数',initial:62,play:true,prompt:'用 Canvas 2D 实时积分并绘制一个洛伦兹吸引子（σ=10，ρ=28，β=8/3，dt≈0.006），用一个演化步数变量驱动轨迹生长；用户拖动或播放时可看到轨迹在相空间中逐渐成形。坐标投影、比例、参数标注必须与公式一致；已画轨迹保留，新步数只追加，不回退还重播。播放时 40ms 帧步进、到终点后平滑清零重来；提供减少动态效果降级为静态最终轨迹。不要用录屏或 GIF 假装实时计算，不要随机噪声冒充混沌。',target:'05 社会计算实验室、02 复杂系统、10 战略风洞',accept:'首屏 3 秒内出现可辨认的双涡旋；拖动与播放同步；参数标注正确；不出现持续掉帧或残影。'}
]};
let role='art',idx=0,p=35,playing=false,raf=0,last=0,attachment=null,previewURL=null,attHTML='',attDataURL='',feedItems=[],feedSeen=new Set(),currentFeed=null,liveText='',liveData=null,liveBusy=false,apiOnline=false,healthTimer=0;
const svgWrap=(body,extra='')=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 486" role="img" '+extra+'><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#131e2c"/><stop offset="1" stop-color="#070b11"/></linearGradient><linearGradient id="metal" x2="1" y2="1"><stop stop-color="#42566d"/><stop offset="1" stop-color="#142135"/></linearGradient><linearGradient id="oldg" x2="1" y2="1"><stop stop-color="#6b46a1"/><stop offset="1" stop-color="#243d73"/></linearGradient><pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#71849a" stroke-opacity=".075"/></pattern></defs>'+body+'</svg>';
function base(){return '<rect width="900" height="486" fill="url(#bg)"/><rect width="900" height="486" fill="url(#grid)"/>'}
function svgText(x,y,t,size=14,color='#d5dce9',other=''){return '<text x="'+x+'" y="'+y+'" font-family="system-ui,sans-serif" font-size="'+size+'" fill="'+color+'" '+other+'>'+esc(t)+'</text>'}
function art0(){let old='<rect width="900" height="486" fill="#18122a"/><rect x="42" y="67" width="816" height="351" rx="20" fill="#211d37" stroke="#6c5e92"/>'+svgText(66,100,'价值势能 / VALUE DASHBOARD',19,'#e9ddff','font-weight="bold"');['投入 100','产出 72','能力 待验','价值 待验'].forEach((v,i)=>{let x=66+i*193;old+='<rect x="'+x+'" y="129" width="178" height="102" rx="15" fill="url(#oldg)" stroke="#a793db" stroke-opacity=".7"/>'+svgText(x+14,158,['投入','产出','能力','价值'][i],13,'#e9ddff')+svgText(x+14,202,['100','72','?','?'][i],35,'#fff','font-weight="bold"')});for(let i=0;i<3;i++){let x=66+i*257;old+='<rect x="'+x+'" y="248" width="242" height="146" rx="14" fill="#35234b" stroke="#ad82d3" stroke-opacity=".45"/>'+svgText(x+15,277,['生产活动','能力成长','商业趋势'][i],13,'#e9ddff');for(let j=0;j<6;j++)old+='<rect x="'+(x+18+j*33)+'" y="'+(362-[23,44,32,63,37,70][(j+i)%6])+'" width="21" height="'+[23,44,32,63,37,70][(j+i)%6]+'" rx="5" fill="#9f7adf"/>'}let newer='<rect width="900" height="486" fill="#08111e"/><rect width="900" height="486" fill="url(#grid)"/>'+svgText(54,92,'VALUE / 02',13,'#f2b56b','letter-spacing="3"')+svgText(54,149,'投入不是价值。',43,'#f9faff','font-weight="750"')+svgText(56,181,'同一份示例数据 · 一条可以追溯的证据链',14,'#a2afc2');newer+='<path d="M58 256 C187 256 203 257 350 257 L350 309 C203 309 187 327 58 327Z" fill="#f2b56b" opacity=".9"/><path d="M58 327 C190 327 226 334 350 334 L350 355 C226 355 190 355 58 355Z" fill="#60788f" opacity=".6"/><rect x="350" y="257" width="7" height="52" fill="#f2b56b"/><path d="M357 283H541M557 283H738" stroke="#b5c3d4" stroke-dasharray="6 7" stroke-width="2"/><circle cx="549" cy="283" r="8" fill="#08111e" stroke="#b5c3d4"/><circle cx="746" cy="283" r="8" fill="#08111e" stroke="#b5c3d4"/>'+svgText(56,244,'100',32,'#f9faff','font-weight="700"')+svgText(350,244,'72',32,'#f2b56b','font-weight="700"')+svgText(525,244,'待验',20,'#9aa9bd')+svgText(720,244,'待验',20,'#9aa9bd')+svgText(56,380,'投入',14)+svgText(350,380,'产出',14)+svgText(525,380,'能力',14)+svgText(720,380,'价值',14)+svgText(57,420,'示例数据 · 虚线 = 尚无证据',12,'#8092a8');return svgWrap(newer+'<defs><clipPath id="compareClip"><rect id="compareRect" width="315" height="486"/></clipPath></defs><g clip-path="url(#compareClip)">'+old+'</g><g id="splitLine"><path d="M0 0V486" stroke="#f9faff" stroke-width="1.5"/><circle cy="235" r="19" fill="#f9faff"/><path d="M-5 229l-6 6 6 6m10-12 6 6-6 6" stroke="#101927" stroke-width="1.7" fill="none"/></g><rect x="14" y="440" width="71" height="27" fill="#251938"/><rect x="815" y="440" width="71" height="27" fill="#102b37"/>'+svgText(49,458,'旧构图',12,'#f9faff','text-anchor="middle"')+svgText(850,458,'新构图',12,'#f9faff','text-anchor="middle"'))}
function art1(){return svgWrap(base()+svgText(46,82,'信息层级 / 同一组示例数字',16,'#f2b56b')+svgText(46,121,'让关键数字成为主角',30,'#f9faff','font-weight="bold"')+'<g id="hierMain" transform="translate(49 173)"><text id="mainNumber" x="0" y="78" fill="#f2b56b" font-family="ui-monospace,monospace" font-size="84" font-weight="bold">72</text>'+svgText(3,108,'已记录产出 / 示例',14)+'</g><g id="hierSecondary" transform="translate(432 168)">'+[0,1,2].map((i)=>'<path d="M0 '+(i*74+59)+'H385" stroke="#ffffff1b"/>'+svgText(0,i*74+25,['投入','尚未归因','能力与价值'][i],15)+svgText(382,i*74+25,['100','28','待验证'][i],21,'#d5dce9','text-anchor="end"')).join('')+'</g><g transform="translate(50 365)"><rect width="800" height="12" fill="#31465b"/><rect width="576" height="12" fill="#f2b56b"/></g>'+svgText(50,408,'已记录产出 72 / 投入 100',14,'#a2afc2')+svgText(50,438,'示例，不代表真实效率或价值兑现。',12,'#71859b'))}
function art2(){return svgWrap(base()+svgText(46,82,'一个品牌，三种视觉主角',29,'#f9faff','font-weight="bold"')+svgText(46,111,'空间 / 科学 / 编辑 · 统一色彩与类型，不统一构图',14,'#9aa9bd')+'<g id="brandScenes">'+[0,1,2].map((i)=>{let x=46+i*275,inner='';if(i===0){inner='<path d="M16 140 111 94 234 141 139 186Z" fill="#293a50"/><path d="M70 112v-42l38-19 38 20v42l-38 20Z" fill="#40566e"/><path d="M108 51v82l38-20V71Z" fill="#25384c"/><path d="M124 125V86l38-19 38 20v39l-38 20Z" fill="#33485d"/><path d="M162 67v79l38-20V87Z" fill="#213346"/><path d="M81 92l15-7v15l-15 8Z" fill="#f2b56b"/><path d="M173 99l15-7v15l-15 8Z" fill="#f2b56b"/>'}else if(i===1){inner='<g fill="none" stroke="#758ca4" stroke-width="1.5"><path d="M30 146L98 78 169 115 220 57M98 78l39 88 83-109M30 146l107 20 32-51"/></g>'+[[30,146],[98,78],[169,115],[220,57],[137,166]].map(([a,b],j)=>'<circle cx="'+a+'" cy="'+b+'" r="'+(j===1?13:7)+'" fill="'+(j===1?'#f2b56b':'#8199ac')+'"/>').join('')}else{inner=svgText(17,74,'CREATIVE',28,'#f9faff','font-weight="800"')+svgText(17,105,'STUDIO',28,'#f2b56b','font-weight="800"')+'<path d="M20 134H219M20 144H175M20 154H196" stroke="#96a8bd" stroke-width="2"/><rect x="20" y="171" width="65" height="9" fill="#f2b56b"/>'}return '<g transform="translate('+x+' 153)"><rect width="258" height="229" fill="#0c1625" stroke="#ffffff25"/>'+inner+svgText(17,25,['01 / SPACE','02 / SCIENCE','04 / EDITORIAL'][i],10,'#f2b56b','letter-spacing="1.4"')+svgText(17,213,['空间叙事','关系演变','编辑表达'][i],15,'#e5ebf4')+'</g>'}).join('')+'</g><g id="brandSwatches" transform="translate(46 414)">'+['#050a15','#f9faff','#f2b56b','#d5dce9'].map((c,i)=>'<rect x="'+i*33+'" width="24" height="19" fill="'+c+'" stroke="#ffffff30"/>').join('')+svgText(152,14,'共同基因 · 不同构图',13,'#9aa9bd')+'</g>')}
function motion0(){return svgWrap(base()+svgText(46,80,'让一个状态，驱动整条路径。',28,'#f9faff','font-weight="bold"')+svgText(47,108,'拖动进度：位置 / 轨迹 / 读数 同步',14,'#a2afc2')+'<g transform="translate(35 8)"><path d="M75 324 C163 324 173 174 300 174 S450 329 544 280 S660 180 783 158" fill="none" stroke="#314c62" stroke-width="42" opacity=".5"/><path id="track" d="M75 324 C163 324 173 174 300 174 S450 329 544 280 S660 180 783 158" fill="none" stroke="#7294a6" stroke-width="2" stroke-dasharray="4 6"/><path id="trackFill" d="M75 324 C163 324 173 174 300 174 S450 329 544 280 S660 180 783 158" fill="none" stroke="#8bc8d6" stroke-width="3"/><g id="travel"><circle r="27" fill="#8bc8d6" opacity=".12"/><circle r="10" fill="#8bc8d6"/><circle r="4" fill="#f9faff"/></g>'+svgText(67,355,'起点',12)+svgText(783,140,'终点',12,'#a2afc2','text-anchor="end"')+'</g><g transform="translate(46 404)"><rect width="808" height="7" fill="#ffffff16"/><rect id="syncFill" width="0" height="7" fill="#8bc8d6"/>'+svgText(0,30,'PATH PROGRESS',11,'#8293a8')+'<text id="syncNum" x="808" y="30" text-anchor="end" fill="#8bc8d6" font-size="18" font-family="monospace">36%</text></g>')}
function layerPlate(y,i){let col=['#394d64','#466174','#597684','#8bc8d6'][i];return '<g id="plate'+i+'" class="plate" transform="translate(450 '+y+')"><path d="M-202 0 0 -77 202 0 0 77Z" fill="'+col+'" fill-opacity=".75" stroke="#b4d8e3" stroke-opacity=".5"/><path d="M-202 0 0 77 0 91 -202 14Z" fill="#19283b"/><path d="M0 77 202 0 202 14 0 91Z" fill="#233d50"/><path d="M-132 0 0 -50 132 0 0 50Z" stroke="#d5e4eb" stroke-opacity=".35" fill="none"/><path d="M-65 0 0 -25 65 0 0 25Z" fill="#a7b9c8" fill-opacity=".18"/><circle r="7" fill="'+(i===3?'#f9faff':'#f2b56b')+'"/><path d="M202 7H278" stroke="#8197a8" stroke-dasharray="3 4"/>'+svgText(289,12,['底座','采集','分析','应用'][i],14,'#d5dce9')+'</g>'}
function motion1(){return svgWrap(base()+svgText(46,80,'空间拆解 / 四层结构',29,'#f9faff','font-weight="bold"')+svgText(46,108,'结构身份不变，拆解距离由同一个滑块控制。',14,'#9aa9bd')+'<path id="axisLine" d="M450 105V415" stroke="#8bc8d6" stroke-opacity=".5" stroke-dasharray="5 7"/>'+[0,1,2,3].map(i=>layerPlate(300-i*18,i)).join('')+svgText(46,447,'原理示意 · 非真实设备结构',12,'#8193a6'))}
function motion2(){return svgWrap(base()+svgText(46,80,'几何不靠猜，变化由公式决定。',28,'#f9faff','font-weight="bold"')+svgText(47,108,'以同一角度状态驱动射线、弧线、坐标和读数。',14,'#9aa9bd')+'<g transform="translate(360 333)"><path d="M-239 0H280M0 52V-195" stroke="#617a91" stroke-opacity=".5"/><path d="M0 0H238" stroke="#d5dce9" stroke-width="2"/><path id="angleWedge" fill="#8bc8d6" opacity=".18"/><path id="angleArc" fill="none" stroke="#8bc8d6" stroke-width="2"/><line id="ray" x1="0" y1="0" stroke="#f2b56b" stroke-width="3"/><circle id="rayEnd" r="7" fill="#f2b56b"/><circle r="5" fill="#f9faff"/>'+svgText(-15,22,'O',15)+svgText(247,21,'A',15)+'<text id="bLabel" fill="#f4c791" font-size="15">B</text><text id="angleLabel" fill="#8bc8d6" font-size="22" font-weight="bold"/></g><g transform="translate(670 186)"><text id="angleNum" x="0" y="0" font-size="48" font-family="monospace" fill="#f2b56b" font-weight="bold">45°</text>'+svgText(0,30,'∠AOB',15,'#d5dce9')+'<text id="coord" y="74" fill="#a2afc2" font-size="13"/></g>'+svgText(46,447,'教学演示：0°–180°，边界可复核。',12,'#8293a8'))}

function art3(){
  const baseSvg='<rect width="900" height="486" fill="#08111e"/><rect width="900" height="486" fill="url(#grid)"/>';
  const dim='<path d="M70 108H830M70 430H830" stroke="#ffffff10"/><path d="M105 72V430M795 72V430" stroke="#ffffff08"/>';
  return svgWrap(baseSvg+dim+svgText(70,88,'构图演变 / 同一组内容 · 三种秩序',12,'#8c9bad','letter-spacing="2"')+
    '<g id="cFrame"><rect width="1" height="1" fill="#17283a" stroke="#ffffff1f"/><path id="cFrameArt" d="" fill="none" stroke="#5e7d95" stroke-width="1.2"/><circle id="cFrameOrb" cx="0" cy="0" r="0" fill="#f2b56b" opacity=".82"/><path id="cFrameSw" d="" stroke="#8bc8d6" stroke-width="1" opacity=".7"/></g>'+
    '<text id="cTitle" font-family="system-ui,sans-serif" font-size="38" font-weight="700" fill="#f4f1ea">注意力落在哪里</text>'+
    '<text id="cSub" font-family="system-ui,sans-serif" font-size="14" fill="#9aa3ae">同一份数据，三种阅读节奏</text>'+
    '<circle id="cDisc" fill="none" stroke="#f2b56b" stroke-width="2"/><circle id="cDiscDot" fill="#f2b56b"/>'+
    '<text id="cNum" font-family="ui-monospace,monospace" font-size="13" fill="#68778a">COMPOSITION / 03</text>'+
    '<path id="cRule" stroke="#f2b56b" stroke-width="2"/>'+
    '<text id="cMode" x="70" y="456" font-family="system-ui,sans-serif" font-size="12" fill="#9aa3ae"></text>');
}
function art4(){
  return svgWrap('<rect width="900" height="486" fill="#081019"/><rect width="900" height="486" fill="url(#grid)"/>'+
    '<defs><radialGradient id="lightHalo"><stop stop-color="#f2b56b" stop-opacity=".42"/><stop offset="1" stop-color="#f2b56b" stop-opacity="0"/></radialGradient><linearGradient id="ceramic" x1="0" x2="1" y1="0" y2="1"><stop id="cStop1" stop-color="#d9d3c6"/><stop id="cStop2" offset="1" stop-color="#4a5058"/></linearGradient><linearGradient id="brass" x1="0" x2="1" y1="0" y2="1"><stop id="bStop1" stop-color="#f6d29a"/><stop id="bStop2" offset="1" stop-color="#6a4a22"/></linearGradient></defs>'+
    '<circle id="lightHalo" cx="300" cy="80" r="180" fill="url(#lightHalo)"/><circle id="lightOrb" cx="300" cy="80" r="12" fill="#fff3dc"/>'+
    svgText(46,88,'材质与光影 / 同一主光 · 两种表面',12,'#8c9bad','letter-spacing="2"')+
    svgText(46,120,'光不是装饰，它解释体积。',26,'#f4f1ea','font-weight="700"')+
    '<path d="M450 142V424" stroke="#ffffff12"/>'+
    svgText(190,438,'哑光陶瓷 / MATTE CERAMIC',11,'#7d8997','text-anchor="middle"')+svgText(640,438,'拉丝黄铜 / BRUSHED BRASS',11,'#7d8997','text-anchor="middle"')+
    '<ellipse id="shA" cx="280" cy="398" rx="92" ry="13" fill="#000" opacity=".55"/><ellipse id="shB" cx="650" cy="398" rx="92" ry="13" fill="#000" opacity=".55"/>'+
    '<g id="objA"><path d="M212 394V272a73 73 0 0 1 146 0v122Z" fill="url(#ceramic)"/><path d="M238 394V274a47 47 0 0 1 94 0" fill="none" stroke="#ffffff22" stroke-width="1.5"/><circle id="hiA" cx="248" cy="300" r="16" fill="#fff8ea" opacity=".5"/></g>'+'<g id="objB"><rect x="574" y="208" width="150" height="182" fill="url(#brass)"/><rect x="600" y="208" width="22" height="182" fill="#fff0cf" opacity=".18"/><rect x="652" y="208" width="8" height="182" fill="#1f1408" opacity=".22"/><circle id="hiB" cx="592" cy="255" r="22" fill="#fff6df" opacity=".7"/></g>'+
    '<g id="lightRay"><path id="rayLine" d="" stroke="#f2b56b" stroke-opacity=".25" stroke-dasharray="3 6"/></g>'+
    svgText(46,462,'拖动滑块移动主光；高光、阴影和反射同步变化',11,'#66727f'));
}
function motion3(){
  return svgWrap('<rect width="900" height="486" fill="#081019"/><rect width="900" height="486" fill="url(#grid)"/>'+
    svgText(46,88,'连续形变 / ONE PATH · THREE IDENTITIES',12,'#8c9bad','letter-spacing="2"')+svgText(46,120,'不是三个图标，是同一个形状。',26,'#f4f1ea','font-weight="700"')+
    '<defs><radialGradient id="morphFill"><stop id="mStop1" stop-color="#8bc8d6" stop-opacity=".26"/><stop id="mStop2" offset="1" stop-color="#f2b56b" stop-opacity=".1"/></radialGradient></defs>'+
    '<circle cx="450" cy="278" r="142" fill="none" stroke="#ffffff0e" stroke-dasharray="2 8"/>'+
    '<path id="morphPath" d="" fill="url(#morphFill)" stroke="#8bc8d6" stroke-width="2.2" stroke-linejoin="round"/>'+
    '<g id="morphA"><circle r="5" fill="#8bc8d6"/><circle r="14" fill="#8bc8d6" opacity=".14"/></g><g id="morphB"><circle r="4" fill="#f2b56b"/><circle r="12" fill="#f2b56b" opacity=".14"/></g><g id="morphC"><circle r="3" fill="#f4f1ea" opacity=".9"/></g>'+
    '<g transform="translate(46 408)"><text id="morphLabel" font-family="system-ui,sans-serif" font-size="15" fill="#f4f1ea">圆角方形</text><text id="morphVal" x="808" y="0" text-anchor="end" font-family="ui-monospace,monospace" font-size="12" fill="#8bc8d6">0.00</text><path d="M0 18H808" stroke="#ffffff14"/></g>'+
    svgText(46,460,'同一个进度变量驱动轮廓、轨道粒子与读数',11,'#66727f'));
}
function motion4(){
  return svgWrap('<rect width="900" height="486" fill="#081019"/><rect width="900" height="486" fill="url(#grid)"/>'+
    svgText(46,88,'弹性反馈 / PULL · RELEASE · SETTLE',12,'#8c9bad','letter-spacing="2"')+svgText(46,120,'拉伸有形状，松手有惯性。',26,'#f4f1ea','font-weight="700"')+
    '<path d="M160 270H810" stroke="#263544" stroke-width="1" stroke-dasharray="2 7"/><path d="M160 330V210" stroke="#ffffff18"/>'+
    '<path id="eBand" d="" fill="none" stroke="#8bc8d6" stroke-width="2" opacity=".75"/>'+
    '<path d="M420 246v48" stroke="#ffffff2a"/><text x="420" y="236" text-anchor="middle" font-family="ui-monospace,monospace" font-size="10" fill="#66727f">REST</text>'+
    '<circle id="eTrail2" r="9" fill="#8bc8d6" opacity=".16"/><circle id="eTrail1" r="14" fill="#8bc8d6" opacity=".26"/>'+
    '<g id="eDisc"><circle r="26" fill="#8bc8d6"/><circle cx="-6" cy="-7" r="7" fill="#fff" opacity=".34"/><path d="M-8 0h16M0-8v16" stroke="#081019" stroke-width="2" opacity=".55"/></g>'+
    '<g transform="translate(46 408)"><text id="eLabel" font-family="system-ui,sans-serif" font-size="15" fill="#f4f1ea">伸长 0 px</text><text id="eVal" x="808" y="0" text-anchor="end" font-family="ui-monospace,monospace" font-size="12" fill="#8bc8d6">DAMPING 18</text><path d="M0 18H808" stroke="#ffffff14"/></g>'+
    svgText(46,460,'后随粒子按比例滞后，主体沿拉伸方向轻微变扁',11,'#66727f'));
}
function motion5(){
  let cells=''; for(let r=0;r<5;r++) for(let c=0;c<9;c++){let i=r*9+c,x=116+c*78,y=140+r*54; cells+='<rect id="st'+i+'" x="'+(x-14)+'" y="'+(y-26)+'" width="28" height="52" rx="4" fill="#456079"/>'}
  return svgWrap('<rect width="900" height="486" fill="#081019"/><rect width="900" height="486" fill="url(#grid)"/>'+
    svgText(46,86,'交错动画 / ONE PROGRESS · STAGGERED LANES',12,'#8c9bad','letter-spacing="2"')+svgText(46,116,'同一进度，不同的起跑线。',26,'#f4f1ea','font-weight="700"')+
    '<g id="stWrap">'+cells+'</g>'+
    '<g transform="translate(46 408)"><text id="sLabel" font-family="system-ui,sans-serif" font-size="15" fill="#f4f1ea">已到达 12 / 45</text><text x="808" y="0" text-anchor="end" font-family="ui-monospace,monospace" font-size="12" fill="#8bc8d6">45 CELLS · 7 LANES</text><path d="M0 18H808" stroke="#ffffff14"/></g>'+
    svgText(46,460,'对角线延迟 35ms · 缓动 cubic-bezier(0.2, 0.8, 0.2, 1)',11,'#66727f'));
}
function motion6(){
  return '<canvas id="lorenz" width="900" height="486" aria-label="洛伦兹吸引子实时轨迹"></canvas><span class="stage-label">LORENZ SYSTEM · σ 10 · ρ 28 · β 8/3</span><span class="stage-bottom">Canvas 2D · 实时积分绘制 / x–z 投影</span>';
}
/*__END_DEMOS__*/
const renderers={art:[art0,art1,art2,art3,art4],motion:[motion0,motion1,motion2,motion3,motion4,motion5,motion6]};
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function lerp(a,b,t){return a+(b-a)*t}
function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
function lerpK(keys,t){let s=t*(keys.length-1),i=Math.min(keys.length-2,Math.floor(s)),f=ease(s-i),a=keys[i],b=keys[i+1],o={};for(let k in a)o[k]=(typeof a[k]==='number'&&typeof b[k]==='number')?lerp(a[k],b[k],f):(f<.5?a[k]:b[k]);return o}
function drawLorenz(pct){
  const cv=$('lorenz'); if(!cv||!cv.getContext)return; const ctx=cv.getContext('2d'),W=900,H=486;
  ctx.clearRect(0,0,W,H); ctx.fillStyle='#081019'; ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='rgba(255,255,255,.045)'; ctx.lineWidth=1;
  for(let x=90;x<W;x+=90){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
  for(let y=66;y<H;y+=90){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
  ctx.strokeStyle='rgba(255,255,255,.08)'; ctx.beginPath();ctx.moveTo(90,420);ctx.lineTo(810,420);ctx.stroke();
  const total=Math.max(30,Math.floor(pct/100*5200)), dt=.006, sigma=10, rho=28, beta=8/3;
  ctx.fillStyle='rgba(140,155,170,.75)'; ctx.font='11px system-ui,sans-serif';
  ctx.fillText('时间演化 →  步数 '+(total)+' / 5200', 46, 62);
  ctx.fillText('σ=10   ρ=28   β=8/3', 46, 82);
  ctx.fillStyle='rgba(140,155,170,.5)'; ctx.font='10px ui-monospace,monospace'; ctx.fillText('x–z PROJECTION', 700, 462);
  let x=.1,y=0,z=0, px=null,py=null, count=0;
  const mini=Math.max(1,Math.floor(total/900));
  const pts=[]; for(let i=0;i<total;i++){let dx=sigma*(y-x),dy=x*(rho-z)-y,dz=x*y-beta*z; x+=dx*dt;y+=dy*dt;z+=dz*dt; if(i%mini===0||i===total-1)pts.push([450+x*11.2,400-z*7.4]);}
  ctx.lineWidth=1.15; ctx.lineJoin='round';
  for(let i=1;i<pts.length;i++){let a=pts[i-1],b=pts[i]; const f=i/pts.length; ctx.strokeStyle='rgba('+Math.round(lerp(75,242,f))+','+Math.round(lerp(150,181,f))+','+Math.round(lerp(170,107,f))+','+(0.22+0.55*f)+')'; ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}
  let e=pts[pts.length-1]; ctx.beginPath(); ctx.arc(e[0],e[1],10,0,6.283); ctx.fillStyle='rgba(242,181,107,.16)'; ctx.fill(); ctx.beginPath(); ctx.arc(e[0],e[1],3.2,0,6.283); ctx.fillStyle='#f2b56b'; ctx.fill();
  return total;
}
const compK=[
 {fx:325,fy:178,fw:250,fh:208,frot:0,tx:335,ty:122,sx:337,sy:158,dcx:450,dcy:262,dr:38,nx:736,ny:88,ruleX:335,ruleY:130,ruleW:230,mode:'A / 居中对称 · 稳定、仪式感'},
 {fx:70,fy:128,fw:392,fh:262,frot:0,tx:520,ty:176,sx:523,sy:205,dcx:722,dcy:315,dr:62,nx:520,ny:340,ruleX:520,ruleY:327,ruleW:190,mode:'B / 左右编辑 · 主次分明、可读性高'},
 {fx:176,fy:112,fw:424,fh:240,frot:-8,tx:88,ty:414,sx:91,sy:440,dcx:742,dcy:132,dr:46,nx:742,ny:196,ruleX:88,ruleY:456,ruleW:150,mode:'C / 对角动势 · 张力强、适合海报'}
];
function stageUpdate(){
  const q=p/100;$('progress').value=p;
  let outText=Math.round(p)+'%';
  if(role==='motion'&&idx===2)outText=Math.round(p*1.8)+'°';
  if(role==='motion'&&idx===6)outText=Math.round(p)+'%';
  $('progressText').textContent=outText;
  try{
  if(role==='art'&&idx===0){$('compareRect').setAttribute('width',p*9);$('splitLine').setAttribute('transform','translate('+Math.max(19,Math.min(881,p*9))+' 0)');$('splitLine').setAttribute('opacity',p===0||p===100?'.65':'1')}
  else if(role==='art'&&idx===1){$('mainNumber').setAttribute('font-size',36+70*q);$('hierSecondary').setAttribute('opacity',1-.4*q);$('hierMain').setAttribute('transform','translate(49 '+(183-18*q)+')')}
  else if(role==='art'&&idx===2){$('brandScenes').setAttribute('opacity',.48+.52*q);$('brandSwatches').setAttribute('opacity',.25+.75*q);$('brandScenes').querySelectorAll('text').forEach(t=>{if(t.getAttribute('fill')==='#f2b56b'||t.dataset.brand){t.dataset.brand='1';t.setAttribute('fill',q>.5?'#f2b56b':'#92b8d7')}})}
  else if(role==='art'&&idx===3){let k=lerpK(compK,q);let fr=$('cFrame');fr.setAttribute('transform','translate('+k.fx+' '+k.fy+') rotate('+k.frot+' '+(k.fw/2)+' '+(k.fh/2)+')');let rect=fr.querySelector('rect');rect.setAttribute('width',Math.max(1,k.fw));rect.setAttribute('height',Math.max(1,k.fh));let art=fr.querySelector('#cFrameArt');art.setAttribute('d','M0 '+(k.fh*.72)+' Q '+(k.fw*.28)+' '+(k.fh*.28)+' '+(k.fw*.55)+' '+(k.fh*.58)+' T '+k.fw+' '+(k.fh*.3));let orb=fr.querySelector('#cFrameOrb');orb.setAttribute('cx',k.fw*.78);orb.setAttribute('cy',k.fh*.26);orb.setAttribute('r',Math.max(10,Math.min(k.fw,k.fh)*.12));let sw=fr.querySelector('#cFrameSw');sw.setAttribute('d','M'+(k.fw*.1)+' '+(k.fh*.86)+' q '+(k.fw*.2)+' -18 '+(k.fw*.4)+' 0 t '+(k.fw*.4)+' 0');$('cTitle').setAttribute('x',k.tx);$('cTitle').setAttribute('y',k.ty);$('cSub').setAttribute('x',k.sx);$('cSub').setAttribute('y',k.sy);$('cDisc').setAttribute('cx',k.dcx);$('cDisc').setAttribute('cy',k.dcy);$('cDisc').setAttribute('r',k.dr);$('cDiscDot').setAttribute('cx',k.dcx);$('cDiscDot').setAttribute('cy',k.dcy);$('cDiscDot').setAttribute('r',Math.max(3,k.dr*.16));$('cNum').setAttribute('x',k.nx);$('cNum').setAttribute('y',k.ny);$('cNum').textContent='COMPOSITION / 0'+(Math.round(p/50)+1);$('cRule').setAttribute('d','M'+k.ruleX+' '+k.ruleY+'H'+(k.ruleX+k.ruleW));$('cMode').textContent=k.mode;$('progressText').textContent=['A','B','C'][Math.round(p/50)]+' · '+Math.round(p)+'%'}
  else if(role==='art'&&idx===4){let a=(p/100)*Math.PI*1.15-.575*Math.PI,lx=590+Math.sin(a)*250,ly=188-Math.cos(a)*32;$('lightOrb').setAttribute('cx',lx);$('lightOrb').setAttribute('cy',ly);$('lightHalo').setAttribute('cx',lx);$('lightHalo').setAttribute('cy',ly);let ra=Math.atan2(360-ly,lx-450)*180/Math.PI;$('hiA').setAttribute('cx',258+(lx-258)*.05);$('hiA').setAttribute('cy',300+(ly-300)*.05);$('hiB').setAttribute('cx',620+(lx-620)*.075);$('hiB').setAttribute('cy',272+(ly-272)*.065);$('shA').setAttribute('cx',285-(lx-450)*.18);$('shB').setAttribute('cx',650-(lx-450)*.18);$('rayLine').setAttribute('d','M'+lx+' '+ly+'L285 370M'+lx+' '+ly+'L650 360');$('progressText').textContent='光位 '+Math.round(p)+'%'}
  else if(role==='motion'&&idx===0){let path=$('track'),len=path.getTotalLength(),pos=path.getPointAtLength(len*q);$('trackFill').setAttribute('stroke-dasharray',(len*q)+' '+len);$('travel').setAttribute('transform','translate('+pos.x+' '+pos.y+')');$('syncFill').setAttribute('width',808*q);$('syncNum').textContent=Math.round(p)+'%'}
  else if(role==='motion'&&idx===1){for(let i=0;i<4;i++)$('plate'+i).setAttribute('transform','translate(450 '+(332-i*(15+58*q))+')')}
  else if(role==='motion'&&idx===2){let deg=p*1.8,a=deg*Math.PI/180,r=182,x=r*Math.cos(a),y=-r*Math.sin(a),rr=75,ax=rr*Math.cos(a),ay=-rr*Math.sin(a);$('ray').setAttribute('x2',x);$('ray').setAttribute('y2',y);$('rayEnd').setAttribute('cx',x);$('rayEnd').setAttribute('cy',y);$('angleWedge').setAttribute('d','M0 0L'+rr+' 0 A'+rr+' '+rr+' 0 0 0 '+ax+' '+ay+'Z');$('angleArc').setAttribute('d','M'+rr+' 0 A'+rr+' '+rr+' 0 0 0 '+ax+' '+ay);$('angleLabel').setAttribute('x',92*Math.cos(a/2));$('angleLabel').setAttribute('y',-92*Math.sin(a/2)-7);$('angleLabel').textContent=Math.round(deg)+'°';$('angleNum').textContent=Math.round(deg)+'°';$('bLabel').setAttribute('x',x+10);$('bLabel').setAttribute('y',y-9);$('coord').textContent='单位方向 ≈ ('+(Math.cos(a)).toFixed(2)+', '+(Math.sin(a)).toFixed(2)+')'}
  else if(role==='motion'&&idx===3){let t=q,N=168,pts=[],ws=[];for(let i=0;i<N;i++){let th=i/N*Math.PI*2;let sq=1/Math.max(Math.abs(Math.cos(th)),Math.abs(Math.sin(th))),st=.72+.28*Math.cos(5*th),bl=1+.12*Math.sin(3*th+1.2)+.06*Math.cos(2*th);let w=t<.5?lerp(sq,st,ease(t*2)):lerp(st,bl,ease((t-.5)*2));ws.push(w);pts.push([450+Math.cos(th)*112*w,274+Math.sin(th)*112*w])}let d='M'+pts[0][0].toFixed(1)+' '+pts[0][1].toFixed(1);for(let i=1;i<pts.length;i++)d+='L'+pts[i][0].toFixed(1)+' '+pts[i][1].toFixed(1);d+='Z';$('morphPath').setAttribute('d',d);[[0,'morphA'],[.12,'morphB'],[.31,'morphC']].forEach(([o,id])=>{let fi=((t+o)%1)*N,i=Math.floor(fi),f=fi-i,a=pts[i%N],b=pts[(i+1)%N];$(id).setAttribute('transform','translate('+(lerp(a[0],b[0],f))+','+(lerp(a[1],b[1],f))+')')});$('morphLabel').textContent=t<.25?'圆角方形':t<.5?'方 → 星 过渡':t<.75?'五角星 ↔ 流体':'流体有机形';$('morphVal').textContent=t.toFixed(2);$('progressText').textContent=Math.round(p)+'%'}
  else if(role==='motion'&&idx===4){let dx=q*158,rest=420,cx=rest+dx;$('eDisc').setAttribute('transform','translate('+cx+',270) scale('+(1+.18*q)+','+(1-.12*q)+')');$('eTrail1').setAttribute('cx',cx-dx*.36);$('eTrail1').setAttribute('cy',270);$('eTrail2').setAttribute('cx',cx-dx*.62);$('eTrail2').setAttribute('cy',270);$('eBand').setAttribute('d','M160 270 C '+(160+(cx-160)*.42)+' '+(270-34*q)+', '+(160+(cx-160)*.7)+' '+(270+28*q)+', '+cx+' 270');$('eLabel').textContent='伸长 '+Math.round(dx)+' px · 滞后 '+Math.round(dx*.62)+' px';$('progressText').textContent=Math.round(p)+'%'}
  else if(role==='motion'&&idx===5){let done=0;for(let r=0;r<5;r++)for(let c=0;c<9;c++){let i=r*9+c,delay=(c+r*.7)*.034,local=clamp((q*1.55-delay)/.55,0,1),ee=1-Math.pow(1-local,3),el=$('st'+i);if(!el)continue;el.setAttribute('transform','translate(0 '+(26-ee*36)+')');el.setAttribute('opacity',(.22+.78*ee).toFixed(2));el.setAttribute('fill',local>.98?'#8bc8d6':(local>.55?'#6f9fb0':'#456079'));if(local>.98)done++}$('sLabel').textContent='已到达 '+done+' / 45';$('progressText').textContent=Math.round(p)+'%'}
  else if(role==='motion'&&idx===6){drawLorenz(p);$('progressText').textContent=Math.round(p)+'%'}
  }catch(err){console.warn('stage',err)}
}
const thumbnails=[
 '<path d="M3 7h20v28H3Z" fill="#665189"/><path d="M27 7h20v28H27Z" fill="#203348"/><path d="M30 27l14-12" stroke="#f2b56b" stroke-width="2"/><path d="M25 2v38" stroke="#f4f1ea"/>',
 '<path d="M3 7h44v28H3Z" fill="#17283a"/><text x="7" y="27" font-size="20" fill="#f2b56b" font-weight="bold">72</text><path d="M30 13h13m-13 8h13m-13 8h13" stroke="#9aa3ae"/>',
 '<path d="M2 8h14v26H2Zm16 0h14v26H18Zm16 0h14v26H34Z" fill="#263a50"/><path d="M5 26l4-10 4 10m8-8 5 8 4-10m7 2h8m-8 5h8" fill="none" stroke="#f2b56b"/>',
 '<rect x="12" y="12" width="12" height="20" fill="#22384b"/><rect x="27" y="12" width="12" height="20" fill="none" stroke="#f2b56b" stroke-width="1.4"/><circle cx="38" cy="10" r="4" fill="#f2b56b"/>',
 '<circle cx="14" cy="20" r="9" fill="#aebef0"/><rect x="27" y="9" width="12" height="22" fill="#c9974e"/><circle cx="10" cy="15" r="3" fill="#fff" opacity=".6"/>',
 '<path d="M3 34Q13 0 24 21T47 8" fill="none" stroke="#8bc8d6" stroke-width="2"/><circle cx="24" cy="21" r="4" fill="#8bc8d6"/>',
 '<path d="M3 28l22-9 22 9-22 9Z M3 19l22-9 22 9-22 9Z M3 10l22-9 22 9-22 9Z" fill="#38596b" stroke="#8bc8d6" stroke-width=".8"/>',
 '<path d="M9 33H44M9 33L28 8" stroke="#8bc8d6" stroke-width="2"/><path d="M23 33A14 14 0 0 0 17 21" stroke="#f2b56b" fill="none"/>',
 '<path d="M25 4l5 13 12-5-8 10 10 8-14 1-3 12-3-12-14-1 10-8-8-10 12 5Z" fill="#467486" stroke="#8bc8d6" stroke-width="1.3"/>',
 '<circle cx="25" cy="20" r="8" fill="#8bc8d6"/><circle cx="17" cy="20" r="5" fill="#8bc8d6" opacity=".35"/><circle cx="11" cy="20" r="3" fill="#8bc8d6" opacity=".2"/><path d="M2 20h9" stroke="#55717e"/>',
 '<g fill="#8bc8d6"><rect x="4" y="6" width="5" height="8"/><rect x="12" y="12" width="5" height="8" opacity=".8"/><rect x="20" y="18" width="5" height="8" opacity=".6"/><rect x="28" y="24" width="5" height="8" opacity=".45"/><rect x="36" y="30" width="5" height="8" opacity=".3"/></g>',
 '<path d="M3 28C10 4 17 4 24 22S39 34 47 12" fill="none" stroke="#8bc8d6" stroke-width="1.5"/><circle cx="24" cy="22" r="3" fill="#f2b56b"/>'
];
function stopPlay(){playing=false;cancelAnimationFrame(raf);const b=$('play');if(b)b.textContent='播放'}
function showPane(live){$('methodPane').hidden=live;$('livePane').hidden=!live;$('methodTab').setAttribute('aria-pressed',String(!live));$('liveTab').setAttribute('aria-pressed',String(live))}
function select(r,i=0){
  stopPlay();role=r;idx=i;currentFeed=null;const m=methods[r][i];p=m.initial;
  document.documentElement.style.setProperty('--role',r==='art'?'var(--art)':'var(--motion)');
  $('studio').classList.toggle('motion',r==='motion');
  $('artRole').setAttribute('aria-pressed',String(r==='art'));$('motionRole').setAttribute('aria-pressed',String(r==='motion'));
  $('artRole').querySelector('.state').textContent=r==='art'?'此刻正在看：'+m.short+' · '+m.desc:'切换至美术总监工作室';
  $('motionRole').querySelector('.state').textContent=r==='motion'?'此刻正在看：'+m.short+' · '+m.desc:'切换至交互总监工作室';
  $('sceneTitle').textContent=String(i+1).padStart(2,'0')+' / '+m.title;$('sceneTag').textContent='LIVE DEMO / '+r.toUpperCase()+' · '+(i+1)+'/'+methods[r].length;
  $('stage').classList.toggle('compare',r==='art'&&i===0);
  $('stage').innerHTML=renderers[r][i]()+((r==='motion'&&i===6)?'':'<span class="stage-label">PROGRAMMED STUDY</span><span class="stage-bottom">交互示例 / 非现有页面截图</span>');
  $('controlLabel').textContent=m.control;$('play').hidden=!m.play;
  const tk=r==='art'?i:i+5;
  $('filmstrip').innerHTML=methods[r].map((x,j)=>'<button class="film" data-index="'+j+'" aria-pressed="'+(j===i)+'"><svg viewBox="0 0 50 42" aria-hidden="true">'+thumbnails[r==='art'?j:j+5]+'</svg><span><strong>'+esc(x.short)+'</strong><span>'+esc(x.desc)+'</span></span></button>').join('');
  $('methodRole').textContent='ART MOTION / 0'+(i+1)+' OF 0'+methods[r].length;
  $('methodRole').textContent=(r==='art'?'ART':'MOTION')+' / METHOD 0'+(i+1);
  $('methodTitle').textContent=m.title;
  $('methodSource').innerHTML='方法参考：<a href="'+m.ref[1]+'" target="_blank" rel="noopener noreferrer">'+esc(m.ref[0])+'</a> · 中文适配';
  $('prompt').textContent=m.prompt;
  $('usecase').innerHTML='<b>适用：</b>'+esc(m.target)+'<br><b>验收：</b>'+esc(m.accept);
  $('generated').hidden=true;liveText='';
  stageUpdate();
}
$('artRole').onclick=()=>select('art');$('motionRole').onclick=()=>select('motion');
$('filmstrip').onclick=e=>{let b=e.target.closest('[data-index]');if(b)select(role,+b.dataset.index)};
$('progress').oninput=e=>{stopPlay();p=+e.target.value;stageUpdate()};
$('resetScene').onclick=()=>{stopPlay();p=methods[role][idx].initial;stageUpdate()};
$('play').onclick=()=>{
  if(playing){stopPlay();return}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){notify('系统已启用减少动态效果，请手动拖动。');return}
  playing=true;$('play').textContent='暂停';last=performance.now();
  const loopScene=role==='motion'&&idx===6;let dir=p>=100?-1:1;
  function tick(t){
    if(!playing)return;
    let speed=loopScene?.045:(role==='art'?.024:.016);
    if(loopScene){if(p>=100){p=0} p=Math.min(100,p+Math.min(t-last,50)*speed)}
    else{p+=dir*Math.min(t-last,50)*speed;if(p>=100){p=100;dir=-1}if(p<=0){p=0;dir=1}}
    last=t;stageUpdate();raf=requestAnimationFrame(tick)
  }
  raf=requestAnimationFrame(tick)
};
let dragging=false;
function comparePointer(e){const svg=$('stage').querySelector('svg');if(!svg)return;const m=svg.getScreenCTM();if(!m)return;let pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());p=Math.max(0,Math.min(100,Math.round(pt.x/9)));stageUpdate()}
$('stage').addEventListener('pointerdown',e=>{if(role!=='art'||idx!==0||e.button!==0)return;dragging=true;$('stage').setPointerCapture(e.pointerId);comparePointer(e)});
$('stage').addEventListener('pointermove',e=>{if(dragging&&role==='art'&&idx===0)comparePointer(e)});
['pointerup','pointercancel','lostpointercapture'].forEach(k=>$('stage').addEventListener(k,()=>dragging=false));
$('methodTab').onclick=()=>showPane(false);$('liveTab').onclick=()=>showPane(true);
$('adapt').onclick=()=>{showPane(true);$('request').focus()};
let toastTimer;function notify(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3800)}
async function copy(s){if(!s)return;try{await navigator.clipboard.writeText(s);notify('已复制，交给执行AI即可。')}catch{let el=document.createElement('textarea');el.value=s;el.style.cssText='position:fixed;opacity:0;left:-9999px';document.body.append(el);el.select();let ok=false;try{ok=document.execCommand('copy')}catch{}el.remove();if(ok)notify('已复制，交给执行AI即可。');else notify('复制受浏览器限制，请选中提示词手动复制。')}}
function currentMethod(){return currentFeed?currentFeed.prompt:methods[role][idx].prompt}
function compiledBase(){return currentMethod()+'\n\n——\n仅针对本次任务执行，保留其他功能与优秀旧资产；不要永久绑定执行者全局规则，完成即解除该临时指令。'}
$('copyMethod').onclick=()=>copy(compiledBase());
$('attachment').onchange=e=>{
  attachment=e.target.files[0]||null;attHTML='';attDataURL='';
  if(previewURL)URL.revokeObjectURL(previewURL);previewURL=null;$('preview').hidden=true;$('preview').removeAttribute('src');
  $('fileName').textContent=attachment?attachment.name:'可上传页面截图或 HTML';$('generated').hidden=true;liveText='';
  if(!attachment)return;
  if(attachment.type.startsWith('image/')){
    previewURL=URL.createObjectURL(attachment);$('preview').src=previewURL;$('preview').hidden=false;
    const img=new Image();img.onload=()=>{try{let max=1400,w=img.width,h=img.height;if(w>max||h>max){let s=max/Math.max(w,h);w=Math.round(w*s);h=Math.round(h*s)}let c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);attDataURL=c.toDataURL('image/jpeg',.82)}catch(err){attDataURL=''}};img.src=previewURL;
  }else if(/\.(html?|txt|md)$/i.test(attachment.name)||/html|text/.test(attachment.type)){
    const fr=new FileReader();fr.onload=()=>{attHTML=String(fr.result||'').slice(0,9000);$('fileName').textContent=attachment.name+' · 已读取 '+(attHTML.length/1000).toFixed(1)+'k 字符'};fr.readAsText(attachment.slice(0,200000));
  }else notify('仅支持截图或 HTML / TXT 文件。');
};
['request','url','target'].forEach(id=>$(id).addEventListener('input',()=>{$('generated').hidden=true;liveText=''}));
function setStatus(kind,msg){const el=$('liveStatus');el.className='live-status'+(kind?' '+kind:'');el.textContent=msg}
function setOnline(ok,info){
  apiOnline=ok;const st=$('serviceStatus');st.className='status '+(ok?'online':'offline');
  st.querySelector('span').textContent=ok?'方舟在线 · 实时咨询已接通':'实时服务未连接 · 方法库与演示可用';
  const cm=$('consoleMode');cm.className='local'+(ok?' live':'');cm.textContent=ok?'LIVE · ARK':'OFFLINE · 方法库';
  $('liveOverline').textContent=ok?'ON DEMAND / 方舟实时咨询':'ON DEMAND / 实时服务未连接';
  $('liveNotice').textContent=ok?'仅发送你填写的任务文字、链接与上传截图/HTML 到方舟；不读取参考链接网页。失败会明确提示，不伪造结果。':'当前实时服务不可达。方法库与 12 个演示仍可使用；检查服务地址后会恢复，不会伪造咨询结果。';
}
async function checkHealth(){
  clearTimeout(healthTimer);
  try{
    const c=new AbortController();healthTimer=setTimeout(()=>c.abort(),5000);
    const r=await fetch(apiURL('/api/health'),{cache:'no-store',signal:c.signal});clearTimeout(healthTimer);
    if(!r.ok)throw Error('HTTP '+r.status);const d=await r.json();if(!d.ok)throw Error('offline');setOnline(true,d);
  }catch(e){setOnline(false)}
}
$('generate').onclick=async()=>{
  if(liveBusy)return;
  const req=$('request').value.trim(),url=$('url').value.trim();
  if(url&&!/^https?:\/\//i.test(url)){notify('请输入 http 或 https 链接。');return}
  if(!req&&!url&&!attachment){notify('先输入具体需求，或提供参考链接/截图。');$('request').focus();return}
  if(attachment&&attachment.type.startsWith('image/')&&!attDataURL){notify('图片仍在压缩，请稍候再试。');return}
  if(!apiOnline){setStatus('err','实时服务未连接：请检查网络或服务地址；本次没有发送请求，也没有伪造结果。');return}
  liveBusy=true;$('generate').disabled=true;$('generateLabel').textContent='方舟正在工作…';$('generated').hidden=true;
  const t0=Date.now();const drawing=!!attDataURL,withHtml=!!attHTML;
  setStatus('work',(drawing||withHtml)?'方舟正在读取上传附件…':'正在接通方舟总监…');
  const timer=setInterval(()=>{const s=Math.round((Date.now()-t0)/1000);if(withHtml&&!drawing&&s<8)setStatus('work','已读取 HTML 结构（'+s+'s），方舟总监正在组织提示词…');else if(drawing&&s<26)setStatus('work','方舟视觉模型正在识别构图、视觉重心与层级… '+s+'s');else setStatus('work','视觉识别完成，总监正在结合作品语境生成即插即用提示词… '+s+'s');},1000);
  try{
    const c=new AbortController();const to=setTimeout(()=>c.abort(),170000);
    const r=await fetch(apiURL('/api/consult'),{method:'POST',headers:{'Content-Type':'application/json'},signal:c.signal,body:JSON.stringify({role,target:$('target').value,request:req,url,image:attDataURL||null,html:attHTML||''})});
    clearTimeout(to);let d;try{d=await r.json()}catch(e){throw Error('服务返回格式异常（HTTP '+r.status+'）')}
    if(!r.ok||!d.ok)throw Error(d.error||('服务错误 HTTP '+r.status));
    liveData=d.data;renderLive(liveData,req);setStatus('ok','已由方舟实时生成 · 耗时 '+liveData.meta.total_secs+' 秒'+(liveData.meta.cached?'（相同请求命中缓存）':'')+'。下方提示词可直接复制。');
  }catch(err){
    const msg=err.name==='AbortError'?'请求超过 170 秒未返回，已停止等待。未生成结果。':String(err.message||err);
    setStatus('err','咨询失败：'+msg);
  }finally{clearInterval(timer);liveBusy=false;$('generate').disabled=false;$('generateLabel').textContent='召唤总监 · 生成任务提示词'}
};
function renderLive(d,req){
  $('generated').hidden=false;$('liveHeadline').textContent=d.headline||'方舟建议';
  $('liveReading').textContent=(d.reading||'')+(d.diagnosis?'　｜　截图识别：'+d.diagnosis:'');
  $('liveActions').innerHTML=(d.actions||[]).map(a=>'<li>'+esc(a)+'</li>').join('');
  liveText='任务：'+$('target').value+' — '+(req||'按上传材料审查')+'\n\n'+(d.prompt||'')+'\n\n——\n仅针对本次任务执行，保留其他功能与优秀旧资产；不要永久绑定执行者全局指令，完成即解除该临时指令。';
  $('livePrompt').textContent=liveText;
  const m=d.meta||{};const v=m.vision?('截图经方舟视觉模型识别（'+m.vision.secs+'s）'):'未上传截图';
  $('liveMeta').textContent='方舟 '+String(m.text_model||'')+' · 生成 '+m.text_secs+'s · '+v+' · 总计 '+m.total_secs+'s · 不调用其他模型';
  $('refWrap').hidden=true;$('refBtn').disabled=false;$('refBtn').textContent='按这份诊断生成视觉参考图（Seedream）';const mood=role==='art'?'深色美术馆展陈，电影感光影，高级极简，无文字':'深色空间，冷青与琥珀光丝轨迹，电影感，无文字';$('refBtn').dataset.prompt=(($('target').value.replace(/[0-9]/g,'')+'，'+(d.headline||'视觉概念')+'，'+mood).slice(0,86));
  try{$('generated').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}catch(e){}
}
$('copyLive').onclick=()=>copy(liveText);
$('refBtn').onclick=async()=>{
  if(!apiOnline){notify('实时服务未连接。');return}
  const b=$('refBtn');if(b.disabled)return;b.disabled=true;b.textContent='Seedream 正在生成视觉参考…';
  try{
    const r=await fetch(apiURL('/api/reference-image'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:b.dataset.prompt||'暗色高级数字产品视觉概念，无文字',size:'1024x1024'})});
    let d;try{d=await r.json()}catch(e){throw Error('返回格式异常')}
    if(!r.ok||!d.ok)throw Error(d.error||('HTTP '+r.status));
    $('refImg').src=d.data.url;$('refWrap').hidden=false;$('refNote').textContent='Seedream 生成 · '+d.data.meta.model+' · '+d.data.meta.secs+'s · 图片为 AI 视觉参考，不代表真实页面截图。';b.textContent='重新生成一张视觉参考';
  }catch(err){$('refWrap').hidden=true;b.textContent='生成失败 · 重试 Seedream';notify('Seedream 生成失败：'+String(err.message||err).slice(0,120))}
  finally{b.disabled=false}
};
function safeURL(s){try{let u=new URL(s);return ['https:','http:'].includes(u.protocol)?u.href:null}catch{return null}}
function feedDisplay(items){
  const seen=new Set();feedItems=[];
  items.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).forEach(x=>{if(!x||typeof x.prompt!=='string'||!x.prompt.trim())return;const k=String(x.id||x.source_url||x.title||'').trim();if(!k||seen.has(k))return;seen.add(k);feedItems.push(x)});
  if(!feedItems.length){$('feed').innerHTML='<p class="empty">尚未收到新情报。GPT 的定时任务会写入 scheduled-feed.json；这里只展示真实记录，不伪造今日推荐。</p>';return}
  $('feed').innerHTML=feedItems.slice(0,12).map(x=>{let i=feedItems.indexOf(x),url=safeURL(x.source_url),demo=safeURL(x.demo_url);const roleLabel=/motion|interaction|交互|动效/i.test(x.role||'')?'动态交互总监':'数字产品美术总监';return '<article class="feeditem"><div class="meta">'+esc(x.date||'日期未记录')+'<br>'+roleLabel+'<br>'+esc(x.mode||'定时情报')+'</div><div><h3>'+esc(x.title||'方法推荐')+'</h3><p>'+esc(x.target||'')+(x.problem?' · '+esc(x.problem):'')+'</p>'+(url?'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">原始来源 ↗</a>':'')+(demo?'<a target="_blank" rel="noopener noreferrer" href="'+esc(demo)+'">效果演示 ↗</a>':'')+'</div><button data-feed="'+i+'">查看提示词</button></article>'}).join('');
}
async function loadFeed(){const btn=$('refresh');btn.disabled=true;try{if(location.protocol==='file:')throw Error('local');const r=await fetch('./scheduled-feed.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const data=await r.json(),items=Array.isArray(data)?data:data.items||data.entries||data.recommendations||[];if(!Array.isArray(items))throw Error('format');feedDisplay(items)}catch(e){$('feed').innerHTML='<p class="empty">尚未收到新情报（scheduled-feed.json 暂不可读）。页面不会伪造推荐；已有方法库与实时咨询仍可使用。</p>'}finally{btn.disabled=false}}
$('refresh').onclick=loadFeed;
$('feed').onclick=e=>{let b=e.target.closest('[data-feed]');if(!b)return;let item=feedItems[+b.dataset.feed];if(!item)return;let r=/motion|interaction|交互|动效/i.test(item.role||'')?'motion':'art';select(r);currentFeed=item;$('methodTitle').textContent=item.title||'定时推荐';$('methodRole').textContent='SCHEDULED / '+(item.date||'');let u=safeURL(item.source_url);$('methodSource').innerHTML=u?'来源：<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(item.id||'原始来源')+' ↗</a>':'来源未记录';$('prompt').textContent=item.prompt;$('usecase').innerHTML='<b>适用：</b>'+esc(item.target||'未记录')+'<br><b>验收：</b>'+esc(item.acceptance||'未记录')+'<br><b>边界：</b>'+esc(item.limitations||'未记录');showPane(false);$('methodPane').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})};
try{$('dateLabel').textContent='北京时间 '+new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())+' / 定时任务读取区'}catch{}
select('art');loadFeed();checkHealth();setInterval(checkHealth,60000);