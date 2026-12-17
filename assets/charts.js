// 365/366 samples set the envelope. Pause to inspect the unmodulated reading.
let ringState=null,streamState=null;
// Coordinates shared by the live backdrop and the 16:9 export.
function orbitSky(g,w,h,dark){
 g.save();g.scale(w/1600,h/900);
 const random=scatter(820);
 for(let i=0;i<320;i++){
  const x=random()*1600,y=random()*900;
  g.globalAlpha=.22+random()*.66;
  circle(g,x,y,.35+random()*1.25,dark?'#fff5cd':'#863a21')
 }
 g.globalAlpha=1;
 for(const [x,y,k] of [[113,228,15],[1434,665,18],[1274,166,9],[264,701,9],[81,629,6],[1502,239,6]]){
  glimmer(g,x,y,k,dark?'#fff3c9':'#bd512d')
 }
 const colors=['#ff7048','#ffac49','#fff1ac','#73efdb','#81a8ff'];
 for(let i=0;i<2;i++){
  g.save();
  if(i){g.translate(1600,964);g.rotate(Math.PI)}

  for(let n=0;n<17;n++){
   const j=n-6;
   g.beginPath();g.moveTo(-80,522+j*20);
   g.bezierCurveTo(64,816+j*11,383,908-j*4,770,556-j*2);
   const tone=colors[(n+4)%5],fade=g.createLinearGradient(0,0,700,0);
   fade.addColorStop(0,tone);fade.addColorStop(.42,tone+'dd');fade.addColorStop(.94,tone+'00');
   g.strokeStyle=fade;g.lineWidth=j>=0&&j<5?7:1.15;
   g.globalAlpha=j>=0&&j<5?.8:.4;

   g.stroke()
  }
  g.restore()
 }
 g.restore()
}
function orbitPlate(g,dark){
 const tau=Math.PI*2;
 function disk(r,paint){circle(g,0,0,r,paint)}
 const steel=g.createConicGradient(-.36,0,0);
 const colors=['#495178','#effcfc','#92abcb','#454469','#fcd6af','#fff9ec','#9d93b1','#332f59','#7489b8','#f3ffff','#9691b5','#fff1bd','#945f62','#495178'];
 colors.forEach((v,i)=>steel.addColorStop(i/(colors.length-1),v));
 g.save();
 disk(217,steel);disk(213,'#211d37');disk(201,steel);disk(197,'#191931');
 disk(194,steel);disk(167,dark?'#14132b':'#ffedcb');
 const surface=g.createRadialGradient(-46,-77,0,0,0,166);
 [dark?'#353157':'#fff9e2',dark?'#11142e':'#ffedca',dark?'#292143':'#ffd78b'].forEach((v,i)=>surface.addColorStop(i/2,v));
 disk(161,surface);
 for(let i=0;i<13;i++){
  g.strokeStyle=i%2?'#ffffff51':'#0a0c3088';g.lineWidth=.85;g.beginPath();g.arc(0,0,168+i*2,0,tau);g.stroke()
 }
 disk(188,dark?'#141831':'#fff6db');
 disk(153,surface);
 for(let r=112;r<153;r+=3){
  g.strokeStyle=dark?'#9288cc21':'#95514021';
  g.lineWidth=.85;g.beginPath();g.arc(0,0,r,0,tau);g.stroke()
 }
 g.restore()
}
function orbitLaunch(point){
 const b=film.querySelector('.dial').getBoundingClientRect();
 const bridge=document.createElement('div');
 bridge.className='orbit-flash';bridge.setAttribute('aria-hidden','true');
 bridge.style.left=(b.left+b.width/2)+'px';bridge.style.top=(b.top+b.height/2)+'px';
 bridge.style.width=b.width*.52+'px';
 bridge.innerHTML='<i></i><i></i><i></i><b></b>';
 document.body.append(bridge);
 const dx=point.left+point.width/2-b.left-b.width/2,dy=point.top+point.height/2-b.top-b.height/2;
 const ease='cubic-bezier(.36,0,.2,1)';
 bridge.lastChild.animate([{transform:'translate('+dx+'px,'+dy+'px) scale(.36)',opacity:1},
  {transform:'translate(0,0) scale(1.4)',opacity:1,offset:.49},{transform:'translate(0,0) scale(.25)',opacity:0}],{duration:1060,easing:ease,fill:'both'});
 [...bridge.querySelectorAll('i')].forEach((el,i)=>el.animate([
  {transform:'scale(.02)',opacity:0},{opacity:1,offset:.28},{transform:'scale(1.08)',opacity:0}
 ],{duration:620,delay:350+i*59,fill:'both',easing:'ease-out'}));
 return bridge
}

