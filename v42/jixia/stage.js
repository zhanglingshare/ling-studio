/* 城市长卷。演员沿路网行走，船、火、旗、光点用各自的程序绘制。
   底图只承担布景，不平移、不变形。 */
function CityStage(canvas){
 const c=canvas.getContext('2d',{alpha:false});
 const bg=new Image(); bg.src="linzi.webp";
 const pins=[...document.querySelectorAll('#pins button')],W=1817,H=866;
 let w,h,x,y,k,pixel,cur,ref,burst=-100,artTime=0;
 const TAU=Math.PI*2,cl=(x,l,h)=>Math.max(l,Math.min(h,x));
 function fit(){
   const r=canvas.getBoundingClientRect();if(!r.width)return;
   w=r.width;h=r.height;pixel=Math.min(1.85,devicePixelRatio||1);
   if(canvas.width!==Math.round(w*pixel)||canvas.height!==Math.round(h*pixel)){canvas.width=Math.round(w*pixel);canvas.height=Math.round(h*pixel)}
   k=Math.max(w/W,h/H);x=(w-W*k)/2;y=(h-H*k)*.39;
   [[322,460],[875,311],[1500,453]].forEach(([a,b],i)=>{
    pins[i].style.left=cl(a*k+x,i===1?65:51,w-51)+'px';
    const v=cl(b*k+y,i===1?(w<706?69:98):87,h-24);
    pins[i].style.top=v+'px'
   });
   draw(artTime);
 }
 const dot=(a,b,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(a,b,r,0,TAU);c.fill()};
 function line(a,b,x,y,color,l=1){c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.lineWidth=l;c.strokeStyle=color;c.stroke()}
 function glow(a,b,r,hex,alpha){
  const g=c.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,hex);g.addColorStop(1,hex.slice(0,7)+'00');c.fillStyle=g;c.globalAlpha=cl(alpha,0,1);c.fillRect(a-r,b-r,r*2,r*2);c.globalAlpha=1;
 }
 function hull(a,b,s,t,dir){
   c.save();c.translate(a,b+Math.sin(t*2+a*.01)*.9);c.scale(s*dir,s);
   for(let j=0;j<8;j++){let z=(j*.127+t*.25)%1;line(-19-64*z,4+z*5,-38-63*z,5+z*5,'rgba(255,233,182,'+(1-z)*.58+')',1.45)}
   c.fillStyle='#242022';c.beginPath();c.moveTo(-44,-7);c.quadraticCurveTo(0,0,47,-11);c.lineTo(36,1);c.lineTo(-32,4);c.fill();
   line(-41,-6,42,-9,'#ffc978',1.6);line(0,-6,0,-49,'#3f291b',2);
   const drift=3*Math.sin(t*1.9);
   c.fillStyle='#dfb578';c.beginPath();c.moveTo(-13,-42);c.lineTo(8,-45);c.quadraticCurveTo(19+drift,-30,11,-14);c.lineTo(-12,-12);c.quadraticCurveTo(-6+drift,-25,-13,-42);c.fill();
   for(let j=0;j<5;j++)line(-11,-41+7*j,10,-44+7*j,'#885234',.9);
   c.fillStyle='#542d1e';c.fillRect(-29,-15,16,9);line(-33,-14,-13,-17,'#dfaa73',3);
   dot(25,-19,2,'#44251b');line(25,-16,26,-7,'#352824',4);line(17,-17,36,-3,'#553420',1);
   for(let j=0;j<7;j++)line(-10+Math.sin(t*3+j)*6,8+j*3,12,7+j*3,'#ffcd832e',2);
   c.restore()
 }
 function person(x,y,s,phase,i,dir){
  c.save();c.translate(x,y);c.scale(s*dir,s);
  const step=Math.sin(phase),lift=Math.abs(step);
  c.fillStyle='#251b1990';c.beginPath();c.ellipse(-2,0,4,1.15,-.13,0,TAU);c.fill();
  for(let d of [-1,1])line(0,-5,d*2.5*step,-Math.max(0,d*Math.cos(phase)*1.35),'#251c16',1.42);
  c.translate(0,-lift*.56);
  c.fillStyle=['#273638','#843b29','#d0ac77','#314452','#81492c','#392e2b'][i%6];
  c.beginPath();c.moveTo(-1.6,-11);c.lineTo(1.7,-11);c.lineTo(2.9+step,-3.5);c.lineTo(-2.9,-3.2);c.fill();
  line(1,-10,-3*step,-6,'#744837',1.7);line(1.5,-10,2,-6,'#ffdf9d87',1.5);
  dot(0,-12.7,1.9,'#261d1b');dot(-.6,-14.6,.88,'#1b201f');
  if(i%4===2)line(-3,-13,2.7,-14,'#ac7d4b',2.3);c.restore()
 }
 function flow(a,b,x,y,curve,n,col,t){
  if(n<1)return;
  c.save();c.beginPath();c.moveTo(a,b);c.quadraticCurveTo((a+x)/2,(b+y)/2+curve,x,y);
  c.lineWidth=2.6;c.strokeStyle=col+'9a';c.setLineDash([5,8]);c.lineDashOffset=-t*29;c.stroke();c.restore();
  for(let i=0;i<n;i++){
    let p=(t*.23+i/n)%1,u=a+(x-a)*p,v=b+(y-b)*p+2*p*(1-p)*curve;
    glow(u,v,15,col+'fc',.85);dot(u,v,3.7,'#fff5c9');
  }
 }
 function draw(t) {
  artTime=t;if(!w||!cur)return;
  c.setTransform(pixel*k,0,0,pixel*k,pixel*x,pixel*y);
  if(bg.naturalWidth)c.drawImage(bg,0,0,W,H);else{c.fillStyle='#344644';c.fillRect(0,0,W,H)}
  // 暖光和暗部面积依开工、缺单改变
  const idle=1-cur.hired/32,loss=Math.max(0,ref.delivered-cur.delivered)/90;
  c.fillStyle='rgba(5,22,29,'+cl(.025+.16*idle+.23*loss,0,.4)+')';c.fillRect(0,0,W,H);
  const kilns=[[126,424,106,329],[284,430,283,368],[346,446,340,392],[432,446,437,392],[187,416,193,339],[311,377,310,291]];
  kilns.forEach(([a,b,u,v],j)=>{
    let on=(5-j)<Math.ceil(cur.working/2);
    if(!on){glow(a,b,145,'#071922ed',.68);return}
    glow(a,b,42+Math.sin(t*8+j)*4,'#ff6c1ae0',.4+.33*cur.hired/32+.16*Math.sin(t*12+j));
    for(let z=0;z<6;z++){
      let m=(z*.163+t*.27+j*.41)%1;
      glow(u-81*m+8*Math.sin(m*5+j+t),v-108*m,14+31*m,'#fff2d9d0',.52*(1-m));
    }
  });
  // 闪光分河段，桥下留空。
  for(let i=0;i<340;i++){
    const a=326+(i*3947%1433),b=636+(i*83%125)-.045*(a-326);
    if((a>989&&a<1571&&b<590+(a-980)*.31)||b>798-(a-350)*.01)continue;
    let mag=Math.pow(.5+.5*Math.sin(i*1.5+t*3.4),4);
    line(a+2*Math.sin(t+i),b,a+18*mag,b-.8,'rgba(255,225,168,'+mag*.77+')',1.35);
  }
  const barges=Math.min(6,Math.round(cur.delivered/23));
  for(let i=0;i<barges;i++){
    const f=(t*(.032+.002*(i%3))+.314*i)%1,dir=i%2?-1:1;
    let a=dir>0?300+f*830:1100-f*830,b=765-.048*(a-300)-(i%3)*33;
    c.globalAlpha=Math.min(1,f*10,10*(1-f));hull(a,b,.76+.08*(i%3),t+i,dir);c.globalAlpha=1;
  }
  // 工匠去工坊、失工者往桥外走，学徒青衣。每回合一人只在一条道路上。
  cur.workers.forEach((v,i)=>{
    const back=v.job<0, f=(t*.034+(i*127%43)/43)%1;
    const q=back?f:1-f;
    if(i%3===0&&!back){
      person(368+583*q,607-66*q+(i%7),.9,t*6+i,i,-1)
    }else{
      person(1041+448*q,516+q*209-29*Math.sin(Math.PI*q)+(i%4)*4,1.15+q*.52,t*6.1+i,i>=20?3:i,back?1:-1)
    }
  });
  for(let i=0;i<5;i++){
   const x=106+(i*13+t*21)%1800,y=75+i*12+13*Math.sin(t*.8+i);
   const h=6*Math.sin(t*5.8+2*i);
   line(x-8,y+h,x,y,'#202a29ce',2.1);line(x,y,x+7,y+h-.8,'#202a29ce',1.9)
  }
  // 商路流量和求学线随本局变动。
  const west=cl((51-x)/k,322,716),east=cl((w-51-x)/k,1110,1500);
  flow(west,460,east,453,204,Math.round(cur.delivered/15),'#ffcf73',t);
  flow(east,453,875,311,98,Math.ceil((cur.gap+cur.lost)/7),'#ff936d',t);
  flow(875,311,west,460,44,Math.ceil(cur.junior/3),'#99efd4',t);
  if(cur.p>=0)glow(875,311,84,'#efffaa9e',.8+.16*Math.sin(t*2));
  let age=t-burst;
  if(age<2.1&&age>=0){
    c.save();c.lineWidth=4;
    for(let i=0;i<3;i++){let r=(age-i*.29)*590;if(r<=0)continue;
     c.strokeStyle='rgba(255,213,144,'+cl(.9-r/930,0,1)+')';
     c.beginPath();c.ellipse(875,340,r,r*.45,0,0,TAU);c.stroke()}
    c.restore();
  }
 }
 bg.onload=()=>draw(artTime);
 return {fit,draw,update(a,b,pulse){cur=a;ref=b;if(pulse)burst=artTime;draw(artTime)}};
}
