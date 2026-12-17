// One building per clock hour. Only the front row encodes the input counts.
// A missing or inconsistent histogram cannot be turned into a plausible-looking skyline.
const hasHours=Array.isArray(f.hours)&&f.hours.length===24&&f.hours.every(n=>Number.isInteger(n)&&n>=0)&&
 f.hours.reduce((sum,n)=>sum+n,0)===f.count&&f.count>0;
const peakHour=hasHours?f.hours.indexOf(Math.max(...f.hours)):0;
const hourRange=h=>pad(h)+':00 – '+pad(h)+':59';
function openHours(initial=peakHour){
 const fromCalendar=key==='end'&&cardBack;
 if(!hasHours||(!fromCalendar&&key!=='night')||stage.classList.contains('city-open'))return;
 film.querySelector('.city-out')?.remove();
 const focus=film.contains(document.activeElement);
 for(const part of film.children)part.inert=true;
 stage.classList.add('city-open');
 film.insertAdjacentHTML('beforeend','<section class="hour-city" data-hour="'+initial+'" aria-label="'+L('全年输入时段','By hour')+'">'+
  scenery+'<div class="clock-copy" aria-live="polite"><p></p><h1></h1><div></div></div>'+
  '<div class="hour-controls">'+btn('backnight',fromCalendar?L('← 回到日历','← Calendar'):L('← 回到那晚','← Back'),'link back-night')+btn('save',L('保存时段卡片 ↓','Save card ↓'),'link')+'</div>'+
  '<div class="clock-axis" role="group" aria-label="'+L('按小时看全年输入','Prompts by hour')+'">'+
  f.hours.map((n,h)=>btn('hour'+h,'<span>'+pad(h)+'</span>','hour-tower',
    'aria-label="'+hourRange(h)+L('，',', ')+fmt(n)+' '+L('条输入','prompts')+'" style="--h:'+h+'"')).join('')+'</div></section>');
 startPerformance();sceneClock();
 if(focus&&!tour)film.querySelector('.hour-tower[aria-pressed=true]').focus({preventScroll:true})
}
function closeHours(){
 if(!stage.classList.contains('city-open'))return;
 stopScene();
 const last=film.querySelector('.hour-city');
 stage.classList.remove('city-open');
 for(const part of film.children)part.inert=part===last;
 if(reduce.matches)last.remove();
 else{
  last.classList.add('city-out');last.setAttribute('aria-hidden','true');
  const fade=last.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(3%)'}],{duration:490,easing:'ease-out',fill:'both'});
  fade.onfinish=()=>last.remove()
 }
 film.querySelector('.hours-link')?.focus({preventScroll:true})
}
function scrubHours(origin,current){
 const dx=current.clientX-origin.clientX,dy=current.clientY-origin.clientY;
 if(Math.abs(dx)<8||Math.abs(dx)<=Math.abs(dy))return false;
 const rect=film.querySelector('.clock-axis').getBoundingClientRect();
 stopTour();
 performanceScene.select(Math.min(23,Math.floor(24*clamp01((current.clientX-rect.left)/rect.width))));
 return true
}
function makeHours(printHour=null){
 const pane=printHour===null?film.querySelector('.hour-city'):null,caption=pane?.querySelector('.clock-copy');
 const buttons=pane?all('.hour-tower'):[],high=f.hours[peakHour];
 const stamp=pane?.querySelector('h1'),hourNote=caption?.querySelector('p');
 const peakCount=f.hours.filter(n=>n===high).length;
 const random=scatter(2341);
 const lights=Array.from({length:190},()=>[random(),random(),random(),random()]);
 const gulls=Array.from({length:7},()=>[random(),random()]);
 let current=-1,last=0,epoch=0,previous=0,light=0;
 const sky=document.createElement('canvas'),skyBrush=sky.getContext('2d');
 const city=document.createElement('canvas'),brush=city.getContext('2d');
 let w,h,origin,step,ground,span,ratio,skyKey='',cityKey='';
 const sunlight=hour=>smooth((hour-5.3)/3)*(1-smooth((hour-16)/4));
 const dusk=hour=>Math.max(0,1-Math.min(Math.abs(hour-6.5),Math.abs(hour-17.7))/2.5);
 let warmth=0,warmFrom=0;
 function select(hour){
  if(hour===current||hour<0||hour>23)return;
  const first=current<0;
  current=hour;previous=first?sunlight(current):light;warmFrom=first?dusk(current):warmth;
  epoch=last;
  if(!pane)return;
  pane.dataset.hour=hour;
  const n=f.hours[hour],peak=n===high;
  hourNote.textContent=peak?L('全年输入最多的时段','Peak hour')+(peakCount>1?L('（并列）',' (tie)'):''):L('全年输入时段','By hour');
  stamp.innerHTML=pad(hour)+':00 <span>– '+pad(hour)+':59</span>';
  caption.lastElementChild.textContent=fmt(n)+L(' 条输入　·　占全年 ',' prompts · annual share ')+pct(n,f.count);
  buttons.forEach((b,j)=>{
   b.setAttribute('aria-pressed',j===hour);
   b.tabIndex=j===hour?0:-1
  });
  if((reduce.matches||clockHold!==null)&&performanceScene)performanceScene.draw(Math.max(7000,last))
 }
 buttons.forEach((b,i)=>{
  // A stationary pointer over the old link must not replace the peak on entry.
  b.onpointermove=e=>{if(e.pointerType==='mouse'&&!tour&&!tourPaused)select(i)};
  b.onfocus=()=>select(i);
  b.onkeydown=e=>{
   const to=({ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:23})[e.key];
   if(to===undefined)return;
   e.preventDefault();e.stopPropagation();stopTour();
   buttons[(24+to)%24].focus({preventScroll:true})
  }
 });
 select(pane?+pane.dataset.hour:printHour);
 function resize(width,height){
  w=width;h=height;origin=w*.055;step=w*.89/24;ground=h*.806;span=h*.345;
  ratio=Math.min(2,devicePixelRatio||1,2200/Math.max(w,h));
  for(const c of [city,sky]){
   c.width=Math.round(w*ratio);c.height=Math.round(h*ratio);
   c.getContext('2d').setTransform(ratio,0,0,ratio,0,0)
  }
  skyKey=cityKey=''
 }
 // Interpolate the sky separately from the building geometry. Cross-fading
 // the light must not rescale a time series or shift the hour of a peak.
 function paintSky(day,amber,dark){
  const g=skyBrush;
  const tone=(night,noon,dawn)=>'rgb('+night.map((n,i)=>Math.round((n+(noon[i]-n)*day)*(1-amber)+dawn[i]*amber)).join(',')+')';
  const source=scatter(4501);
  const tint=dark?0:.21;
  const top=tone([8,13,37],[12,56,93],[31,30,69]);
  const mid=tone([25,39,85],[66,159,180],[159,87,112]);
  const glow=tone([93,89,145],[255,227,166],[255,156,81]);
  g.fillStyle=gradient(g,0,0,0,ground,[[0,top],[.46,mid],[.72,glow],[1,'#101831']]);
  g.fillRect(0,0,w,h);
  const x=w*.73,y=h*(.3-.051*day+.03*amber),R=Math.min(w*.064,h*.098);
  haze(g,x,y,.49*w,.58*h,tone([71,91,177],[178,208,201],[250,143,86]));
  haze(g,x,y,3.65*R,3.65*R,'#ffcd716e');
  haze(g,x,y,1.75*R,1.75*R,'#ffecad77');
  g.save();
  g.beginPath();g.arc(x,y,R,0,TAU);g.clip();
  g.fillStyle=gradient(g,0,y-R,0,y+R,[[0,'#fffbe1'],[1,tone([246,207,149],[255,230,145],[255,157,78])]]);
  g.fillRect(x-R,y-R,2*R,2*R);
  if(day+amber<.96){
   g.globalAlpha=.24*(1-day)*(1-amber);
   for(let i=0;i<14;i++)circle(g,x+R*(source()*2-1),y+R*(source()*2-1),R*(.04+.14*source()),'#a28483')
  }
  g.restore();
  // Thin horizontal cloud banks and distant mountain ridges.
  for(let i=0;i<31;i++){
   const a=source()*w,b=(.11+source()*.48)*h,q=(.038+.21*source())*w;
   haze(g,a,b,q,h*(.001+source()*.007),i%2?'#ffe2b845':'#ffd69826')
  }
  for(let z=0;z<4;z++){
   g.beginPath();g.moveTo(0,ground);
   for(let j=0;j<=570;j++){
    const u=j/570;
    const wav=.053*Math.sin(11*u+z*1.15)+.04*Math.sin(18*u+z*4)+.018*Math.sin(38*u+.4*z)+.009*Math.cos(108*u+z);
    g.lineTo(u*w,h*(.492+z*.072+.13*Math.sin(Math.PI*u)*Math.sin(Math.PI*u)+wav+source()*.009))
   }
   g.lineTo(w,ground);g.closePath();
   g.fillStyle=['#23275335','#24274461','#131f3b9c','#111633b0'][z];g.fill()
  }
  for(let layer=0;layer<3;layer++){
   const base=ground-(2-layer)*h*.04;
   for(let i=0;i<123;i++){
    const a=i*w/122,b=w*(.004+source()*.015);
    const height=h*(.023+source()*.105+.029*Math.sin(i*.61+layer)+.02*Math.cos(i*.028));
    g.fillStyle=['#20214487','#20213edb','#171d38'][layer];g.fillRect(a,base-height,b,height+ground-base);
    if(i%4===1)g.fillRect(a+b*.5,base-height-h*.018,1,h*.02);
    for(let j=0;j<height/h*28;j++){
     const c=source();
     if(c<.5)continue;
     g.fillStyle=c>.8?'#ffd282b0':'#bbecff44';g.fillRect(a+3+j%2*4,base-height+4+j*6,2,1.5)
    }
   }
  }
  g.fillStyle=gradient(g,0,ground,0,h,[[0,'#171c38'],[1,'#090d23']]);g.fillRect(0,ground,w,h-ground);
  g.fillStyle=gradient(g,0,0,w,0,[[0,'#0d122994'],[.45,'#10152935'],[.75,'#0a122300'],[1,'#0d152740']]);g.fillRect(0,0,w,h);
  if(tint){g.fillStyle='#ffc27d11';g.fillRect(0,0,w,h)}
 }
 function blocks(progress){
  const g=brush;g.clearRect(0,0,w,h);
  const seeded=scatter(7114);
  for(let i=0;i<24;i++){
   const x=origin+(i+.5)*step,b=step*.78,height=span*f.hours[i]/high;
   const level=progress>=1?1:1-(1-clamp01((progress-i*.013)/.69))**4;
   const shown=height*level,y=ground-shown,active=i===current;
   const cols=Math.max(3,Math.floor(b/7)),tile=b/(cols+1);
   const floors=Math.max(1,Math.floor(height/(tile*1.13)));
   if(active)haze(g,x,ground-shown*.5,step*2,shown*.86+step,'#ffc87b6b');
   g.save();
   g.beginPath();g.rect(x-b/2,y,b,shown);g.clip();
   g.fillStyle=gradient(g,x,y,x,ground,[[0,active?'#a55c34':'#344763'],[.45,active?'#6d3b35':'#202d49'],[1,'#12182d']]);
   g.fillRect(x-b/2,y,b,shown);
   for(let j=0;j<cols;j++){
    g.fillStyle=j%2?'#0c132733':'#f4e9b20d';
    g.fillRect(x-b/2+tile*(j+.5),y,tile*.88,shown);
    for(let k=0;k<floors;k++){
     const v=seeded(),px=x-b/2+(j+.67)*tile,py=ground-(k+1)*tile*1.13;
     g.fillStyle=active?(v>.28?'#ffe6a5':'#ec965467'):v>.81?'#ffd286':v>.6?'#88c7d3a3':v>.38?'#7286b14f':'#152443aa';
     g.fillRect(px,py,tile*.61,Math.max(1,tile*.54))
    }
   }
   g.restore();
   if(shown>0){g.fillStyle=active?'#ffdf94':'#8ca8bc';g.fillRect(x-b/2,y,b,Math.min(2.2,shown))}
   if(active){
    const r=Math.min(5.2,step*.115);
    g.strokeStyle='#fff1b3';g.lineWidth=1.4;g.beginPath();g.moveTo(x,y);g.lineTo(x,y-14);g.stroke();
    haze(g,x,y-14,r*6,r*6,'#ffc16bce');circle(g,x,y-14,r,'#ffefae');
    g.fillStyle='#ffd887';g.fillRect(x-b/2,ground,b,2)
   }
  }
 }
 function draw(g,width,height,ms){
  last=ms;
  const u=reduce.matches?1:smooth((ms-epoch)/550);
  light=previous+(sunlight(current)-previous)*u;warmth=warmFrom+(dusk(current)-warmFrom)*u;
  const dark=stage.hasAttribute('data-dark');
  const sk=[light.toFixed(2),warmth.toFixed(2),dark].join('/');
  if(sk!==skyKey){paintSky(light,warmth,dark);skyKey=sk}
  const amount=reduce.matches?1:clamp01(ms/1260);
  const key=current+'@'+amount.toFixed(3);
  if(key!==cityKey){blocks(amount);cityKey=key}
  g.drawImage(sky,0,0,w,h);
  const t=reduce.matches?0:ms/1000;
  g.globalAlpha=(1-light)*.93;
  for(const [x,y,r,v] of lights)circle(g,x*w,y*h*.51,.4+r*1.1,'rgba(255,244,204,'+(.42+.36*Math.sin(t*1.3+v*12))+')');
  g.globalAlpha=Math.max(light,warmth)*.85;
  for(const [a,b] of gulls){
   const x=w*(.52+a*.175+.045*Math.sin(t*.14)),y=h*(.245+.13*b-.025*Math.cos(t*.34+a));
   const v=(.004+.004*a)*w;
   g.strokeStyle='#271e33';g.lineWidth=1.25;g.beginPath();g.moveTo(x-v,y);
   g.quadraticCurveTo(x-v*.4,y-v*.28,x,y+v*.24);
   g.quadraticCurveTo(x+v*.52,y-v*.34,x+v,y-v*.18);g.stroke()
  }
  g.globalAlpha=1;
  g.drawImage(city,0,0,w,h);
  for(let j=0;j<15;j++){
   const x=origin+step*(current+.5+.18*Math.sin(6*j+t)),y=ground+4+j*1.8;
   g.fillStyle='rgba(255,187,109,'+(.26*(1-j/15))+')';g.fillRect(x-step*.42,y,step*(.55+.27*Math.sin(17*j-t)),1.1)
  }
 }
 return {draw,resize,select}
}
