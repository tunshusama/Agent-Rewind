// Storyboard illustrations are generated from the same local plates as the report.
// No excerpts, award results or generated chapter DOM are copied into this view.
const directory=$('#directory'),reels=$('#reels'),quoteSwitch=$('#quotes');
const expandButton=$('#expand');
const peek=$('#scenePeek'),timeline=$('nav');
let chromeTimer=null;
function updateChrome(){
 clearTimeout(chromeTimer);
 stage.removeAttribute('data-rest');
 if(tour&&!filmSeeking){
  chromeTimer=setTimeout(()=>{
   if(tour&&!directory.open&&!drawer.open&&peek.hidden&&!stage.querySelector('.audio-control:hover,.audio-control:focus-within'))
    stage.setAttribute('data-rest','')
  },1900)
 }
}
function fullscreenLabel(){
 const full=!!document.fullscreenElement;
 expandButton.setAttribute('aria-pressed',full);
 expandButton.setAttribute('aria-label',full?'退出全屏':'全屏');
 expandButton.title=(full?'退出全屏':'全屏')+' · F';
 updateChrome()
}
async function expandScreen(){
 if(!document.fullscreenEnabled)return;
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen()
 }catch(_){expandButton.hidden=true}
}
expandButton.hidden=!document.fullscreenEnabled;
expandButton.onclick=expandScreen;
document.addEventListener('fullscreenchange',fullscreenLabel);
for(const event of ['pointermove','pointerdown','keydown','focusin'])stage.addEventListener(event,updateChrome,{passive:true});
stage.querySelector('.audio-control').addEventListener('pointerleave',updateChrome);
function miniature(id){
 const ink='#201c29',cream='#fff2d0',gold='#ffba5e',coral='#fa6640',mint='#8ff4dc';
 const image=(k,cls='')=>art(k,'plate '+cls);
 const svg=body=>'<svg viewBox="0 0 180 108" aria-hidden="true">'+body+'</svg>';
 const rect=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
 const wave=(y,col,w=2)=>paths('M-12 '+y+'C28 '+(y-48)+' 54 '+(y+36)+' 92 '+y+'S145 '+(y-9)+' 191 '+(y-24),col,w);
 const aureole=(x,y,col)=>group(x,y,0,1,rays(18,31,36,col,1.7));
 const spectrum=(x,y)=>group(x,y,0,1,seq(120,i=>group(0,0,3*i,1,
  paths('M0 22V'+(24+19*Math.sqrt(f.calendar[Math.floor(i*f.calendar.length/120)]/Math.max(1,f.peak.count))),mint,1.1))));
 switch(id){
  case 'cover':return '<b class="mini-year">'+f.year+'</b>'+image('terminal');
  case 'first':return image('genesis')+svg(dot(86,50,2.3,cream)+group(86,50,0,.41,rays(12,7,28,gold,1.5)));
  case 'rhythm':return svg(spectrum(90,54)+dot(90,54,19,gold)+dot(90,54,17.2,ink)+group(90,54,0,.17,starburst(1,cream,gold)));
  case 'band':return [0,1,2].map(i=>image('floppy','disk-'+i)).join('');
  case 'coast':return image('alpine');
  case 'duet':case 'peak':case 'long':return svg(wave(77,coral,9)+wave(87,cream,5)+wave(94,gold,3)+wave(99,mint,2))+image('star');
  case 'projects':return svg(rect(15,84,150,4,'#8591bf',2)+seq(11,i=>{
   const height=i===5?63:44+i*17%13,x=20+13*i;
   return rect(x,84-height,10,height,i===5?coral:['#b8cde5','#7a85bc','#b5e4df'][i%3],2)+dot(x+5,75,1.9,ink)+rect(x+2,91-height,6,3,cream)
  }));
  case 'notebook':return svg(rect(15,15,150,76,cream,6)+rect(22,21,136,54,ink,5)+rect(70,91,40,5,cream)+rect(53,96,74,3,cream)+seq(3,i=>rect(65+i*18,79,15,7,i===0?coral:'#827464',1)+seq(4,j=>rect(31+i*43,40+j*6,33-j*2,2,j?cream:gold)))+rect(30,27,42,6,mint));
  case 'tokens':return svg(group(90,55,-9,1,rect(-39,-39,78,5,'#110f15',2)+rect(-35,-37,70,70,cream)+
   seq(10,i=>'<path d="M'+(-35+i*7)+' 32l3.5 4 3.5-4" fill="'+cream+'"/>')+
   rect(-26,-29,19,6,coral)+seq(4,i=>rect(-26,-17+i*6,20,1.8,ink)+rect(4,-17+i*6,22,1.8,ink))+
   seq(23,i=>rect(-26+i*2.3,12,1+i%3*.38,13,ink))));
  case 'tides':{
   const sea='M-3 79C24 83 30 63 44 67S61 80 74 77S97 66 109 69S123 53 139 52S158 79 183 72';
   return svg(group(102,27,0,1,rays(27,15,26,'#ffc9656e',.74))+dot(102,27,15,'#ffd27e')+
    '<path d="M87 27H117A15 15 0 0 1 87 27" fill="#f87443"/>'+
    seq(2,i=>'<ellipse cx="102" cy="27" rx="'+(28+5*i)+'" ry="'+(5+2*i)+'" transform="rotate(-14 102 27)" stroke="#ffdf95" stroke-width="'+(i?.8:2.4)+'" fill="none"/>')+
    '<path d="M0 58Q22 47 32 58T59 61L103 85H0Z" fill="#37244f"/>'+
    rect(29,44,4,16,cream)+rect(29,50,4,4,coral)+dot(31,42,2.7,gold)+
    seq(7,i=>'<path transform="translate(0 '+i*6.8+')" d="'+sea+'V113H-3Z" fill="'+['#66eacf','#2dc6b5','#139da5','#106682','#19366a','#1d2454','#171333'][i]+'" stroke="'+(i?'#c6e5c481':cream)+'" stroke-width="1.2"/>')+
    '<path d="M138 24L136 44L126 41Z" fill="#fc512c"/><path d="M140 24Q149 29 151 41L140 44Z" fill="#fff4c8"/><path d="M123 44Q138 48 155 43L148 50H130Z" fill="#291632" stroke="#ffdb88" stroke-width="1.2"/>')
  }
  case 'topics':return svg(seq(7,i=>{
   const d=1-i/7;
   return '<path d="M0 54 Q30 '+(54-d*56)+' 65 '+(54-d*16)+' T110 '+(54-d*11)+' Q143 '+(54-d*64)+' 180 '+(54-d*26)+' V'+(54+d*26)+' Q143 '+(54+d*64)+' 110 '+(54+d*11)+' T65 '+(54+d*16)+' Q30 '+(54+d*56)+' 0 54Z" fill="'+[coral,cream,gold,'#778ccd','#925d97','#493863',gold][i]+'"/>';
  }));
  case 'night':return svg(dot(83,54,36,'#ffcf73')+dot(36,31,1.3,cream)+dot(148,18,2,cream))+image('lamp');
  case 'voice':return svg(group(90,54,-7,1,rect(-39,-34,78,68,coral,13)+rect(-34,-29,68,58,ink,10)+dot(-12,-7,3,cream)+dot(12,-7,3,cream)+paths('M-16 4 Q0 25 16 4',cream,3)));
  case 'phrase':return image('keycap')+'<b class="mini-query">?</b>';
  case 'agentstar':return svg(aureole(90,54,gold)+dot(90,54,28,'#d48939')+dot(90,54,26,cream)+dot(90,54,23,'#f5ae4c')+
    group(90,54,0,.31,starburst(1,cream,'#fff7d2')));
  case 'modelstar':return svg(paths('M90 0V15 M5 77Q90 -22 175 77','#e8b880',1)+
    seq(5,i=>paths('M-3 '+(60+i*3)+' Q90 '+(-9+i*4)+' 182 '+(60+i*3),danceInk[i],1.7))+
    dot(90,36,23,ink)+seq(9,j=>seq(10,i=>{
     const x=(i-4.5)*4.3,y=(j-4)*4.6;
     return x*x+y*y<461?rect(88+x,34+y,3.8,4.2,[cream,mint,'#ab9bff',gold,coral][(i+j*j)%5],.4):''
    }))+dot(79,24,3,cream)+rect(51,72,78,6,cream,2)+rect(68,85,44,2,gold));
  case 'end':return image('pin-'+p.id);
  default:return svg(group(90,54,0,.55,starburst(1,gold,coral)))
 }
}
// Small previews never construct a second scene or start its clock.
function reelContent(i){
 return '<span class="reel-art" aria-hidden="true">'+miniature(order[i])+miniPrint(order[i])+
  '</span><span class="reel-caption"><small>'+pad(i)+'</small>'+esc(titles[order[i]])+'</span>'
}
let previewDelay,previewIndex=-1;
function hidePeek(){
 clearTimeout(previewDelay);
 if(previewIndex>=0)timeline.children[previewIndex]?.classList.remove('previewing');
 previewIndex=-1;peek.hidden=true;
 if(peek.hasAttribute('data-scene')){delete peek.dataset.scene;peek.replaceChildren()}
}
function previewScene(i,now=false){
 const item=timeline.children[i];
 if(!item||directory.open||drawer.open)return;
 if(previewIndex===i)return;
 const quick=now||!peek.hidden;
 clearTimeout(previewDelay);
 if(previewIndex>=0)timeline.children[previewIndex]?.classList.remove('previewing');
 const display=()=>{
  if(directory.open||drawer.open)return;
  previewIndex=i;item.classList.add('previewing');
  if(peek.dataset.scene!==order[i]){
   peek.dataset.scene=order[i];peek.innerHTML=reelContent(i)
  }
  peek.hidden=false;
  const box=item.getBoundingClientRect(),margin=peek.offsetWidth/2+12;
  peek.style.left=Math.max(margin,Math.min(innerWidth-margin,box.left+box.width/2))+'px'
 };
 if(quick)display();else previewDelay=setTimeout(display,125)
}
function updateTimeline(i){
 Array.from(timeline.children).forEach((b,j)=>{
  b.setAttribute('aria-current',i===j);b.classList.toggle('complete',j<i);b.tabIndex=i===j?0:-1
 })
}
function buildTimeline(){
 timeline.innerHTML=order.map((id,i)=>btn('go'+i,'<i aria-hidden="true"></i>','','aria-label="'+esc(titles[id])+'"')).join('');
 let drag=null,suppressClick=false,over=-1;
 const at=x=>{
  const box=timeline.getBoundingClientRect();
  return Math.max(0,Math.min(order.length-1,Math.floor((x-box.left)*order.length/box.width)))
 };
 const leave=()=>{
  if(drag)return;
  over=-1;hidePeek();updateChrome()
 };
 timeline.onpointerleave=leave;
 timeline.onpointermove=e=>{
  if(drag&&e.pointerId!==drag.id)return;
  const i=at(e.clientX);
  if(over!==i){over=i;previewScene(i,!!drag)}
 };
 timeline.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||drag)return;
  const b=e.target.closest('button');
  if(!b)return;
  suppressClick=false;
  drag={id:e.pointerId,from:at(e.clientX)};
  b.setPointerCapture(e.pointerId);
  over=drag.from;previewScene(over,true)
 };
 timeline.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const i=at(e.clientX),moved=i!==drag.from;
  drag=null;leave();
  // A simple tap uses the native click handler, just like keyboard activation.
  if(!moved)return;
  suppressClick=true;stopTour();show(i);film.focus({preventScroll:true})
 };
 timeline.onclick=e=>{
  if(suppressClick&&e.detail){e.stopPropagation();suppressClick=false}
 };
 timeline.onpointercancel=timeline.onlostpointercapture=e=>{
  if(drag?.id===e.pointerId){drag=null;leave()}
 };
 timeline.addEventListener('focusin',e=>{
  if(!drag&&e.target.matches('button:focus-visible'))previewScene(Array.from(timeline.children).indexOf(e.target),true)
 });
 timeline.addEventListener('focusout',e=>{if(!timeline.contains(e.relatedTarget))leave()});
 timeline.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='Escape'){leave();film.focus({preventScroll:true});e.stopPropagation();return}
  const i=Array.from(timeline.children).indexOf(e.target);
  const next=({ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:order.length-1})[e.key];
  if(next===undefined)return;
  e.preventDefault();e.stopPropagation();
  const to=Math.max(0,Math.min(next,order.length-1));
  timeline.children[to].focus({preventScroll:true});
  if(previewIndex!==to)previewScene(to,true)
 };
 window.addEventListener('blur',()=>{drag=null;leave()});
 window.addEventListener('resize',leave)
}
function syncQuoteControl(){
 quoteSwitch.hidden=!hasQuotes;
 if(!hasQuotes)return;
 quoteSwitch.setAttribute('aria-pressed',guarded);
 quoteSwitch.title='切换原文与回顾 · P';
 quoteSwitch.textContent=guarded?'显示原文':'隐藏原文';
 document.querySelector('#contents').classList.toggle('private-view',guarded);
}
function directoryView(){
 if(drawer.open)return;
 if(directory.open){directory.close();return}
 hidePeek()
 if(tour)pauseTour();
 syncQuoteControl();
 reels.innerHTML=order.map((id,i)=>
  '<button type="button" class="reel" data-scene="'+id+'" aria-current="'+(i===pos)+'" aria-label="'+esc(titles[id])+'">'+reelContent(i)+'</button>').join('');
 directory.showModal();
 const selected=reels.children[pos];
 selected.focus({preventScroll:true});
 selected.scrollIntoView({block:'nearest',inline:'nearest'})
}
function chooseScene(i){
 directory.close();
 if(i===pos)return;
 stopTour();show(i);
 film.focus({preventScroll:true})
}
$('#contents').onclick=directoryView;
$('#exitDirectory').onclick=()=>directory.close();
quoteSwitch.onclick=()=>setProtected(!guarded);
reels.onclick=e=>{
 const button=e.target.closest('.reel');
 if(button)chooseScene(order.indexOf(button.dataset.scene))
};
directory.addEventListener('click',e=>{
 if(e.target!==directory)return;
 const r=directory.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)directory.close()
});
directory.onclose=()=>{if(!directory.open)reels.replaceChildren()};
directory.onkeydown=e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.code==='KeyC'||(e.code==='KeyP'&&hasQuotes)){
  e.preventDefault();e.stopPropagation();
  if(!e.repeat){if(e.code==='KeyC')directory.close();else setProtected(!guarded)}
  return
 }
 if(!e.target.matches('.reel'))return;
 const i=order.indexOf(e.target.dataset.scene);
 const columns=getComputedStyle(reels).gridTemplateColumns.split(' ').length;
 const next=({ArrowRight:i+1,ArrowLeft:i-1,ArrowDown:i+columns,ArrowUp:i-columns,Home:0,End:order.length-1})[e.key];
 if(next!==undefined){
  e.preventDefault();e.stopPropagation();
  const button=reels.children[Math.max(0,Math.min(next,order.length-1))];
  button.focus({preventScroll:true});button.scrollIntoView({block:'nearest',inline:'nearest'})
 }
};