function ring(){
 const sky=film.querySelector('.orbit-sky')||document.createElement('canvas');
 sky.className='orbit-sky';sky.setAttribute('aria-hidden','true');
 if(!sky.isConnected)film.prepend(sky);
 const tone=stage.hasAttribute('data-dark');
 if(sky.tone!==tone){
  sky.width=1600;sky.height=900;sky.tone=tone;
  orbitSky(sky.getContext('2d'),1600,900,tone)
 }
 const el=$('.dial canvas'),n=f.calendar.length;
 const start=(Date.parse(f.streak.start)-Date.UTC(f.year,0,1))/86400000;
 const dark=stage.hasAttribute('data-dark'),ink=dark?'#fff5d9':'#2a2120',accent=dark?'#ff9a58':'#312346';
 const red=dark?'#9aeadd':'#cc361c';
 const which=i=>new Date(Date.UTC(f.year,0,i+1)).getUTCMonth();
 const max=Math.max(...f.calendar,1),rows=[],groups=new Map();
 const side=Math.min(1640,Math.ceil(el.parentElement.clientWidth*Math.min(devicePixelRatio+0.45,2.2)));
 el.width=el.height=side;
 // Keep the original dial as the month hit area. Only the spectrum extends beyond it.
 let spectrum=el.parentElement.querySelector('.spectrum');
 if(!spectrum){
  spectrum=document.createElement('canvas');spectrum.className='spectrum show';
  spectrum.setAttribute('aria-hidden','true');el.after(spectrum)
 }
 const wide=innerWidth>innerHeight;
 const scale=Math.min(side,1070)/840;
 spectrum.width=Math.round(scale*(wide?1680:840));
 spectrum.height=Math.round(scale*(wide?1008:840));
 const waveContext=spectrum.getContext('2d');
 waveContext.setTransform(scale,0,0,scale,spectrum.width/2,spectrum.height/2);
 const rayInk=waveContext.createRadialGradient(0,0,218,0,0,555);
 const palette=dark?['#ffde90','#a7e7d5','#70e7df','#a4c5fc','#ffa3a2']:['#a72018','#dc3014','#f34e1c','#da3d34','#8f2e55'];
 palette.forEach((tone,i)=>rayInk.addColorStop([0,.14,.42,.73,1][i],tone));
 const dial=el.parentElement,unit=840/dial.clientWidth;
 const wing=Math.min(810,innerWidth*unit*.41);
 // Use layout coordinates so the entrance animation cannot skew the clearances.
 const margins=[dial.previousElementSibling,dial.nextElementSibling].map(note=>{
  const dx=Math.abs(note.offsetLeft+note.offsetWidth/2-dial.offsetLeft-dial.clientWidth/2);
  return {near:(dx-note.offsetWidth/2)*unit-30,halfHeight:note.offsetHeight*unit/2+28}
 });
 // The plate itself is static. The moving hands share the transparent spectrum layer.
 const base=el;
 const g=base.getContext('2d');g.translate(side/2,side/2);g.scale(side/840,side/840);
 orbitPlate(g,dark);
 function point(i,r){return [Math.sin(i*TAU/n)*r,-Math.cos(i*TAU/n)*r]}
 function stroke(a,b,color,width){
  g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineWidth=width;g.strokeStyle=color;g.stroke()
 }
 for(let i=0;i<n;i++){
  const v=f.calendar[i],m=which(i),lit=m===month,hot=i>=start&&i<start+f.streak.days;
  g.globalAlpha=hot?1:.22;
  stroke(point(i,199),point(i,hot?216:211),hot?accent:ink,3.8);
  if(!i||m!==which(i-1)){
   g.globalAlpha=1;
   const tick=point(i+(dayMonths[m].end-i)/2,172);
   if(lit){g.fillStyle=accent;g.beginPath();g.arc(...tick,14,0,TAU);g.fill()}
   g.font='bold 19px "Helvetica Neue",sans-serif';g.textAlign='center';g.textBaseline='middle';
   g.fillStyle=lit?(dark?'#121633':'#fffbe0'):ink;
   g.fillText(pad(m+1),...tick)
  }
  const ang=i*TAU/n,ray={x:Math.sin(ang),y:-Math.cos(ang),amt:Math.sqrt(v/max),a:ang,hot};
  // Let the peaks project beyond the month marks. The side labels have their own clearances.
  let limit=wide?1/Math.hypot(ray.x/wing,ray.y/(ray.y<0?484:426)):406;
  const {near,halfHeight}=margins[ray.x<0?0:1];
  if(wide&&Math.abs(ray.x)>.01){
   const entry=near/Math.abs(ray.x);
   limit-=Math.max(0,limit-entry)*smooth((halfHeight-entry*Math.abs(ray.y)+60)/60)
  }
  if(wide&&ray.y>0)limit=Math.min(limit,innerHeight*.326*unit/ray.y);
  ray.range=Math.max(0,limit-232);
  rows.push(ray);
  const color=lit?ink:v?(wide?rayInk:red):dark?'#485777':'#bf873a';
  if(!groups.has(color))groups.set(color,{lit,color,rays:[]});
  groups.get(color).rays.push(ray)
 }
 const firstAngle=(start-.42)*TAU/n-Math.PI/2,span=(f.streak.days-.16)*TAU/n;
 if(wide){
  g.save();
  g.strokeStyle=dark?'#a3eee7':'#7b3f19';
  for(const r of [253,304,358]){
   g.lineWidth=1;g.globalAlpha=.14;g.setLineDash([2,5]);
   g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()
  }
  g.restore()
 }
 g.save();
 for(const [r,a] of [[152,.45],[156,.63],[186,.55],[194,.81],[201,.64],[216,.9]]){
  g.globalAlpha=a;g.lineWidth=1;g.strokeStyle=dark?'#ffeac9':'#7f4828';
  g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()
 }
 for(let i=0;i<120;i++){
  const a=i*TAU/120,dx=Math.cos(a),dy=Math.sin(a),long=i%10===0;
  g.globalAlpha=long?1:.64;
  stroke([dx*185,dy*185],[dx*(long?197:191),dy*(long?197:191)],'#14182c',long?2.8:1.4)
 }
 g.restore();
 g.globalAlpha=1;g.beginPath();g.arc(0,0,206,firstAngle,firstAngle+span);
 g.strokeStyle=accent;g.lineWidth=16;g.stroke();
 const firstDraw=!ringState;
 ringState={waveContext,g:waveContext,side,base,groups,rows,accent,firstAngle,span,paused:ringState?.paused||false,hover:null};
 if(!firstDraw||reduce.matches)drawRays(6000);
 function indexAt(e){
  const b=el.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
  return {x,y,radius:Math.hypot(x,y)/b.width,day:Math.round((Math.atan2(x,-y)/TAU+1)%1*n)%n}
 }
 const hint=dial.querySelector('.day-hint');
 function highlight(day){
  hint.hidden=day===null;
  if(ringState.hover===day)return;
  ringState.hover=day;ringState.staticDrawn=false;
  drawRays(liveNow()-clockStart)
 }
 hint.hidden=true;
 // The data can extend outside the square dial. The complete visible ray is interactive.
 const within=(i,r)=>r<=.502||r*840<=rows[i].end+10;
 el.onpointermove=spectrum.onpointermove=e=>{
  if(e.pointerType!=='mouse'||tour)return;
  const {x,y,day,radius}=indexAt(e);
  spectrum.classList.toggle('interactive',within(day,radius));
  if(radius<.24||!within(day,radius)){highlight(null);return}
  hint.textContent=dayReading(day);
  hint.style.left='calc(50% + '+x+'px)';
  hint.style.top='calc(50% + '+y+'px)';
  hint.classList.toggle('under',e.clientY<72);
  highlight(day)
 };
 el.onpointercancel=el.onpointerleave=spectrum.onpointercancel=spectrum.onpointerleave=()=>{if(ringState)highlight(null)};
 el.onclick=spectrum.onclick=e=>{
  const {day,radius}=indexAt(e);
  if(!within(day,radius))return;
  stopTour();hint.hidden=true;
  if(radius<.185){openCalendar();return}
  if(radius<.238){pick(which(day));return}
  pick(which(day),day)
 }
}
function drawRays(ms,state=ringState){
 if(!state)return;
 const {g,side,base,groups,rows,accent,paused}=state;
 const still=reduce.matches||paused,t=ms/1000;
 if(still&&state.staticDrawn)return;
 state.staticDrawn=still;
 if(state.print){
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,side,side);g.drawImage(base,0,0,side,side)
 }else if(!still&&t<.8&&state.hover===null)return;
 const ctx=state.waveContext;
 ctx.clearRect(-841,-505,1682,1010);
 for(const {rays,lit,color} of groups.values()){
  ctx.globalAlpha=month<0||lit?1:.32;ctx.strokeStyle=color;ctx.lineWidth=lit?3.9:3.1;ctx.lineCap='round';ctx.beginPath();
  for(const r of rays){
   const {x,y,amt,a}=r;
   const phase=Math.pow(.5+.5*Math.cos(3*a-3.6*t),3);
   const beat=.5+.5*Math.sin(9*a-5.65*t+.7*Math.cos(3.72*t+18*a));
   const ripple=.5+.5*Math.cos(23*a+4.3*t+1.4*Math.sin(7*a-3*t));
   const wave=still?1.02:.54+.88*phase+.55*beat+.28*ripple;
   const start=still?1:smooth((t-.83-a*.14)*2.12);
   const end=220+(10+r.range*Math.tanh(amt*wave*1.38))*start;
   if(!state.print)r.end=end;
   ctx.moveTo(x*220,y*220);ctx.lineTo(x*end,y*end)
  }
  if(stage.hasAttribute('data-dark')&&(month<0||lit)){
   const opacity=ctx.globalAlpha;
   ctx.globalAlpha=opacity*.14;ctx.lineWidth=8;ctx.stroke();
   ctx.globalAlpha=opacity;ctx.lineWidth=lit?3.9:3.1
  }
  ctx.stroke()
 }
 g.globalAlpha=1;
 if(state.hover!==null){
  const {x,y,end}=rows[state.hover];
  ctx.globalAlpha=1;
  ctx.strokeStyle=stage.hasAttribute('data-dark')?'#161f32':'#fff3d4';ctx.lineWidth=11;
  ctx.beginPath();ctx.moveTo(219*x,219*y);ctx.lineTo(x*end,y*end);ctx.stroke();
  ctx.strokeStyle=accent;ctx.lineWidth=5;ctx.stroke();
  ctx.fillStyle=accent;ctx.beginPath();ctx.arc(x*end,y*end,6,0,TAU);ctx.fill()
 }
 if(!still&&t>=.94){
  const hot=state.firstAngle,arc=state.span;
  const beam=(t/2.95)%1;
  g.strokeStyle='#ff7428';g.lineWidth=10;g.beginPath();
  g.arc(0,0,206,hot+Math.max(0,beam-.36)*arc,hot+beam*arc);g.stroke();
  g.fillStyle='#ffedaa';g.beginPath();g.arc(Math.cos(hot+beam*arc)*206,Math.sin(hot+beam*arc)*206,5.2,0,TAU);g.fill();
  const a=t*.93-Math.PI/2;
  g.lineWidth=3.6;g.strokeStyle=accent;g.beginPath();g.arc(0,0,190,a-.33,a);g.stroke();
  g.fillStyle=accent;g.beginPath();g.arc(Math.cos(a)*190,Math.sin(a)*190,5.8,0,TAU);g.fill()
 }
}
function calendarCenter(m){
 const n=m<0?f.days:f.months[m];
 const next=(offset,title,icon)=>btn('month'+((m+offset+12)%12),icon,'month-shift','aria-label="'+title+'"');
 return '<div class="radialValue" style="--digits:'+String(n).length+'">'+number(n)+'<b>'+(m<0?L('天','days'):L('条','prompts'))+'</b></div><p>'+(m<0?L('你和 Agent 说过话','with AI'):
  next(-1,L('上个月','Previous month'),'‹')+monthLabel(m,false,' ')+L('的输入','')+next(1,L('下个月','Next month'),'›'))+'</p>'+
 '<div class="monthActions">'+(m<0?btn('month0',L('按月看','Months'),'link nextMonth'):btn('month-1',L('回全年','Year'),'link resetMonth'))+
 btn('days',L('逐日看 ↗','Days ↗'),'link day-list','aria-haspopup="dialog"')+'</div>'
}
function pick(m,day=null){
 const focus=$('#center').contains(document.activeElement)?document.activeElement.getAttribute('aria-label'):null;
 month=m;selectedDay=day;
 $('#center').innerHTML=calendarCenter(m);
 if(focus)$('#center').querySelector('[aria-label="'+focus+'"]')?.focus({preventScroll:true});
 const notes=monthNotes(m);
 all('.edge-note').forEach((e,i)=>e.innerHTML=notes[i]);
 $('.calendar-story').innerHTML=calendarStory(m);
 ring()
}
function typeLength(name){
 return Math.ceil(Array.from(name).reduce((sum,c)=>sum+(/[^ -~]/.test(c)?1.91:/[MW]/.test(c)?1.44:1),0))
}
function diskLabel(a,i){
 // The two visible edges are also targets when another disk is in front.
 return '<span class="media">'+art('floppy')+'<span class="spine" style="--len:'+typeLength(a.name)+'">'+esc(a.name)+'</span><span class="disk-sticker sticker'+i+'">'+
 '<b class="disk-title" style="--len:'+Math.max(typeLength(a.name),7)+'">'+esc(a.name)+'</b>'+
 '<span class="disk-pattern"></span><span class="disk-foot"><span>NO. '+pad(i+1)+'</span><span>'+fmt(a.count)+' '+L('条','prompts')+'</span></span></span></span>'
}
function selectAgent(i){
 const changed=focusIndex>=0;
 focusIndex=i;
 const list=all('.disk'),n=list.length,a=rankData(rankingModel)[i];
 list.forEach((el,j)=>{
  // Fan outward around the selected disk. Keep rank independent of stacking order.
  const rel=(j-i+n)%n;
  el.dataset.place=rel===0?'front':rel===1?'middle':'back';
  el.setAttribute('aria-pressed',j===i)
 });
 $('#agentName').textContent=a.name;
 $('#agentName').style.setProperty('--len',Math.max(6,typeLength(a.name)));
 const rank=rankData(rankingModel).findIndex(v=>v.count===a.count)+1;
 $('#rank').textContent=i===0?(rankingModel?L('最常用的模型','Top model'):words.partners):L('按输入次数排名第 ','Rank # ')+rank+L(' 的','  · ')+(rankingModel?L('模型','Model'):L('搭档','Agent'));
 $('#detail').textContent=(!rankingModel&&s.lines.band)||fmt(a.count)+L(' 条输入 · ',' prompts · ')+a.days+L(' 天 · 占',' days · ')+(english?pct(a.count,rankingModel?identified:f.count)+(rankingModel?' of known prompts':' of all prompts'):(rankingModel?'已识别输入':'全年输入')+' '+pct(a.count,rankingModel?identified:f.count));
 if(changed&&!reduce.matches){
  for(const node of all('.cast-copy h1,.cast-copy .ui-detail')){
   node.animate([{opacity:.14,transform:'translateY(.15em)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'})
  }
 }
 if(rankingModel)$('#detail').insertAdjacentHTML('beforeend','<small>'+L('模型可识别','Identified')+' '+fmt(identified)+' / '+fmt(f.count)+' '+L('条','prompts')+'</small>');
}
function selectProject(i){
 const list=all('.slip');
 focusIndex=i;
 list.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
 $('#detail').textContent=s.lines.projects||[
  L('只打开过一天的，占 ','Single-day projects: ')+Math.round(100*f.newProjects/f.projects)+L('%。','%.'),
  L('其中 ','You revisited ')+f.returned+L(' 个，你又回去过。',' projects.'),
  f.favoriteSpan?L('第一次和最后一次输入，相隔 ','First to last prompt: ')+f.favoriteSpan+L(' 天。',' days.'):L('你在这里留下了 ','You sent ')+fmt(f.favoriteCount)+L(' 条输入。',' prompts.')
 ][i];
}
function railData(){
 if(key==='long')return [[L('这段对话','This chat'),f.longest],[L('其余对话','Other chats'),f.count-f.longest]].filter(([,n])=>n);
 return Object.entries(f[key].agents).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[f.agents[k].name,v])
}
const railColors=['#ff7046','#ffe8b6','#76e4d7','#9baaff','#fa9cbe','#7cdecd'];
function minDot(v){return Math.min(10,Math.max(2.5,v*.34))}
function railScene(){
 const data=railData(),n=data.length,long=key==='long',sum=long?f.count:f[key].count;
 const when=long?L('最长的一次对话','Longest chat'):date(f[key].date);
 const copy=long?L('同一段对话里，你发了 ','In one chat, you sent ')+fmt(f.longest)+L(' 条消息。',' prompts.'):key==='peak'?L('你一天最多发过 ','Your daily high was ')+fmt(sum)+L(' 条消息。',' prompts.'):L('你给 ','Across ')+n+L(' 个搭档发了 ',' agents, you sent ')+fmt(sum)+L(' 条消息。',' prompts.');
 const marks=data.slice(0,6).map(([name,v],i)=>{
  const share=v/sum;
  return btn('rail'+i,'<span class="rivet"></span><b style="--label:'+typeLength(name)+'">'+esc(name)+'</b><strong>'+fmt(v)+'</strong>','waypoint r'+i,
  'style="--color:'+railColors[i%6]+';--angle:'+[-11,10,9,-9][i%4]+'deg" title="'+(share*100).toFixed(1)+'%"')
 }).join('');
 const balance=data.map(([name,v],i)=>btn('rail'+i,'','part','aria-label="'+esc(name)+' '+fmt(v)+'" style="--color:'+railColors[i%6]+';width:'+v/sum*100+'%"')).join('');
 // Parallel wires share the same x coordinates. Stroke thickness is strictly proportional to the input count.
 let y=0;
 const tracks=data.map(([name,v],i)=>{
  const thick=v/Math.max(sum,1)*74,depth=y+thick/2;y+=thick+Math.min(8,32/Math.max(1,n-1));
  const wave='M-10 '+(628+depth)+'C260 '+(569+depth)+' 373 '+(797+depth)+' 719 '+(780+depth)+'S1135 '+(532+depth)+' 1455 '+(609+depth);
  return '<g data-do="rail'+i+'" class="wire" style="--color:'+railColors[i%6]+'"><title>'+esc(name)+' · '+v+'</title><path d="'+wave+'" stroke-width="'+thick+'" pathLength="1"/><path d="'+wave+'" stroke-width="'+Math.max(thick,9)+'" stroke="transparent"/><circle class="packet" r="'+minDot(thick)+'"><animateMotion dur="'+(2.2+i*.57)+'s" begin="-'+i*.69+'s" repeatCount="indefinite" path="'+wave+'"/></circle></g>'
 }).join('');
 return '<div class="paths '+(n>6?'lineup':'')+' n'+Math.min(n,6)+'">'+sheet('tracks show',tracks)+
  '<div class="waypoints show">'+marks+'</div><div class="cross">'+art('star','burststar')+'<h1>'+when+'</h1><p class="late">'+line(copy)+'</p><div class="balance show">'+balance+'</div><p id="detail" class="ui-detail late"></p>'+(n>6?btn('lineup',L('查看全部 ','All ')+n+L(' 个搭档 →',' agents →'),'link all-rails late'):'')+'</div></div>'
}
function selectRail(i){
 const data=railData(),sum=key==='long'?f.count:f[key].count;
 focusIndex=focusIndex===i?-1:i;
 for(const selector of ['.waypoint','.part','.wire']){
  all(selector).forEach((el,j)=>{
   el.classList.toggle('dim',focusIndex>=0&&j!==focusIndex);
   el.classList.toggle('chosen',focusIndex===j);
   el.setAttribute('aria-pressed',focusIndex===j)
  })
 }
 $('#detail').textContent=focusIndex<0?'':data[i][0]+L(' 占',' · ')+(key==='long'?L('全年','annual '):L('当天','daily '))+L('输入的 ','share: ')+(100*data[i][1]/sum).toFixed(1)+'%';
}
// Smooth each nonnegative layer independently, then stack identical boundaries.
// Zero months remain at zero. Samples never cross, overshoot, or change the totals.
function streamSamples(values){
 const slope=values.map((v,i)=>{
  if(!i||i===11)return 0;
  const prev=v-values[i-1],next=values[i+1]-v;
  return prev*next>0?2*prev*next/(prev+next):0
 });
 return Array.from({length:265},(_,idx)=>{
  const i=Math.min(10,Math.floor(idx/24)),u=idx/24-i,v=1-u;
  return values[i]*v*v*(1+2*u)+slope[i]*u*v*v+values[i+1]*u*u*(1+2*v)-slope[i+1]*u*u*v
 })
}
const streamColor=['#ffbf54','#65dcb8','#8598fb','#ff8873','#b58bd7','#94d0d9','#f9b98b','#8872c4','#e477ae','#5fbee4','#ffb4ac','#c2d976'];
const topicInk=i=>streamColor[i%streamColor.length];
function printedInks(base){
 // Paint opaque colours. Blending the nested paths directly changes their hues.
 return streamColor.map(hex=>{
  const channels=base.map((v,j)=>Math.round(v*.14+parseInt(hex.slice(1+j*2,3+j*2),16)*.86));
  return 'rgb('+channels.join(',')+')'
 })
}
const shade=printedInks([23,31,52]),tint=printedInks([245,230,210]);
function soloRiver(allow){
 const s=streamState;if(!s)return;
 const next=allow??!s.solo;
 if(next===s.solo)return;
 s.solo=next;s.from=s.z;s.since=s.last;s.staticDrawn=false;
 const btn=$('[data-do="zoom"]');
 if(btn){btn.setAttribute('aria-pressed',s.solo);btn.textContent=s.solo?L('看全部话题','All topics'):L('只看这条','Isolate')}
 s.clearGuide();renderTopicScale();
 if(reduce.matches||s.paused||s.read)drawStream(s.last)
}
function river(){
 const [name,info]=topics[topic],sum=a=>a.reduce((x,y)=>x+y,0);
 $('#subject').textContent=name;
 const chooser=film.querySelector('.subject-button');
 if(chooser)chooser.setAttribute('aria-label',name+L('，查看全部话题',', show all topics'));
 film.style.setProperty('--topic-ink',topicInk(topic));
 const half=(text,v)=>'<span><small>'+text+'</small><b>'+fmt(v)+'</b><em>'+L('次','')+'</em></span>';
 $('#halves').innerHTML=half(L('上半年','Jan–Jun'),sum(info.months.slice(0,6)))+
   '<i aria-hidden="true"></i>'+half(L('下半年','Jul–Dec'),sum(info.months.slice(6)));
 const canvas=film.querySelector('.river canvas'),region=canvas.parentNode;
 const prior=streamState;
 // Crossfade the previous arrangement where it is. Reuse its samples and breathe on the same beat.
 if(prior&&!reduce.matches){
  const before=canvas.cloneNode(false);
  before.className='river-afterimage';before.setAttribute('aria-hidden','true');
  before.getContext('2d').drawImage(canvas,0,0);
  region.querySelector('.river-afterimage')?.remove();canvas.after(before);
  const a=before.animate([{opacity:1},{opacity:0}],{duration:370,easing:'ease-out',fill:'both'});
  a.onfinish=()=>before.remove();
  for(const el of all('.subject h1,#halves b'))el.animate([{opacity:.22,transform:'translateY(.13em)'},{opacity:1,transform:'none'}],{duration:292,easing:'ease-out'})
 }
 const layers=prior?.layers||topics.map(([,a])=>streamSamples(a.months));
 const totals=layers[0].map((_,i)=>sum(layers.map(a=>a[i])));
 const peak=Math.max(...totals,1);
 const order=[topic,...layers.map((_,i)=>i).filter(i=>i!==topic)];
 const resize=()=>{
  const ratio=Math.min(devicePixelRatio,1.6);
  const width=Math.round(region.clientWidth*ratio),height=Math.round(region.clientHeight*ratio);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 };
 resize();
 const solo=!!streamState?.solo;
 const state=streamState={canvas,g:canvas.getContext('2d'),layers,order,peak,totals,
   solo,z:+solo,from:+solo,since:-1000,last:0,clock:null,soloPeak:Math.max(...layers[topic],1),
   paused:streamState?.paused||false,read:false,hover:null,edges:layers.map(()=>new Float32Array(265)),
   amp:new Float32Array(265),resize};
 function hit(e){
  const b=canvas.getBoundingClientRect(),x=clamp01((e.clientX-b.left)/b.width),y=Math.abs((e.clientY-b.top)/b.height-.5);
  const i=Math.round(x*264),m=Math.round(x*11);
  const at=order.findIndex(id=>state.edges[id][i]>0&&state.edges[id][i]>=y);
  return [at<0?-1:order[at],m,x*b.width,e.clientY-b.top]
 }
 const guide=$('.river-guide'),tip=$('#tip');
 state.clearGuide=()=>{
  tip.hidden=guide.hidden=true;
  if(state.hover!==null){state.hover=null;paintStream(state)}
  film.querySelector('.scale .marked')?.classList.remove('marked')
 };
 state.clearGuide();renderTopicScale();
 canvas.onpointermove=e=>{
  if(tour||tourPaused)return;
  state.read=true;state.clock=null;
  const [id,m,x,y]=hit(e);
  const pick=id<0?topic:id;
  if(state.hover!==pick){state.hover=pick;paintStream(state)}
  tip.style.setProperty('--pick',topicInk(pick));
  tip.textContent=topics[pick][0]+'　'+monthLabel(m,false,' ')+' · '+fmt(topics[pick][1].months[m])+L(' 次',' times');
  tip.hidden=guide.hidden=false;
  const margin=tip.offsetWidth/2+9;
  tip.style.left=Math.max(margin,Math.min(canvas.clientWidth-margin,x))+'px';tip.style.top=y-10+'px';
  guide.style.left='clamp(1px,'+100*m/11+'%,calc(100% - 2px))';
  all('.scale span').forEach((el,j)=>el.classList.toggle('marked',m===j));
  canvas.style.cursor=id<0?'default':'pointer'
 };
 canvas.onclick=e=>{
  const [id]=hit(e);if(id<0)return;
  stopTour();state.clearGuide();
  if(id===topic&&topics.length>1){soloRiver();return}
  topic=id;river()
 };
 canvas.onpointercancel=canvas.onpointerleave=()=>{state.read=false;state.clock=null;state.clearGuide()};
 drawStream(prior?.last||1600);state.clock=null
}
function drawStream(ms){
 if(!streamState)return;
 const s=streamState,{layers,order,edges,amp,peak}=s;
 // A held frame keeps both its pixels and its hit-test boundaries. Only an
 // explicit view change (resize, theme or solo) invalidates the cached frame.
 const held=s.read||s.paused||reduce.matches;
 if(held&&s.staticDrawn)return;
 if(s.staticDrawn){
  const delta=s.clock===null?0:Math.max(0,ms-s.clock);
  s.last+=delta
 }else if(!s.last)s.last=ms;
 s.clock=held?null:ms;
 s.staticDrawn=true;
 const z=s.z=held?+s.solo:s.from+(+s.solo-s.from)*smooth((s.last-s.since)/660);
 if(held){s.from=z;s.since=-1000}
 const high=peak*(1-z)+s.soloPeak*z;
 const t=s.last/1000;
 // One envelope per x, shared by all topics. A month's relative shares never change.
 for(let k=0;k<265;k++){
  const x=k/264;
  // A smooth gain curve raises quieter months without flattening the peaks.
  // All layers breathe together, preserving each topic's share at this x.
  const volume=s.totals[k]*(1-z)+layers[order[0]][k]*z;
  const phase=TAU*x*2-1.9*t;
  const swell=.86+.105*Math.cos(phase)+.035*Math.cos(phase*1.5+1.1*t);
  amp[k]=.48*swell/(high*Math.pow(.06+.94*volume/high,.59))
 }
 for(let j=0;j<order.length;j++){
  const id=order[j],a=layers[id],prior=j?edges[order[j-1]]:null,outer=edges[id];
  for(let k=0;k<265;k++){
   outer[k]=(prior?prior[k]:0)+a[k]*amp[k]*(j?1-z:1)
  }
 }
 paintStream(s)
}
function paintStream(s){
 const {g,canvas,z,order,edges,hover}=s;
 const w=canvas.width,h=canvas.height,mid=h/2;
 g.clearRect(0,0,w,h);
 const dim=stage.hasAttribute('data-dark'),quiet=dim?shade:tint;
 for(let j=order.length-1;j>=0;j--){
  const id=order[j],outer=edges[id];
  if(j&&z>.9999)continue;
  g.beginPath();
  for(let k=0;k<=264;k++)g.lineTo(k*w/264,mid-h*outer[k]);
  for(let k=264;k>=0;k--)g.lineTo(k*w/264,mid+h*outer[k]);
  g.closePath();
  const primary=id===(hover??order[0]);
  g.fillStyle=primary?topicInk(id):quiet[id%quiet.length];
  g.fill();g.lineWidth=primary?1.6:1;
  g.strokeStyle=primary?(dim?'#fff3ccad':'#543020b3'):(dim?'#10192788':'#3e2c2844');g.stroke()
 }
 if(z>.01){
  const a=edges[order[0]];
  // In the isolated view the hairlines follow the same symmetric envelope.
  g.save();g.globalAlpha=z*.65;g.strokeStyle='#283149';g.lineWidth=.96;
  for(let i=1;i<6;i++){
   g.beginPath();
   for(let k=0;k<=264;k++)g.lineTo(k*w/264,mid-h*a[k]*i/6);
   for(let k=264;k>=0;k--)g.lineTo(k*w/264,mid+h*a[k]*i/6);
   g.stroke()
  }
  g.globalAlpha=z;g.fillStyle='#271b33';
  for(let m=0;m<12;m++){
   const k=m*24;if(!a[k])continue;
   g.beginPath();g.arc(k*w/264,mid,Math.min(5,h*.013),0,TAU);g.fill()
  }
  g.restore()
 }
 g.strokeStyle=dim?'#fff5':'#fff3d2a3';g.lineWidth=1;g.beginPath();g.moveTo(0,mid);g.lineTo(w,mid);g.stroke()
}
