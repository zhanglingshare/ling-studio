/* Riverside • drawing primitives and keyed character animation.
   1200 x 600 stage. All positions are functions of film time, including when scrubbing. */
window.Riverside=(()=>{
'use strict';
let c,t=0,b=0,u=0,A=0,D=0,sceneKey='',paper;
const {PI,sin,cos,sqrt,abs,min,max,atan2,floor,round}=Math,tau=PI*2;
const clamp=(x,a=0,z=1)=>max(a,min(z,x)),mix=(a,z,k)=>a+(z-a)*k,
    sat=(a,z,x=u)=>clamp((x-a)/(z-a)),sm=x=>x*x*(3-2*x),go=(a,z,x=u)=>sm(sat(a,z,x)),
    peak=(x,w,now=u)=>Math.exp(-(((now-x)/w)**2)),rnd=i=>Math.abs((sin(i*78.233+12.7)*17412.873)%1);
const ink='#142134',dark='#101c31',cream='#ffefd0',gold='#ffc064',aqua='#7adcca',coral='#fc7956',skin='#ffc192',blush='#d67962';
const paths=new Map();
function path(s){if(!paths.has(s))paths.set(s,new Path2D(s));return paths.get(s)}
function paint(col,edge,w=2,p){if(col){c.fillStyle=col;p?c.fill(p):c.fill()}if(edge&&w){c.strokeStyle=edge;c.lineWidth=w;p?c.stroke(p):c.stroke()}}
function P(d,col,edge,w){paint(col,edge,w,path(d))}
// Older WebKit and embedded Android browsers do not implement roundRect.
function roundBox(x,y,w,h,r){
 if(c.roundRect){c.roundRect(x,y,w,h,r);return}
 if(!r){c.rect(x,y,w,h);return}
 const a=min(x,x+w),b=min(y,y+h),X=max(x,x+w),Y=max(y,y+h);
 r=min(r,(X-a)/2,(Y-b)/2);
 c.moveTo(a+r,b);c.arcTo(X,b,X,Y,r);c.arcTo(X,Y,a,Y,r);
 c.arcTo(a,Y,a,b,r);c.arcTo(a,b,X,b,r);c.closePath()
}
function R(x,y,w,h,col,r=0,s,k=1.5){if(!r&&!s){c.fillStyle=col;c.fillRect(x,y,w,h);return}
 c.beginPath();roundBox(x,y,w,h,r);paint(col,s,k)}
function E(x,y,rx,ry,col,edge,k,a=0){c.beginPath();c.ellipse(x,y,abs(rx),abs(ry),a,0,tau);paint(col,edge,k)}
function O(x,y,r,col,edge,k){E(x,y,r,r,col,edge,k)}
function L(x,y,X,Y,col=ink,w=2){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);paint(0,col,w)}
function poly(pts,col,edge,w,close=true){c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);if(close)c.closePath();paint(col,edge,w)}
function Q(x,y,X,Y,h,k,col,w=1){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(X,Y,h,k);paint(0,col,w)}
function arc(x,y,r,start,end,col,w){c.beginPath();c.arc(x,y,r,start,end);paint(0,col,w)}
function G(x,y,xx,yy,...cols){const g=c.createLinearGradient(x,y,xx,yy);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g}
function V(y,h,...cs){return G(0,y,0,h,...cs)}
function H(x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');R(x-r,y-r,r*2,r*2,g)}
function T(txt,x,y,size,col=cream,align='center',weight=700,font='system-ui,"PingFang SC","Microsoft YaHei",sans-serif'){
 c.fillStyle=col;c.font=weight+' '+size+'px '+font;c.textAlign=align;c.textBaseline='middle';c.fillText(txt,x,y)}
function at(x,y,s=1,a=0,sy=s){c.save();c.translate(x,y);if(a)c.rotate(a);c.scale(s,sy)}
function done(){c.restore()}
function cut(x,y,w,h,r=0){c.save();c.beginPath();roundBox(x,y,w,h,r);c.clip()}
function fade(v){c.save();c.globalAlpha*=clamp(v)}
function brush(x,y,s,a=0){at(x,y,s,a);P('M0 -19 Q1 -1 12 0 Q1 1 0 19 Q-1 1 -12 0 Q-1 -1 0 -19',cream);done()}
function surprise(x,y,k){if(k<.01)return;at(x,y,k,-.14);for(let i=0;i<3;i++){at(0,0,1,-.8+i*.8);poly([-5,-23,1,-55,8,-52,2,-21],gold,ink,2);done()}done()}
function dots(x,y,w,h,sp,r,col){
 c.fillStyle=col;c.beginPath();for(let j=0;j<h/sp;j++){for(let i=0;i<w/sp;i++){
 const xx=x+i*sp+j%2*sp*.5;c.moveTo(xx+r,y+j*sp);c.arc(xx,y+j*sp,r,0,tau)
 }}c.fill()
}
// ink, light, shadow, hair, shine
const colors=[
 ['#145365','#348080','#102f49','#192034','#474057'], // founder
 ['#d8e9e7','#fff7df','#7a97a6','#353a47','#99a2a4'], // plant manager
 ['#ad493b','#ec7846','#683149','#321f35','#784052'], // lecturer
 ['#36799b','#75b0be','#22455d','#35233a','#8f4c50'], // graduate
 ['#dce9ef','#fff4de','#7a99ad','#1c253e','#495171'], // office
 ['#275dc1','#538de0','#192e6a','#111f34','#345276'], // pupil
 ['#d48332','#ffbd52','#96412f','#53293a','#984941'], // mother
 ['#85775b','#d1b07a','#50444c','#beb8aa','#fff2ce'], // elder
 ['#22678e','#3ea1bd','#253754','#1e2841','#344863'], // operator
 ['#1f3d6b','#425786','#19213c','#252039','#40344b']  // station staff
];
function head(id,angle,look,emotion,talk,phase){
 let [,light,shade,hair,shine]=colors[id],woman=[2,3,4,6,9].includes(id),old=id===7,boy=id===5;
 const rhythm=t+phase,blink=1-.96*max(peak(1.35,.067,rhythm%3.35),peak(3.15,.08,rhythm%5.58));
 at(1,-23,1,angle);c.translate(7,-78);
 // long hair, ribbons and silhouette
 if(id===2||id===6){P('M-80 -18 C-96 54 -90 67 -112 79 Q-83 115 -20 112 L74 91 Q55 72 76 -20Z',hair,ink,3);
 P('M-87 40 Q-83 69 -66 100 L-93 86L-105 81Q-92 79 -87 40',shine)}
 if(id===3){at(-73,-47,1,.08+.16*sin(t*4));P('M-5 0 C-87 -18 -43 115 -112 131 Q-40 139 -25 84 Q-14 72 -17 97 C20 41 8 6 -5 0',hair,ink,3);
 P('M-12 3 Q-50 6 -46 70 Q-27 45 -12 3M-52 83 Q-74 134 -110 129 Q-76 140 -52 83',shine);R(-9,-10,18,27,coral,6,ink,2);done()}
 if(id===4||id===9) {O(-75,-65,40,hair,ink,3);arc(-73,-65,32,3.2,5.2,shine,6);P('M-109 -87 Q-83 -122 -50 -83',0,ink,2)}
 // neck is behind the jaw
 let face=old?'M-46 -64 C-5 -98 71 -86 72 -31 L73 6L81 26L72 42Q70 91 39 97L-23 79L-60 29Z':
 id===1?'M-53 -51 Q11 -111 73 -48 L72 2L77 22L70 62L51 88 Q41 96 26 90L-30 66L-61 13Z':
 'M-54 -43 Q-17 -116 67 -57 Q78 -35 71 3 C68 21 83 25 66 49 Q60 69 33 85 Q22 94 8 84 Q-46 62 -53 22Z';
 P(face,G(-50,20,74,-18,old?'#d28565':'#ed906c',skin, '#ffddaf'),ink,3.3);
 c.save();c.clip(path(face));
 P('M-70 -40L80 -64L80 -10L62 -30L28 -7 L33 -28 Q17 3 -7 12 L-9 40 L6 32L-8 51Q-1 74 29 94L-90 79Z','#a743414d');
 P('M62 -33Q71 -22 68 8L72 34 L88 41L88 -23Z','#fff3c1');
 E(3,35,19,7,'#ec695e55');E(65,32,8,5,'#ee846c77');
 if(old||id===1){
  Q(8,23,15,29,32,24,'#a45d50',1.2);Q(32,43,19,49,21,61,'#a45d50',1.7);
  Q(8,-28,38,-32,52,-29,'#b96553',1.4);Q(11,-23,22,-26,41,-23,'#b96553',1)
 }else for(let i=0;i<3;i++)L(-9+i*6,34,-6+i*6,30,'#b9594c',1.3);
 done();
 // ear and rim
 P('M-43 1 C-82 -28 -78 35 -44 38 L-36 31','#e29074',ink,2.7);
 P('M-60 6 Q-57 -1 -46 18 Q-54 13 -52 24',0,'#984852',2.4);if(woman&&id!==3)O(-51,36,4,gold,ink,1.9);
 // eyes, pupils and brows
 for(let side=0;side<2;side++){
  const x=side?60:12,y=side?8:10,z=side?.59:1,sc=old?.7:boy?1.14:1;
  at(x,y,z,0,1);
  at(0,0,1,.04,(blink*(emotion<-.6?.86:1))*sc);
  P('M-14 0 Q-3 -14 14 -4 Q14 10 -6 8 Q-12 6 -14 0','#fff6db');
  c.save();c.clip(path('M-14 0 Q-3 -14 14 -4 Q14 10 -6 8 Q-12 6 -14 0'));
  const pupil=4+look*4;
  E(pupil,1+look*3,7,9,'#2e2937');O(pupil,3+look*3,5,old?'#5b5150':'#936047');O(pupil,look*3,4.8,ink);O(pupil+2,look*3-2,2,cream);done();
  P('M-18 -5 Q-14 0 -10 -6 Q3 -14 15 -4 Q-3 -10 -13 2Z',ink,ink,1.3);
  if(woman)L(-12,-3,-17,-9,ink,1.9);done();
  if(blink<.48)Q(-13,10,1,12,13,9,ink,2.3);
  at(0,-10-3*max(0,emotion),1,(side?-1:1)*(.13+emotion*.46));
  P('M-17 -1 Q-12 -7 12 -4 L14 -1 Q-4 -4 -17 2 Z',old?'#726354':hair,ink,1.1);done();done();
 }
 if([1,2,4,7].includes(id)){
  const glass=old||id===2;
  L(-45,5,-9,6,ink,3);
  if(glass){O(12,11,20,'#c4f4ff24',ink,2.6);E(65,9,14,19,'#e9fbff33',ink,2.4)}
  else{R(-9,-3,42,29,'#d9f8ff22',9,ink,3);R(51,-4,27,27,'#d9f8ff22',8,ink,2.5)}
  Q(32,7,45,3,51,7,ink,2.5);L(-3,6,6,1,'#fff6dc',2.5)
 }
 P('M44 10L56 30L43 34','#de8669','#a8554d',2);L(47,16,51,26,'#fff2ce',2);
 let mouth=abs(sin(rhythm*13.2))*talk;
 if(mouth>.15){at(37,52,1,0,.4+mouth);P('M-14 -4 Q-7 0 11 -4 Q9 18 -8 9Z','#632b38',ink,2);Q(-6,8,0,9,5,6,'#ff9276',3);L(-8,-1,7,-2,cream,2);done()}
 else Q(21,51-5*emotion,34,52+6*emotion,47,49-2*emotion,ink,2.4);
 if(old){P('M18 50 Q34 31 53 49 L54 56 Q33 47 16 58Z',hair,'#755657',1.5);Q(18,69,33,76,43,69,'#ae6153',1.4)}
 else if(id===0||id===1){for(let j=0;j<9;j++)L(-17+j*6,66+sin(j*.32)*12,-15+j*6,62+sin(j*.32)*12,'#8f505270',1.6)}
 // distinct hairstyles
 let fringe=woman?'M-45 17 Q-49 0 -65 -3 L-66 17 Q-112 -26 -71 -85 C-42 -126 47 -132 71 -72 Q103 -57 76 -2 Q47 -41 41 -60 Q5 -8 -30 0 Q-18 -11 -19 -22 Q-42 -1 -45 17Z':
 boy?'M-42 19 L-58 -5 L-72 4 L-80 -31 L-97 -20 L-87 -56 L-100 -58 L-61 -84 L-71 -97 L-22 -100 L-34 -116 L16 -105 Q54 -112 63 -86 L98 -63 L84 -62 L94 -32 L76 -42 L77 -14 L56 -35 L39 -15 L37 -37 Q8 -3 -14 -2 L1 -27 L-33 -3Z':
 id===1||old?'M-43 16 L-62 -8 L-72 1 Q-102 -44 -67 -77 Q-59 -113 -16 -99 Q39 -122 74 -82 C102 -68 84 -41 65 -42 Q13 -50 -22 -41 L-37 13Z':
 'M-43 18Q-53 -4 -70 -3L-72 12L-91 -17L-81 -13L-96 -47L-81 -43Q-94 -94 -42 -94L-60 -111L-16 -104Q30 -132 60 -92L81 -93L72 -80Q107 -68 75 -25L64 -52Q51 -20 16 -14L35 -45Q14 -12 -16 -7L-7 -26L-31 -5Z';
 P(fringe,G(-55,5,40,-99,hair,hair,shine),ink,3.4);
 c.save();c.clip(path(fringe));
 P('M-108 -37Q-50 -93 43 -82Q-25 -71 -47 -49L-40 -63L-80 -37L-63 -56Z',shine);
 P('M69 -115L97 -68L75 -42L62 -67Q39 -106 -22 -101Z',old?'#fff0d7':'#ee945675');
 if(!woman){P('M-80 -13Q-59 -54 -4 -62L-45 -42L-36 -42L-61 -19L-46 -21L-58 -9Z',old?'#fef5d8':'#83889b66')}
 if(id===1)P('M-75 -38L-51 -19L-25 -39L-33 -8L-70 18',shine);
 for(let i=0;i<6;i++)Q(-71+i*7,-60+i*7,-56+i*9,-94,26+i*6,-92+i*8,'#13193247',1.5);
 done();
 if(woman)Q(41,-59,28,1,-28,16,hair,2);
 if(!old&&!woman&&id!==1)Q(33,-48,30,-12,-5+2*sin(t*4),-2,ink,2);
 if(id===8){P('M-87 -30 Q-91 -124 0 -127 Q82 -123 85 -55L112 -40 L114 -34 L-88 -17Z','#ffad31',ink,4);
 L(-87,-30,83,-50,'#ac542d',7);Q(-42,-62,-40,-104,12,-120,'#ffde87',9);L(20,-74,77,-82,cream,7)}
 if(id===9){P('M-94 -83L9 -127L92 -99L71 -66L105 -53L88 -44L-78 -49Z',ink,'#101625',3);L(-66,-60,71,-66,gold,6);O(27,-89,12,gold)}
 done()
}


// Hand origin is the wrist; local positive x points along the index finger.
function palm(kind,z=1){
 if(kind==='point'||kind==='tap'){
 P('M-9 -10 Q10 -25 25 -19 L67 -20 Q76 -20 72 -12 L41 -7 Q50 1 43 8 L34 15 L16 16 L-8 11Z',skin,ink,2.8);
 P('M9 -2 Q24 -22 32 -14 L24 2 M41 -7 L35 -9 L32 2 M42 2 L38 6',0,blush,2);
 }else if(kind==='open'){
 P('M-12 -10L7 -18 L30 -42 Q37 -42 35 -34L25 -14 L65 -24 Q73 -22 69 -16L50 -7 L78 -13 Q85 -11 80 -4L60 2 Q70 5 63 11L26 24L-11 12Z',skin,ink,2.8);
 L(33,2,57,-10,blush,1.7);L(34,11,61,1,blush,1.7);Q(4,-10,20,-8,20,2,blush,2);
 }else if(kind==='type'){
 P('M-12 -10Q8 -15 23 -15L55 -11L73 2Q76 8 69 9L51 1Q51 8 44 10L27 6L15 12L-9 11Z',skin,ink,2.5);
 L(52,0,40,-4,blush,2);L(44,6,32,0,blush,2)
 }else{
 P('M-12 -12L16 -26Q31 -30 42 -18 Q60 -13 56 -1 L50 12Q47 20 37 20L10 18L-11 10Z',skin,ink,2.5);
 if(kind==='pen'){poly([-6,-91,2,-95,61,19,53,25],gold,ink,2.5);poly([53,25,61,19,66,38],cream,ink,2);L(63,33,66,38,ink,4);L(0,-79,5,-82,ink,4)}
 if(kind==='chalk'){L(30,-1,65,-13,ink,12);L(30,-1,65,-13,'#fffbd7',9)}
 P('M4 -5Q29 -35 45 -17L54 -7Q55 2 46 1L36 -7L26 0M25 0Q43 -7 43 5L36 14',skin,'#a6594f',2.1);
 }
}
// Two-bone solution in local character coordinates; the elbow chooses its own bend.
function arm(id,near,a,breath){
 const [col,lit,shade]=colors[id], x=near?-56:64,y=29+breath;
 const [X,Y,mode='rest',angle=0,flip=1]=a||[x+34,220];
 const dx=X-x,dy=Y-y,dist=max(1,Math.hypot(dx,dy)),len=max(111,dist*.52),
 bend=min(99,sqrt(max(0,len*len-.25*dist*dist)))*(near||dx>60?1:-1);
 const ex=x+dx*.5-dy/dist*bend,ey=y+dy*.5+dx/dist*bend;
 function sleeve(sx,sy,tx,ty,r,lower){
  const l=Math.hypot(tx-sx,ty-sy);at(sx,sy,1,atan2(ty-sy,tx-sx));
  c.beginPath();c.moveTo(-7,-r);c.quadraticCurveTo(l*.34,-r-3,l-3,-r*.76);c.lineTo(l+8,-r*.86);c.lineTo(l+8,r*.75);c.lineTo(l-6,r*.76);c.quadraticCurveTo(l*.36,r+8,-7,r);c.quadraticCurveTo(-r*1.7,0,-7,-r);paint(near?col:shade,ink,2.6);
  poly([-9,11,l*.55,14,l,7,l,17,4,r-1],shade);
  if(near){Q(-12,-r+5,16,-r+1,l*.87,-r*.65,id===5?cream:lit,id===5?8:4);
  poly([l-6,-17,l-36,-6,l-19,-8,l-12,-1],shade)}
  if(lower){R(l-9,-18,14,38,lit,3,ink,2);L(l,0,l,16,shade,2)}
  done()
 }
 sleeve(x,y,ex,ey,32,false);sleeve(ex,ey,X,Y,25,true);
 O(ex,ey,20,near?col:shade);
 at(X,Y,1,angle,flip);palm(mode);done()
}
function person(id,x,y,s,opts={}){
 const {dir=1,tilt=0,eyes=.2,mood=.2,voice=0,near,far,lean=0,walk=0}=opts;
 const [col,lit,shade]=colors[id],breath=sin(t*2.6+id*1.37)*2.8;
 at(x,y,s*dir,lean,s);
 if(walk)for(let side of [-1,1]){
  const stride=sin(t*6)*side;at(side*23,184,1,.35*stride);
  R(-25,0,50,145,side>0?'#384864':'#1b2841',18,ink,3);
  at(0,125,1,max(0,-cos(t*6)*side)*.64);R(-22,0,43,121,side>0?'#33475f':'#192739',15,ink,2);P('M-22 99L17 100Q23 115 45 116L49 133H-22Z',cream,ink,3);done();done()
 }
 arm(id,false,far,breath);
 at(0,breath);
 P('M-22 -28L-23 3L-60 21L21 86L58 12L27 -1L24 -42Z',blush,ink,3);
 P('M-27 0L-65 7Q-94 18 -92 86 L-104 208Q3 226 94 206L89 113Q100 79 78 34Q64 10 30 3L13 23Z',G(-77,60,86,40,shade,col,col,lit),ink,4);
 P('M-77 36L-8 69 L-50 38L-36 104L-19 165L-64 195L-9 207L-94 207Z',shade);
 if([0,5,8].includes(id)){
  P('M-40 -18L-77 -15Q-105 -6 -98 25L-45 9L18 50L69 5L38 -16L16 14Z',col,ink,3);
  P('M-68 3L-27 13L18 45L22 30L-33 4Z',lit);
  Q(16,48,42,94,32,206,cream,id===5?6:2);
  if(id===0){L(6,44,3,93,cream,3);L(36,38,53,86,cream,3)}
  if(id===5){P('M-37 -14 L-18 -12L18 20L36 -14L48 -8 L21 36Z',cream,ink,1);R(52,69,22,25,cream,3);poly([55,73,70,73,66,86,61,88],col)}
  if(id===8){L(44,82,86,76,gold,12);L(-44,96,-6,90,gold,12)}
 }else if(id===6){
  Q(-38,5,8,64,49,6,shade,12);Q(-38,4,9,59,49,5,lit,7);for(let i=0;i<9;i++)L(-36+i*13,57,-35+i*13,200,'#743a351f',3)
 }else{
  P('M-24 0L17 21L33 1 L61 24L27 167L-32 22Z',id===7?ink:cream);
  if(id===9)P('M14 26L23 46L14 105L34 123L37 53L31 25Z',coral);
  P('M-20 -10L18 24L6 46L-42 11Z M30 -9L19 23L43 43L54 10Z',lit,ink,2);
  if([2,3,7,9].includes(id)){
   P('M-46 5 L-57 48L-34 49L-44 66L23 165L-29 6Z M48 4L71 54L54 48L64 71L24 163Z',col,ink,2);
   if(id===3){L(7,167,12,203,cream,2);L(52,105,86,102,cream,2)}
  }else{L(21,38,24,190,shade,2);for(let i=0;i<4;i++)O(27,58+i*33,3,shade);L(48,90,83,86,shade,3)}
 }
 head(id,tilt+.022*sin(2.1*t+id*.37),eyes,mood,voice,id*.46);
 done();arm(id,true,near,breath);done()
}

// Environments and practical light. The far and near planes move at different speeds.
const skies=[
 ['#152349','#54538b','#f49769','#4d527b','#283257','#182649'],
 ['#3aa3c6','#a8e5dd','#fff4c2','#7cbac7','#51899f','#305c75'],
 ['#733f66','#ed795b','#ffd18b','#b95e57','#74425a','#332a49'],
 ['#071837','#0e4c72','#41a2ac','#164562','#123552','#0c203b']
];
function skyline(sky=0,wind=0,h=500,lit=0){
 const [top,mid,low,...blocks]=skies[sky],sunX=sky===3?287:873;
 R(-200,-140,1600,900,V(-85,h-42,top,mid,low));
 H(sunX,h*.39,300,sky===3?'#5dcdea30':'#ffdd9590');
 O(sunX,h*.39,sky===3?48:68,sky===3?'#b5e8ea':'#fff1b6');
 for(let j=0;j<15;j++){
  const z=rnd(j+3),x=(rnd(j+200)*1700+t*5+wind*.08)%1700-300,y=z*220-18;
  if(sky===3){O(x,y,1+z,'#fce8d5ad');continue}
  poly([x,y,x+83,y-3,x+144,y-14,x+202,y-17,x+261,y-6,x+334,y],sky===1?'#fff1ce88':'#ffdca745')
 }
 for(let n=0;n<3;n++){
  const w=[49,86,137][n],v=wind*[.25,.6,1][n];
  for(let j=0;j<Math.ceil(1600/w)+3;j++){
   const k=j+floor(v/w)+22*n,x=j*w-170-((v%w+w)%w),y=h-(.26+.5*rnd(k+123)-n*.072)*h;
   R(x,y,w+1,h-y+170,blocks[n]);
   R(x,y,w*.23,h-y+130,'#080e282b');
   if(k%3===0){L(x+w*.2,y,x+w*.2,y-36,blocks[n],3);R(x+w*.1,y-14,w*.5,18,blocks[n]);O(x+w*.2,y-36,2,sin(t*3+k)>.4?coral:blocks[n])}
   if(n<1)continue;
   for(let l=0;l<4;l++)for(let m=0;m<7;m++){
    let p=rnd(m*12+l+k*31),on=sky!==1&&p<.3+lit*.44&&p>.03*(sin(t*1.7+k)+1);
    R(x+w*.3+w*l*.17,y+10+m*23,w*.108,10,on?(p<.12?'#91e5df':'#ffca80'):'#d9eefc20')
   }
  }
 }
}
function windowWall(sky=0,style=0,wind=0){
 skyline(sky,wind);
 const edge=sky===1?'#416480':'#172843';
 for(let x=-18;x<1250;x+=style===1?410:266){R(x,-70,18,600,edge);R(x,-70,4,580,'#f5d7b578')}
 R(-20,high(style),1240,12,edge);R(-40,448,1320,260,edge);R(-40,448,1320,6,'#fdda98bb');
 for(let i=0;i<4;i++){let x=132+i*326;poly([x,0,x+44,0,x-134,447,x-211,447],'#ecffff14')}
 if(sky===0||sky===3){
  for(let j=1;j<105;j++){let x=rnd(j+9)*1400,y=(rnd(j)*570+t*(210+70*rnd(j)))%570-75;if(y>445)continue;L(x-y*.21,y,x-y*.21-4,y+17,'#d5ebff47',1)}
 }
}
function high(style){return style===1?120:76}
function ray(x,s=1){
 at(x,0,s,0,1);
 poly([0,-50,244,-50,550,640,115,640],G(10,0,347,600,'#ffe6a844','#ffca6303'));
 poly([261,-40,286,-40,587,610,546,610],'#ffefbc16');done()
}
function dust(n=48){
 for(let i=1;i<=n;i++){const x=(rnd(i)*1250+t*(i%3+1)*4)%1250,y=600*rnd(i+342)+sin(i+t*.64)*12;O(x,y,1+rnd(i*4)*2,i%3?'#fff0bd69':'#fffdf3ad')}
}
function bookcase(x,y,w,n=3){
 at(x,y);R(0,0,w,n*119+17,ink,5);for(let j=0;j<n;j++){
 let xx=10;for(let i=0;xx<w-32;i++){
 let v=rnd(j*99+i+31),h=45+v*58,m=7+16*rnd(i*j+i+4);const col=['#dae1d3','#388781','#df8351','#5e6d8b','#3e5773','#e3ad73'][i%6];
 R(xx,j*119+115-h,m,h,col,2);R(xx,j*119+115-h,m*.3,h,'#0c243633');
 R(xx+2,j*119+125-h,m-4,4,cream);R(xx+1,j*119+101,m-2,1.7,'#13132d9f');
 xx+=m+3
 }
 R(2,j*119+115,w-4,9,'#864844');R(2,j*119+114,w-4,3,gold)
 }done()
}
function clock(x,y,r,hour,night=false){
 at(x,y,r/60);O(4,6,64,'#14152b60');O(0,0,62,night?'#1d3550':'#fff3ce',ink,6);
 let col=night?cream:ink;
 for(let i=0;i<12;i++){at(0,0,1,i*PI/6);L(0,-49,0,i%3===0?-42:-46,col,3);done()}
 const hand=(angle,h,w,color)=>L(0,0,sin(angle)*h,-cos(angle)*h,color,w);
 hand(tau*hour/12,26,5,col);hand(hour*tau,41,3.5,col);hand(t*tau*.4,46,1.65,coral);O(0,0,5,coral);done()
}
function desk(y=475,base='#9a5245'){
 R(-110,y,1430,340,V(y,y+104,base,'#5d3743','#2d263e'));
 L(-120,y,1330,y,'#f6b279',4);
 for(let j=0;j<30;j++){const x=rnd(j)*1340-100;L(x,y+5+rnd(j+10)*110,x+25+rnd(j+6)*125,y+5+rnd(j+10)*110,'#ffc79235',1)}
 R(-110,y+100,1420,20,'#2019326f');R(-110,y+100,1410,3,'#ffca8f75')
}
function sprig(x,y,s,tilt=0){
 at(x,y,s,tilt);for(let j=0;j<7;j++){
 at(0,-34,1,(j-3)*.39+.045*sin(t*1.5+j));
 let h=38+rnd(j+49)*47;
 Q(0,0,3,-h/2,1,-h,'#1a433f',3);
 E(-5,-h,13,34,j%2?'#277f77':'#3e917f',ink,1,-.24);L(0,-h+28,-9,-h-20,'#b5cc8b',1.5);done()
 }
 poly([-40,-58,40,-58,26,0,-26,0],'#ee8052',ink,3);R(-44,-60,88,11,'#ffca80',3,ink,2);done()
}
function mug(x,y,s=1,col='#f1ab51'){
 at(x,y,s);E(0,2,65,10,'#231d385a');O(33,-34,22,ink);O(33,-34,18,col);O(33,-34,10,'#633740');
 R(-34,-70,71,71,col,12,ink,3);R(-21,-64,7,50,'#fff1aaba',4);
 E(1,-66,34,7,cream,ink,3);E(3,-65,30,4,'#653b43');
 for(let j=0;j<3;j++){let v=(t*.45+j/3)%1;fade(.74-v);Q(-5+j*6,-72-100*v,19*sin(t*2+j),-91-v*110,7*cos(t*2+j),-113-v*100,'#fff4d8',4);done()}done()
}
function cat(x,y,s){
 at(x,y,s);E(0,4,113,15,'#321c325e');
 Q(-72,-17,-123,-5,-134,-34+23*sin(t*3),'#e88943',20);
 E(-34,-23,69,37,'#fff1ce',ink,3);E(-64,-40,27,16,'#ef9051');
 at(32,-45+sin(t*3)*2,1,.07*sin(t*1.86));
 poly([-40,0,-42,-58,-16,-35,13,-33,38,-58,42,0],'#fff2cf',ink,4);E(0,0,48,37,'#fff1ce',ink,3);
 P('M-42 -16L-42 -55L-17 -32Q-7 4 -42 -16', '#f29c55');
 for(let z of [-1,1]){Q(z*25,1,z*20,8,z*13,1,ink,3);L(z*24,10,z*56,8,ink,1.6);L(z*23,15,z*54,19,ink,1.6);Q(0,13,z*8,24,z*11,16,ink,2)}
 poly([-5,10,5,10,0,15],blush);done();
 E(12,-6,24,10,cream,ink,2);E(58,-6,22,10,cream,ink,2);done()
}
function lamp(x,y,s){
 at(x,y,s);
 L(0,0,-55,-170,ink,15);L(-55,-170,101,-312,ink,15);
 L(0,0,-55,-170,'#9bc6cb',6);L(-55,-170,101,-312,'#9bc6cb',6);
 O(-55,-170,15,gold,ink,4);R(-54,-16,110,20,'#508396',8,ink,3);
 at(116,-291,1,-.45);
 poly([-66,28,69,28,181,420,-153,427],V(31,380,'#ffdc886b','#ffe78a02'));
 O(0,27,19,'#fff5c4');H(0,35,115,'#ffe68bad');
 P('M-69 28Q-57 -45 0 -44Q57 -44 69 28Z',gold,ink,4);
 R(-69,23,138,9,cream,4,ink,2);done();done()
}
function pad(x,y,w,h,angle,panel,base='#e5ebd9'){
 at(x,y,1,angle);R(-5,8,w+12,h+7,'#080d22bb',16);
 R(0,0,w,h,'#253854',13,ink,5);R(9,11,w-18,h-25,base,7);cut(9,11,w-18,h-25,7);panel(w,h);done();O(w/2,5,2,'#bde0e8');done()
}
function ticket(x,y,s,fill='#7cd6ce',type=0){
 at(x,y,s);R(-94,-38,188,83,fill,10,ink,3);
 for(let j=0;j<7;j++)R(39,-30+j*10,2,6,ink);
 if(!type){poly([-56,-24,-49,-12,-34,-11,-45,-2,-42,13,-56,5,-69,12,-68,-2,-79,-12,-64,-13],cream,ink,2);T('x',-2,0,40,ink,'center',700,'Georgia')}
 else{R(-80,-24,40,35,ink,7);R(-75,-19,30,13,cream,3);O(-71,5,3,cream);O(-49,5,3,cream);L(-67,8,-80,24,ink,4);L(-54,8,-41,24,ink,4);R(-28,-20,51,7,ink);R(-28,-4,35,5,ink);R(-28,12,42,5,ink)}
 for(let i=0;i<8;i++)R(50+i*4,-16,i%2+1,36,ink);done()
}
function handClose(x,y,a=0,kind='pen',s=3.3,sleeve=ink){
 at(x,y,s,a);P('M-175 -32L-124 -27Q-62 -26 -7 -15L13 -18L10 11L-173 30Z',skin,ink,2.5);
 P('M-201 -37L-60 -27L-62 26L-201 40Z',sleeve,ink,2);L(-70,-23,-73,23,cream,3);palm(kind);done()
}
function leaf(x,y,w,h,a=0,col=cream){
 at(x,y,1,a);R(8,13,w,h,'#15122540',8);R(0,0,w,h,col,6,ink,2.5);
 for(let i=0;i<(h-60)/40;i++)L(22,i*40+53,w-24,i*40+53,'#3f659b38',1);L(52,0,52,h,'#bd4d4c55',1.5);done()
}
function coin(x,y,s=1,txt='5'){
 at(x,y,s);O(0,3,43,'#b35933',ink,3);O(0,0,42,gold,ink,3);O(0,0,33,'#feaa4c',cream,3);T(txt,0,1,44,'#794630');done()
}
function wordbar(x,y,w,col){R(x,y,w,8,col,4)}
function stamp(x,y,k,yes=true){
 if(k<=0)return;
 at(x,y,k,-.14);const color=yes?'#21846d':'#ea5542';
 O(0,0,32,0,color,4);if(yes)poly([-14,0,-3,12,16,-11],0,color,6,false);else{L(-11,-11,11,11,color,5);L(11,-11,-11,11,color,5)}done()
}
function pop(a,d=.19){const v=sat(a,a+d);return 1-Math.pow(1-v,3)*cos(v*5)}
function chalkboard(){
 R(-110,-70,1500,900,V(0,610,'#193f45','#245452','#112e39'));
 R(40,-20,1120,541,'#244c49',12,'#b68452',20);R(50,-20,1100,518,G(50,150,1168,278,'#477969','#2a6458','#1a353e'));
 for(let i=0;i<26;i++)L(80,4+i*20,1130,4+i*20,'#a4dcd31a',1);
 for(let i=0;i<51;i++)L(88+21*i,0,88+21*i,496,'#a4dcd318',1);
 R(51,489,1100,25,'#bc9461');R(61,491,1084,6,'#eac299');R(733,466,104,24,'#d5894b',3,ink,3);R(654,482,49,7,cream)
}
function kitchen(sky=1){
 R(-130,-140,1550,900,V(0,620,'#f3aa64','#f8cc8b','#a94f43'));
 cut(148,-30,690,359);windowWall(sky);done();
 R(140,324,705,21,'#874843');R(140,322,708,6,cream);
 R(868,-100,410,500,'#a64842');for(let i=0;i<3;i++){
 R(885+i*122,-40,107,287,'#db764d',7,ink,3);L(895+i*122,200,895+i*122,224,gold,7)}
 for(let x of [44,108,160,757,812,841]){poly([x,-90,x+79,-90,x+25,337,x-47,315],'#ffedc6af')}
 R(-60,359,1400,117,'#784041');R(-60,351,1400,22,'#684148');
 sprig(652,345,.97);sprig(169,341,1.3);
 for(let j=0;j<3;j++){R(960+j*66,299,56,54,'#f9f3de',11,ink,2);R(961+j*66,293,55,11,'#437476',4)}
 ray(160)
}
function writingPanel(){
 windowWall(3);
 bookcase(-36,-62,260,4);sprig(1010,432,1.3);R(1045,-18,255,550,'#222842');
 for(let k=0;k<5;k++)R(1050+k*38,0,6,433,'#0f1e30');
 R(200,178,102,91,'#ffa255',3);L(225,213,261,213,ink,3);L(225,228,277,228,ink,3);
 H(660,336,395,'#ffaa6060');
}
function framePaper(col='#875047'){
 R(-200,-100,1650,900,G(70,80,980,540,col,'#482d3d'));
 for(let i=0;i<130;i++){
 let x=rnd(i+60)*1480-150,y=rnd(470+i)*700-50;L(x,y,x+rnd(i+59)*184,y+1,'#ffc78719',1+rnd(i)*2)
 }
}


// Three education stories use different cameras: study / overhead / concrete examples,
// lecture hall / audience / geometric construction, and a kitchen conversation.
function pupil(){
 if(b===0){
  writingPanel();
  desk(488);lamp(198,495,.99);
  at(327+10*u,485,1,-.045,.22);leaf(0,0,444,230,0);done();
  const j=min(2,floor(u*3)),p=u*3-j, tipX=537+113*min(1,p*1.25)+4*sin(t*25),tipY=493+12*j+4*sin(t*23);
  for(let q=0;q<=j;q++)for(let k=0;k<(q<j?30:p*30);k++){
   L(537+k*3,493+q*12+3*sin(k),543+k*3,493+q*12+3*sin(k+1),'#424667',2)
  }
  person(5,424,306,1.06,{tilt:.16+.17*sin(t*2),eyes:cos(t*2)*.5+.58,mood:.4,near:[(tipX-66-424)/1.06,(tipY-38-306)/1.06,'pen',.018*sin(t*21)],far:[193,146,'type',.1]});
  pad(745,219,306,245,.055,(w,h)=>{
   T('3x + 6 = 30',153,68,38,dark);
   if(u>.23)T('3x = 24',153,126,40,'#335681');
   if(u>.55){R(47,166,211,53,aqua,6);T('x = 8',152,193,43,ink)}
   R(13,13,(w-26)*u,6,'#44aa94')
  });
  cat(911,554,.95);mug(234,544,.82);H(485,140,295,'#ffc96620');
 }else if(b===1){
  framePaper('#bc6851');leaf(202,1,802,704,-.024);
  for(let j=0;j<3;j++)ticket(368+j*183,117+4*sin(t+j),.9,['#7dd8c9','#efa36b','#7daed1'][j]);
  coin(910,114,.91);
  T('三张同价票，另付 5 元，共 35 元。',611,225,34,ink);
  L(282,349,896,349,'#89a2ad',3);
  let x=337+go(.12,.58)*130+(u>.62?12*sin(t*9):0),y=324+12*sin(t*4)-22*peak(.71,.21);
  T('3',334,321,50,'#525e70','center',600,'Georgia');
  if(u>.34)T('x',369,321,50,'#525e70','center',600,'Georgia');
  if(u>.62)T('?',459,317,60,'#b24842','center',700,'Georgia');
  // pencil point in the overhead shot
  at(x,y,2.4,3.76,2.4);at(-66,-38);P('M-202 -33 L-42 -24L5 -13L5 13L-190 42Z',skin,ink,2);
  R(-214,-45,146,88,'#3267b3',6,ink,3);L(-74,-38,-74,40,cream,6);palm('pen');done();done();
  ray(35);dust()
 }else{
  chalkboard();const lift=go(.02,.55),jitter=.09*sin(t*3);
  person(5,304,384,1.39,{tilt:.24-.37*lift+jitter,eyes:.82-1.5*lift,mood:mix(-.65,.73,lift),near:[60+43*lift,112-188*lift,'point',-.47*lift],voice:go(.6,.9)});
  for(let i=0;i<3;i++){let q=pop(.05+.09*i);if(q>0)ticket(675+i*136,185+(1-q)*230,.667,['#7dd8c9','#efa36b','#7daed1'][i])}
  if(u>.34){T('另付',722,302,36,cream);coin(837,303,1.02*pop(.34));arc(839,304,64,-1.57,-1.57+tau*go(.46,.74),cream,4)}
  if(u>.69){fade(go(.69,.81));T('3x  +  5  =  35',821,414,54,gold);done()}
  surprise(523,139,peak(.49,.14));ray(72);dust()
 }
}
function geometric(x,y,s,progress,reverse=false){
 at(x,y,s);const tip=reverse?mix(378,114,progress):mix(0,374,progress);
 poly([0,0,382,0,tip,-216],'#7ac8c928',cream,4);
 for(let j=0;j<11;j++)L(tip,-13-j*19,tip,-6-j*19,gold,2);
 O(tip,-216,9,gold);O(0,0,7,aqua);O(382,0,7,aqua);
 T('A',-20,24,32,cream);T('B',403,24,32,cream);T('C',tip,-250,32,gold);
 if(reverse){T('?',212,-65,61,gold);L(0,14,382,14,aqua,4)}
 done()
}
function teaching(){
 if(b===0){
  chalkboard();let p=go(.05,.94);
  geometric(430,359,1.28,p);
  // teacher moves with the vertex; the piece of chalk follows its track
  let tip=430+479*p;
  at(tip-149,259,.88);P('M-90 176 L88 175 L108 430 H-131Z','#222645',ink,3);done();
  person(2,tip-149,259,.88,{tilt:-.24+sin(t*2)*.045,eyes:-.73,mood:.44,voice:.75,near:[131,-144,'chalk',-.84]});
  for(let j=0;j<20;j++){const k=(j*.05+t*.67)%1;O(tip-k*60+sin(j)*12,95+k*116,2,'#f7f1c49f')}
  at(200,503);R(-99,0,345,182,'#994d31',4,ink,3);R(-125,-18,391,27,'#d0844c',4,ink,3);done()
  ray(44)
 }else if(b===1){
  R(-60,-90,1380,842,V(0,600,'#684445','#e1a562'));
  for(let i=0;i<4;i++){R(34+i*323,-33,264,188,'#ffe7ab');L(157+i*322,0,157+i*322,145,'#ab7156',10)}
  for(let j=0;j<3;j++){
   for(let k=0;k<5;k++){
    const x=160+k*247+(j%2)*63,y=271+j*160,m=go(.18+k*.058,.45+k*.064);
    at(x,y,.54+j*.142);
    R(-112,-91,207,121,'#3d4960',22,ink,4);R(-150,-10,300,220,'#814747');
    E(0,-67,74,60,['#f3965e','#5587af','#e6d6b0','#508a8a','#393657'][k]);
    at(0,-81+18*m+6*sin(t*2+k+j),.6,.22*m);head((k+j*2)%7,0,.7,-.1,0,k);done();
    R(-145,15,300,202,'#874744',2,ink,3);
    R(-147,15,302,14,'#f2af75');
    at(9,14,1,0,.17+.83*go(j*.12+k*.04,.4+j*.17+k*.04));
    R(-94,-99,182,99,'#304261',6,ink,3);R(-88,-94,169,8,'#61718d');O(0,-49,12,'#7c98a6');done();done()
   }
  }
  ray(384);ray(716);dust()
 }else{
  chalkboard();const p=go(.15,.78);
  geometric(316,378,1.38,p,true);
  fade(1-p);poly([316,378,843,378,838,80],'#edb36635',gold,3);done();
  let a=pop(.64);if(a>0){at(867,97,a,-.032);T('面积变了吗？',0,0,38,cream);done()}
  handClose(980-56*p,379,-2.84,'chalk',1.74,colors[2][0]);dust()
 }
}
function family(){
 if(b===0){
  kitchen(2);person(6,817,284,1.13,{dir:-1,tilt:.17+.13*sin(t*3.4),eyes:.45,mood:.83,near:[62,124,'open',-.34]});
  person(5,438,346,1.07,{tilt:.26+.11*sin(t*4),eyes:.78,mood:.55,near:[79,121,'type']});
  desk(481,'#c47547');pad(514,365,209,152,-.03,()=>{stamp(105,75,.9+sin(t*5)*.1)});mug(880,534,.84);cat(269,547,.7);ray(616)
 }else if(b===1){
  framePaper('#b5714c');leaf(184,30,495,606,-.06);T('昨晚 · 陪着做',402,85,37,ink);
  for(let j=0;j<4;j++){wordbar(290,170+j*98,180,'#68778b');wordbar(290,188+j*98,111,'#9ba3aa');stamp(554,173+j*96,.86)}
  const v=go(.03,.45);at(1083-495*v,107-29*v,1,.11);
  leaf(0,0,515,603,0,'#fff8de');T('今天 · 自己做',242,64,37,ink);
  for(let j=0;j<4;j++){wordbar(95,162+j*91,174,'#718392');wordbar(95,182+j*91,125,'#abb1ab');stamp(365,167+j*91,.81*pop(.31+j*.127),j%3===1)}
  const circle=go(.69,.94);
  if(circle>0){at(361,167,1,-.19,.68);arc(0,0,67,-1.35,-1.35+tau*circle,'#c14a3d',6);done()}
  done();ray(391);dust()
 }else{
  kitchen(1);person(6,856,275,1.16,{dir:-1,tilt:.13*sin(t*3),mood:.56,eyes:.57,near:[107,143,'type',0]});
  desk(470,'#c8794d');const progress=go(.15,.71);
  for(let k=0;k<3;k++)ticket(560+92*k,517, .46);
  const x=741+86*progress;coin(x,515,.65);
  person(5,325,312,1.1,{tilt:.13*sin(t*3),mood:.51,eyes:.54,voice:.94,near:[99+52*progress,84+26*progress,'point',.46],far:[59,146,'type',-.1]});
  R(-50,536,1330,116,V(535,620,'#703946','#2c2539'));R(-50,536,1330,6,gold);mug(962,503,.82);ray(250);dust()
 }
}


// Industrial district: the conveyor, picking arm and inspection station use a shared mechanical cycle.
function works(tint=0){
 R(-120,-80,1510,862,V(0,622,tint?'#244160':'#18314b','#639ba4','#244659'));
 for(let i=0;i<9;i++){
  const x=-61+i*161;
  R(x,54,144,214,G(x,65,x+124,263,'#8cd0cc','#fbefc1','#6fbbc6'));
  for(let j=0;j<3;j++)L(x,98+j*50,x+144,98+j*50,'#4a7983',5);
  L(x+72,54,x+72,262,'#577e8a',6);
  R(x+145,-80,20,525,'#143047');L(x+145,-40,x+145,401,'#88a3a4',3);
  poly([x+2,51,x+65,51,x+305,426,x+215,426],'#ffe39620');
  R(x,292,143,160,'#25445a',6,ink,3);R(x+6,294,135,23,'#54818e');
  for(let j=0;j<5;j++)R(x+25+j*22,347,12,62,'#41959a',3);
  O(x+21,307,5,sin(t*6+i)>0?aqua:coral);
  L(x+50,41,x+148,4,ink,10);L(x-30,0,x+50,42,ink,10)
 }
 R(-130,36,1430,18,'#182b3d');R(-130,35,1490,7,'#ffa844');
 R(-80,262,1450,18,'#122e44');
 for(let i=0;i<17;i++){L(75*i,261,75*i,211,ink,4)}
 L(-40,210,1240,210,'#ffb258',7);
 for(let i=0;i<3;i++) {R(120+i*420,8,131,8,cream);H(180+i*420,7,115,'#fff9b570')}
 ray(114);dust(26)
}
function wheel(x,y,r,a,accent=gold,fault=false){
 at(x,y,r/60,a);O(0,5,56,ink);
 for(let j=0;j<12;j++){at(0,0,1,j*PI/6);R(-9,-63,18,24,'#a4bccc',3,ink,3);done()}
 O(0,0,52,'#41657e',ink,3);O(0,0,47,'#25445b',accent,5);
 for(let i=0;i<6;i++){at(0,0,1,i*PI/3);L(0,0,0,-38,'#7696a6',11);done()}
 O(0,0,21,accent,ink,3);O(0,0,10,ink,'#e9f6df',2);
 if(fault){poly([-21,-48,5,-33,-3,-27,16,-8],0,coral,6,false)}
 done()
}
function conveyor(y,s,reverse=1){
 at(0,y);R(-100,0,1520,270,V(0,130,'#274259',ink));
 for(let k=0;k<22;k++){const x=k*70-100;O(x,30,29,'#596e7a',ink,3);O(x,30,19,ink);L(x-11*sin(t*4),30-11*cos(t*4),x+11*sin(t*4),30+11*cos(t*4),gold,3)}
 R(-100,-8,1450,15,ink);R(-100,63,1450,11,'#618798');
 for(let i=0;i<50;i++){const x=i*32-78+(t*123*reverse)%32;R(x,-5,18,4,'#81babb')}
 for(let j=0;j<8;j++){
  const x= -245+(j*248+2200+t*s*reverse)%1984;
  R(x-72,-28,144,20,'#ef893e',4,ink,3);
  wheel(x,-78,50,t*2);
 }done()
}
function picker(x,y,s,delay=0){
 const p=(t*.43+delay)%1;
 const ax=-60+135*cos(p*tau),ay=-214+24*sin(tau*p),bx=-213+82*cos(tau*p),by=-103+81*peak(.39,.09,p)+71*peak(.84,.1,p);
 at(x,y,s);
 R(-90,-28,182,46,'#254056',8,ink,4);
 for(const [x1,y1,x2,y2] of [[0,-43,ax,ay],[ax,ay,bx,by-117]]){
  for(let [k,col] of [[62,ink],[55,'#d56c31'],[42,'#f6a837'],[14,'#ffd57b']])L(x1,y1,x2,y2,col,k);
  L(x1+12,y1-16,x2+17,y2-18,ink,6);
  O(x1,y1,42,'#ef893f',ink,4);O(x1,y1,29,'#51667a',ink,5);O(x1,y1,13,ink,cream,4)
 }
 R(bx-26,by-111,52,63,ink,8);R(bx-17,by-85,35,15,aqua,3);
 const clampWidth=28+25*cos(tau*p);
 for(let z of [-1,1])poly([bx+z*9,by-57,bx+z*clampWidth,by-22,bx+z*clampWidth,by+11],0,ink,13,false);
 O(bx,by-117,34,'#ffd270',ink,4);
 H(bx,by+20,80,'#65fff57d');done()
}
function signal(x,y,w,h,color,delta=0){
 R(x,y,w,h,'#0b273c',9,ink,3);
 for(let j=1;j<6;j++)L(x+12,y+j*h/6,x+w-10,y+j*h/6,'#75bdd429',1.5);
 for(let i=1;i<9;i++)L(x+w*i/9,y+7,x+w*i/9,y+h-8,'#75bdd42b',1.6);
 let pts=[];
 for(let i=0;i<94;i++){let k=i+t*14+delta,yval=sin(k*.8)*.024+.06*cos(k*.3)+.1*sin(k*.16)+.3*peak(55+delta%30,4,k%97);
 pts.push(x+9+(w-20)*i/94,y+h*(.63-yval))}
 poly(pts,0,color,3.4,false);O(...pts.slice(-2),5,cream);
 for(let j=0;j<5;j++)R(x+18+j*11,y+13,6,9,j<3?color:'#2a4555');
}
function manager(){
 if(b===0){
  works();picker(621,395,.95);picker(1090,370,.8,.44);
  conveyor(479,167);
  person(1,301,363,1.32,{tilt:-.12+.1*cos(t*2),mood:.51,eyes:sin(t*2.2),near:[100,99,'point',-.26],voice:.7});
  H(700,119,361,'#ffef9442')
 }else if(b===1){
  R(-70,-100,1420,900,V(0,600,'#080f22','#1c5261'));
  const j=floor(t*1.8);
  [aqua,gold,coral].forEach((col,i)=>{
   const x=74+i*356;
   pad(x,89+25*abs(i-1),341,334,0,()=>{signal(7,0,327,329,col,i*43);T(['正常','待核实','异常'][i],172,74,45,col);T(['A · 01','B · 02','C · 03'][i],172,271,24,cream)});
   if(i===2)H(x+149,166,170,'#ff5b4d'+(j%2?'54':'14'))
  });
  handClose(724+162*sin(t*2),555,-1.92,'point',2.4,colors[1][0]);
  for(let i=0;i<25;i++)O(62+i*47,491,4,i%2||sin(i+t)>0?'#467586':aqua)
  if(u>.45){at(942,423,pop(.45),-.07);R(-104,-34,208,68,cream,9,ink,4);T('已读',0,0,38,ink);done()}
 }else{
  works(1);
  person(1,282,337,1.42,{tilt:.18+.075*cos(t*4),mood:-.36,eyes:.5,voice:u<.5?.65:0,near:[110,115,'open',-.34]});
  person(8,898,355,1.22,{dir:-1,tilt:.15+.11*sin(t*3.6),eyes:.46,near:[126+43*go(.3,.6),92-25*go(.35,.7),'point',.15],voice:u>.46?.72:0});
  desk(523,'#435872');wheel(592,439,95,-.21+.18*sin(t*2),gold,true);arc(573,376,51,-1.5,-1.5+tau*go(.15,.68),coral,6);dust()
  // The log has an acknowledgement but no owner or result.
  const inLog=go(.03,.30);
  at(599,159-232*(1-inLog),.9,-.026);
  R(-168,-108,336,204,'#fff0cc',9,ink,4);R(-168,-108,336,61,'#203b51',7);
  T('夜班交接单',0,-77,32,cream);T('接手人',-94,-8,30,ink);T('结  果',-94,51,30,ink);
  for(let i=0;i<2;i++)L(-30,9+i*58,132,9+i*58,'#997554',2);
  if(u>.37){at(54,-6,1,-.06,.5);arc(0,0,88,-1.32,-1.32+go(.37,.77)*tau,'#d54632',8);done()}
  done()
 }
}
function copying(){
 if(!b){
  works();picker(360,313,.75);conveyor(410,153);
  at(750,85,1,.028);pad(0,0,350,394,0,()=>{
   signal(0,0,350,390,aqua);
   for(let i=0;i<5;i++){let s=go(i*.14,i*.14+.15);wordbar(34,62+i*33,159*s,cream);wordbar(229,62+i*33,75*s,gold)}
  });R(137,390,45,171,ink);done();
  person(4,322,389,1.47,{tilt:-.11+.12*sin(t*3),eyes:-.45,mood:.6,near:[129,54,'point',-.34]});
  H(715,188,171,'#8ae8dd37')
 }else if(b===1){
  framePaper('#245269');leaf(637,46,443,570,.03);
  pad(131,51,425,492,-.02,()=>{
   R(0,0,428,495,'#16405c');
   for(let i=0;i<5;i++){T('0'+(i+1),56,112+i*76,22,'#8fbbbf');wordbar(126,107+i*76,125+53*sin(i),aqua);T([32,17,28,19,40][i],349,110+i*76,28,cream)}
  });
  const k=min(4,floor(u*5)),dx=860+(5*u-k)*56,dy=177+76*k;
  for(let i=0;i<=k;i++)T([32,17,28,19,40][i],838,168+i*76,39,ink);
  handClose(dx+125,dy+141,3.56,'pen',2.54,colors[4][0]);ray(111)
 }else{
  works(1);person(4,607,376,1.54,{tilt:.16*sin(3*t),eyes:.98*sin(t*3),mood:-.45,near:[-72,87,'open']});
  for(const z of [-1,1]){at(600+z*290,331+z*33*sin(t*3)+90*(1-go(.08,.37)),.76,z*.17);leaf(-200,-105,400,508);
   for(let j=0;j<5;j++){wordbar(-120,-2+j*76,92,ink);T([32,17,28,19,40][j],66,j*76,32,ink)}done()}
  surprise(784,148,peak(.57,.24))
 }
}
function demo(){
 if(!b){
  R(-100,-60,1400,820,V(0,500,'#111c3e','#276689','#10192f'));
  for(let i=0;i<20;i++){const x=(t*150+i*65)%1300;L(x,0,x-240,620,'#9bd9ff19',4)}
  const s=1+.06*sin(t*3);at(628,270,s);
  for(let j=0;j<4;j++)E(0,0,287+30*j,122,0,j%2?aqua:'#6e97de',2,((t*.53+j*1.17)%PI));
  wheel(0,0,127,t*1.7);done();
  R(0,505,1280,101,'#14182e');H(616,230,271,'#2193be46');
  person(1,212,436,1.14,{tilt:-.28+.12*sin(t*4),eyes:-.7,mood:.56});
  person(0,989,427,1.25,{dir:-1,tilt:-.08,near:[108,11,'open',-.16],voice:.92})
 }else if(b===1){
  R(-40,-80,1420,800,'#12293d');const progress=go(.19,.8);
  for(let i=0;i<3;i++){let x=204+i*316;at(x+75,278+sin(t*2+i)*25,.87,.04*sin(t+i));
  at(-162,-213);pad(0,0,326,432,0,()=>{at(162,213);R(-150,-197,304,394,['#32588c','#83475c','#2b6c73'][i]);wheel(0,-61,90,t+i,cream);stamp(0,94,1.27*pop(.08+i*.2));wordbar(-60,160,120,cream);done()});done();done()}
  L(133+923*progress,30,133+923*progress,576,'#9dfff883',6)
 }else{
  works();
  person(1,841,284,1.13,{dir:-1,tilt:.25,eyes:.69,mood:-.34,voice:.66,near:[150,49,'point',.42]});
  desk(477);pad(209,157,350,326,-.03,()=>{signal(0,0,350,331,gold);wordbar(56,88,217,cream)});
  at(356+125*go(.08,.58),346,.91,.08);leaf(0,0,304,282);T('返工单',151,56,35,ink);for(let j=0;j<4;j++)wordbar(71,97+29*j,123-27*sin(j),ink);
  stamp(224,170,pop(.63),false);done()
 }
}


// Knowledge work. Paper, screens and conversations have independent trajectories.
function monitor(x,y,w,h,mode,progress){
 const late=mode===1,base=late?'#102a4b':'#fff4d9';
 R(x+w*.43,y+h-24,w*.14,114,'#45516b',7,ink,3);R(x+w*.22,y+h+62,w*.57,17,'#6a8fab',7,ink,3);
 pad(x,y,w,h,0,()=>{
  R(4,0,w,52,late?'#063b58':'#d16948');
  for(let i=0;i<3;i++)O(32+i*21,31,5,[gold,aqua,coral][i]);
  if(mode!==2){
   R(12,52,w*.24,h-60,late?'#1a4565':'#edd9b9');
   for(let j=0;j<7;j++)wordbar(25,76+j*24,33+31*rnd(j),late?'#83babf':'#b0755b');
   const m=progress*14;
   for(let k=0;k<min(14,Math.ceil(m));k++){let v=clamp(m-k);wordbar(w*.3+k%3*14,76+k*15,w*(.18+.33*rnd(k+20))*v,late?[aqua,coral,gold,'#c3d8eb'][k%4]:'#406278')}
   if(progress>.68)stamp(w*.76,h*.62,1.27*pop(.68),true)
  }else{
   for(let j=0;j<4;j++){const x=j%2?115:34,y=66+54*j;R(x,y,218,42,j%2?aqua:'#ffe3a0',12);wordbar(x+14,y+16,146*rnd(j+22),ink);
    if(progress<j*.22)R(x,y,220,45,base)}
  }
 },base);H(x+w/2,y+h*.5,268,late?'#50e6ff28':'#fff9dc31')
}
function coder(id=0){
 const isNight=id===0,finished=go(.6,.9);
 person(id,isNight?345:848,302,1.22,{dir:isNight?1:-1,tilt:.07+.058*sin(t*2)-finished*.13,eyes:.2*sin(t*4),mood:.6*finished,near:[125,152+6*sin(t*28)-finished*120,finished>.5?'rest':'type',-.14*finished],far:[167,142+4*sin(33*t),'type']});
}
function startup(){
 if(b===0){
  windowWall(3,1);R(-64,-44,253,650,'#132739');
  for(let y=28;y<320;y+=90){R(89,y,61,63,'#e4ac60');L(98,y+18,132,y+18,ink,3)}
  desk(484,'#73443a');R(444,493,253,33,'#24324a',7,ink,3);
  for(let i=0;i<15;i++)R(450+i*16,496,12,14,'#7799a8',2);
  coder();monitor(665,117,402,320,1,go(0,.86));
  E(423,562,198,18,'#151e31a8');R(47,544,1105,125,'#19213a');L(0,545,1200,545,'#566783',4);mug(195,523,1,'#148180');sprig(1083,533,1.2);
  surprise(496,113,peak(.67,.1))
 }else if(b===1){
  skyline(3,14*t,625,.46);
  for(let j=0;j<7;j++){
   let x=22+j*179,y=32+rnd(j+11)*189;
   R(x,y,168,620,'#152140');R(x+7,y+5,154,599,'#253853');
   for(let k=0;k<6;k++){
    const lit=go(rnd(j*17+k)*.83,rnd(j*17+k)*.83+.11);
    R(x+18,y+16+k*83,132,64,'#101b36',2);
    if(lit>.01){fade(lit);const cy=y+16+k*83;
    R(x+18,cy,132,64,j%3?'#ffae60':'#61cdd1');
    R(x+28,cy+25,44,38,ink);R(x+32,cy+28,35,21,'#6b94b3');O(x+103,cy+24,14,ink);E(x+102,cy+57,28,22,ink);
    L(x+81,cy,x+81,cy+64,ink,5);H(x+90,cy+32,105,'#ffe5933b');done()}
   }
  }
  for(let x of [97,940,1111])R(x,-40,28,752,'#101824');
  R(-20,541,1280,98,'#10172b');at(567,505,.91+.08*u);
  P('M-188 118Q-165 -35 -97 -39L-82 -89L63 -89L83 -37Q185 -19 200 141Z','#154154',ink,7);
  E(-9,-122,85,95,ink);
  P('M-91 -120L-102 -165L-68 -148 L-71 -198 L-38 -183 L-7 -225L15 -194L75 -199L62 -163L86 -135Z',ink);
  P('M-128 8Q-100 -70 -59 -59L3 -41L91 -62L143 1L18 51Z','#247476',ink,4);done()
 }else{
  windowWall(2,1);H(745,211,390,'#ffbc7e9a');person(0,376,415,1.68,{tilt:.22+.08*sin(t*3),eyes:.73,mood:-.8,near:[106,92,'type',-.57]});
  at(849,383,1.07,-.08+.09*sin(3*t));R(-144,-191,288,525,ink,39);R(-130,-177,260,508,'#fff2d3',26);
  T('新 订 单',0,-100,30,ink);T('0',0,14,116,ink);
  arc(0,127,26,t*5,t*5+5,coral,5);done();ray(626)
 }
}
function employee(){
 if(b===0){
  windowWall(1,1);clock(636,81,62,10+u*1.6);
  desk(489,'#c78c61');R(501,496,243,24,'#334967',4);
  for(let i=0;i<16;i++)R(508+i*14,498,10,8,'#9aa5b8',2);
  coder(4);monitor(136,118,369,307,0,go(.01,.9));mug(978,520,.93,'#bf5b42');R(-50,546,1350,100,'#634449');sprig(111,533,.96);ray(221)
 }else if(b===1){
  framePaper('#385166');
  for(let j=0;j<3;j++){
   let v=go(j*.24,.4+j*.24),x=266+j*318;
   at(x+(1-v)*(605-x),194-(1-v)*637+33*j,1,(j-1)*.13);
   leaf(-133,-70,285,403,.01);T('0'+(j+1),4,-4,44,ink);
   for(let n=0;n<5;n++)wordbar(-67,63+n*33,93+54*rnd(n),ink);
   R(-73,231,47,47,[aqua,gold,coral][j],6);
   at(67,220,pop(j*.24+.31));if(v>.4){R(-53,-26,141,56,'#ef785d',2,ink,2);T(['压到一页','展开细节','全部放回'][j],18,0,25,cream)}done();done()
  }handClose(818+120*sin(t*2),587,-1.88,'point',2.12,'#30456a')
 }else{
  windowWall(0);R(0,0,1200,601,'#0d12334d');clock(265,108,79,21.2+.64*u,true);
  person(4,627,321+13*u,1.35,{dir:-1,tilt:.16+.18*u,eyes:.4,mood:-.7,near:[30,39,'rest',-.88],lean:-.04});
  desk(505,'#323c5c');at(303,430,1,-.13);R(-142,-158,280,240,'#1c2942',15,ink,5);O(0,-33,18,'#47688f');done();
  for(let j=0;j<18;j++)R(755+rnd(j+4)*37,512-j*9,246,8,j%5?'#bfbac1':'#42648d',3,ink,1);mug(663,548,.75);H(414,293,269,'#a6e4ef42')
  const call=go(.35,.48);
  if(call>0){
   fade(call);at(926+30*(1-call),149+66*(1-call),.98,0);
   R(-154,-60,308,134,'#fceccf',22,ink,4);
   poly([75,68,98,106,107,68],'#fceccf',ink,3,false);
   T('家里  ·  21:26',-11,-23,25,'#814f46');
   T('还回来吃饭吗？',0,28,36,ink);done();done()
  }
 }
}
function chat(x,y,s,n,question=false){
 at(x,y,s);R(-128,-40,256,82,question?gold:aqua,23,ink,4);
 poly([-91,36,-96,57,-60,38],question?gold:aqua,ink,3);
 if(question){T('?',-84,0,49,ink);wordbar(-52,-13,125,ink);wordbar(-52,9,69,ink)}
 else {O(-83,1,21,ink);poly([-93,1,-86,9,-73,-8],0,cream,3,false);wordbar(-39,-11,125,ink);wordbar(-39,8,122,ink)}
 done()
}
function support(){
 if(!b){
  R(-100,-40,1450,744,V(0,580,'#e4ab5b','#ffcc89','#b7503b'));
  bookcase(61,-55,379,4);cut(540,0,552,366,32);windowWall(1);done();sprig(943,405,1.4);desk(475);
  person(0,392,311,1.22,{tilt:.09*sin(3*t),eyes:.4,near:[125,119+6*sin(t*22),'type',.22],mood:.63,voice:.62});
  R(496,487,177,23,ink,3);for(let n=0;n<12;n++)R(501+n*14,495,10,5,'#bec5c2');monitor(671,145,376,286,2,u);R(0,543,1280,100,'#722e29');mug(219,528,.85);ray(600);
  for(let j=0;j<3;j++)chat(700+326*((t*.29+j/3)%1),67,.52,j)
 }else if(b===1){
  R(-10,-40,1280,720,V(-20,580,'#0a1e38','#294466'));
  for(let j=0;j<5;j++){E(600,293,215+65*j,96+33*j,0,'#dee7ef33',2)}
  at(600,293,1,-.17);arc(0,0,83,-PI*.5,-PI*.5+tau*u,gold,7);T('?',0,0,76,cream);done();
  for(let j=0;j<5;j++){const p=j/5*tau+u*5.26;chat(600+376*cos(p),294+201*sin(p),.77+.13*sin(p),j,j===0||j===3)}
 }else{
  R(-40,-40,1490,740,'#123757');skyline(3,0,500);R(0,0,1200,600,'#1017316b');
  person(0,849,373,1.5,{dir:-1,tilt:.16+.11*sin(3*t),eyes:.35,mood:-.49,near:[100,119,'point',-.21]});
  for(let i=0;i<3;i++){let v=pop(.02+i*.27);if(v>0){
   at(364+i*22,146+i*151,v,-.025);
   R(-177,-58,354,115,i===1?aqua:gold,23,ink,4);
   poly([-137,53,-146,81,-102,54],i===1?aqua:gold,ink,3,false);
   T(['昨天・客户','昨天・客服','今天・同一位客户'][i],-147,-23,22,'#364357','left');
   T(['还没办好。','已为您处理。','还是没办好。'][i],-147,20,36,ink,'left');done()
  }}
  surprise(647,195,peak(.73,.1));dust()
 }
}
function folio(x,y,s,col=coral,ang=.06){
 at(x,y,s,ang);
 R(-102,-75,204,145,'#693c37',6,ink,3);R(-92,-94,178,124,cream,5,ink,2);
 P('M-108 -54L-45 -54L-33 -36L100 -36L100 70L-108 70Z',col,ink,3);
 R(-92,-16,65,27,cream,3);wordbar(-87,-7,45,ink);done()
}
function walker(id,x,y,s,bag=false){
 let yy=y-8*abs(sin(6*t)),swing=sin(t*6);
 person(id,x,yy,s,{walk:1,tilt:-.07+.05*sin(t*3),mood:.41,eyes:-.42,near:bag?[-125+13*swing,188,'rest',-.09]:[-19,129,'rest',0],far:[88+swing*55,195,'rest',.76]});
 if(!bag)folio(x+13*s,yy+134*s,.77*s,'#9d4d35',.16+.04*swing)
}
function campus(){
 windowWall(1);R(-60,411,1440,260,V(430,600,'#c99263','#ffdaa2'));
 for(let j=0;j<12;j++){let x=(j*162+2255-t*84)%1944-223;
 L(x,431,x-153,632,'#9e7154',3);
 if(j%3===0){R(x,49,36,431,'#65383a');for(let k=0;k<16;k++)O(x+119*cos(k*8),72+98*sin(k*13),55+rnd(k+3)*36,['#165566','#307a6b','#86a04a','#e8aa48'][k%4])}}
 L(0,426,1230,426,'#664a40',5);ray(330);
 for(let i=0;i<23;i++){
  const x=(1455+rnd(i+47)*1391-t*104)%1300,y=(t*51+rnd(i+12)*761)%701-28;
  E(x,y,12,5,i%3?gold:'#fff3c2',0,0,t+i)
 }
}
function interview(id,side=0){
 windowWall(side?2:1,1);R(980,-60,395,725,'#164157');sprig(993,433,1.41);R(-130,393,1400,310,'#224461');
 const v=go(.06,.64);
 person(id,784,302,1.22,{dir:-1,tilt:.07+.13*v,eyes:sin(t*1.7)*.38,mood:.49-.97*v,near:[81+54*v,126,'type',.14]});
 desk(473,'#d69d66');folio(613-44*v,493,.94,'#4b8fa8',-.11);
 at(128,474,1.85,-.11);P('M-149 155L-119 21L-31 -15L67 1L151 132Z','#2d3650',ink,4);E(0,-73,87,114,'#152037');P('M-71 -156L41 -187L92 -125L98 -88L83 -90L61 -66L-11 -84Z','#202641');done();
 handClose(305+42*v,458-61*v,-.47,'open',1.96,'#223449');
 if(v>.4){let k=pop(.36);at(531,194,k,-.08);O(0,0,53,cream,ink,4);T('?',0,0,69,ink);done()}
}
function graduate(){
 if(!b){campus();walker(3,418+342*u,208,.82);H(884,111,343,'#fff2ae64')}
 else if(b===1)interview(3);
 else{
  R(-100,-40,1510,840,'#163850');cut(75,26,1093,430,52);skyline(2,t*227,444);
  for(let i=0;i<5;i++){let x=(i*346+2060-(t-10)*428)%1730-130;R(x,-40,20,581,'#31283d')}
  done();L(0,26,1240,26,ink,21);R(0,490,1240,110,'#26465c');
  for(let j=0;j<4;j++){const x=171+j*276;
   at(x,33,1,.15*sin(t*3+j*.2));L(0,-11,0,76,ink,11);O(0,97,29,0,cream,10);done()}
  person(3,432,380+5*sin(t*3),1.42,{tilt:.23-.36*go(.13,.8),eyes:.84-1.51*u,mood:-.36+.6*u,near:[85,99,'type']});
  folio(507,562,1.33,'#ab4939',.18);
  for(let j=0;j<2;j++){let v=go(.19+j*.24,.42+j*.24);
   if(v>0){fade(v*.88);at(781+j*147,323-52*v,.49,(j?1:-1)*.16);leaf(-109,-128,220,285);T('V'+(j+1),6,-44,45,ink);stamp(8,56,1.44,!!j);done();done()}
  }ray(163);H(919,217,176,'#ffbc6159')
 }
}
function judgment(){
 if(!b){
  R(-50,-90,1400,880,V(0,580,'#56417c','#e78460'));bookcase(-80,-22,486,5);
  for(let x of [464,623,782,941]){R(x,32,136,100,cream,6);wordbar(x+13,56,86,ink);wordbar(x+13,79,63,coral)}
  desk(463);person(3,344,319,1.14,{tilt:.15,eyes:.38,mood:.42,near:[132,114+5*sin(29*t),'type']});
  pad(605,185,398,298,-.028,()=>{R(0,0,410,310,'#162d49');T('AI',77,65,44,aqua);
  for(let j=0;j<4;j++){let w=go(j*.13,.42+j*.13);wordbar(157,48+j*30,(145+43*sin(j))*w,gold);wordbar(56,172+j*24,(191+47*cos(j))*w,aqua)}});mug(495,534,.92);R(-70,540,1480,121,ink);ray(664)
 }else if(b===1){
  R(-100,-60,1430,780,V(0,550,'#24355b','#564172'));
  for(let j=0;j<12;j++){L(70+j*106,0,-118+j*106,633,'#99537324',50)}
  person(3,653,415,1.74,{dir:-1,tilt:.15-.25*go(.47,.82),eyes:sin(t*3)*.7,mood:-.7+.89*go(.54,.7),near:[44,61,'rest',-.9]});
  for(let i=0;i<2;i++){let n=go(i*.24,.25+i*.24);if(n>0){
   at(271+i*667,261-36*n,n,(i?1:-1)*.1);R(-101,-116,202,229,'#e8e2d9',14,ink,4);
   for(let j=0;j<3;j++){let h=[53,i?58:130,79][j];R(-69+j*52,59-h,38,h,j===1?coral:'#40818d',3)}
   stamp(71,-93,pop(.3+.26*i),i===1);done()}}
  surprise(466,136,peak(.71,.11));dust()
 }else{
  framePaper('#006477');
  for(let i=0;i<2;i++){
   const x=188+440*i;at(x,88,1,i?.036:-.024);leaf(0,0,393,447,.01);
   T(i?'复核':'初稿',192,70,36,ink);
   for(let j=0;j<3;j++){const h=[84,i?92:203,123][j];
    R(86+79*j,337-h*go(i*.28,i*.28+.32),58,h*go(i*.28,i*.28+.32),j===1?coral:'#328783',4)}
   L(69,338,361,338,ink,3);stamp(316,74,pop(.21+i*.46),!!i);done()
  }
  handClose(305+444*go(.28,.79),571,-1.04,'point',2.83,colors[3][0])
 }
}


// Travel. The train decelerates against the fixed platform, objects remain attached to their owners.
function station(){
 R(-120,-110,1510,860,V(0,620,'#347e96','#ffdfa4','#e7865a'));
 for(let i=0;i<9;i++){
  let x=i*174-64;
  R(x,-90,19,500,'#284764');L(x,8,x+138,141,ink,9);L(x,8,x+16,141,ink,5)
 }
 R(-70,43,1480,24,ink);
 R(-70,431,1420,246,V(430,610,'#b0bdba','#677c90'));
 for(let i=0;i<24;i++)L(i*80-108,434,i*166-458,661,'#405462',2);
 L(-30,457,1250,457,gold,13);
}
function train(x){
 at(x,198);
 P('M-3320 241V0H-304Q-187 1 -111 74L-21 164Q31 218 -14 234L-164 241Z',V(0,244,'#ffffff','#bfd6df','#638192'),ink,4);
 P('M-365 27H-231Q-156 39 -98 110H-333Z','#153654',ink,4);
 P('M-337 40L-280 39L-309 96H-356Z','#587686');
 for(let j=0;j<17;j++){
  const x=-516-j*163;
  R(x,44,121,71,'#274461',15,ink,3);
  poly([x+52,49,x+112,49,x+71,109,x+11,109],'#aacddb50');
  L(x-21,12,x-21,231,'#50677e',2)
 }
 R(-3300,156,3189,18,'#29759a');R(-3300,176,3000,8,'#e86146');
 Q(-111,156,-38,171,-32,196,'#287499',15);H(-73,158,98,'#fff4c685');E(-78,151,35,9,cream);done()
}
function smartphone(x,y,s,a,mode){
 at(x,y,s,a);
 R(-134,-227,268,464,'#1b243d',36,ink,6);R(-121,-215,242,438,'#faf0d6',28);
 R(-40,-210,80,11,ink,7);L(-36,205,36,205,ink,6);
 ticket(0,-99,.95,'#47c8ba',1);
 wordbar(-79,-22,145,ink);wordbar(-79,3,96,'#6d7886');
 if(mode===0){
  R(-92,80,184,71,'#2a5a86',13);
  if(u<.35)T('确认',0,114,32,cream);
  else {arc(1,115,21,t*6,t*6+4.78,cream,6);if(u>.68){at(104,-81,pop(.68));O(0,0,54,gold,ink,4);T('?',0,0,82,ink);done()}}
 }else if(mode===1){
  stamp(0,98,pop(.22)*1.36);if(u>.6)T('已出票',0,169,25,'#21675d')
 }else{
  T('已出票',0,87,38,'#227c64');stamp(0,152,.78)
 }
 done()
}
function elder(){
 if(b===0){
  station();train(-453+1554*(1-(1-u)**2));
  R(736,45,301,90,'#123757',4,ink,4);T('03   →',889,92,53,cream);
  const x=362+345*u;walker(7,x,237,.8,true);
  at(x-129+10*sin(t*6),510-8*abs(sin(t*6)),1,.15);L(8,-129,7,-40,ink,11);R(-11,-134,56,12,ink,4);
  R(-56,-78,124,104,'#c2603f',14,ink,4);for(let i=0;i<4;i++)R(-33+i*25,-64,9,71,'#ff9460',5);
  O(-31,29,11,ink);O(44,29,11,ink);done();ray(446);dust()
 }else if(b===1){
  R(-120,-80,1600,862,V(0,640,'#1a3448','#529895','#235472'));
  clock(273,157,105,8.75+u/600);
  R(132,298,286,150,ink,15,'#43818b',3);
  T('距发车',275,333,32,cream);
  const left=900-floor(u*6);
  T(String(floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0'),275,393,64,coral,'center',700,'monospace');
  for(let j=4;j<17;j++){let y=345+rnd(j+33)*320;R(145+j*83,y,19,128,'#f8d49a4b',4)}
  smartphone(630,301,1.05,-.09,0);
  const k=peak(.26,.09)+peak(.72,.074);
  handClose(932-104*k,582-58*k,3.86,'tap',2.46,colors[7][0]);ray(177)
 }else{
  station();train(1712);R(0,0,1200,600,'#21507450');R(657,0,31,543,'#2d5871');R(722,70,308,94,ink,9);T('人工服务',876,113,34,cream);
  person(7,303,301,1.14,{tilt:.08+sin(t*4)*.078,mood:.51,eyes:.58,near:[135,141,'open',-.48],voice:.68});
  person(9,883,339,1.15,{dir:-1,tilt:.17,mood:.7,eyes:.3,near:[102,87,'point',.2],voice:u>.5?.82:0});
  const v=go(.05,.68);desk(484,'#497a7c');ticket(760-224*v,506,.91,'#ffe0a1',1);
  if(v>.95)stamp(615,470,pop(.61));ray(636)
 }
}
function booking(){
 if(!b){
  R(-60,-60,1500,780,V(0,530,'#be5a42','#ffbd71'));
  cut(586,-51,550,478,244);skyline(2,12*t,535);done();R(0,435,1200,46,'#703044');
  person(6,816,330,1.27,{dir:-1,tilt:.21,eyes:.52,mood:.66,near:[144,84,'point']});
  desk(531);smartphone(414,291,.91,-.1,1);H(706,342,247,'#ffdc802e');dust()
 }else if(b===1){
  cut(-40,-30,655,760);windowWall(1,1);person(6,339,374,1.5,{tilt:.16*sin(t*3),eyes:.05,mood:-.72,voice:.65,near:[-43,-42,'rest',-1.26]});
  R(234,202,67,146,ink,15,cream,3);at(245,318,1.16,-1.75);palm('type');done();done();
  cut(615,-30,693,780);station();R(558,0,645,650,'#07334d44');
  person(7,897,346,1.55,{dir:-1,tilt:.18-.15*sin(t*3),eyes:.2,mood:-.6,voice:.53,near:[-44,-46,'rest',-1.45]});R(951,178,67,158,ink,16,cream,3);at(993,306,1.11,-1.31,-1.11);palm('type');done();
  done();L(615,-30,615,733,cream,12);
  at(617,282);O(0,0,86,ink,cream,4);
  for(let j=-4;j<=4;j++){let h=12+abs(sin(j*4+t*8))*36;L(j*13,-h,j*13,h,aqua,6)}done()
 }else{
  framePaper('#a76435');const x=571-117*go(.15,.64);
  smartphone(x,300,1.03,-.031,2);
  const v=go(.14,.65);
  ticket(796,304,.98+.22*v,'#67c9c3',1);
  arc(x+5,383,95,-PI*.55,-PI*.55+tau*v,coral,6);
  handClose(786-88*v,585,3.81,'tap',2.82,colors[6][0]);
  if(v>.84)stamp(873,226,pop(.61)*1.1);dust()
 }
}


// World page. A moving river on the overview, five separate visual models in close-up.
function harbor(){
 const p=t/18;
 // Small ferries cross the bend of the river. Their wakes follow the hull.
 for(let i=0;i<2;i++){
  let v=i?1-p:p;
  const x=436+452*v,y=336-95*v+7*sin(v*6.28);
  const q=i?.61:.84;
  fade(go(0,.11,p)*go(1,.91,p));at(x,y+13*i,i?-q:q,i?-.22:-.22,q);
  for(let j=0;j<10;j++){L(-19-6*j,3+j*.9+sin(t*5+j),-28-j*6,5+j, '#a3e4fdba',1.1);L(-18-j*6,2-j,-21-j*6,2-j,'#f4fafb77',1)}
  E(0,7,28,4,'#1124498a');poly([-23,-1,27,-1,14,7,-17,7],'#ffe6ce','#173753',1);
  R(-16,-9,30,9,'#fff4bf');R(-12,-12,20,4,coral);for(let j=0;j<4;j++)R(-14+j*7,-7,5,4,'#2a4860');
  done();done()
 }
 // Across the bridge and the embankment, headlights follow separate lanes.
 for(let j=0;j<24;j++){
  const v=(j/24+(j%2?1:-1)*t*.095+2)%1,x=135+552*v,y=320+77*v+1.3*cos(v*4)+6*(j%2);
  const col=j%2?'#ff9e6c':'#fffcc6';
  L(x,y,x+6,y+.9,col,1.9);H(x,y,7,j%2?'#ff5c2180':'#fcf7b792')
 }
 for(let j=0;j<14;j++){
  const x=220+((t*40+j*20)%795),y=59+10*cos(j*.33+t*.5)+5*(j%4)+abs(j-7)*3.8;
  const wing=6*sin(j+t*6);
  Q(x-8,y+wing,x-3,y-3,x,y+1,'#1a2039',1.7);
  Q(x,y+1,x+4,y-4,x+9,y+wing,'#1a2039',1.7)
 }
 for(let j=0;j<42;j++){
  const x=525+rnd(j+7)*238,y=273+rnd(j+1)*58;
  fade(.3+.32*sin(3.2*t+j));L(x,y,x+16*rnd(12+j),y,'#ffde91',1.6);done()
 }
 for(let j=0;j<10;j++)brush(604+21*sin(j*19),105+j*6,.32*max(.01,sin(2*t+j)),.52)
}
function learnMode(){
 // A material model: one example, then a cascade of answers, then independent work.
 chalkboard();
 const v=go(.23,.55,t/18),k=go(.64,.81,t/18);
 for(let i=0;i<5;i++){
  at(125,414-i*33,1,-.045+i*.013);
  R(0,0,261-11*i,34,['#df664a','#386386','#f3b851','#5ab8ad','#ef9360'][i],9,ink,3);
  R(19,5,225-11*i,22,cream,3);L(31,17,187,17,'#c59970',2);done()
 }
 const waves=1+floor(v*5);
 for(let j=0;j<waves;j++){
  let q=(t*.115*(1+v)+j/waves)%1;
  fade((1-k)*go(0,.08,q)*go(1,.95,q));at(270+629*q,225-93*sin(q*PI),.57+.19*q,.28*cos(q*PI));
  leaf(-92,-122,184,233);for(let row=0;row<3;row++)wordbar(-43,-66+row*32,81,ink);stamp(22,65,.74);done();done()
 }
 at(736,129,1,.035);pad(0,0,338,272,0,()=>{
  T(b===2?'4x + 7 = 35':'3x + 6 = 30',166,83,39,ink);
  if(b===0)T('x = ?',171,174,53,'#d35438');
  else if(b===1){T('x = 8',139,175,52,'#18726d');stamp(257,173,.95)}
  else{T('x = ?',160,170,54,'#d35438');L(85,213,256,213,ink,3)}
 });done();
 if(k>.01){
  at(560,253,k,-.12);O(0,0,118,'#ffcf75',ink,4);T('?',0,3,145,ink);done();
  for(let j=0;j<3;j++)brush(451+j*103,130+sin(t*4+j)*13,.8,t*.41)
 }else{T(b?'AI':'例',545,326,54,cream);arc(545,326,54,t*3,t*3+4,gold,3)}
 ray(134);dust()
}
function industryMode(){
 works();conveyor(414,159);picker(525,344,.95);picker(1108,360,.88,.35);
 const v=go(.26,.39,t/18),react=go(.64,.85,t/18);
 fade(v);
 R(508,56,264,226,ink,13,cream,2);
 signal(516,64,248,208,react>.4?aqua:coral,9);
 if(react<.4){O(640,159,39,coral);T('!',640,162,56,cream);H(640,155,145,'#ff7454'+(sin(t*9)>.3?'5c':'20'))}
 else{O(640,162,45,cream);stamp(640,163,1.06)}
 done();
 if(react>0){at(698,363,react,-.1);wheel(0,0,68,0,aqua,true);arc(-19,-41,47,t,t+5.4,gold,5);done()}
}
function appMode(){
 skyline(0,12*t,604,.16);
 const growth=go(.24,.58,t/18),filter=go(.67,.91,t/18);
 R(-80,-10,1410,670,'#12253f65');
 for(let i=0;i<15;i++){
  if(i===7)continue;
  const k=go(i*.043,.32+i*.043,growth);
  if(!k)continue;
  const x=194+i%5*201,y=93+floor(i/5)*144;
  fade(k*(1-filter*.85));at(x,y+8*cos(i+3*t),.71*k);
  app(0,0,i,t);done();done()
 }
 at(605,238,.96+(1-growth)*.7+.56*filter,.02*cos(t));app(0,0,7,t);
 if(filter>.1){O(72,-56,35,cream,ink,3);stamp(72,-56,.86)}
 done();dust()
}
function app(x,y,i,time){
 at(x,y);
 R(-109,-74,218,156,ink,13,cream,2);R(-100,-48,200,119,['#f4b753','#8ed7d0','#f18b65'][i%3],6);
 for(let j=0;j<3;j++)O(-87+j*15,-60,4,[coral,gold,aqua][j]);
 wheel(-44,9,38,time+i,cream);wordbar(12,-13,62,ink);wordbar(12,4,35+23*sin(i+time),ink);wordbar(12,21,56,ink);
 done()
}
function officeMode(){
 const fast=go(.25,.48,t/18),late=go(.51,.73,t/18);
 windowWall(1,1);fade(late);windowWall(3);done();
 clock(608,223,146,9+u*3+b*3+late*3,late>.5);
 const count=2+round(5*fast);
 for(let i=0;i<count;i++){
  const v=(t*.13+i/count)%1;
  const x=243+706*v,y=327+94*sin(v*PI)+18*cos(t+i);
  fade(go(0,.1,v)*go(1,.9,v));
  at(x,y,.67,.33*cos(4*v));leaf(-91,-108,185,226);for(let j=0;j<4;j++)wordbar(-29,-55+25*j,79,ink);stamp(41,63,.61,i%2===0);done();done()
 }
 for(let j=0;j<12;j++){
  const v=go(j/14,(j+2)/14,fast);
  if(v>0){R(812+18*rnd(j),418-j*14*v,218,14,'#f1cd9e',3,ink,2)}
 }ray(212);dust()
}
function railMode(){
 station();train(-400+2099*go(.03,.78,t/18));
 const v=go(.24,.43,t/18),k=go(.61,.77,t/18);
 R(121,72,380,393,'#173653',10,ink,4);R(145,149,331,264,'#58919e');
 T('售 票',310,113,36,cream);
 cut(145,149,331,264);
 person(9,294,328,.7,{voice:.7,mood:.48,tilt:.19*sin(t*3)});
 for(let j=0;j<15;j++)R(145,149+18*j-285*(1-v*(1-k)),331,18,'#68839b',0,ink,2);
 done();R(106,399,412,36,gold,7,ink,4);
 if(v>.01){at(830,237,v*(1-.24*k),-.17);smartphone(0,0,.77,0,k>.1?2:0);done()}
 if(k>.03)ticket(316+421*k,370+43*sin(t*2.9),k,'#ffe5a8',1);
 ray(525)
}
const peopleCuts={'0-5':pupil,'0-6':family,'0-2':teaching,'1-1':manager,'1-4':copying,'2-0':startup,'2-3':graduate,'2-1':demo,'3-4':employee,'3-3':judgment,'3-0':support,'4-7':elder,'4-6':booking};
const eventCuts=[learnMode,industryMode,appMode,officeMode,railMode];
// Program clock: no accumulated transforms; seeking renders the very same frame.
function texture(){
 if(!paper){
  const tile=document.createElement('canvas');tile.width=tile.height=156;
  const pen=tile.getContext('2d'),d=pen.createImageData(156,156);
  for(let i=0;i<d.data.length;i+=4){const n=rnd(i+9);d.data[i]=d.data[i+1]=d.data[i+2]=n>.5?255:0;d.data[i+3]=round(abs(n-.5)*26)}
  pen.putImageData(d,0,0);paper=c.createPattern(tile,'repeat')
 }
 R(-10,-15,1220,645,paper)
}
function draw(canvas,kind,district,actor,ms){
 c=canvas.getContext('2d');const width=canvas.width,height=canvas.height;
 t=clamp(ms/1000,0,17.999);D=district;A=actor;sceneKey=D+'-'+A;b=floor(t/6);u=(t%6)/6;
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,width,height);c.lineJoin=c.lineCap='round';
 if(kind==='harbor'){
  const z=max(width/1200,height/600);
  c.setTransform(z,0,0,z,(width-z*1200)/2,(height-z*600)*.45);harbor();return
 }
 const scale=max(width/1200,height/600),isStory=kind==='story';
 c.setTransform(scale,0,0,scale,width/2,height/2);
 const dolly=isStory?(1+.032*(b===1?1-u:u)):1;
 c.scale(dolly,dolly);c.translate(-600,-300);
 if(isStory)peopleCuts[sceneKey]();else eventCuts[D]();
 c.setTransform(scale,0,0,scale,(width-1200*scale)/2,(height-600*scale)/2);
 const vignette=c.createRadialGradient(599,261,189,600,300,685);
 vignette.addColorStop(0,'#0a132400');vignette.addColorStop(1,'#0b0d2d50');
 R(-10,-15,1220,635,vignette);texture();
}
function resize(canvas){
 const bounds=canvas.getBoundingClientRect(),dpr=min(2,window.devicePixelRatio||1,1792/max(bounds.width,1));
 const w=round(bounds.width*dpr),h=round(bounds.height*dpr);
 if(w&&h&&(canvas.width!==w||canvas.height!==h)){canvas.width=w;canvas.height=h}
}
return {draw,resize};
})();