// Calendar boundaries use UTC arithmetic on civil dates, independent of the
// machine opening the report. Never fill future dates with observed zeros.
const yearStart=Date.UTC(f.year,0,1);
const dayDate=i=>new Date(yearStart+86400000*i).toISOString().slice(0,10);
const through=String(f.asOf).slice(0,10);
const afterCutoff=i=>dayDate(i)>through;
const dayReading=i=>date(dayDate(i))+' · '+(afterCutoff(i)?'尚未统计':fmt(f.calendar[i])+' 条');
const dayMonths=Array.from({length:12},(_,m)=>{
 const start=(Date.UTC(f.year,m,1)-yearStart)/86400000;
 const end=(Date.UTC(f.year,m+1,1)-yearStart)/86400000;
 const data=f.calendar.slice(start,end),high=Math.max(...data);
 return {start,end,data,high,active:data.filter(v=>v>0).length,best:start+data.indexOf(high)}
});
let selectedDay=null;
function calendarStory(m){
 if(m<0){
  const streak=f.streak;
  if(streak.days>1&&!s.lines.rhythm){
   return '你和 Agent 连续聊了 <strong>'+fmt(streak.days)+' 天</strong><small>'+date(streak.start)+' 至 '+date(streak.end)+' · 全年最长纪录</small>'
  }
  const post=date(f.peak.date)+'，单日最多 '+fmt(f.peak.count)+' 条输入。';
  return line(post).replace(/(\d+) 日/g,'$1 日')
 }
 const {leader,n,tie}=seaTable(false)[m];
 if(!leader)return afterCutoff(dayMonths[m].start)?'统计截至 '+esc(f.asOf)+'。':'这个月，未找到输入记录。';
 const count=agentRows.filter(a=>a.months[m]>0).length;
 if(tie||typeLength(leader.name)>16)return '这个月，你和 '+count+' 个搭档聊过天。';
 return '这个月，你把 '+pct(n,f.months[m])+' 的输入发给了 '+esc(leader.name)+'。'
}
function monthNotes(m){
 if(m<0)return [[f.count,'全年输入','条'],[f.rooms,'全年对话','段']].map(([n,label,unit])=>
  '<small>'+label+'</small><b class="year-number" style="--digits:'+fmt(n).length+'">'+fmt(n)+'<em>'+unit+'</em></b>');
 const {active,best,high,start,end}=dayMonths[m];
 const recorded=afterCutoff(start)?'尚未统计':afterCutoff(end-1)?'截至 '+short(through):'共 '+(end-start)+' 天';
 return ['<small>本月活跃</small><b>'+active+'<em>天</em></b><span>'+recorded+'</span>',
  high?'<small>单日最高</small><b>'+fmt(high)+'<em>条</em></b><span>'+date(dayDate(best))+'</span>':
  '<small>单日最高</small><b>—</b><span>'+(afterCutoff(start)?'尚未统计':'暂无记录')+'</span>']
}
function openCalendar(){
 const m=month<0?f.months.indexOf(Math.max(...f.months)):month;
 if(month!==m)pick(m);
 const {start,end,active,high,best,data}=dayMonths[m];
 const firstDow=(new Date(Date.UTC(f.year,m,1)).getUTCDay()+6)%7;
 const now=selectedDay!==null&&selectedDay>=start&&selectedDay<end&&!afterCutoff(selectedDay)?selectedDay:best;
 const months=dayMonths.map(({data},j)=>'<button data-set-month="'+j+'" aria-pressed="'+(j===m)+'" aria-label="'+(j+1)+' 月，'+fmt(f.months[j])+' 条">'+
  '<i style="--amount:'+100*f.months[j]/Math.max(...f.months,1)+'%"></i>'+pad(j+1)+'</button>').join('');
 const boxes=data.map((v,j)=>{
  const i=start+j,iso=dayDate(i),future=afterCutoff(i);
  const extra=v&&iso===f.peak.date?' · 全年最高':iso===f.first?' · 首次输入':'';
  const level=v?Math.round(21+79*Math.sqrt(v/Math.max(1,high))):0;
  return '<button type="button" data-day="'+i+'" style="--level:'+level+'%;'+(j?'':'grid-column:'+(firstDow+1))+'" '+
    (future?'disabled ':'')+'aria-pressed="false" aria-label="'+dayReading(i)+extra+'">'+(j+1)+'</button>'
 }).join('');
 panel('逐日输入','<div class="days">'+
  '<div class="day-months" role="group" aria-label="选择月份">'+months+'</div>'+
  '<div class="month-totals"><b>'+(m+1)+' 月</b><span>'+fmt(f.months[m])+' 条输入 · '+active+' 天活跃</span></div>'+
  '<div class="day-grid" role="group" aria-label="'+(m+1)+' 月每日输入">'+[...'一二三四五六日'].map(d=>'<small>'+d+'</small>').join('')+boxes+'</div>'+
  '<div class="day-info" role="status"></div><div class="calendar-note">绿色越亮，当天输入越多。<br>统计截至 '+esc(f.asOf)+'</div></div>');
 const grid=$('.day-grid'),marker=$('.day-info');
 function select(i){
  selectedDay=i;
  for(const b of grid.querySelectorAll('button'))b.setAttribute('aria-pressed',+b.dataset.day===i);
  const iso=dayDate(i);
  const tag=iso===f.peak.date?'全年最高':iso===f.first?'首次输入':f.calendar[i]===high&&high?'本月最高':
    iso>=f.streak.start&&iso<=f.streak.end&&f.streak.days>1?'最长连续记录':'';
  marker.textContent=dayReading(i)+(tag?' · '+tag:'')
 }
 select(now);
 for(const b of grid.querySelectorAll('button'))b.onclick=()=>select(+b.dataset.day);
 grid.onkeydown=e=>{
  const dir=({ArrowRight:1,ArrowLeft:-1,ArrowDown:7,ArrowUp:-7})[e.key];
  if(!dir)return;
  e.preventDefault();
  const i=+e.target.dataset.day+dir;
  if(i>=start&&i<end&&!afterCutoff(i)){
   select(i);grid.querySelector('[data-day="'+i+'"]').focus({preventScroll:true})
  }
 };
 for(const b of drawer.querySelectorAll('[data-set-month]'))b.onclick=()=>{
  const index=+b.dataset.setMonth;
  if(m===index)return;
  pick(index);openCalendar();
  drawer.querySelector('[data-set-month="'+index+'"]').focus({preventScroll:true})
 }
}

