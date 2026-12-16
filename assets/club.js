// A revolving mirror ball. The dial, chrome palette and five stripes come from the opening.
const danceInk=['#ff7359','#ffb564','#fff09e','#7df3db','#8cafff'];
const clubColors=['#84e9ff','#a8a0ff','#ffe4a3','#fe7fab'];
function ballRoom(){
 const ground=document.createElement('canvas'),floor=ground.getContext('2d',{alpha:false});
 const rand=scatter(1626);
 const stars=Array.from({length:265},()=>[rand(),rand(),rand(),rand()]);
 const fragments=Array.from({length:68},(_,i)=>[rand(),rand(),rand(),rand(),i%4]);
 const rows=18,cols=38,tiles=Array.from({length:rows*cols},()=>rand());
 const lines=Array.from({length:rows+1},(_,j)=>{
  const a=Math.PI*(j/rows-.5);
  return [Math.sin(a),Math.cos(a)]
 });
 let center,cy,R,darkMode,tall,lastWidth=0,lastHeight=0;
 function resize(w,h){
  if(w===lastWidth&&h===lastHeight)return;
  lastWidth=w;lastHeight=h;
  center=w*.5;tall=w<=h;
  R=Math.min(h*.122,w*.156);cy=h*(tall?.213:.186);darkMode=null;
  const scale=Math.min(1.34,devicePixelRatio||1,1980/Math.max(w,h));
  ground.width=Math.round(w*scale);ground.height=Math.round(h*scale);
  floor.setTransform(ground.width/w,0,0,ground.height/h,0,0)
 }
 function room(w,h,dark){
  const g=floor;g.save();
  g.fillStyle=gradient(g,0,0,0,h,[[0,dark?'#090d2b':'#261949'],[.32,dark?'#202051':'#3e2f78'],[.59,'#171635'],[.728,'#492052'],[1,'#0a0c29']]);
  g.fillRect(0,0,w,h);
  haze(g,.035*w,.53*h,.48*w,.56*h,'#1878999c');
  haze(g,.95*w,.52*h,.49*w,.62*h,'#ce3d6c90');
  haze(g,center,cy,w*.36,h*.5,'#9565ecab');
  haze(g,center,cy,R*2.08,R*2.08,'#fdb26880');
  for(const [x,y,z,b] of stars){
   g.globalAlpha=.22+.6*z;circle(g,x*w,y*h*.745,(.36+1.12*b)*Math.min(h/760,1.56),'#ffedcd')
  }
  g.globalAlpha=1;
  // Continuous lines pass behind the mirror. No open ends on either side of the name.
  for(let i=0;i<17;i++){
   const k=i-8,mid=Math.abs(k)<3;
   const path=new Path2D();
   path.moveTo(-.12*w,h*(.42+.015*k));
   path.bezierCurveTo(.12*w,h*(.53+.019*k),.21*w,h*(.105+.006*k),center,cy+R*(.03*k+.015));
   path.bezierCurveTo(.79*w,h*(.267+.006*k),.88*w,h*(.55+.016*k),1.12*w,h*(.357+.017*k));
   g.strokeStyle=danceInk[(i+4)%5];g.lineWidth=h*(mid?.0046:.0013);
   g.globalAlpha=mid?.74:.22;g.stroke(path)
  }
  g.globalAlpha=1;
  for(let ring=0;ring<7;ring++){
   const a=R*(1.12+ring*.086);
   g.strokeStyle=ring%2?'#ffcd8563':'#ecebff45';g.lineWidth=ring===3?1.45:.8;
   if(ring===1||ring===5)g.setLineDash([2,4]);
   g.beginPath();g.arc(center,cy,a,0,TAU);g.stroke();g.setLineDash([])
  }
  // Light boxes laid on a vanishing-point grid, deliberately dim below the type.
  const rail=h*.726,vanish=h*.641;
  const rays=13,levels=[.726,.733,.745,.762,.791,.838,.915,1.05];
  g.fillStyle=gradient(g,0,rail,0,h,[[0,'#1f163a'],[.41,'#201638'],[1,'#090d24']]);
  g.fillRect(0,rail,w,h-rail);
  function cell(i,y){return [center+w*.123*i*(y-vanish)/(h-vanish),y]}
  const seed=scatter(1984);
  for(let j=0;j<levels.length-1;j++){
   const y=levels[j]*h,below=levels[j+1]*h;
   for(let i=-rays*2;i<rays*2;i++){
    const [x]=cell(i+.5,y);
    if(x<-.07*w||x>w*1.07)continue;
    g.beginPath();
    g.moveTo(...cell(i+.03,y));g.lineTo(...cell(i+.97,y));
    g.lineTo(...cell(i+.97,below-1));g.lineTo(...cell(i+.03,below-1));g.closePath();
    const shade=seed(),bright=shade>.79;
    const c=clubColors[shade>.93?2:x<center?i%2?0:1:i%2?3:1];
    g.globalAlpha=(bright?.52:.16)*(.37+.63*seed());g.fillStyle=c;g.fill();
    g.globalAlpha=.34;g.strokeStyle=c;g.lineWidth=1;g.stroke()
   }
  }
  g.globalAlpha=1;
  haze(g,.12*w,rail,w*.46,h*.095,'#81f1ff8a');
  haze(g,.905*w,rail,w*.46,h*.098,'#ffb762a8');
  haze(g,center,h*.63,w*(tall?.72:.386),h*.52,'#0a1031');
  haze(g,center,h*.71,w*.32,h*.27,'#131030e8');
  g.fillStyle=gradient(g,0,h*.799,0,h,[[0,'#080d2800'],[1,'#080d28ea']]);g.fillRect(0,h*.799,w,h*.201);
  g.restore()
 }
 // Sample the environment with the reflected viewing vector of each mirrored tile.
 // The tile's hue stays in world space while the seams travel around the sphere.
 function silver(x,y,z,grain,t){
  const X=2*x*z,Y=2*y*z,Z=2*z*z-1;
  const top=Math.max(0,-Y),rim=1-z;
  const level=grain*.33+.67;
  const cool=Math.max(0,-.8*X-.34*Y+.48*Z)**7;
  const ice=Math.max(0,.35*X-.82*Y+.45*Z)**9;
  const hot=Math.max(0,.84*X+.04*Y+.54*Z)**8;
  const rose=Math.max(0,.27*X+.9*Y+.35*Z)**9;
  const strip=Math.max(0,1-Math.abs(Y+.09-.21*X)*6)**2;
  const back=Math.max(0,-Z);
  const flare=Math.max(0,Math.sin(4*X-3*Y+2*Z+t*.72+grain*.35))**12;
  const l=(18+top*106+rim*98+strip*177+flare*148+grain**8*152)*level;
  const red=l+cool*32+hot*281+ice*206+rose*270+back*61;
  const green=l+14+cool*215+hot*139+ice*224+rose*61+back*50;
  const blue=l+62+cool*253+ice*230+hot*66+rose*118+back*110;
  return 'rgb('+Math.min(255,red|0)+','+Math.min(255,green|0)+','+Math.min(255,blue|0)+')'
 }
 function mirror(g,r,t){
  g.save();g.translate(center,cy);g.rotate(-.166);
  const shine=.8+.2*Math.cos(t*1.44);
  circle(g,0,0,r+1.6,'#ffe9b7');circle(g,0,0,r,'#221940');
  g.lineJoin='round';g.lineWidth=Math.max(.56,r*.0082);g.strokeStyle='#1b1545ca';
  const arc=TAU/cols,turn=t*.24;
  for(let i=0;i<cols;i++){
   const a=i*arc+turn,b=a+arc,c=(a+b)*.5;
   if(Math.cos(c)<-.09)continue;
   const left=Math.cos(a)<0?Math.sign(Math.sin(a)):Math.sin(a);
   const right=Math.cos(b)<0?Math.sign(Math.sin(b)):Math.sin(b);
   if(right-left<.00001)continue;
   const sx=Math.sin(c),sz=Math.max(0,Math.cos(c));
   for(let j=0;j<rows;j++){
    const [s0,r0]=lines[j],[s1,r1]=lines[j+1];
    const rad=(r0+r1)*.5;
    const ia=j*cols+i,d=tiles[ia];
    g.fillStyle=silver(sx*rad,(s0+s1)*.5,sz*rad,d,t);
    g.beginPath();
    g.moveTo(r*left*r0,r*s0);g.lineTo(r*right*r0,r*s0);
    g.lineTo(r*right*r1,r*s1);g.lineTo(r*left*r1,r*s1);g.closePath();g.fill();g.stroke();
    if(d>.63){
     g.beginPath();g.moveTo(r*left*r0,r*s0+1);g.lineTo(r*right*r0,r*s0+1);
     g.strokeStyle='#fffdedbb';g.stroke();g.strokeStyle='#1b1545ca'
    }
   }
  }
  g.globalCompositeOperation='lighter';
  for(const [x,y,a,phase,col] of [[-.58,-.34,.19,0,'#8bdfff'],[.39,-.56,.075,1,'#ffcbb2'],[.81,.21,.164,2,'#ffd64b'],[-.13,.77,.1,3,'#ec82f4']]){
   const k=.48+.51*Math.sin(t*1.74+phase)**4,px=(x+.044*Math.sin(t+phase))*r,py=y*r;
   g.globalAlpha=shine*k;
   haze(g,px,py,a*r*2.2,a*r*2.2,col);
   glimmer(g,px,py,a*r*(.6+k),'#fff9ec')
  }
  g.restore()
 }
 function draw(g,w,h,ms){
  const dark=stage.hasAttribute('data-dark');
  if(darkMode!==dark){room(w,h,dark);darkMode=dark}
  g.drawImage(ground,0,0,w,h);
  const t=reduce.matches?6.6:ms*.001,lit=smooth(t/1.26),scale=.87+.13*smooth(t/1.2);
  g.save();g.globalCompositeOperation='lighter';
  for(const side of [-1,1]){
   const left=side<0;
   const c=left?'#53ecff':'#ff9193',b=left?'#a399ff':'#ffcb78';
   const pan=.3+.104*Math.cos(t*.43+side);
   lightCone(g,center,cy,center+side*w*(.41+.098*Math.sin(t*.68)),h*.83,R*1.48,c,lit*.45);
   lightCone(g,center,cy,center+side*w*pan,h*.807,R*.64,b,lit*.33);
   lightCone(g,center+side*w*.405,h*.731,center+side*w*(.26+.087*Math.sin(t*.68)),-h*.069,R*1.18,b,lit*.55);
   lightCone(g,center+side*w*.405,h*.731,center+side*w*(.52+.095*Math.sin(t*.63)),-h*.03,R*1.1,c,lit*.52);
   haze(g,center+side*w*.405,h*.731,R*1.13,R*.187,b);
   // A dim moving reflection travels across the floor directly beneath each lamp.
   g.globalAlpha=.18*lit;
   lightCone(g,center+side*w*.405,h*.72,center+side*w*(.40+.04*Math.cos(t*.56)),h*1.02,R*.69,c,1);
   g.globalAlpha=1;
   glimmer(g,center+side*w*.405,h*.731,R*.072*(1+.48*Math.cos(t*1.78)),'#fff2c6')
  }
  const beat=beatMs?ms/beatMs:t*1.47;
  haze(g,center,cy,R*1.66,R*1.66,'#ffce99bd');
  for(let i=0;i<48;i++){
   const a=TAU*i/48+t*.068,s=((i%2?.74:1.55)+.23*Math.cos(beat*1.5+i*4))*(1-.82*smooth((Math.sin(a)-.5)*2));
   g.beginPath();g.moveTo(center+R*Math.cos(a),cy+R*Math.sin(a));
   g.lineTo(center+R*(1+s)*Math.cos(a),cy+R*(1+s)*Math.sin(a));
   g.strokeStyle=i%2?'#ffe9b783':'#ffffe531';g.lineWidth=i%5?1:2.4;g.stroke()
  }
  for(const [u,v,z,p,k] of fragments){
   const side=u<.5?-1:1,dist=Math.abs(u-.5)*.51+.234;
   g.globalAlpha=lit*(.24+.61*Math.cos(t*1.36+p*7)**2);
   const x=(.5+side*dist)*w+R*.3*Math.sin(p*8+t*.59),y=((v+t*.023*(1+z))%1)*h*.9;
   if(y<h*.096)continue;
   if(z>.71)glimmer(g,x,y,(.014+z**4*.081)*R,clubColors[k]);
   else{
    g.save();g.translate(x,y);g.rotate(p*7+t*.74);
    g.fillStyle=clubColors[k];g.fillRect(-2,-3,Math.max(.7,R*.055*Math.abs(Math.sin(t+u*19))),R*.087);g.restore()
   }
  }
  g.restore();
  g.fillStyle=gradient(g,center-2,0,center+2,0,[[0,'#615681'],[.5,'#fff3ce'],[1,'#7f83ca']]);
  g.fillRect(center-1.6,0,3.2,cy);
  g.fillRect(center-R*.081,cy-R*scale-R*.05,R*.162,R*.1);
  mirror(g,R*scale,t);
  for(const [x,y,size,phase,tone] of [[-.837,-.58,.22,0,'#a9fdff'],[.93,.36,.19,2,'#ffd3b6'],[-1.28,-.38,.074,1,'#fffae5'],[1.19,.67,.081,.6,'#ffe5ee']]){
   const k=.48+.51*Math.cos(t*1.08+phase)**4;
   const xx=center+x*R*scale,yy=cy+y*R*scale;
   g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.78*k;
   haze(g,xx,yy,R*size*2,R*size*2,tone);g.globalAlpha=1;
   glimmer(g,xx,yy,R*size*k,'#fffcef');g.restore()
  }
 }
 return {resize,draw}
}
