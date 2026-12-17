// One clock drives the current scene. Scrubbing the opening uses the same timeline as a click.

const clamp01=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp01(x);return x*x*(3-2*x)};
const TAU=Math.PI*2;
const say='Hello World';
const strikeTimes=[358,468,590,714,818,1018,1180,1330,1440,1600,1750];
const enterAt=2010, recollectAt=2350;
const presses=[

 ...strikeTimes.map((t,j)=>[t,say[j]===' '?'space':say[j].toUpperCase(),j===2?174:182]),
 [enterAt,'enter',298]
];
const bootEnd=1400;
let clockRAF,clockStart=0,bootRAF,bootProgress=0,bootTarget=0,bootScroll=0,waiting=false;
let remembered=false,firstState=null,filmSeeking=false,pressTime=0;
function introFrame(age){
 const pointer=$('.pointer'),holder=$('.opening');if(!pointer)return;
 const progress=clamp01(age/866);
 const u=smooth(progress),dip=Math.sin(Math.PI*u);
 const light=smooth((age-498)/447);
 stage.style.setProperty('--ignition',light.toFixed(3));
 stage.classList.toggle('powered',light>.516);
 const down=smooth((age-866)/104)-smooth((age-998)/133);
 // Use the real model's coordinate space, including portrait layouts.
 const box=$('.machine');
 const width=box.offsetWidth,height=box.offsetHeight;
 const mx=innerWidth<=innerHeight?-.454:-.551,my=innerWidth<=innerHeight?.512:.493;
 pointer.style.transform='translate3d('+((mx*u+.084*dip)*width)+'px,'+((my*u+.081*dip)*height)+'px,0) rotate('+(-10*dip+6*down)+'deg) scale('+(1-.215*down)+')';
 const hit=smooth((age-886)/120);
 const flash=clamp01((age-905)/(bootEnd-905));
 const cube=$('.cube');
 cube.style.transform='perspective(1100px) rotateX('+(down*4.5)+'deg) translateY('+(down*1.05)+'%) scale('+(1-.039*down+.27*flash*flash)+')';
 for(const [j,el] of all('.contact i').entries()){
  const k=clamp01((age-890-j*78)/480);
  el.style.opacity=String((1-k)*smooth(k*9));el.style.transform='scale('+(k*1.95+.1)+')'
 }
 const glow=$('.phosphor');
 glow.style.opacity=String(.82*hit*(1-.35*flash));
 glow.style.transform='scale('+(1+flash*.21)+')';
 const gate=$('.gate');
 gate.style.opacity=String(smooth(flash)*.66);
 gate.style.transform='scale3d('+(1+Math.pow(flash,2)*3.2)+','+(.05+Math.pow(flash,3)*2.8)+',1)';
 holder.classList.toggle('booting',age>859);
}
function approach(progress){
 if(key!=='cover'||waking||reduce.matches)return;
 bootTarget=Math.max(0,Math.min(.94,progress));
 if(bootRAF)return;
 const go=()=>{
  if(key!=='cover'||waking){bootRAF=0;return}
  bootProgress+=(bootTarget-bootProgress)*.125;
  introFrame(bootProgress*866);
  if(Math.abs(bootProgress-bootTarget)<.001){bootRAF=0;return}
  bootRAF=requestAnimationFrame(go)
 };
 bootRAF=requestAnimationFrame(go)
}
function playBoot(){
 if(waking||key!=='cover')return;
 if(!muted)sound(true);
 if(reduce.matches){show(1);return}
 if(!warmKeys)warmKeys=keyEdges();
 cancelAnimationFrame(bootRAF);bootRAF=0;
 const onGrid=tour&&beatMs;
 const speed=onGrid?1:1.43;
 const start=onGrid?tourAt+coverTime-bootEnd:liveNow()-bootProgress*866/speed;
 function walk(){
  if(key!=='cover')return;
  if(clockHold!==null){waking=requestAnimationFrame(walk);return}
  const now=liveNow(),age=Math.min(bootEnd,(now-start)*speed);introFrame(age);
  if(age<bootEnd){waking=requestAnimationFrame(walk);return}
  waking=null;lock=now+480;
  if(onGrid&&tour)cueOrigin=start+bootEnd;
  try{show(1)}finally{cueOrigin=null}
 }
 waking=requestAnimationFrame(walk)
}
function openingContent(){
 if(!warmKeys&&!reduce.matches){
  const prepare=()=>{if(key==='cover'&&!warmKeys&&!waking)warmKeys=keyEdges()};
  if(window.requestIdleCallback)requestIdleCallback(prepare);else setTimeout(prepare,200)
 }
 return '<div class="opening"><div class="year" data-year="'+f.year+'">'+f.year+'</div>'+
  '<div class="machine show">'+cord(false)+cord(true)+btn('wake',art('terminal','hardware')+'<i class="phosphor"></i>','cube tilt','aria-label="'+L('点击开机','Start')+'"')+
  '<span class="contact"><i></i><i></i><i></i></span>'+art('pointer','pointer')+'<span class="gate"></span></div>'+
  '<button class="begin late" data-do="wake" style="--letters:'+Math.max(1,Array.from(words.cover).reduce((n,c)=>n+(/[MWwm]/.test(c)?1:/^[A-Za-z0-9 ]$/.test(c)?.67:1),0))+'"><h1>'+esc(words.cover)+'</h1><span>'+L('开始回顾','Start rewind')+' <i>↵</i></span></button></div>'
}
// Repeatable particle paths keep the interactive scene and offline film in sync.
function genesisLight(){
 if(reduce.matches)return '<canvas class="falling-paper"></canvas>';
 const rays=seq(32,i=>{
  const angle=(i*137.508)%360;
  return '<b style="--angle:'+angle+'deg;--length:'+(14+i*31%39)+'vmin;--lag:'+(i*23%105)+'ms;--life:'+(610+i*47%600)+'ms"></b>'
 });
 return '<div class="starburst"><div class="flare"></div>'+rays+'</div><canvas class="embers"></canvas><canvas class="falling-paper"></canvas>'
}
// One canvas for the opening shower and the much slower trailing stream.
function launchPaper(state,delay,reprise=false){
 const canvas=state.canvas.closest('.type-stage').querySelector('.falling-paper');
 if(!canvas)return;
 cancelAnimationFrame(state.paperRAF);
 const g=canvas.getContext('2d');
 const colors=['#ffd167','#ff6b4f','#fff5c3','#58dace','#ff84b0','#ffb040','#b19bff','#7bbdff','#ff8853'];
 let seed=8917;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const pieces=Array.from({length:590},(_,i)=>{
  const front=i<440,depth=rand(),x=rand()*1.12-.06,y=front?rand()*1.16-.12:-.06;
  return {front,x,y,depth,lag:front?.1+rand()*.26:rand()*2.3+.25,
   size:front?2+depth*7:2+depth*5,ratio:.85+rand()*1.65,phase:rand()*TAU,
   speed:(front?.25:.15)+depth*.21,spin:(rand()-.5)*12,wind:rand()*4+2,
   color:colors[i%colors.length],life:front?1.08+rand()*1.8:6}
 });
 const start=liveNow()+delay;
 state.paperDelay=delay;
 state.drawPaper=ms=>{
  if(ms<0)return;
  const scale=Math.min(1.25,devicePixelRatio,1536/innerWidth);
  const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  g.resetTransform();g.clearRect(0,0,w,h);
  const time=ms/1000,unit=Math.min(w,h)/720;
  if(time>8.4)return;
  const clear=reprise?1:smooth((time-.68)/.52);
  const count=Math.min(pieces.length,Math.round(590*w/h*.56));
  for(let j=0;j<count;j++){
   const p=pieces[Math.floor(j*pieces.length/count)],t=time-p.lag;
   if(t<0||t>p.life)continue;
   const flutter=Math.sin(p.phase+t*p.wind);
   const fall=p.speed*t*(1-.62*Math.exp(-t*3));
   const y=p.y+fall+.016*flutter;
   if(y>1.06)continue;
   const spread=p.front?1-.45*Math.exp(-t*9):1;
   const x=.5+(p.x-.5)*spread+.035*flutter+.022*Math.cos(p.phase+t*1.5);
   const py=p.front?.5+(y-.5)*spread:y;
   const zone=Math.hypot((x-.5)/.40,(py-.42)/.219);
   const fade=smooth(t/.14)*(1-smooth((t-p.life*.42)/(p.life*.58)));
   const corners=py<.12&&(x<.21||x>.785)?(.26+.74*smooth((py-.06)/.06)):1;
   const alpha=fade*(1-clear*(1-smooth((zone-.68)/.5))*.99)*corners;
   if(alpha<.015)continue;
   const angle=p.phase+t*p.spin+flutter*.52,c=Math.cos(angle),s=Math.sin(angle);
   const size=p.size*unit*(p.front?1-.45*clear:1);
   const width=size*(.12+.88*Math.abs(Math.cos(p.phase+t*6.8)));
   g.globalAlpha=alpha*(.72+.28*p.depth);
   g.fillStyle=p.color;g.setTransform(c,s,-s,c,x*w,py*h);
   if(j%4===0){
    g.fillStyle='#edfcff';g.beginPath();g.moveTo(0,-size);g.lineTo(size*.18,-size*.18);g.lineTo(size*.72,0);g.lineTo(size*.18,size*.18);g.lineTo(0,size);g.lineTo(-size*.18,size*.18);g.lineTo(-size*.72,0);g.lineTo(-size*.18,-size*.18);g.fill()
   }else g.fillRect(-width/2,-size*p.ratio/2,width,size*p.ratio)
  }
 };
 if(reduce.matches){state.drawPaper(2780);return}
 if(filmSeeking)return;
 function frame(){
  if(firstState!==state)return;
  const now=liveNow();
  if(clockHold===null)state.drawPaper(now-start);
  if(now-start<8400)state.paperRAF=requestAnimationFrame(frame)
 }
 state.paperRAF=requestAnimationFrame(frame)
}
function lightFingers(state,delay,originY=.5){
 cancelAnimationFrame(state.sparkRAF);
 const canvas=state.canvas.closest('.type-stage').querySelector('.embers');
 if(!canvas||reduce.matches)return;
 const g=canvas.getContext('2d');
 let seed=8917;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const embers=Array.from({length:570},()=>{
  const a=rand()*TAU,speed=.095+Math.pow(rand(),1.2)*.75;
  const vx=Math.cos(a)*speed*1.28,vy=Math.sin(a)*speed*.82;
  return {vx,vy,lag:rand()*.15,age:.54+rand()*1.65,depth:.23+rand()**2,
   spin:rand()*TAU,drag:1.7+rand()*2.7,hue:['#d8fbff','#88ceff','#ff9164','#ffeec5'][Math.floor(rand()*4)]}
 });
 const origin=liveNow()+delay;
 state.sparkDelay=delay;
 state.drawSparks=ms=>{
  if(ms<0)return;
  const scale=Math.min(1.5,devicePixelRatio,2240/innerWidth);
  const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  g.clearRect(0,0,w,h);
  if(ms>=2400)return;
  g.globalCompositeOperation='lighter';g.lineCap='round';
  const time=ms/1000,unit=Math.min(w,h),clear=smooth((time-.18)/.42);
  for(const p of embers){
   const t=time-p.lag;
   if(t<=0||t>=p.age)continue;
   const drag=Math.exp(-t*p.drag),dx=p.vx*(1-drag),dy=p.vy*(1-drag)+.05*t*t;
   const zone=Math.hypot(dx*unit/(w*.41),dy*unit/(h*.25));
   const fade=smooth(t/.088)*(1-smooth((t/p.age-.23)/.77))*(1-clear*(1-smooth((zone-.62)/.5)));
   if(fade<.01)continue;
   const x=w*.5+dx*unit,y=h*originY+dy*unit;
   const trail=.009*p.drag*drag*unit;
   g.globalAlpha=fade*(.48+.32*p.depth)*(.8+.2*Math.sin(p.spin+t*7.5));
   g.strokeStyle=p.hue;g.lineWidth=Math.max(.8,unit*.0024*p.depth);
   g.beginPath();g.moveTo(x-p.vx*trail,y-p.vy*trail);g.lineTo(x,y);g.stroke()
  }
 };
 if(filmSeeking)return;
 function frame(){
  if(firstState!==state)return;
  const t=liveNow()-origin;
  if(clockHold===null)state.drawSparks(t);
  if(t<2400)state.sparkRAF=requestAnimationFrame(frame)
 }
 state.sparkRAF=requestAnimationFrame(frame)
}
function firstSky(scene=false){
 const rnd=scatter(612);
 const dust=seq(235,i=>{
  const x=rnd()*1600,y=rnd()*900,k=rnd();
  return k>.971?`<path fill="#fff7db" transform="translate(${x} ${y}) scale(${.38+rnd()*.56})" d="M0 -16Q1 -1 12 0Q1 1 0 16Q-1 1 -12 0Q-1 -1 0 -16"/>`:
  `<circle cx="${x}" cy="${y}" r="${.38+k*1.35}" opacity="${.24+k*.65}" fill="#ffefdb"/>`
 });
 const bands=['#fa5539','#ff9d38','#ffe794','#6ff5db','#829bff'];
 const path=(d,c,w)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
 const colorMap=(id,channels)=>`<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer>${channels.map((v,i)=>'<feFunc'+'RGB'[i]+' type="table" tableValues="'+v+'"/>').join('')}</feComponentTransfer></filter>`;
 const filters=colorMap('ivory01',['0 .08 .36 .67 .98 1 1 1','0 .04 .17 .39 .65 .84 .96 1','0 .02 .12 .23 .43 .61 .82 .96'])+
 colorMap('alloy01',['0 .04 .17 .49 .83 .32 .59 .98 .77 1','0 .05 .21 .63 .96 .37 .47 .87 .91 1','0 .14 .48 .96 1 .66 .85 .88 1 1']);
 return `<svg class="sky01" aria-hidden="true" viewBox="0 0 1600 900" preserveAspectRatio="none"><defs>${scene?"":filters}</defs>${dust}
 <g class="rails01">${bands.map((c,i)=>path('M-80 '+(675+i*17)+' C610 616 1100 '+(1005+i*17)+' 1700 '+(470+i*23),c,11)).join('')}
 ${path('M-30 610 Q1160 987 1700 373','#ffe8cb99',1.6)}
 ${path('M1250 -20 Q1500 50 1660 254','#ffefc673',1.3)}</g></svg>`
}
function touchTracks(){
 return '<svg class="contact01" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">'+
 ['#ff734e','#ffb749','#ffe89d','#68eed7','#93afff'].map((c,i)=>
 `<path stroke="${c}" stroke-width="4" fill="none" pathLength="1" d="M800 450 C530 420 300 ${205+i*18} -80 ${225+i*19} M800 450 C1100 468 1270 ${865-i*15} 1720 ${610-i*17}"/>`).join('')+'</svg>'
}

