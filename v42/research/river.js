// An illustrative, procedural panorama. No geographic coordinates are encoded.
function riverScene(canvas){
 const g=canvas.getContext('2d'),still=document.createElement('canvas'),c=still.getContext('2d');
 let seed,region,raf=0,traffic=[],sun,bird,phase=0;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),sin=Math.sin;
 const color=(color)=>c.fillStyle=color;
 function box(x,y,w,h,t){color(t);c.fillRect(x,y,w,h)}
 function line(x,y,a,b,t,w=1){c.strokeStyle=t;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
 function path(ps,t){c.beginPath();ps.forEach(([a,b])=>c.lineTo(a,b));c.closePath();color(t);c.fill()}
 function oval(x,y,a,b,t){c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);color(t);c.fill()}
 function shade(y1,y2,...list){let v=c.createLinearGradient(0,y1,0,y2);list.forEach((a,i)=>v.addColorStop(i/(list.length-1),a));return v}
 function glow(x,y,r,t){let v=c.createRadialGradient(x,y,0,x,y,r);v.addColorStop(0,t);v.addColorStop(1,'transparent');oval(x,y,r,r,v)}
 function tower(x,y,w,h,near){
   let top=y-h,side=w*(.23+random()*.25),dir=x>sun?1:0;
   let front=near?'#123646':'#345765',edge=near?'#285769':'#61777a',gold=near?'#d59959':'#ffc57d';
   box(x,top,w,h,shade(top,y,front,near?'#0c2937':'#264b56'));
   box(x+dir*(w-side),top,side,h,shade(top,y,edge,front));
   path([[x,top],[x+side,top-3],[x+w+3,top-3],[x+w,top]],'#d9aa6d');
   line(x+w*(1-dir),top,x+w*(1-dir),y,gold,.8);
   let typ=random(),step=near?4:3;
   if(h>68){box(x+w*.18,top-5,w*.55,5,front);if(typ>.65){line(x+w*.31,top-4,x+w*.31,top-21,front,1);box(x+w*.31,top-21,1.2,1.8,'#ffeca5')}}
   for(let t=top+3;t<y;t+=step){
      if(typ<.32)line(x,t,x+w,t,'#76b4bb65',.7);
      for(let j=x+1;j<x+w-2;j+=step){let v=random();if(v>.78)box(j,t,step*.52,1.25,v>.916?'#ffe599':'#edaf67');else if(typ>=.32&&v>.3)box(j,t,step*.55,1.3,'#79bac061')}
   }
   if(typ>.62){for(let j=3;j<w-1;j+=4)line(x+j,top,x+j,y,'#95cace50',.8);line(x,top,x+w,top,'#ffdd92',1.45)}
 }
 function bridge(x,y,z,v,scale){
   const q=a=>[x+(z-x)*a,y+(v-y)*a],slope=(v-y)/(z-x);
   for(let j=1;j<15;j++){let [a,b]=q(j/15);box(a-2,b,4,14*scale,'#173643');line(a+2,b,a+2,b+16*scale,'#cf935c',1)}
   for(let j of [.32,.68]){
      let [a,b]=q(j),h=80*scale;
      for(let k=-11;k<=11;k++){let [u,t]=q(j+k*.015);line(a,b-h+Math.abs(k)*1.15,u,t,'#ffe1a0ad',.82*scale)}
      path([[a-7*scale,b],[a-1,b-h-7],[a+1,b-h-7],[a+7*scale,b],[a+4*scale,b],[a,b-h*.55],[a-4*scale,b]],'#173748');
      line(a,b-h-7,a+6*scale,b,'#ffda8f',1.45*scale);glow(a,b-h-6,6,'#ffb14c');box(a,b-h-6,1.6,1.6,'#fff6ce')
   }
   line(x,y,z,v,'#102a38',7*scale);line(x,y-2*scale,z,v-2*scale,'#fba658',1.8*scale);line(x,y+1,z,v+1,'#ffd78e',.7*scale);
   for(let k=0;k<1;k+=.035){let [a,b]=q(k);line(a,b-2,a,b-8*scale,'#1d434c',.8);glow(a,b-8*scale,4,'#ffbd5f');box(a,b-8*scale,1.6,1.4,'#fff6cb')}
   traffic.push([x,y,z,v,scale])
 }
 function draw(k){
   if(k===region)return;region=k;let hc=k==='hc',bl=k==='bl';seed=hc?8855:bl?1600:402;traffic=[];
   sun=hc?858:bl?765:948;bird=hc?705:bl?878:685;
   still.width=canvas.width=2040;still.height=canvas.height=850;c.scale(1.7,1.7);g.scale(1.7,1.7);
   box(0,0,1200,500,shade(0,232,hc?'#173d50':bl?'#174447':'#243452',hc?'#6f9b9d':bl?'#76a99a':'#918b9d','#ffbd7c','#ffe1a4'));
   for(let i=0;i<65;i++){let x=random()*1200,y=26+random()*127;oval(x,y,random()*120,random()*1.25,'#ffeece1a')}
   glow(sun,114,218,'#ffbd6fcc');glow(sun,114,84,'#ffdc99b8');oval(sun,114,34,34,'#fff2bd');
   for(let j=0;j<6;j++){
     let points=[[0,251]],base=98+j*23;
     for(let x=0;x<=1200;x+=2){
       let t=x+j*34,peak=(bl?43:31)*sin(t*.012+j)+14*sin(t*.029+j)+9*sin(t*.061+j)+4*sin(t*.175)+random()*3;
       points.push([x,Math.min(244,base+peak+49*Math.exp(-(((x-sun)/125)**2)))])
     }
     path([...points,[1200,251]],shade(base-39,base+50,['#c98f65','#987a65','#6d7470','#50696c','#355963','#254854'][j],j<4?'#ffd294':'#9cac93'))
   }
   for(let x=0;x<1200;x+=6+random()*7){let h=4+random()*27;box(x,250-h,6+random()*9,h,'#476469');box(x,250-h,1.4,h,'#ffc980')}
   box(0,246,1200,254,shade(246,500,'#dbb27b','#357485','#144458','#0a2634'));
   for(let i=0;i<3500;i++){let y=random()*242+246,x=random()*1200,w=random()*30;box(x,y,w,.3+random(),Math.abs(x-sun)<random()*160?'#ffd1806b':'#a7dbd836')}
   // Distant shore, industrial parks and clusters of high rises.
   for(let row=0;row<3;row++){
    for(let x=0;x<1200;){
      let focus=hc?[[660,130],[993,192],[1134,102]]:bl?[[572,51],[1030,87]]:[[634,98],[827,132],[1171,105]];
      let amp=focus.reduce((a,[cx,h])=>a+h*Math.exp(-(((x-cx)/68)**2)),0);
      let w=(8+random()*18)*(1+row*.25),y=257+row*12+10*sin(x/90);
      let h=(14+amp*(.28+random()*.85)+random()*24)*[.78,1,.57][row];
      if(bl&&x>684&&x<881){h*=.33;w*=.74}
      if(!hc&&!bl&&row===2){w=40+48*random();h=18+random()*22}
      tower(x,y,w,h,row>0);x+=w+random()*7;
    }
   }
   for(let x=0;x<1200;x+=1.8){let y=280+10*sin(x/90);let r=random()*8;oval(x,y-1,r,r,'#133f42');box(x,y,3,5,'#173b43');box(x,y+3,4,1.3,'#eaa355');if(random()>.8){glow(x,y+3,8,'#ffb43ec0');for(let j=1;j<22;j++)box(x+random()*6,y+6+j*1.6,random()*5,1,'#fbc27265')}}
   if(bl){for(let j=0;j<5;j++){let x=1053-j*3,y=185-j*13;box(x,y,19+j*3,14,'#673f31');path([[x-6,y],[x+10,y-10],[x+29+j*3,y]],'#1e4142')}}
   bridge(467,316,1135,369,hc?1.16:.87);
   if(!bl)bridge(888,296,1260,320,.56);
   for(let i=0;i<2;i++){let x=775+i*195,y=385+19*i;line(x-12,y,x+60,y,'#abdbc372');path([[x,y-6],[x+37,y-6],[x+31,y],[x+3,y]],'#102b39');box(x+9,y-12,18,6,'#c49768');box(x+11,y-11,14,2,'#fff0b6')}
   for(let x=0;x<1200;x+=3){let y=369+78*sin((x-620)/164)+18*sin(x*.02);box(x,y,4,520-y,'#09232d');for(let j=0;j<4;j++){let r=random()*16,yy=y+random()*31;oval(x,yy,r,r*.84,j<2?'#265248':'#123840');oval(x-2,yy+6,r,r,'#102d34')}}
   for(let x=380;x<1200;){let w=22+random()*42,h=(bl?23:40)+random()*(bl?46:109),y=495+34*sin(x*.01);if(x<685||x>1040)tower(x,y,w,h,true);x+=w+2}
   for(let j=0;j<11000;j++)box(random()*1200,random()*500,1,1,random()>.5?'#ffffff0e':'#00343c14');
   play()
 }
 function frame(time){
   g.drawImage(still,0,0,1200,500);g.save();g.globalCompositeOperation='lighter';
   for(let [x,y,u,v,s] of traffic)for(let i=0;i<25;i++){
     let dir=i%2?1:-1,t=(time*(.000033+i*.0000014)+i*.271)%1;if(dir<0)t=1-t;
     let a=x+t*(u-x),b=y+t*(v-y)+dir*1.2;
     let f=g.createLinearGradient(a,b,a-dir*19,b);f.addColorStop(0,dir>0?'#fff0b8':'#ff6623');f.addColorStop(1,'transparent');g.strokeStyle=f;g.lineWidth=1.7*s;g.beginPath();g.moveTo(a,b);g.lineTo(a-dir*19,b-dir*19*(v-y)/(u-x));g.stroke()
   }
   for(let i=0;i<68;i++){let x=sun+sin(i*7)*87,y=307+i%19*4.5;g.fillStyle='rgba(255,201,108,'+(.2+.2*sin(time*.002+i))+')';g.fillRect(x+6*sin(i+time*.0007),y,11,1.2)}
   g.restore();g.strokeStyle='#1e4046';g.lineWidth=1.5;
   for(let i=0;i<6;i++){let x=bird+((time*.009+30)%460)-170+i*17,y=72+sin(i*4)*8+i*3,d=sin(time*.004+i)*2;g.beginPath();g.moveTo(x-5,y-d);g.quadraticCurveTo(x-3,y-1,x,y+2);g.quadraticCurveTo(x+3,y-1,x+5,y-d);g.stroke()}
 }
 function play(){cancelAnimationFrame(raf);frame(phase);if(!motion.matches&&!document.hidden&&canvas.offsetWidth){let last=0;function tick(t){if(t-last>=48){last=t;frame(phase=t)}raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick)}}
 new IntersectionObserver(entries=>{if(entries[0].isIntersecting&&region)play();else cancelAnimationFrame(raf)}).observe(canvas);
 motion.addEventListener('change',play);document.addEventListener('visibilitychange',play);
 return draw
}