// Small multiples let the reader choose a topic without cycling through all
// the layers. Every row shares one scale, with no smoothing between months.
function openSubjects(){
 const max=Math.max(1,...topics.flatMap(([,a])=>a.months));
 const rows=topics.map(([name,item],i)=>{
  const bars=item.months.map((n,j)=>{
   const height=27*n/max;
   return '<rect x="'+(1+j*8)+'" y="'+(29-height)+'" width="5.5" height="'+height+'" rx=".6"/>'
  }).join('');
  return '<button class="topic-option" type="button" style="--hue:'+topicInk(i)+'" data-topic="'+i+'" aria-pressed="'+(i===topic)+'">'+
   '<span>'+esc(name)+'</span><svg aria-hidden="true" viewBox="0 0 96 30">'+bars+'</svg><b>'+fmt(item.count)+' 次</b></button>'
 }).join('');
 panel('全部话题','<div class="topic-list">'+rows+'</div><p class="tiny">按全年提及次数排列。同一条输入可命中多个话题。</p>');
 for(const b of drawer.querySelectorAll('[data-topic]')){
  b.onclick=()=>{
   topic=+b.dataset.topic;river();drawer.close();
   film.querySelector('.subject-button')?.focus({preventScroll:true})
  };
  b.onkeydown=e=>{
   if(!['ArrowDown','ArrowUp'].includes(e.key))return;
   e.preventDefault();
   const i=+b.dataset.topic+(e.key==='ArrowDown'?1:-1);
   drawer.querySelector('[data-topic="'+((i+topics.length)%topics.length)+'"]').focus()
  }
 }
}
function renderTopicScale(){
 const info=topics[topic][1],peak=Math.max(...info.months);
 const scale=film.querySelector('.scale');
 scale.classList.toggle('isolated',streamState.solo);
 scale.innerHTML=info.months.map((n,i)=>{
  const short=pad(i+1)+' 月';
  return '<span class="'+(peak&&n===peak?'top-month':'')+'" aria-label="'+short+'，'+fmt(n)+' 次">'+short+
    (streamState.solo?'<b>'+fmt(n)+'</b>':'')+'</span>'
 }).join('')
}

