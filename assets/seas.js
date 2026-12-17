// Monthly charts. Both orientations interpolate the same twelve anchors, never the numbers.
const tideKeys=['total','input','output','cached'];
let tideNames;
onLanguage(()=>{tideNames=[L('合计','Total'),L('输入','Input'),L('输出','Output'),L('缓存','Cached')]});
function oceanPage(coast){
 return scenery+'<section class="sea-heading"><p></p><h1></h1><small></small></section>'+
  '<section class="sea-controls">'+(coast?(identified?trackTabs('seaby',['Agent',L('模型','Model')],0,L('每月搭档','Monthly agents')):''):trackTabs('seaby',tideNames,0,L('每月 Token','Monthly Token')))+
  btn('readsea',coast?L('查看月榜 ↗','Rankings ↗'):L('用量明细 ↗','Details ↗'),'link')+'</section>'+
  '<section class="sea-axis" aria-label="'+(coast?L('每月搭档排行','Monthly rankings'):L('各月 Token 用量','Monthly token usage'))+'">'+seq(12,i=>btn('surf'+i,'','sea-month'))+'</section>'
}
function tokenPanel(i,view){
 const rows=f.tokenMonths,metric=tideKeys[view],max=Math.max(...rows.map(v=>v[metric]),1);
 panel(L('每月 Token · ','Monthly Token · ')+tideNames[view],'<p>'+L('缓存读取已计入输入，合计为输入加输出。只有整段用量的对话按开始月份统计。','Total = input + output. Input includes cached reads. Chat-level totals use the starting month.')+'</p>'+
  rows.map((m,j)=>'<article class="rank-item" '+(i===j?'data-selected':'')+'><div><span>'+monthLabel(j,true,' ')+'</span><b>'+(m.total?fmt(m[metric]):L('未记录','No data'))+'</b></div>'+
   (m.total?'<i style="width:'+100*m[metric]/max+'%"></i><small>'+L('输入','Input')+' '+fmt(m.input)+L(' · 输出 ',' · Output ')+fmt(m.output)+'<br>'+L('其中缓存读取','Cached')+' '+fmt(m.cached)+'</small>':'')+'</article>').join(''));
 drawer.querySelector('[data-selected]')?.scrollIntoView({block:'center'})
}
function seaTable(model){
 const rows=rankData(model);
 return f.months.map((amount,i)=>{
  const list=rows.filter(a=>a.months[i]>0).sort((a,b)=>b.months[i]-a.months[i]);
  const leader=list[0],n=leader?.months[i]||0;
  const winners=list.filter(a=>a.months[i]===n);
  return {leader,winners,n,amount,tie:winners.length>1,tracked:amount-(model?f.unknownModels[i]:0)}
 })
}
function makeSea(coast){
 const alpine=coast?alpineScene():null;
 const northern=coast?northernLights():null;
 const water=coast?null:document.createElement('canvas');
 const voyage=coast?null:makeVoyage();
 let head,heading,caption,sub,buttons=[],modes=[];
 function mount(){
  head=film.querySelector('.sea-heading');heading=head.querySelector('h1');
  caption=head.querySelector('p');sub=head.querySelector('small');
  buttons=all('.sea-month');modes=all('.sea-controls .track-tabs button');
  mode(0)
 }
 let view=0,active=-1,defaultMonth=0,series=[],heights=[],from=[],to=[],last=0,epoch=0,tall;
 const random=scatter(629);
 const dust=Array.from({length:680},()=>[random(),random(),random(),random()]);
 function title(){
  const idx=active<0?defaultMonth:active;
  const row=series[idx];
  if(coast){
   const model=view===1;
   if(active<0){
    const wins=new Map();
    for(const v of series)for(const a of v.winners)wins.set(a,(wins.get(a)||0)+1);
    const ordered=[...wins].sort((a,b)=>b[1]-a[1]);
    const [leader,n]=ordered[0]||[];
    const joint=ordered.filter(([,v])=>v===n).length;
    caption.textContent=model?L('模型月榜','Monthly models'):L('Agent 月榜','Monthly agents');
    heading.innerHTML=joint>1?'<em>'+joint+L(' 个',' ')+(model?L('模型','Model'):L('搭档','Agent'))+'</em>'+L('各登顶',' each led')+' '+n+L(' 次',' times'):
     leader?L('有 ','')+n+' '+L('个月，你最常用','months led by')+' <em>'+esc(leader.name)+'</em>':L('每月的搭档','Monthly agents');
    sub.textContent=(model?L('已识别 ','Known ')+fmt(identified)+' / '+fmt(f.count)+L(' 条输入',' prompts'):L('全年 ','Full year · ')+fmt(f.count)+L(' 条输入',' prompts'))+(series.some(s=>s.tie)?L('（含并列）',' (ties included)'):'')
   }else{
    caption.textContent=monthLabel(idx,false,' ')+' · '+(model?L('模型','Model'):'Agent')+L(' 排行',' ranking');
    heading.innerHTML=row.tie?'<em>'+row.winners.length+L(' 个',' ')+(model?L('模型','Model'):L('搭档','Agent'))+L('并列',' tied')+'</em>'+L('　各',' · ')+' '+fmt(row.n)+L(' 条',' prompts'):
     row.leader?'<em>'+esc(row.leader.name)+'</em>　'+fmt(row.n)+L(' 条',' prompts'):(row.amount?L('型号未记录','Model unknown'):L('暂无输入','No prompts'));
    sub.textContent=(model?L('已识别 ','Known ')+fmt(row.tracked)+' / '+fmt(row.amount)+L(' 条输入',' prompts'):L('当月共 ','Total: ')+fmt(row.amount)+L(' 条输入',' prompts'))+
      (row.n?' · '+(row.tie?L('各','Each '):'')+L('占','share of ')+(model?L('已识别输入','known prompts'):L('当月输入','monthly prompts'))+L('的 ',': ')+pct(row.n,row.tracked):'')
   }
  }else{
   const m=f.tokenMonths[idx];
   caption.textContent=monthLabel(idx,false,' ')+(active<0&&row.n?' · '+(view?tideNames[view]:L('全年','annual'))+L('峰值',' peak'):' · '+tideNames[view]);
   heading.innerHTML=m.total?'<em>'+fmt(row.n)+'</em> <span>Tokens</span>':L('用量未记录','No usage data');
    sub.textContent=m.total?L('输入 ','Input ')+fmt(m.input)+L('　输出 ',' · Output ')+fmt(m.output)+L('　缓存 ',' · Cached ')+fmt(m.cached):f.months[idx]?L('有 ','')+fmt(f.months[idx])+L(' 条输入，缺少用量记录。',' prompts without usage data.'):L('当月暂无记录。','No records this month.');
    head.style.setProperty('--figures',m.total?fmt(row.n).length:6);
    head.style.setProperty('--units',typeLength(sub.textContent))
  }
  heading.style.setProperty('--length',Math.max(13,typeLength(heading.textContent)));
  for(let j=0;j<12;j++)buttons[j].classList.toggle('leading',j===idx)
 }
 function select(i){
  if(active===i)return;
  active=i;title();
  if(reduce.matches)performanceScene?.draw(7000)
 }
 function open(i=active<0?defaultMonth:active){
  if(coast)rankingPanel(view===1,i);else tokenPanel(i,view)
 }
 function mode(i){
  view=i;active=-1;epoch=last;
  modes.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  series=coast?seaTable(i===1):f.tokenMonths.map(m=>({n:m[tideKeys[i]],tracked:m.total}));
  const peak=Math.max(...series.map(v=>v.n));
  defaultMonth=peak?series.findIndex(v=>v.n===peak):Math.max(0,series.findIndex(v=>v.tracked));
  from=heights.slice();to=series.map(v=>peak?v.n/peak:0);
  if(!from.length)from=to.map(()=>0);
  buttons.forEach((b,j)=>{
   const v=series[j],a=v.leader;
   const name=a?a.name:(v.amount?L('型号未知','Unknown'):L('无记录','No data'));
   const full=coast?(v.tie?v.winners.map(a=>a.name).join('、'):name)+(v.n?' · '+fmt(v.n)+L(' 条',' prompts')+(v.tie?L('（并列）',' (tie)'):''):''):(v.tracked?fmt(v.n)+' Tokens':L('未记录','No data'));
   b.setAttribute('aria-label',monthLabel(j,false,' ')+' · '+full+L('，查看明细',', view details'));
   b.classList.toggle('absent',!v.tracked);
   if(!coast)b.style.setProperty('--length',typeLength(v.tracked?scaled(v.n,1):L('未记录','No data')));
   const mark=v.tie?'<span class="joint-count">×'+v.winners.length+'</span>':a?badgeMark(a):'';
   b.innerHTML='<span class="surf-pin">'+(coast?mark:'')+'</span>'+
    '<span class="surf-word">'+(coast?'<b>'+(v.tie?L('并列第一','Tied'):esc(name))+'</b>':'')+
    '<small>'+(coast?(v.n?(v.tie?L('各 ','Each '):'')+fmt(v.n)+L(' 条',' prompts'):''):(v.tracked?scaled(v.n,1):L('未记录','No data')))+'</small></span>'+
    '<span class="surf-date">'+(english?monthName(j):pad(j+1))+'<small>'+(english?'':'月')+'</small></span>';
  });
  if(head)title();
  if(reduce.matches&&performanceScene&&head)performanceScene.draw(7000)
 }
 function resize(w,h){
  tall=w<=h;
  buttons.forEach((b,i)=>{
   b.style.setProperty('--i',i);
   b.onpointermove=e=>{if(e.pointerType==='mouse'&&!tour&&!tourPaused)select(i)};
   b.onfocus=()=>select(i);b.onblur=()=>select(-1);
   b.onkeydown=e=>{
    const next=({ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:11})[e.key];
    if(next===undefined)return;
    e.stopPropagation();e.preventDefault();stopTour();
    buttons[(next+12)%12].focus({preventScroll:true})
   }
  });
  if(head)film.querySelector('.sea-axis').onpointerleave=()=>{if(!film.querySelector('.sea-month:focus-visible'))select(-1)}
 }
 mode(0);
 function draw(g,w,h,ms,skyOnly=false){
  last=ms;
  const progress=clamp01((ms-epoch)/(epoch?740:1350));
  const phase=reduce.matches||progress>=.86?1:1-(1-progress)**4;
  const time=reduce.matches?0:ms/1000;
  const X=tall?h:w,Y=tall?w:h,step=X*(tall?.575:.892)/12;
  const origin=X*(tall?.319:.054)+.5*step;
  const floor=tall?.55:coast?.65:.764,span=tall?.36:coast?.225:.314;
  heights=to.map((v,i)=>from[i]+(v-from[i])*phase);
  function edge(x,levels=heights){
   const q=(x-origin)/step;
   const i=Math.floor(q),v=q-i;
   if(i<0||i>=11){
    const dist=q<0?-q:q-11;
    return (floor-span*levels[q<0?0:11]*Math.exp(-.8*dist*dist)+Math.sin(dist*1.17)*.021)*Y
   }
   // Smoothstep stays within the envelope of adjacent samples.
   return (floor-span*(levels[i]+(levels[i+1]-levels[i])*v*v*(3-2*v)))*Y
  }
  const current=active<0?defaultMonth:active;
  const dark=stage.hasAttribute('data-dark');
  if(!coast&&!tall){
   const riderMonth=voyage(g,w,h,edge,time,dark,origin,step,view,current,series,phase,floor,x=>edge(x,to),skyOnly);
   for(let i=0;i<buttons.length;i++){
    buttons[i].classList.toggle('under-surf',Math.abs(i-riderMonth)<.88);
    const level=(100*edge(origin+step*i)/h).toFixed(3)+'%';
    if(buttons[i].style.getPropertyValue('--level')!==level)buttons[i].style.setProperty('--level',level);
    const rise=Math.max(heights[i-1]||0,heights[i+1]||0)-heights[i];
    const gap=(Math.max(0,rise-.22)*2.75).toFixed(2)+'vh';
    if(buttons[i].style.getPropertyValue('--clearance')!==gap)buttons[i].style.setProperty('--clearance',gap)
   }
   return
  }
  g.save();
  if(coast){
   alpine(g,w,h,heights,time,tall,dark);
   if(!tall){
    northern(g,w,h,time);
    // Backlit snow travels behind the rank markers. The plotted heights stay fixed.
    g.save();g.globalCompositeOperation='screen';
    for(let i=0;i<238;i++){
     const [u,v,r,q]=dust[i];
     const x=(u+time*(.003+.009*r)+.005*Math.sin(time*.65+v*31))%1;
     const y=(v+time*(.012+.015*r))%1;
     const alpha=smooth((y-.25)*7)*(1-smooth((y-.68)*7))*(.11+.31*q);
     if(alpha<.01)continue;
     g.globalAlpha=alpha;circle(g,x*w,y*h,.28+r*1.06,'#e9faff')
    }
    if(series[current].leader){
     const x=origin+current*step,y=edge(x);
     g.globalAlpha=1;haze(g,x,y,step*.91,step*.91,'#ffd29435');
     const radius=Math.min(.0423*w,.076*h)*.5;
     const u=reduce.matches?.45:(time*.41)%1;
     g.beginPath();g.arc(x,y,radius*(1.28+u*.61),0,TAU);
     g.strokeStyle='rgba(255,207,144,'+((1-u)**2*.64)+')';g.lineWidth=1.4;g.stroke()
    }
    g.restore()
   }
  }
  if(tall&&!coast){
   g.fillStyle='#101e36';g.fillRect(0,0,w,h);
   g.beginPath();g.rect(0,.297*h,w,.703*h);g.clip()
  }
  if(tall)g.transform(0,1,-1,0,w,0);
  if(!coast)tideWater(g,X,Y,edge,time,dust,dark,tall,origin,step,heights,view,floor,water);
  if(!coast){
   // A soft, continuous shadow in the sky makes the numbers clear against the moving spray.
   for(let j=0;j<12;j++){
    const x=origin+j*step,y=edge(x);
    haze(g,x,y-(tall?-.151:.051)*Y,step*1.12,(tall?.26:.09)*Y,'#061535b8')
   }
  }
  for(let i=0;i<buttons.length;i++){
   const x=origin+i*step,y=edge(x);
   const b=buttons[i],v=series[i];
   if(coast&&!tall)haze(g,x,y+.088*Y,step*1.04,.081*Y,'#041125fa');
   const fraction=tall?(1-y/Y):y/Y;
   const level=(fraction*100).toFixed(3)+'%';
   if(b.style.getPropertyValue('--level')!==level)b.style.setProperty('--level',level);
   g.beginPath();g.moveTo(x,y+(coast?(tall?.34:.12):tall?.2:.01)*Y);g.lineTo(x,(tall?.89:.84)*Y);
   g.lineWidth=i===current?1.5:.7;g.strokeStyle=i===current?'#fff6c6aa':'#eeffff50';
   g.setLineDash([2,5]);g.stroke();g.setLineDash([]);
   if(!coast||!v.leader){
    const c=!v.tracked?'#7497a5':i===current?'#ffe8aa':'#b4f7ff';
    if(v.tracked)haze(g,x,y,22,22,c+'77');
    circle(g,x,y,Math.min(8,X*.007),c);circle(g,x,y,Math.min(4,X*.0032),'#183a4d')
   }
  }
  g.restore();
  if(tall&&!coast){
   const c='#101e36';
   g.fillStyle=gradient(g,0,.296*h,0,.339*h,[[0,c],[1,c+'00']]);g.fillRect(0,.296*h,w,.044*h)
  }
 }
 return {mount,mode,draw,open,resize,select,selection:()=>({view,active})}
}
// Source summit coordinates in alpine.webp. Map the twelve rock faces onto
// equal month intervals, preserving the skyline texture between observations.
function alpineScene(){
 const art=$('#art-alpine'),plate=document.createElement('canvas'),p=plate.getContext('2d');
 const peaks=[[80,344],[246,402],[345,354],[550,365],[705,389],[906,360],[1083,381],[1145,397],[1253,381],[1372,387],[1507,413],[1601,371]];
 const mist=document.createElement('canvas');mist.width=0;
 let stamp='';
 function project(w,h,levels){
  const key=w+'x'+h+':'+levels.map(v=>Math.round(v*h)).join(',');
  if(key===stamp)return;
  stamp=key;
  if(plate.width!==w||plate.height!==h){plate.width=w;plate.height=h}
  p.fillStyle='#071c37';p.fillRect(0,0,w,h);
  const step=w*.892/12,origin=w*.054+.5*step;
  const nodes=[[0,0,levels[0],peaks[0][1]],...peaks.map(([x,y],i)=>[origin+step*i,x,levels[i],y]),[w,1672,levels[11],371]];
  for(let i=1;i<nodes.length;i++){
   const [l,a,n,y]=nodes[i-1],[r,b,m,z]=nodes[i];
   // Short affine strips follow the smoothstep mesh with sub-pixel joins.
   // Hundreds of thousands of full-height single-pixel blits used to stall the first second.
   const delta=u=>(.681-.225*(n+(m-n)*smooth(u))-(y+(z-y)*smooth(u))/941)*h;
   const strips=Math.max(1,Math.ceil(Math.sqrt(Math.abs(delta(1)-delta(0))*1.6)));
   let x=Math.round(l),sy=delta(0);
   for(let j=1;j<=strips;j++){
    const end=Math.round(l+(r-l)*j/strips);
    if(end<=x)continue;
    const dy=delta(j/strips),sx=a+(b-a)*(j-1)/strips;
    p.setTransform(1,(dy-sy)/(end-x),0,1,x,sy);
    p.drawImage(art,sx,0,(b-a)/strips,941,0,0,end-x,h);
    x=end;sy=dy
   }
  }
  p.resetTransform();
  if(mist.width===w&&mist.height===h){p.drawImage(mist,0,0);return}
  mist.width=w;mist.height=h;
  const overlay=mist.getContext('2d');
  overlay.fillStyle=gradient(overlay,0,0,0,h,[[0,'#0b102b'],[.34,'#292757'],[.452,'#0e203500'],[.72,'#0b142834'],[.9,'#0b1429ee'],[1,'#0b1124']]);overlay.fillRect(0,0,w,h);
  haze(overlay,.75*w,.41*h,.44*w,.37*h,'#ffbd851f');
  haze(overlay,.18*w,.23*h,.42*w,.43*h,'#26758725');
  overlay.save();
  ['#ff735a','#f99f52','#ffe895','#78ecdf','#86aeff'].forEach((tone,i)=>{
   overlay.beginPath();overlay.moveTo(-15,h*(.415+i*.009));overlay.bezierCurveTo(.47*w,.47*h,.53*w,.13*h,w*1.07,h*(.35+i*.013));
   overlay.lineWidth=h*.005;overlay.globalAlpha=.52;overlay.strokeStyle=tone;overlay.stroke()
  });overlay.restore();p.drawImage(mist,0,0)
 }
 return function(g,w,h,levels,time,tall,dark){
  if(!art?.naturalWidth){g.fillStyle='#071c37';g.fillRect(0,0,w,h);return}
  if(tall){
   g.drawImage(art,(art.width-art.height*w/h)/2,0,art.height*w/h,art.height,0,0,w,h);
   g.fillStyle='#071931a8';g.fillRect(0,0,w,h)
  }else{
   const d=Math.min(2100/w,g.getTransform().a);
   project(Math.round(w*d),Math.round(h*d),levels);
   g.drawImage(plate,0,0,w,h)
  }
  if(!dark){g.fillStyle='#779aca19';g.fillRect(0,0,w,h)}
  for(let j=0;j<6;j++)haze(g,w*(.2*j+.06*Math.sin(.21*time+j)),h*(.733+.026*Math.sin(j)),w*.25,h*.056,'#b8dfff14')
 }
}
function tideWater(g,w,h,edge,time,dust,dark,tall,origin,step,heights,mode,floor,water){
 const blue=dark?'#071229':'#273457';
 g.fillStyle=gradient(g,0,0,0,h,[[0,blue],[.36,dark?'#0e2343':'#40577d'],[.65,'#123e68'],[1,'#09213e']]);g.fillRect(0,0,w,h);
 haze(g,w*.67,h*.43,w*.46,h*.33,'#6299b773');
 for(const [u,v,r,q] of dust.slice(0,270)){
  if(v>.73)continue;
  circle(g,u*w,v*h,r*.98+.18,'rgba(231,249,255,'+(.2+q*.55*Math.abs(Math.sin(time*.68+r*13)))+')')
 }
 if(!tall){
  const x=w*.669,y=h*.275,R=Math.min(w*.042,h*.062);
  tidalOrbits(g,x,y,R,time);
  haze(g,x,y,R*3.8,R*3.8,'#ffb97d54');haze(g,x,y,R*1.65,R*1.65,'#ffba8277');
  g.fillStyle=gradient(g,x,y-R,x,y+R,[[0,'#fff7d3'],[1,'#ffa267']]);g.beginPath();g.arc(x,y,R,0,TAU);g.fill();
  g.strokeStyle='#ffe4bd63';g.lineWidth=.9;
  for(let i=0;i<4;i++){g.beginPath();g.arc(x,y,R*(1.16+i*.13),-.7+i*.3,4.1+i*.6);g.stroke()}
  for(let i=0;i<33;i++){
   g.fillStyle='rgba(251,186,134,'+(.42-i*.012)+')';const len=R*(.17+Math.cos(i*27+time*.75)*.15);
   g.fillRect(x+Math.sin(i*71+time*.76)*R*.53-len*.5,y+R*1.1+i*h*.006,len,1.5)
  }
 }
 // Extra lines suggest depth. Only the luminous front line carries data.
 const N=204,points=Array.from({length:N+1},(_,i)=>edge(w*i/N));
 const colors=['#9bfff4','#81e5ff','#ffbc88','#d1b7ff'],color=colors[mode];
 function trace(z,target=g){
  target.beginPath();
  const swell=h*.047*Math.sin(z*Math.PI);
  for(let i=0;i<=N;i++){
   const u=i/N,x=w*u;
   const ripple=Math.sin(u*23+time*1.03+z*6)+.31*Math.sin(45*u-time*1.26-z*7);
   const y=points[i]*(1-z)+h*z*(.96+.035*ripple)+swell*Math.sin(15*u+time+z*4);
   if(!i)target.moveTo(0,y);else target.lineTo(x,y)
  }
 }
 for(let j=9;j>0;j--){
  trace(-j*.012);g.strokeStyle=color+'26';g.lineWidth=.8;g.stroke()
 }
 // Compose the mesh first. Mask the whole surface once, instead of clipping
 // every moving line and reflection against all 204 segments of the crest.
 const matrix=g.getTransform(),d=Math.hypot(matrix.a,matrix.b);
 const top=Math.floor(h*d*(tall?.12:.38)),width=Math.round(w*d),height=Math.round(h*d)-top;
 if(water.width!==width||water.height!==height){water.width=width;water.height=height}
 const sea=water.getContext('2d');
 sea.setTransform(d,0,0,d,0,-top);
 sea.fillStyle=gradient(sea,0,h*.39,0,h,[[0,mode===2?'#c77952':'#3cbbdb'],[.44,'#0d446e'],[.82,'#081d46'],[1,'#08162e']]);
 sea.fillRect(0,0,w+1,h+1);
 for(let j=0;j<12;j++){
  const x=origin+step*j,y=edge(x);
  if(heights[j]>0)haze(sea,x,y,step*1.27,h*.24,color+'49')
 }
 for(let j=0;j<40;j++){
  const z=j/40;trace(z*z,sea);
  sea.strokeStyle='rgba(164,242,255,'+(.10+.32*(1-z)**2)+')';sea.lineWidth=.76;sea.stroke()
 }
 sea.beginPath();
 for(let j=0;j<80;j++){
  const x=w*j/80,y=edge(x);
  sea.moveTo(x,y);
  sea.quadraticCurveTo(x+(x-w*.5)*.07+8*Math.sin(j*.23+time),y*.38+h*.5,x+(x-w*.5)*.16,h)
 }
 sea.strokeStyle='#97f6ff18';sea.lineWidth=.72;sea.stroke();
 sea.globalCompositeOperation='destination-in';
 trace(0,sea);sea.lineTo(w,h+1);sea.lineTo(0,h+1);sea.closePath();sea.fillStyle='#fff';sea.fill();
 sea.globalCompositeOperation='source-over';
 g.drawImage(water,0,top/d,width/d,height/d);
 // At the combined scale, the slim apricot crest is the actual output component.
 // The output tab then expands it to its own maximum.
 if(mode===0){
  const ratios=f.tokenMonths.map(v=>v.total?v.output/v.total:0);
  trace(0);
  for(let i=N;i>=0;i--){
   const x=i*w/N,u=Math.min(11,Math.max(0,(x-origin)/step)),j=Math.min(10,Math.floor(u));
   const p=smooth(u-j),share=ratios[j]+(ratios[j+1]-ratios[j])*p;
   g.lineTo(x,points[i]+share*Math.max(0,h*floor-points[i]))
  }
  g.closePath();g.fillStyle='#ffbe88';g.fill()
 }
 trace(0);g.strokeStyle=color;g.shadowColor=color;g.shadowBlur=13;g.lineWidth=2.4;g.stroke();g.shadowBlur=0;
 for(const [u,v,r,q] of dust){
  const x=u*w,y=edge(x)-(v*v*.077-.01)*h+Math.sin(time*.92+u*63+v*13)*3;
  g.fillStyle='rgba(226,255,249,'+q*(.25+.66*Math.abs(Math.cos(time+v*12)))+')';g.fillRect(x,y,1+r*1.75,1+r)
 }
}
