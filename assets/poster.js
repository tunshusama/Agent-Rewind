/* Separate 2D compositions. No screenshot, no automatic inclusion of page metadata. */
function dialForPrint(){
 const face=document.createElement('canvas'),wave=document.createElement('canvas');
 face.width=face.height=1040;wave.width=2080;wave.height=1248;
 const ctx=wave.getContext('2d'),s=1040/840;
 ctx.setTransform(s,0,0,s,wave.width/2,wave.height/2);
 const print={...ringState,side:1040,waveContext:ctx,g:face.getContext('2d'),paused:true,staticDrawn:false,hover:null,print:true};
 drawRays(6000,print);
 return {face,wave,selection:month,dark:stage.hasAttribute('data-dark')}
}
async function poster(previewOnly=false){
 const scene=stage.classList.contains('city-open')?'night':key,reverse=scene==='end'&&cardBack,include=printPhrase&&!reverse;
 const land=scene==='end'?reverse||wide:scene==='night'||scene==='rhythm'||innerWidth>innerHeight;
 const wheel=scene==='rhythm'?dialForPrint():null;
 const hour=scene==='night'?Number(film.querySelector('.hour-city').dataset.hour):null;
 const canvas=document.createElement('canvas'),w=canvas.width=land?1920:1080,h=canvas.height=land?1080:1440;
 const g=canvas.getContext('2d');
 
 await Promise.all([document.fonts.ready,document.fonts.load('100px Anton'),document.fonts.load('800 48px RewindHan','年度'),$('#art-pin-'+p.id).decode()]);
 const ink='#241f1b',paper='#f8efd9',orange='#df4225',face='"Helvetica Neue",RewindHan,"PingFang SC","Microsoft YaHei",sans-serif';
 function rect(x,y,ww,hh,fill,radius,edge){
  g.beginPath();g.roundRect(x,y,ww,hh,radius||0);
  if(fill){g.fillStyle=fill;g.fill()}
  if(edge){g.strokeStyle=edge;g.lineWidth=2.6;g.stroke()}
 }
 function write(str,x,y,size,fill=ink,family='800 @px '+face,limit=w*.9,align='center'){
  str=String(str);
  g.font=family.replace('@',size);
  const len=g.measureText(str).width;
  if(len>limit)g.font=family.replace('@',Math.floor(size*limit/len));
  g.fillStyle=fill;g.textAlign=align;g.fillText(str,x,y,limit);
 }
 const mono='bold @px Menlo,monospace',anton='@px Anton';
 function line(x1,y1,x2,y2,color,thick=2){
  g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.lineWidth=thick;g.strokeStyle=color;g.stroke()
 }
 function elbow(){
  stripe.forEach((col,i)=>{
   const k=25*i;
   g.strokeStyle=col;g.lineWidth=20;g.beginPath();
   g.moveTo(-30,198+k);g.arcTo(198+k,198+k,198+k,-30,153+k);g.lineTo(198+k,-30);g.stroke();
  })
 }
 function bouquet(x,y,size,flip=1,turn=0){
  g.save();g.translate(x,y);g.rotate(turn);g.scale(flip,1);
  ['#ff7844','#ffb347','#ffda90','#66cfc3','#91abff'].forEach((c,i)=>{
   g.beginPath();g.moveTo(-size*.12,size*(.21+i*.047));g.quadraticCurveTo(size*.5,size*.84,size*1.12,size*1.05+i*16);
   g.lineWidth=size*.031;g.strokeStyle=c;g.stroke()
  });g.restore()
 }
 function heading(x,y,fill=ink){
  g.save();g.translate(x,y-25);g.transform(1,0,-.344,1,0,0);
  for(let i=0;i<3;i++)rect(i*12,0,9,26,fill);
  g.restore();
  write('AGENT REWIND · '+f.year,x+50,y,31,fill,mono,450,'left')
 }
 function grain(strength){
  const tile=document.createElement('canvas');tile.width=tile.height=180;
  const tx=tile.getContext('2d'),d=tx.createImageData(180,180);
  let state=42;
  for(let i=0;i<d.data.length;i+=4){
   state=(state*1664525+1013904223)>>>0;
   d.data[i]=d.data[i+1]=d.data[i+2]=state>>>24;d.data[i+3]=strength
  }
  tx.putImageData(d,0,0);g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(0,0,w,h)
 }
 function winners(cx,y){
  const cols=land?460:458;
  const entries=[[L('年度 Agent','Top Agent'),topLabel(agentRows)],[L('年度模型','Top model'),topLabel(knownModels)]];
  line(cx-cols,y-60,cx+cols,y-60,'#9b67497d',2);
  line(cx,y-33,cx,y+60,'#9b67497d',2);
  for(let i=0;i<2;i++){
   const x=cx+(i-.5)*cols,[title,value]=entries[i];
   write(title,x,y-6,land?30:28,'#774127');
   write(value,x,y+55,land?47:44,ink,undefined,cols-28)
  }
 }
 function pinCard(){
  const cx=land?1300:540,px=land?435:540,py=land?551:502,hh=land?555:480;
  rect(0,0,w,h,paper);
  g.save();g.translate(w,0);g.scale(-1,1);elbow();g.restore();
  g.save();g.translate(0,h);g.scale(land?1:.59,land?-1:-.59);elbow();g.restore();
  if(land){
   bouquet(-45,658,454);
   bouquet(1940,314,350,1,Math.PI);
   glimmer(g,735,205,22,'#dc572e');glimmer(g,786,163,9,'#ee9634');
   glimmer(g,725,860,15,'#e97540')
  }
  heading(74,100);
  g.save();
  g.strokeStyle='#ce582c54';g.lineWidth=1.65;
  for(let i=0;i<18;i++){
   g.beginPath();g.ellipse(px,py,hh*.5+i*4.5,hh*.54+i*4.5,0,0,Math.PI*2);g.stroke()
  }
  g.shadowColor='#51200654';g.shadowBlur=38;g.shadowOffsetY=27;g.shadowOffsetX=12;
  const badge=$('#art-pin-'+p.id),ww=hh*badge.naturalWidth/badge.naturalHeight;
  g.drawImage(badge,px-ww/2,py-hh/2,ww,hh);g.restore();
  const base=land?333:900;
  write(L('我的年度 AI 人格','My AI persona'),cx,base,land?40:37);
  write(hero,cx,base+(land?190:168),land?163:144,'#c53619',undefined,land?1005:940);
  write(reason,cx,base+(land?285:256),land?39:37,ink,undefined,land?945:926);
  winners(cx,base+(land?414:355));
  if(include)write(quoteText(),cx,base+(land?564:482),46,'#b23418');
  grain(12);
 }
 function deskReceipt(){
  const fill=gradient(g,0,0,w,h,[[0,'#372826'],[.48,'#211f29'],[1,'#121322']]);
  rect(0,0,w,h,fill);haze(g,210,340,1040,900,'#ea794437');
  for(let i=0;i<w;i+=62)line(i,0,i,h,'#fff5d513',1.6);
  for(let i=0;i<h;i+=62)line(0,i,w,i,'#fff5d513',1.6);
  bouquet(1962,343,410,1,Math.PI);
  bouquet(-78,721,393);
  g.save();g.translate(483,544);g.rotate(-.083);
  g.save();g.shadowColor='#090715a6';g.shadowBlur=46;g.shadowOffsetY=36;
  g.fillStyle='#fff9e8';g.beginPath();g.moveTo(-324,-420);
  for(let i=0;i<36;i++){g.lineTo(-315+18*i,-431);g.lineTo(-306+18*i,-420)}
  for(let i=0;i<36;i++){g.lineTo(324-18*i,420);g.lineTo(315-18*i,431)}
  g.lineTo(-324,420);g.closePath();g.fill();g.restore();
  heading(-267,-322);write('✦',234,-318,71,orange);
  g.setLineDash([9,6]);line(-266,-268,266,-268,ink,2);g.setLineDash([]);
  for(const [i,[label,n]] of [[L('输入','Input'),t.input],[L('其中缓存读取','Cached'),t.cached],[L('输出','Output'),t.output],[L('合计','Total'),t.total]].entries()){
   const y=-173+i*96+(i===3?20:0);
   if(i===3)line(-266,y-74,266,y-74,'#78462485',1.8);
   write(label,-266,y,i===1?25:32,i===1?'#754a38':ink,undefined,195,'left');
   write(fmt(n),266,y,33,ink,mono,302,'right')
  }
  for(let i=0;i<80;i++)rect(-262+6.6*i,209,1+(13*i*i%5),88,ink);
  write(L('用量覆盖 ','Coverage: ')+fmt(t.measured)+' / '+fmt(f.rooms)+L(' 段对话',' chats'),0,355,26,'#5c4739');
  g.restore();
  const x=960;
  write(L('你的年度用量','Your token usage'),x,219,47,paper,undefined,826,'left');
  write(total,x,456,224,'#ffa172',anton,804,'left');
  write(unit[0]+(unit[0]?' ':'')+'Tokens',x,564,81,'#ffa172',undefined,820,'left');
  if(cache!==null)write(L('缓存读取占输入的 ','Cached input: ')+cache+'%',x,661,37,paper,undefined,814,'left');
  if(f.tokenMonths){
   const max=Math.max(...f.tokenMonths.map(m=>m.total),1);
   f.tokenMonths.forEach((m,i)=>{
    const height=m.total/max*156,bx=x+i*68;
    if(height)rect(bx,899-height,52,height,m.total===max?'#ffbc7e':'#ad725d',1);
    write(pad(i+1),bx+26,946,22,m.total?'#fff1cc':'#ad9e96',mono)
   })
  }
  grain(11)
 }
 function receiptCard(){
  if(land){deskReceipt();return}
  rect(0,0,w,h,'#2a2322');
  for(let i=0;i<w;i+=59)line(i,0,i,h,'#fff0c519');
  for(let i=0;i<h;i+=59)line(0,i,w,i,'#fff0c519');
  g.save();g.translate(w/2,h/2);g.rotate(-.061);g.translate(-w/2,-h/2);
  g.save();g.shadowColor='#0c060499';g.shadowOffsetY=30;g.shadowBlur=50;
  g.fillStyle='#fffdf4';g.beginPath();g.moveTo(100,98);
  for(let i=0;i<44;i++){g.lineTo(110+20*i,88);g.lineTo(120+20*i,98)}
  for(let i=0;i<44;i++){g.lineTo(980-20*i,1345);g.lineTo(970-20*i,1335)}
  g.lineTo(100,1345);g.closePath();g.fill();g.restore();
  heading(180,213);write('✦',873,234,88,orange);
  write(total,540,493,235,ink,anton,795);write(unit[0]+' Tokens',540,589,76);
  g.setLineDash([7,6]);line(177,648,904,648,ink,2.3);g.setLineDash([]);
  for(const [i,[label,v]] of [[L('输入','Input'),t.input],[L('其中，缓存读取','Cached'),t.cached],[L('输出','Output'),t.output],[L('合计','Total'),t.total]].entries()){
   const y=742+89*i;
   write(label,179,y,36,ink,undefined,280,'left');write(fmt(v),901,y,40,ink,mono,435,'right')
  }
  if(cache!==null)write(L('输入中有 ','Cache share: ')+cache+L('% 是缓存读取。','% of input.'),540,1087,37,'#ae351a');
  write(L('用量覆盖 ','Coverage: ')+fmt(t.measured)+' / '+fmt(f.rooms)+L(' 段对话',' chats'),540,1143,27,ink);
  for(let i=0;i<92;i++)rect(179+7.88*i,1178,1+(11*i*i%6),75,ink);
  g.restore();grain(10);
 }
 function phraseCard(){
  const echo=makeAurora();
  echo.resize(w,h);echo.draw(g,w,h,5710,true);
  if(land){
   heading(78,84,'#fff6e6');
   write(L('年度口头禅','Signature phrase'),w-83,84,32,'#fff3dd',undefined,380,'right');
   write(L('你单独发了 ','You sent this ')+fmt(r.times)+L(' 次',' times'),w/2,172,42,'#fff8eb');
   write(target,w/2,956,42,'#fff6e6');grain(11);return
  }
  heading(72,104,'#fff6e6');
  write(L('你单独发了 ','You sent this ')+fmt(r.times)+L(' 次',' times'),540,320,49,'#fff8eb');
  write(target,540,1186,43,'#fff6e6');
  write(L('年度口头禅','Signature phrase'),540,1344,32,'#e7cbe4');grain(11)
 }
 function hoursCard(){
  const city=makeHours(hour);
  city.resize(w,h);city.draw(g,w,h,4600);
  heading(88,86,'#fff4dc');
  const n=f.hours[hour];
  write(n===f.hours[peakHour]?L('全年输入最多的时段','Peak hour'):L('全年输入时段','By hour'),142,195,39,paper,undefined,880,'left');
  write(hourRange(hour),137,354,140,'#ffdfa1',anton,885,'left');
  write(fmt(n)+L(' 条输入　·　占全年 ',' prompts · annual share ')+pct(n,f.count),143,435,34,paper,undefined,820,'left');
  f.hours.forEach((_,i)=>write(pad(i),w*(.055+.89*(i+.5)/24),944,i===hour?40:31,i===hour?'#ffcf88':'#d7ddec',anton));
  grain(12)
 }
 function calendarCard(){
  rect(0,0,w,h,paper);heading(120,107);
  write(L('全年日历','Year calendar'),w-120,107,36,ink,undefined,360,'right');
  line(120,163,w-120,163,'#846b53',2);
  g.save();g.translate(120,225);g.scale(1.05,1.05);drawCalendarPrint(g);g.restore();
  line(120,932,w-120,932,'#846b53',2);
  for(const [i,c] of stripe.entries())rect(120+i*51,980,49,13,c);
  grain(12)
 }
 function activityCard(){
  const {dark,selection:m}=wheel,allYear=m<0,hot=dark?'#ffc168':'#b93b25';
  const main=dark?'#fff3d2':'#271d25',sub=dark?'#fff0cb':'#522820';
  rect(0,0,w,h,dark?'#13182e':'#fff1cc');
  haze(g,372,0,930,520,dark?'#09676ea1':'#ffd66a9c');
  haze(g,1530,35,930,540,dark?'#2f4d98bb':'#ffb95477');
  haze(g,1290,1070,1100,395,dark?'#b74a3d99':'#ff8f5779');
  orbitSky(g,w,h,dark);
  heading(88,92,main);
  write(allYear?L('全年活跃日历','Activity calendar'):monthLabel(m,false,' ')+L(' · 活跃日历',' · Activity'),w-88,92,34,main,undefined,440,'right');

  g.save();g.translate(960,497);
  circle(g,0,0,203,dark?'#291f38':'#fff2ce');
  g.drawImage(wheel.wave,-840,-504,1680,1008);
  g.drawImage(wheel.face,-420,-420,840,840);
  const number=String(allYear?f.days:f.months[m]);
  const size=Math.min(142,495/number.length);
  g.font=size+'px Anton';
  const nw=Math.min(220,g.measureText(number).width);
  const metal=g.createLinearGradient(0,-size*.9,0,22);
  ['#fff6df','#a4c6ff','#fffceb','#a493be','#fff0ce'].forEach((c,i)=>metal.addColorStop(i/4,c));
  write(number,-22,22,size,dark?metal:main,anton,nw+1);
  write(allYear?L('天','days'):L('条','prompts'),nw/2+8,20,35,main);
  write(allYear?L('你和 Agent 说过话','with AI'):monthLabel(m,false,' ')+L('的输入',''),0,86,25,main,undefined,254);
  g.restore();
  const left=allYear?[L('全年输入','Prompts'),fmt(f.count),L('条','')]:[L('本月活跃','Active'),fmt(dayMonths[m].active),L('天','days')];
  const right=allYear?[L('全年对话','Chats'),fmt(f.rooms),L('段','')]:[L('单日最高','Daily peak'),dayMonths[m].high?fmt(dayMonths[m].high):'—',dayMonths[m].high?L('条','prompts'):''];
  for(const [i,[label,n,unit]] of [left,right].entries()){
   const x=i?1660:260;
   write(label,x,433,36,sub);
   g.font='102px Anton';
   const full=Math.min(332,g.measureText(n).width);
   write(n,x-21,571,102,main,anton,332);
   write(unit,x+full/2+15,571,38,sub);
   glimmer(g,x,344,18,hot)
  }
  const text=allYear&&f.streak.days>1?date(f.streak.start)+L(' 至 ',' to ')+date(f.streak.end)+L(' · 连续 ',' · Streak: ')+f.streak.days+L(' 天',' days'):
    (allYear?date(f.peak.date)+' · '+fmt(f.peak.count)+L(' 条输入',' prompts'):dayMonths[m].high?date(dayDate(dayMonths[m].best))+' · '+fmt(dayMonths[m].high)+L(' 条输入',' prompts'):'');
  if(text)write(text,960,989,35,main,undefined,970);
  grain(15)
 }
 if(wheel)activityCard();else if(reverse)calendarCard();else if(scene==='end')pinCard();else if(scene==='tokens')receiptCard();else if(scene==='night')hoursCard();else phraseCard();
 if(previewOnly)return canvas;
 const link=document.createElement('a');
 link.download=L('光轨-','Rewind-')+f.year+'-'+(reverse?'calendar':scene==='end'?p.id:scene==='night'?'hours-'+pad(hour):wheel&&wheel.selection>=0?'rhythm-'+pad(wheel.selection+1):scene)+(scene==='end'&&include?L('-含口头禅','-with-phrase'):'')+'-'+w+'x'+h+'.png';
 link.href=canvas.toDataURL('image/png');link.click()
}
function printPreview(){
 stopTour();
 const panel=$('#more');
 panel.innerHTML='<h2 id="heading">'+L('海报预览','Poster preview')+'</h2><div class="printView"></div>'+
  '<div class="printControls">'+(cardBack?'':'<div class="switch"><button id="hori">16:9 '+L('横版','Landscape')+'</button><button id="vert">3:4 '+L('竖版','Portrait')+'</button></div>')+
  (!cardBack&&r.phrase?'<label><input type="checkbox" id="includeWords"> '+L('印上年度口头禅','Include signature phrase')+'</label>':'')+
  '<button class="paperBtn" id="savePrint">'+L('保存海报','Save poster')+' ↓</button></div>';
 drawer.showModal();drawer.scrollTop=0;stage.classList.add('away');
 let pending=0;
 async function redraw(){
  const version=++pending;
  $('#vert')?.setAttribute('aria-pressed',!wide);$('#hori')?.setAttribute('aria-pressed',wide);
  if($('#includeWords'))$('#includeWords').checked=printPhrase;
  options();
  const view=$('.printView');
  const c=await poster(true);
  if(!view.isConnected||!drawer.open||version!==pending)return;
  c.setAttribute('aria-label',(cardBack?L('全年日历','Year calendar'):hero)+' · '+c.width+' × '+c.height);
  view.replaceChildren(c);$('#savePrint').textContent=L('保存 ','Save ')+c.width+' × '+c.height+' ↓'
 }
 if($('#vert'))$('#vert').onclick=()=>{wide=false;redraw()};
 if($('#hori'))$('#hori').onclick=()=>{wide=true;redraw()};
 if($('#includeWords'))$('#includeWords').onchange=e=>{printPhrase=e.target.checked;redraw()};
 $('#savePrint').onclick=()=>poster();redraw()
}