// The reverse of the souvenir is a print of actual days, laid out by week.
// The in-page card and PNG use this same drawing, without memory excerpts.
let cardBack=false;
const dayPalette=['#ebdaba','#fac77d','#fa9552','#e65e30','#bc371d','#742627'];
function drawCalendarPrint(g,hover=-1){
 g.save();
 const weekday=(new Date(yearStart).getUTCDay()+6)%7;
 const columns=Math.ceil((weekday+f.calendar.length)/7);
 const px=1600/columns,py=30,gridTop=282;
 const ink='#2a2020',accent='#ba351c';
 const face='RewindHan,"PingFang SC","Microsoft YaHei",sans-serif';
 const items=[[f.count,'条输入'],[f.rooms,'段对话'],[f.days,'个活跃日']];
 g.textAlign='left';g.textBaseline='alphabetic';
 items.forEach(([n,unit],i)=>{
  const x=[0,578,1154][i];
  g.font='400 143px Anton';g.fillStyle=i?ink:accent;
  const label=fmt(n),space=i===2?264:354;
  const width=Math.min(space,g.measureText(label).width);
  g.fillText(label,x,157,space);
  g.font='690 37px '+face;g.fillStyle=ink;g.fillText(unit,x+width+21,154);
  if(i<2){g.fillStyle='#9d6e514d';g.fillRect(x+508,31,2,128)}
 });
 const highest=Math.max(...f.calendar,1);
 let cursor=null;
 for(let i=0;i<f.calendar.length;i++){
  const iso=dayDate(i),x=Math.floor((weekday+i)/7)*px,y=gridTop+(weekday+i)%7*py;
  if(iso.endsWith('-01')){
   g.font='740 28px Menlo,monospace';g.fillStyle=ink;
   g.fillText(iso.slice(5,7),x,gridTop-21)
  }
  if(afterCutoff(i))continue;
  const count=f.calendar[i];
  const level=count?1+Math.min(4,Math.floor(Math.sqrt(count/highest)*5)):0;
  g.fillStyle=dayPalette[level];
  g.beginPath();g.roundRect(x,y,px-5,py-5,3.8);g.fill();
  if(i===hover)cursor=[x,y]
 }
 if(cursor){
  g.strokeStyle=ink;g.lineWidth=4;g.strokeRect(cursor[0]-1,cursor[1]-1,px-3,py-3)
 }
 g.font='600 32px '+face;g.fillStyle=ink;
 g.fillText(cursor?dayReading(hover):'截至 '+through.replaceAll('-','.'),0,568);
 g.font='600 28px '+face;
 g.fillText('少',1258,567);
 dayPalette.forEach((c,j)=>{g.fillStyle=c;g.beginPath();g.roundRect(1308+j*41,541,31,30,4);g.fill()});
 g.fillStyle=ink;g.fillText('多',1566,567);
 g.restore();
 return {px,py,weekday,gridTop}
}
function makeCalendarBack(){
 const sheet=film.querySelector('.calendar-back');
 if(sheet.firstChild)return;
 if(hasHours)film.querySelector('.flipKey').insertAdjacentHTML('beforebegin',
  btn('hours','全天分布 ↗','hours-link card-clock','aria-label="查看全天输入分布"'));
 const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=610;
 const latest=Math.min(f.calendar.length-1,Math.round((Date.parse(through)-yearStart)/86400000));
 let focusDay=Math.max(0,f.calendar.indexOf(f.peak.count));
 canvas.tabIndex=0;
 canvas.setAttribute('role','slider');
 canvas.setAttribute('aria-label','全年日历，'+fmt(f.count)+' 条输入，'+fmt(f.rooms)+' 段对话，'+f.days+' 个活跃日');
 canvas.setAttribute('aria-valuemin','1');
 canvas.setAttribute('aria-valuemax',String(latest+1));
 function mark(i){
  focusDay=i;
  canvas.setAttribute('aria-valuenow',String(i+1));
  canvas.setAttribute('aria-valuetext',dayReading(i))
 }
 mark(focusDay);
 sheet.append(canvas);
 const g=canvas.getContext('2d');let last=null;
 function paint(i){
  if(last===i)return;
  last=i;g.clearRect(0,0,canvas.width,canvas.height);return drawCalendarPrint(g,i)
 }
 const {px,py,weekday,gridTop}=paint(-1);
 canvas.onpointermove=e=>{
  const x=e.offsetX*canvas.width/canvas.clientWidth,y=e.offsetY*canvas.height/canvas.clientHeight;
  const row=Math.floor((y-gridTop)/py),col=Math.floor(x/px);
  const index=col*7+row-weekday;
  const day=row>=0&&row<7&&index>=0&&index<=latest?index:-1;
  if(day>=0&&day!==focusDay)mark(day);
  paint(day)
 };
 canvas.onkeydown=e=>{
  const i=({ArrowLeft:focusDay-7,ArrowRight:focusDay+7,ArrowUp:focusDay-1,ArrowDown:focusDay+1,Home:0,End:latest})[e.key];
  if(i===undefined)return;
  e.preventDefault();e.stopPropagation();
  mark(Math.min(latest,Math.max(0,i)));paint(focusDay)
 };
 canvas.onfocus=()=>paint(focusDay);
 canvas.onblur=()=>paint(-1);
 canvas.onpointerleave=()=>paint(document.activeElement===canvas?focusDay:-1)
}
function flipCard(){
 const card=film.querySelector('.collect'),button=card.querySelector('.flipKey');
 if(card.dataset.turning)return;
 function swap(){
  if(!card.isConnected||key!=='end')return;
  cardBack=!cardBack;
  if(!reduce.matches)celebrate(90);
  if(cardBack)makeCalendarBack();
  card.classList.toggle('back',cardBack);
  card.querySelector('.calendar-back').hidden=!cardBack;
  button.setAttribute('aria-pressed',String(cardBack));
  button.setAttribute('aria-label',cardBack?'翻到年度人格':'翻到全年日历');
  button.textContent=cardBack?'正面 ↻':'翻面 ↻'
 }
 if(reduce.matches){swap();return}
 card.dataset.turning='true';
 const frames=(from,to)=>[{transform:'perspective(1300px) rotateY('+from+'deg)'},{transform:'perspective(1300px) rotateY('+to+'deg)'}];
 card.animate(frames(0,90),{duration:208,easing:'ease-in'}).onfinish=()=>{
  if(!card.isConnected)return;
  swap();
  card.animate(frames(-90,0),{duration:299,easing:'cubic-bezier(.14,.75,.17,1)'}).onfinish=()=>delete card.dataset.turning
 }
}