function firstContent(){
 const msg=firstLine();
 return '<div class="type-stage">'+firstSky()+'<div class="boot-text"><div class="boot-date"><span class="date01">'+date(f.first)+'</span><div class="lineout"><i>›</i><span class="typed" aria-label="Hello World">'+seq(say.length,i=>'<b aria-hidden="true">'+(say[i]===' '?'&nbsp;':say[i])+'</b>')+'</span><i class="caret"></i></div></div><div class="boot-copy">'+L('今年的第一声招呼，','Your first hello')+'<br>'+L('你留给了','went to')+' '+esc(r.firstAgent)+L('。','.')+'</div></div>'+
 '<button class="board" data-do="submit" aria-label="'+L('回到那次输入','Revisit your first prompt')+'"><canvas width="2000" height="800" aria-hidden="true"></canvas></button>'+
 '<div class="genesis" aria-hidden="true">'+firstSky(true)+'<div class="pair">'+touchTracks()+''+art('genesis','adam')+art('genesis','creator')+'<i></i></div>'+genesisLight()+'</div>'+
 btn('submit',L('点亮指尖','Press Enter')+' <span>↵</span>','connect-first','aria-label="'+L('点亮指尖，回到第一次输入','Light up the keys and revisit your first prompt')+'"')+
 '<div class="recollect" aria-hidden="true">'+
 (msg?'<small class="citation-label">'+esc(firstLabel())+'</small>':'')+
 (msg?'<blockquote class="prompt-fragment" aria-label="'+esc(firstLabel())+'">'+esc(msg)+'</blockquote>':
 '<h1 class="prompt-fragment">'+line(L('今年的第一声招呼，你留给了 ','Your first hello went to ')+r.firstAgent+L('。','.'))+'</h1>')+
 '<p class="human">'+esc(words.first)+'</p></div>'+
 (reduce.matches?'':btn('confetti','<i aria-hidden="true">✦</i>','touch-star','aria-label="'+L('再放一次彩屑','Replay confetti')+'" aria-keyshortcuts="R" title="'+L('再放一次彩屑','Replay confetti')+' · R"'))+'</div>'
}
function repeatPaper(){
 if(key!=='first'||!firstState?.inscribed||reduce.matches)return;
 stopTour();
 const trigger=$('.touch-star');
 const target=$('.genesis .pair').getBoundingClientRect(),y=(target.top+target.height*.5)/innerHeight;
 trigger.querySelector('i').animate([{scale:1},{scale:2.2,opacity:1,offset:.26},{scale:1}],{duration:540,easing:'ease-out'});
 lightFingers(firstState,0,y);launchPaper(firstState,0,true)
}
const holoRows=[
 ['esc',...'1234567890-=','del'],
 ['tab',...'QWERTYUIOP[]','\\'],
 ['caps',...'ASDFGHJKL;\'','enter'],
 ['shift',...'ZXCVBNM,./','shift']
];
// Distance is measured on the unprojected keyboard so the light follows the rows.
const holoKeys=holoRows.flatMap((row,v)=>row.map((id,i)=>{
 const width=id==='enter'?1.78:1;
 return {id,u:[-6.3,-6.05,-5.78,-5.4][v]+i+(width-1)/2,v,width}
}));
const origins=new Map(holoKeys.map(k=>[k.id,k]));
origins.set('space',{u:0,v:2.7});
function keyLight(color){
 const tile=document.createElement('canvas');tile.width=tile.height=192;
 const c=tile.getContext('2d'),glow=c.createRadialGradient(96,96,0,96,96,96);
 glow.addColorStop(0,color);glow.addColorStop(1,'#ff813000');
 c.fillStyle=glow;c.fillRect(0,0,192,192);return tile
}
// Key shapes repeat along each row. Cache the luminous edges at a range of
// intensities, keeping letterforms, perspective and each keystroke independent.
let warmKeys;
function keyEdges(){
 const widths=[...new Set(holoKeys.map(k=>(129+12*k.v)*(k.width-.068)))];
 const tiles=new Map(),atlas=document.createElement('canvas'),height=162,steps=16;
 let x=0;
 for(const w of widths){
  const span=Math.ceil(w/2+10)*2;
  tiles.set(w,{x,span});x+=span
 }
 atlas.width=x;atlas.height=height*(steps+1);
 const c=atlas.getContext('2d');
 for(const [w,{x,span}] of tiles){
  const path=new Path2D();path.roundRect(-w/2,-71,w,142,19);
  const hue=w<125?46:w<139?23:w<153?354:314;
  const edge=(lightness,alpha)=>'hsla('+hue+',100%,'+lightness+'%,'+alpha+')';
  for(let j=0;j<=steps;j++){
   const light=j/steps*.72;
   c.setTransform(1,0,0,1,x+span/2,height*(j+.5));
   c.fillStyle='rgba(255,128,57,'+(.038+light*.075)+')';c.fill(path);
   for(const [size,opacity] of [[16,.12],[7,.29],[3,.75]]){
    c.lineWidth=size;c.strokeStyle=edge(60,opacity*(.18+light*1.23));c.stroke(path)
   }
   c.lineWidth=1.25+light*1.5;
   c.strokeStyle=edge(74,.42+light*.58);c.stroke(path);
   if(light>.18){
    c.strokeStyle='rgba(255,255,255,'+(light-.18)+')';c.lineWidth=1.6;c.stroke(path)
   }
  }
 }
 return (g,w,light)=>{
  const {x,span}=tiles.get(w),y=Math.round(light/.72*steps)*height;
  g.drawImage(atlas,x,y,span,height,-span/2,-height/2,span,height)
 }
}
function projectKeys(state,age){
 const g=state.plane;
 const vertical=innerWidth>innerHeight;
 const ratio=state.canvas.clientWidth*.4/Math.max(1,state.canvas.clientHeight);
 g.clearRect(0,0,2000,800);
 const surface=(x,y)=>102+154*y+(3.35-.54*y)*x*x+.027*x**4+
    9*Math.sin(x*.66+y*.84-age*.0022)+4*Math.cos(x*1.14+age*.0017);
 const waves=presses.flatMap(([time,id])=>{
  const dt=age-time;
  return dt>=0&&dt<2600?[{...origins.get(id),dt}]:[]
 });
 g.drawImage(state.halo,-100,40,2200,870);
 g.fillStyle='#ffc589';
 for(let i=0;i<450;i++){
  const x=i*137.51%2000,y=(i*91.67-age*(.008+i%5*.006)+1600)%800;
  g.globalAlpha=.29+.26*Math.sin(i+age*.003);
  g.fillRect(x,y,i%4===0?3:1.6,1.6)
 }
 g.globalAlpha=1;
 for(const {id,u,v,width} of holoKeys){
  if(!vertical&&v===3)continue;
  const pitch=129+12*v,x=1000+u*pitch,y=surface(u,v),w=pitch*(width-.068),h=142;
  const slope=(surface(u+.05,v)-surface(u-.05,v))/(.1*pitch);
  let light=0,hit=0;
  for(const wave of waves){
   const distance=Math.hypot(wave.u-u,wave.v-v);
   const delay=wave.dt-distance*148;
   if(delay<0)continue;
   const intensity=.72*smooth(delay/165)*(1-smooth((delay-165)/485));
   light=Math.max(light,intensity*Math.exp(-.165*distance));
   if(distance===0)hit=Math.max(hit,intensity)
  }
  g.save();g.translate(x,y+hit*5);g.transform(1,slope,u*.074,1,0,0);
  const alpha=1-.91*smooth((Math.abs(u)-4.8)/2.4);
  g.globalAlpha=alpha;
  if(light>.005){
   g.globalAlpha=alpha*.66*light;g.drawImage(state.glow,-163,-172,326,344);g.globalAlpha=alpha
  }
  state.paintKey(g,w,light);
  if(hit>.005){
   g.beginPath();g.roundRect(-w/2,-h/2,w,h,19);
   g.fillStyle='rgba(255,128,57,'+(hit*.14)+')';g.fill()
  }
  g.scale(1,Math.min(1,ratio));
  if(vertical){g.rotate(-Math.PI/2);g.scale(1.19,1.19)}
  g.fillStyle='rgba(255,223,177,'+(.69+light*.31)+')';
  g.font='500 '+(id.length===1?43:26)+'px Menlo,monospace';
  g.textBaseline='middle';g.textAlign='center';g.fillText(id,0,1);
  g.restore()
 }
 scanProjection(state,age)
}
function scanProjection(state,age){
 const {g,plane}=state;
 const src=plane.canvas;
 age*=.45;
 g.clearRect(0,0,2000,800);
 // Two moving interference bands displace narrow strips of the complete projection.
 const band=(age*.24+60)%760-65,other=610-(age*.159)%650;
 for(let y=0;y<800;){
  const a=Math.exp(-(((y-band)/31)**2)),b=Math.exp(-(((y-other)/16)**2));
  const strength=a+.67*b;
  const h=strength>.035?4:24;
  const dx=1.4*Math.sin(y*.055+age*.004)+strength*(7*Math.sin(y*.26-age*.041)+3*Math.sin(y*4.7+age*.035));
  g.drawImage(src,0,y*src.height/800,src.width,h*src.height/800,dx,y,2000,h);
  if(strength>.12){
   g.globalAlpha=.34*strength;
   g.drawImage(src,0,y*src.height/800,src.width,h*src.height/800,-dx*1.45,y,2000,h);g.globalAlpha=1
  }
  y+=h
 }
 g.save();g.globalCompositeOperation='source-atop';
 g.fillStyle='#24100c50';g.fill(state.scanLines);
 g.restore();
 for(const cy of [band,other]){
  for(let j=0;j<7;j++){
   const y=cy+(j-3)*5.1,x=1000+745*Math.sin(j*37+cy*.009)+26*Math.sin(age*.046+j);
   const w=72+125*(.5+.5*Math.sin(j*7+age*.014));
   const line=g.createLinearGradient(x-w,y,x+w,y);
   line.addColorStop(0,'#ffbc8100');line.addColorStop(.52,'#fff7e5');line.addColorStop(1,'#ffbc8100');
   g.fillStyle=line;g.globalAlpha=(.25+.13*Math.sin(age*.013+j))*smooth((y-55)/110);
   g.fillRect(x-w,y,w*2,j%3===0?2:1)
  }
 }
 g.globalAlpha=1
}
function drawBoard(age){
 const state=firstState;
 if(!state||!state.canvas.isConnected)return;
 projectKeys(state,age);
 for(let i=0;i<say.length;i++){
  const u=clamp01((age-strikeTimes[i]-24)/155),cell=state.cells[i];
  if(state.ink[i]===u)continue;
  cell.style.opacity=u;cell.style.transform='translate3d(0,'+((1-u)*.23)+'em,0)';state.ink[i]=u
 }
 const drawn=strikeTimes.filter(t=>age>t+25).length;
 if(state.length!==drawn){state.length=drawn;state.caret.style.transform='translateX('+drawn+'ch)'}
 if(age>=recollectAt&&!remembered)recallFirst();
}
function recallFirst(){
 if(remembered||key!=='first')return;
 firstState.ignition=liveNow();remembered=true;
 const el=$('.type-stage');el.classList.add('submitted');

 $('.board').inert=true;
 $('.boot-text').setAttribute('aria-hidden','true');
}
// Track the actual gesture. The last stretch always plays through, even on a fast swipe.
function reachFirst(amount){
 const state=firstState;
 if(!state||state.inscribed||reduce.matches)return;
 stopTour();
 state.reach=clamp01(amount);
 if(state.reach>=1){inscribeFirst();return}
 if(state.glide)return;
 let lastFrame=performance.now();
 function glide(now){
  if(state!==firstState||state.inscribed)return;
  const target=state.reach*.88;
  state.progress+=(target-state.progress)*(1-Math.exp(-(now-lastFrame)/145));
  lastFrame=now;
  state.canvas.closest('.type-stage').style.setProperty('--reach',state.progress);
  state.glide=Math.abs(target-state.progress)>.001?requestAnimationFrame(glide):0
 }
 state.glide=requestAnimationFrame(glide)
}
function inscribeFirst(){
 if(key!=='first'||!firstState||firstState.inscribed)return;
 if(!remembered){drawBoard(enterAt+160);recallFirst()}
 const el=$('.type-stage');
 const wait=reduce.matches||filmSeeking||tour?0:Math.max(0,430-(liveNow()-firstState.ignition));
 const duration=reduce.matches?0:Math.round(1040-770*firstState.progress);
 el.style.setProperty('--start',wait+'ms');
 el.style.setProperty('--closing',duration+'ms');
 el.style.setProperty('--burst',(wait+duration)+'ms');
 el.style.setProperty('--wait',(wait+duration+870)+'ms');
 firstState.ignoreUntil=liveNow()+wait+duration+510;
 el.classList.add('inscribed');
 firstState.inscribed=true;
 lightFingers(firstState,wait+duration);
 launchPaper(firstState,wait+duration);
 $('.recollect').inert=false;
 $('.recollect').setAttribute('aria-hidden','false')
}
function firstScene(){
 const canvas=$('.board canvas');
 remembered=false;
 firstState={canvas,reach:0,progress:0,cells:all('.typed b'),ink:[],length:-1,caret:$('.caret')};
 $('.recollect').inert=true;
 if(reduce.matches){
  firstState.length=say.length;recallFirst();inscribeFirst();return
 }
 // Scale the offscreen keyboard, its interference strips and the display together.
 const density=Math.min(.87,Math.max(.57,innerWidth/1820));
 canvas.width=Math.round(2000*density);canvas.height=Math.round(800*density);
 firstState.plane=canvas.cloneNode().getContext('2d');firstState.g=canvas.getContext('2d');
 for(const ctx of [firstState.plane,firstState.g])ctx.scale(canvas.width/2000,canvas.height/800);
 firstState.halo=keyLight('#fa64262e');firstState.glow=keyLight('#ff6420');
 firstState.paintKey=warmKeys||(warmKeys=keyEdges());firstState.scanLines=new Path2D();
 for(let y=0;y<800;y+=5)firstState.scanLines.rect(0,y,2000,1.5);
 drawBoard(0)
}
function stopScene(){
 stopFestival();
 performanceScene=null;
 cancelAnimationFrame(clockRAF);clockRAF=null;
 cancelAnimationFrame(bootRAF);bootRAF=0;bootProgress=bootTarget=bootScroll=0;
 cancelAnimationFrame(waking);waking=null;
 cancelAnimationFrame(firstState?.sparkRAF);
 cancelAnimationFrame(firstState?.paperRAF);
 firstState=null;ringState=null;streamState=null;
}
function activeFrame(ms){
 if(performanceScene)performanceScene.draw(ms);
 else if(key==='cover')drawOrbit(ms);
 else if(key==='first'){
  if(!remembered)drawBoard(ms);
  if(!filmSeeking&&!tour&&!tourPaused&&remembered&&!firstState.inscribed&&ms>=inscriptionTime+280)inscribeFirst();
  if(filmSeeking&&firstState?.drawPaper)firstState.drawPaper(ms-inscriptionTime-firstState.paperDelay);
  if(filmSeeking&&firstState?.drawSparks)firstState.drawSparks(ms-inscriptionTime-firstState.sparkDelay)
 }
 else if(key==='rhythm')drawRays(ms);
 else if(key==='topics')drawStream(ms);
}
function sceneClock(){
 cancelAnimationFrame(clockRAF);
 clockStart=liveNow();
 if(key==='first')firstScene();
 orbitItems=key==='cover'?Array.from(stage.querySelectorAll('.sleeve')):[];
 if(orbitItems.length)drawOrbit(0);
 if(filmSeeking)return;
 if(reduce.matches){activeFrame(key==='cover'?0:7000);return}
 if(!performanceScene&&!['cover','first','rhythm','topics'].includes(key))return;
 function update(){
  if(!document.hidden&&!drawer.open&&!directory.open&&clockHold===null)activeFrame(liveNow()-clockStart);
  if(key==='first'&&firstState?.inscribed){clockRAF=null;return}
  clockRAF=requestAnimationFrame(update)
 }
 clockRAF=requestAnimationFrame(update)
}
function setFirstFrame(ms){
 if(key!=='first')return;
 drawBoard(ms);
}
