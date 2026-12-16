// Token tide. The ship and every buoy use the same interpolant as the axis.
// Each scene owns its two cached plates, so leaving the chapter releases them.
function makeVoyage(){
 const sky=document.createElement('canvas');
 let sea=document.createElement('canvas'),prior=null;
 const random=scatter(92026),pi=Math.PI;
 const noise=Array.from({length:260},()=>[random(),random(),random(),random()]);
 const tones=[
  ['#e3fffb','#77e7e5','#238fae','#264d88','#26386d','#222650','#10142e'],
  ['#efffcf','#92f6fc','#51bbfa','#267bce','#354bab','#302c76','#181534'],
  ['#fff89c','#ffcb67','#ff7844','#d74756','#982b62','#541f5a','#221637'],
  ['#fff0cd','#ffb1e7','#d772eb','#865ddb','#5943a7','#303173','#151834']
 ];
 const ink='#151632',gold='#ffce7b',cream='#fff4c8';
 const line=(g,path,color,weight=1)=>{
  g.strokeStyle=color;g.lineWidth=weight;
  if(path)g.stroke(path);else g.stroke()
 };
 const fill=(g,path,color)=>{
  g.fillStyle=color;
  if(path)g.fill(path);else g.fill()
 };
 const stroke=(g,d,c,w)=>line(g,new Path2D(d),c,w);
 const shape=(g,d,c)=>fill(g,new Path2D(d),c);
 function ellipse(g,x,y,rx,ry,paint,weight=0,rot=0){
  g.beginPath();g.ellipse(x,y,rx,ry,rot,0,TAU);
  if(weight)line(g,null,paint,weight);else fill(g,null,paint)
 }
 function arc(g,x,y,rx,ry,from,to,c,s,angle=0){
  g.beginPath();g.ellipse(x,y,rx,ry,angle,from,to);line(g,null,c,s)
 }
 function strip(g,x1,y1,x2,y2,c,s){
  g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);line(g,null,c,s)
 }
 function curve(g,w,fn,n=196){
  const p=new Path2D();
  for(let i=0;i<=n;i++){
   const u=i/n,y=fn(u,i);
   if(i)p.lineTo(u*w,y);else p.moveTo(0,y)
  }
  return p
 }
 function depth(p,w,h){
  const a=new Path2D(p);a.lineTo(w,h+1);a.lineTo(0,h+1);a.closePath();return a
 }
 function ready(c,w,h,d){
  const W=Math.round(w*d),H=Math.round(h*d);
  if(c.width!==W||c.height!==H){c.width=W;c.height=H}
  const g=c.getContext('2d');
  g.setTransform(W/w,0,0,H/h,0,0);g.clearRect(0,0,w,h);
  g.lineJoin='round';g.lineCap='round';return g
 }
 function planet(g,x,y,r){
  g.save();g.translate(x,y);g.scale(r/100,r/100);
  g.restore();mirror(g,x,y,r*.92)
 }
 const spectrum=['#ff624b','#ffa743','#fff3ab','#60fce0','#758aff'];
 const chrome=['#fffde8','#a3b6ec','#efffff','#828dcf','#202050','#584272','#ff9577','#fff4ce'];
 function ramp(g,y,end,colors){
  const grad=g.createLinearGradient(0,y,0,end);
  colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));return grad
 }
 function star(g,x,y,k){
  g.save();g.translate(x,y);g.scale(k,k);g.rotate(.19);
  const d='M0 -42 Q3 -3 31 0 Q3 3 0 42 Q-3 3 -31 0 Q-3 -3 0 -42';
  shape(g,d,ramp(g,-39,39,chrome));stroke(g,d,'#fffce5',1.5);
  shape(g,'M0 -31L3 -2L23 0L2 2L0 31L-3 2L-23 0L-2 -2Z','#fffdfa');g.restore()
 }
 function mirror(g,x,y,r){
  // Mirrored planet with a split orbit in front of and behind its surface.
  haze(g,x,y,r*2.5,r*1.85,'#9bdcff66');
  g.save();g.translate(x,y);g.rotate(-.27);g.scale(r/100,r/100);
  const ring=front=>{
   spectrum.forEach((c,i)=>arc(g,0,0,161+i*10,33+i*2.6,front?0:pi,front?pi:TAU,c,3.3));
   for(const a of [142,225,233])arc(g,0,0,a,a*.217,front?0:pi,front?pi:TAU,'#fff2d8b0',1.35)
  };
  ring(false);
  g.save();g.beginPath();g.arc(0,0,100,0,TAU);g.clip();
  g.fillStyle=ramp(g,-100,100,['#fffde9','#91ade4','#ccdffa','#faffff','#8f9ce2','#30317b','#151237','#583056','#ee7b67','#ffda9d','#fffcef']);g.fillRect(-101,-101,202,202);
  for(let i=-8;i<=8;i++)arc(g,0,i*12,104,15,0,pi,'#fffdea45',.8);
  const rim=g.createRadialGradient(-12,-19,50,0,0,100);
  ['#fff0','#19275b55','#fcfaffcf'].forEach((c,i)=>rim.addColorStop(i*.5,c));
  circle(g,0,0,100,rim);g.restore();
  ellipse(g,0,0,100,100,cream,1.8);ring(true);star(g,-65,-74,.74);star(g,173,21,.52);g.restore();
 }
 function surfer(g,x,y,k,t,tilt,travel,dir){
  g.save();g.translate(x,y);g.scale(k*dir,k);
  const bank=tilt*dir*.51-.07;
  g.rotate(bank);g.lineCap='round';g.lineJoin='round';
  const suit='#fff8e0',shadow='#9cb6cb',orange='#ff5931';
  function part(d,c){shape(g,d,c);stroke(g,d,ink,2)}
  function limb(d,w,c=suit){
   stroke(g,d,ink,w+4);stroke(g,d,c,w)
  }
  for(let i=0;i<15;i++){
   const a=(i*.373+t*1.35)%1;
   circle(g,-30-a*(26+travel*28),-4-Math.sin(pi*a)*(5+i%5*4),2.6*(1-a),cream)
  }
  part('M-54 -9 Q-5 -3 60 -17 Q47 0 7 0 Q-44 1 -54 -9Z',orange);
  stroke(g,'M-49 -8Q-4 -4 55 -15',cream,3);
  stroke(g,'M-30 -4Q-4 0 33 -7','#ffcd46',2.4);
  // Bend at the waist to counterbalance the board on steep slopes.
  limb('M-6 -38L-22 -26L-25 -14',12,shadow);
  limb('M-4 -36L18 -33L23 -17',13);
  for(const [a,b] of [[-25,-13],[23,-16]]){
   strip(g,a-5,b-7,a+5,b-8,orange,4);
   limb('M'+a+' '+b+'l8 -1',8);
   strip(g,a-5,b+4,a+13,b+2,ink,3)
  }
  g.translate(-5,-38);g.rotate(-bank*.69+.08*Math.sin(3*t)+travel*.19);
  part('M-17 1Q-24 -9 -19 -29L-5 -32L-4 -3Z',orange);
  limb('M7 -19L24 -16L40 -23',10,shadow);
  limb('M40 -23L45 -26',9);
  strip(g,34,-25,37,-17,orange,4);
  part('M-11 4Q-15 -11 -9 -26L12 -28L16 -7L9 4Z',suit);
  stroke(g,'M-11 -3L11 -6',ink,5);
  shape(g,'M2 -20L12 -21L13 -12L3 -11Z','#365075');
  strip(g,5,-17,10,-18,'#70ffff',2);
  limb('M-6 -19L-22 -12L-36 -16',10);
  limb('M-36 -16L-41 -19',8);
  strip(g,-34,-10,-31,-20,orange,4);
  limb('M-5 -27L13 -29',6,orange);
  const shell=ramp(g,-70,-25,['#fffcdd','#fffdf1','#b9ceea','#6583a4']);
  ellipse(g,5,-48,23,22,shell);ellipse(g,5,-48,23,22,ink,2.4);
  ellipse(g,11,-48,17.4,15.7,gold);ellipse(g,11,-48,17.4,15.7,ink,2);
  ellipse(g,12,-48,15,13.3,ramp(g,-62,-34,['#29729b','#142343','#241539','#e37238']));
  stroke(g,'M2 -52Q6 -59 15 -58',suit,3.3);
  circle(g,21,-55,1.9,cream);
  circle(g,-13,-47,6.6,ink);circle(g,-13,-47,4.6,orange);
  g.restore()
 }
 // Small coastal beacon between month markers. Its beam moves independently.
 function beacon(g,x,y,k){
  g.save();g.translate(x,y);g.scale(k,k);
  const side='#282046';
  shape(g,'M-75 9 L-54 1 L-35 -3 L-22 -11 L-2 -8 L18 -12 L32 0 L58 4 L76 14 L-75 14 Z',side);
  shape(g,'M-13 1L-7 -76H7L15 1Z',cream);
  shape(g,'M0 -75H7L15 0H0Z','#f39a62');
  shape(g,'M-8 -67L8 -71L10 -55L-10 -49Z M-11 -35L11 -43L13 -26L-12 -18Z','#ec4932');
  shape(g,'M-12 -77H12L8 -72H-8Z M-12 -93L0 -103L12 -93Z',side);
  strip(g,0,-103,0,-112,side,1.65);
  circle(g,0,-112,2.3,gold);
  g.fillStyle='#ffb934';g.fillRect(-7,-93,14,14);
  for(const i of [-8,-4,5,8])strip(g,i,-93,i,-77,side,1.35);
  strip(g,-12,-81,12,-81,side,1.44);
  shape(g,'M-41 -1V-12L-30 -20L-17 -12V-1Z M16 -1V-9L25 -17L35 -11V-2Z',side);
  shape(g,'M-45 -10L-31 -21L-13 -11L-17 -11L-30 -18L-40 -10Z M15 -9L25 -18L38 -10Z','#ff9751');
  g.fillStyle=gold;for(const i of [-36,-27,22,29])g.fillRect(i,-9,3,4);
  g.fillStyle=side;g.fillRect(-3,-16,5,11);g.fillRect(-3,-55,4,7);g.fillRect(-3,-34,4,6);
  haze(g,0,-87,37,31,'#ffb536b0');circle(g,0,-87,5,'#fff7b5');
  g.restore()
 }
 function printSky(g,w,h,dark,x,y,r,site){
  const random=scatter(3165),unit=Math.min(h/900,w/1440);
  const dusk=ramp(g,0,h*.68,dark?
   ['#090d25','#111731','#171e43','#222859','#373064','#744067','#e77e64','#161831']:
   ['#101935','#122951','#223969','#465088','#804669','#c76567','#ffb76a','#241a39']);
  g.fillStyle=dusk;g.fillRect(0,0,w,h);
  haze(g,.17*w,.46*h,.43*w,.32*h,'#187ca83c');
  haze(g,x,y,r*3.5,r*3.5,'#7283f552');
  haze(g,w*.88,h*.47,w*.33,h*.29,'#9b48653d');
  for(let i=0;i<380;i++){
   const u=random(),v=random()*.57;
   if(u>.05&&u<.445&&v<.33||u>.7&&v<.27)continue;
   circle(g,u*w,v*h,(.32+random()**4*1.72)*unit,['#ffe7c0ba','#fff3cf73','#c5dcffaa'][i%3])
  }
  g.save();g.scale(w/1600,h/900);
  const trail=new Path2D('M-80 345 C320 477 560 271 947 191 S1370 435 1680 229');
  for(let j=-5;j<10;j++){
   const ink=spectrum[(j+5)%5],fade=g.createLinearGradient(0,0,1600,0);
   for(const [u,a] of [[0,'b3'],[.19,'88'],[.31,'29'],[.41,'00'],[.56,'aa'],[.68,'60'],[.77,'20'],[.92,'40'],[1,'ba']])fade.addColorStop(u,ink+a);
   g.save();g.translate(0,(j-2)*7);
   line(g,trail,fade,j>=0&&j<5?5:.93);g.restore()
  }
  g.restore();
  star(g,w*.084,h*.448,unit*.52);
  star(g,w*.398,h*.379,unit*.32);
  star(g,w*.928,h*.34,unit*.59);
  star(g,w*.89,h*.38,unit*.22);
  haze(g,x,h*.588,.3*w,.149*h,'#ffb16d82');
  // Ragged purple foothills and the illuminated horizon.
  for(let j=0;j<3;j++){
   const path=curve(g,w,u=>{
    const margin=1-Math.exp(-(((u-x/w)/.18)**2));
    const hills=.029*Math.sin(13*u+j*4)+.017*Math.cos(38*u-j*2)+.007*Math.cos(94*u+j)+.006*random();
    return h*(.587+j*.033+(.052*margin+.008)*(hills*16-1))
   },490);
   line(g,path,'#e5b3e76a',2.6*unit);
   fill(g,depth(path,w,h),['#4d416e','#32345f','#23254b'][j])
  }
  const horizon=.597*h;
  g.fillStyle=gradient(g,0,horizon,0,h*.803,[[0,'#e89383'],[.18,'#654370'],[.56,'#292b55'],[1,'#15214c']]);
  g.fillRect(0,horizon,w,h*.22);
  strip(g,0,horizon,w,horizon,'#ffe497ae',2*unit);
  for(let i=0;i<275;i++){
   const xx=w*random(),yy=horizon+h*.2*random();
   strip(g,xx,yy,xx+w*.07*random(),yy,i%3===0?'#ffae7344':'#48184c31',unit*(.75+random()*2.5))
  }
  planet(g,x,y,r);
  // A rocky promontory frames the left-hand side of the data.
  const coast=curve(g,w,u=>{
   const t=u/site.x*w;
   if(t>1.6)return .83*h;
   const rocky=.01*Math.cos(t*14)+.005*Math.cos(49*t)+.006*random();
   const base=-.074*(1-smooth(t*1.6))+.23*smooth((t-1.056)/.54);
   return site.y+h*(base+rocky+.009-.017*smooth((t-.72)/.21))
  },600);
  fill(g,depth(coast,w,h),gradient(g,0,h*.49,0,h*.77,[[0,'#4e2a53'],[.54,'#26204c'],[1,'#11233e']]));
  line(g,coast,'#efa364bd',1.2*unit);
  for(let i=0;i<78;i++){
   const u=random()*.86,xx=site.x*u,yy=site.y+h*(-.074*(1-smooth(u*1.6))+.01*Math.cos(u*14)+.005*Math.cos(49*u)+.012-.017*smooth((u-.72)/.21));
   const hgt=(6+20*random())*unit*(1-u*.7);
   g.beginPath();g.moveTo(xx-hgt*.17,yy);g.lineTo(xx,yy-hgt);g.lineTo(xx+hgt*.18,yy);g.closePath();fill(g,null,'#34244b')
  }
  beacon(g,site.x,site.y,site.k);
  // Deliberate dark falloff behind the live type, without a panel.
  haze(g,w*.185,h*.19,w*.35,h*.254,'#100e30ab');
  haze(g,w*.882,h*.135,w*.223,h*.195,'#0f113076')
 }
 function skyMotion(g,w,h,x,y,r,time,site){
  const unit=Math.min(w/1440,h/900);
  // Wandering satellites, in the same inclined plane as the rings.
  g.save();g.translate(x,y);g.rotate(-.277);
  for(let i=0;i<3;i++){
   const a=[.33,2.58,3.87][i]+time*[.22,-.117,.137][i];
   const R=r*[2.08,2.44,1.79][i],xx=Math.cos(a)*R,yy=Math.sin(a)*R*.22;
   if(yy<0&&Math.hypot(xx,yy)<r)continue;
   const c=['#fffbc1','#86fff9','#ffd57d'][i];
   haze(g,xx,yy,r*.23,r*.23,c+'ae');circle(g,xx,yy,r*(i===1?.055:.033),c)
  }
  g.restore();
  // Guiding light, narrow in the distance. A penumbra softens the far end.
  g.save();g.translate(site.x,site.y-87*site.k);
  const bend=Math.sin(time*.67-.64);g.rotate(-.071+bend*.079);
  const L=w*(.245+.075*bend);
  g.beginPath();g.moveTo(0,0);g.lineTo(L,-L*.082);g.lineTo(L,L*.073);g.closePath();
  fill(g,null,gradient(g,0,0,L,0,[[0,'#fff7b4cf'],[.4,'#ffe89450'],[1,'#fff19400']]));
  glimmer(g,0,0,site.k*(8.5+2.1*Math.cos(time*2)),cream);g.restore();
  for(let i=0;i<27;i++){
   const [u,v,p,q]=noise[i],xx=w*u,yy=(.034+v*.4)*h;
   if(u<.445&&v<.79||u>.696&&v<.64||Math.hypot(xx-x,yy-y)<r*1.08)continue;
   const a=.56+.4*Math.sin(q*25+time*1.77);
   g.globalAlpha=a;glimmer(g,xx,yy,(2.1+6.2*p*a)*unit,i%4?cream:'#66ffff')
  }
  g.globalAlpha=1;
  for(let j=0;j<3;j++){
   const q=(time*.145+j*.34+.18)%1,dx=(q-.5)*.194,dy=dx*.61;
   const x0=w*([.41,.85,.305][j]-dx),y0=h*([.073,.302,.401][j]+dy);
   g.globalAlpha=smooth(q*5)*smooth((1-q)*5);
   const end=x0+w*.089,ey=y0-h*.057;
   const l=gradient(g,x0,y0,end,ey,[[0,'#fffbd3'],[.27,'#ff9c53ba'],[1,'#ff615700']]);
   strip(g,x0,y0,end,ey,l,1.5*unit);glimmer(g,x0,y0,3.1*unit,cream)
  }
  g.globalAlpha=1;
  for(let i=0;i<6;i++){
   const xx=w*(.292+.018*i+.021*Math.sin(.21*time+i*.41)),yy=h*(.473-.031*Math.sin(i*.69)+.009*Math.cos(.71*time+2.2*i));
   const wing=unit*(5+i%3*2),s=.47+.26*Math.sin(time*4+i*1.7);
   g.beginPath();g.moveTo(xx-wing,yy-wing*s);g.quadraticCurveTo(xx-wing*.45,yy-wing*s*.88,xx,yy);
   g.quadraticCurveTo(xx+wing*.38,yy-wing*s*1.54,xx+wing*.88,yy-wing*s*1.3);
   line(g,null,'#341832',unit*1.66)
  }
 }
 function depthAt(u,z){
  const wave=.073*Math.sin(17*u+z*5+.4)+.039*Math.cos(31*u-4*z)+.062*Math.sin(9*u-z*6);
  return z+Math.sin(z*pi)*wave
 }
 function printWater(g,w,h,edge,floor,step,origin,mode,p,detail){
  const unit=Math.min(w/1440,h/900),N=264,edgeYs=Array.from({length:N+1},(_,i)=>edge(w*i/N));
  const crest=curve(g,w,(_,i)=>edgeYs[i],N),body=depth(crest,w,h);
  g.save();g.clip(body);
  fill(g,body,gradient(g,0,.418*h,0,1.01*h,[[0,p[1]],[.225,p[2]],[.53,p[3]],[.8,p[4]],[1,p[6]]]));
  const ribbons=[
   [.92,p[6],p[5]],[.79,p[5],p[6]],[.64,p[4],p[5]],[.48,p[3],p[5]],
   [.32,p[2],p[4]],[.205,p[2],p[4]],[.119,p[1],p[3]],[.049,p[1],p[2]]
  ];
  // Use the remaining distance to the foot of the plot for decorative ripples.
  // All twelve values stay on the unmodulated top curve.
  const profile=(u,i,z)=>edgeYs[i]+(h*1.047-edgeYs[i])*depthAt(u,z);
  for(let j=ribbons.length-1;j>=0;j--){
   const [z,a,b]=ribbons[j];
   const wave=curve(g,w,(u,i)=>profile(u,i,z),N);
   const l=gradient(g,w*.06,0,w*.97,0,[[0,b],[.24,a],[.41,b],[.61,a],[.83,b],[1,a]]);
   fill(g,depth(wave,w,h),l);
   line(g,wave,j===3||j===6?'#fff39e99':p[0]+'59',unit*(j===3?2.4:1.05));
  }
  if(detail){
   g.save();g.globalAlpha=detail;
   for(let j=1;j<59;j++){
    const z=(j/59)**1.38,lines=curve(g,w,(u,i)=>profile(u,i,z),N);
    line(g,lines,j%11===0?'#ffdf8ac4':j%4?p[0]+'5c':p[4]+'80',unit*(j%11===0?1.8:j%4?.68:1.3))
   }
   const rng=scatter(1601);
   for(let j=0;j<1160;j++){
    const u=rng(),y=edge(u*w),t=rng()**3;
    circle(g,u*w,y+(h-y)*t,(.28+rng()*1.3)*unit,j%4?cream+'6b':p[1]+'ac')
   }
   for(let j=1;j<106;j++){
    const x=w*j/106,y=edge(x);
    g.beginPath();g.moveTo(x,y);
    g.bezierCurveTo(x-w*.02,y+(h-y)*.29,x+w*.10,h-(h-y)*.23,x+w*.012,h);
    line(g,null,p[0]+'35',.78*unit)
   }
   g.restore()
  }
  // The narrow amber band is exactly the recorded output fraction.
  if(mode===0){
   const share=f.tokenMonths.map(m=>m.total?m.output/m.total:0),band=new Path2D(crest);
   for(let i=N;i>=0;i--){
    const x=i*w/N,u=Math.min(11,Math.max(0,(x-origin)/step)),j=Math.min(10,Math.floor(u));
    const ratio=share[j]+smooth(u-j)*(share[j+1]-share[j]);
    band.lineTo(x,edgeYs[i]+ratio*Math.max(0,h*floor-edgeYs[i]))
   }
   band.closePath();fill(g,band,'#ffba6a')
  }

  // A pool of quiet ink for the month names and the navigation strip.
  g.fillStyle=gradient(g,0,h*.776,0,h,[[0,'#13153100'],[.31,'#11172e9e'],[.53,'#101634c4'],[1,'#100f28ed']]);
  g.fillRect(0,.776*h,w,h*.224);
  g.restore();
  line(g,crest,p[4]+'b5',7*unit);line(g,crest,p[0],4.65*unit);
  line(g,crest,cream,1.34*unit);
  for(let j=0;j<5;j++){
   const path=curve(g,w,(u,i)=>edgeYs[i]-(2+j*3.8)*(1+.32*Math.sin(u*56+j*.5))*unit,N);
   line(g,path,j%2?'#fff5beb8':p[1]+'b5',.98*unit)
  }
  for(let i=0;i<12;i++){
   const xx=origin+step*i,yy=edge(xx);
   // Keep the live numeric labels readable against bright parts of the horizon.
   haze(g,xx,yy-Math.min(.0222*w,.037*h),step*.84,.056*h,'#15103733');
   g.setLineDash([unit*1.7,unit*4.45]);
   strip(g,xx,yy+unit*9,xx,h*.841,'#eefee83f',unit*1.2);g.setLineDash([])
  }
 }
 function sparkle(g,w,h,edge,time,p,sx){
  const k=Math.min(w/1440,h/900);
  // Flow is inside the graph. Its top boundary never oscillates.
  for(let j=0;j<17;j++){
   const [u,v,r]=noise[j];
   const lead=((time*(.044+.037*r)+v)*1.13)%1.13;
   const z=[.018,.063,.118,.20,.32,.478][j%6],len=.048+u*.085;
   g.beginPath();
   for(let i=0;i<=26;i++){
    const t=lead-len*(1-i/26),q=j%3===0?1-t:t,x=w*q,y=edge(x);
    const d=depthAt(q,z+.009*Math.sin(41*q+time*1.75+j));
    const cy=y+(h*1.047-y)*d;
    if(i)g.lineTo(x,cy);else g.moveTo(x,cy)
   }
   g.globalAlpha=.32+.16*Math.sin(j+time*2.2);
   line(g,null,j%3?p[0]:'#fffbcf',k*(.86+1.35*r))
  }
  for(let i=0;i<noise.length;i++){
   const [u,v,r,s]=noise[i],xx=w*((u+.008*time)%1),yy=edge(xx);
   const t=(v+time*.53)%1,amp=Math.sin(t*pi),lift=7+25*s*s;
   if(i<157){
    g.globalAlpha=.22+.72*amp;
    circle(g,xx,yy-k*lift*amp,k*(.46+1.72*r),i%3?p[0]:cream)
   }else{
    g.globalAlpha=.27+.55*amp;
    const h0=yy+(h*.835-yy)*s*s;
    strip(g,xx-k*r*6,h0,xx+k*(3+10*r),h0-1.2*k,i%4?p[1]:cream,k*(1.3+.7*r))
   }
  }
  for(let i=0;i<64;i++){
   const [u,v,r,a]=noise[i];
   const xx=sx+(u-.5)*w*(.083+.191*r),yy=edge(xx);
   const fy=yy+(.844*h-yy)*r;
   const glow=.5+.5*Math.cos(time*(1.2+v*1.4)+a*72);
   g.globalAlpha=glow*.89;
   if(i%9===0)glimmer(g,xx,fy,k*(2+6*glow),cream);
   else strip(g,xx,fy,xx+(4+22*v)*k,fy,cream,1.28*k)
  }
  g.globalAlpha=1
 }
 let direction=1;
 let printed='',land='',lastMode=-1,from=0,ship=0,destination=-1,depart=0,duration=0;
 // Project a pre-painted sea onto the changing waterline. Integer strip bounds
 // share an edge; the navigator and the monthly markers use the same live curve.
 function mapSea(g,plate,w,h,edge,phase){
  if(phase===1){g.drawImage(plate,0,0,w,h);return}
  const px=plate.width/w,py=plate.height/h,n=plate.levels.length-1;
  g.save();
  let dy=edge(0)*py-plate.levels[0],x=0;
  for(let i=1;i<=n;i++){
   const end=Math.round(plate.width*i/n),next=edge(end/px)*py-plate.levels[i];
   g.setTransform(1,(next-dy)/(end-x),0,1,x,dy);
   g.drawImage(plate,x,0,end-x,plate.height,0,0,end-x,plate.height);
   x=end;dy=next
  }
  g.restore()
 }
 return (g,w,h,edge,time,dark,origin,step,mode,current,series,phase,floor,targetEdge,skyOnly)=>{
  const d=Math.min(g.getTransform().a,2420/w),unit=Math.min(w/1440,h/900);
  const x=w*.589,y=h*.212,r=Math.min(w*.0542,h*.109);
  const site={x:origin+step*1.5,y:h*.595,k:unit*.99};
  const size=[w,h,d,dark].join('-');
  if(land!==size){
   const a=ready(sky,w,h,d);printSky(a,w,h,dark,x,y,r,site);
   land=size;printed=''
  }
  if(skyOnly)return current;
  g.drawImage(sky,0,0,w,h);
  skyMotion(g,w,h,x,y,r,time,site);
  const tint=tones[mode],stamp=size+'-'+mode;
  if(printed!==stamp){
   prior=printed&&lastMode!==mode?sea:null;lastMode=mode;
   if(prior)sea=document.createElement('canvas');
   const a=ready(sea,w,h,d);
   printWater(a,w,h,targetEdge,floor,step,origin,mode,tint,1);
   const count=144;
   sea.levels=Array.from({length:count+1},(_,i)=>targetEdge(Math.round(i*sea.width/count)*w/sea.width)*sea.height/h);
   printed=stamp
  }
  if(phase<1){
   g.fillStyle='#100f28';g.fillRect(0,h*.868,w,h*.14);
   if(prior){
    mapSea(g,prior,w,h,edge,phase);
    g.globalAlpha=phase
   }
  }else prior=null;
  mapSea(g,sea,w,h,edge,phase);g.globalAlpha=1;
  sparkle(g,w,h,edge,time,tint,x);
  if(current!==destination){
   const first=destination<0;
   from=ship;direction=current>=ship?1:-1;
   destination=current;depart=time;
   duration=reduce.matches?0:first?2.45:Math.min(.74,.23+.066*Math.abs(from-current))
  }
  const t=duration?clamp01((time-depart)/duration):1;
  ship=from+(destination-from)*smooth(t);
  const xx=origin+step*ship,yy=edge(xx);
  const k=Math.min(step/119,h/879);
  const slope=(edge(xx+step*.22)-edge(xx-step*.22))/(step*.44);
  const lift=Math.min(10*k,Math.max(0,yy-Math.min(edge(xx-23*k),edge(xx+23*k))));
  surfer(g,xx,yy-k*4-lift,k,time,Math.atan(slope),Math.sin(pi*t),direction);
  for(let i=0;i<12;i++){
   const cx=origin+step*i,cy=edge(cx),on=i===current;
   const color=on?'#ffd463':series[i].tracked?cream:'#9aa5b6';
   if(on){
    g.setLineDash([unit*2,unit*4]);
    strip(g,cx,cy,cx,h*.84,'#ffda88e8',unit*1.6);
    g.setLineDash([]);
    const ring=(time*.66+.23)%1;
    ellipse(g,cx,cy,unit*(16+ring*19),unit*(5+ring*6),'#fff2aaba',unit*1.4);
    haze(g,cx,cy,unit*25,unit*23,'#ffc253aa')
   }
   circle(g,cx,cy,(on?10.6:7.25)*unit,ink);
   circle(g,cx,cy,(on?8.8:5.8)*unit,color);
   circle(g,cx,cy,(on?4.6:3.15)*unit,on?'#c53e27':ink)
  }
  return ship;
 }
}
