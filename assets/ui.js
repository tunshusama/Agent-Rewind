installChapters();
let openArchive;
onLanguage(()=>{openArchive=btn('unseal',L('打开档案 ↓','Open archive ↓'),'link')});
const pages={
 cover:openingContent,first:firstContent,
 notebook:()=>'',voice:()=>'',
 rhythm(){
  const [left,right]=monthNotes(-1);
  return '<div class="orbit"><aside class="edge-note late">'+left+'</aside>'+
   '<div class="dial"><canvas class="show" aria-label="'+L('点击圆环查看各月的输入量','Explore monthly prompts')+'"></canvas><div id="center" class="ui-center">'+calendarCenter(-1)+'</div><div class="day-hint" hidden></div></div>'+
   '<aside class="edge-note late">'+right+'</aside></div><p class="late calendar-story">'+calendarStory(-1)+'</p>'
 },
 band:lineup,
 coast:()=>oceanPage(true),tides:()=>oceanPage(false),
 agentstar:()=>awardPage(false),modelstar:()=>awardPage(true),
 projects(){
  function projectArt(i){
   const glyph=[
    seq(12,j=>'<path transform="rotate('+j*30+' 24 24)" d="M24 4V14"/>'),
    '<path d="M9 22a15 15 0 0 1 27-7l3 5m0-10v10H29M39 26a15 15 0 0 1-27 7l-3-5m0 10V28h10"/>',
    '<path fill="currentColor" stroke="none" d="M24 1Q26 22 47 24Q26 26 24 47Q22 26 1 24Q22 22 24 1"/>'
   ][i];
   const strands=seq(20,j=>{
    const d=[
     'M-5 '+(16+3*j)+'Q75 '+(100-2*j)+' 132 '+(54-j)+'T260 '+(12+j*3),
     'M-5 '+(30+j*2)+'C42 '+(-42+j*4)+' 90 '+(132-j*3)+' 148 '+(47-j)+'S210 '+(17+j*3)+' 260 '+(55+j),
     'M-5 '+(66-j)+'C120 '+(70-j*4)+' 135 '+(-50+j*6)+' 260 '+(38+j*2)
    ][i];
    return '<path d="'+d+'"/>'
   });
   return '<svg aria-hidden="true" class="stat-glyph" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round">'+glyph+'</svg>'+
    '<svg aria-hidden="true" class="stat-wave" viewBox="0 0 250 90" preserveAspectRatio="none" fill="none" stroke="currentColor">'+strands+'</svg>'
  }
  const slips=[f.newProjects,f.returned,f.favoriteDays].map((n,i)=>btn('project'+i,
   '<b>'+[L('仅一天使用','One day'),L('多天使用','Revisited'),L('最常用的项目','Most active')][i]+'</b><span><strong>'+n+'</strong> '+(i===2?L('天','days'):L('个',''))+'</span>'+projectArt(i),'slip tilt','style="--digits:'+String(n).length+'"')).join('');
  const bays=seq(13,i=>{
   const annual=i===6;
   const tone=['#8d99c3','#bdd4ff','#535e93','#a4aaff','#e2e8f5','#8592e7','#ff572e','#cddfff','#8c9ad3','#565e9c','#86d9ce','#aff2df','#a2b2dc'][i];
   return '<span class="case-slot"><span class="case-spine'+(annual?' annual':'')+'" style="--paper:'+tone+';--h:'+ [83,86,86,91,88,91,100,91,88,84,89,89,84][i]+'%">'+
    '<i>'+(annual?'✦':pad(i<6?i+1:i))+'</i><em>'+(annual?f.year:'')+'</em></span></span>'
  });
  return '<div class="archive-head"><h1>'+L('今年，你打开了','You opened')+' <span class="archive-total">'+fmt(f.projects)+'</span> '+L('个项目文件夹','project folders')+'</h1><p id="detail" class="ui-detail" aria-live="polite">'+openArchive+'</p></div>'+
   btn('extract','<span aria-hidden="true" class="archive-wall">'+bays+'</span>','archive-rack','aria-label="'+L('抽出年度档案','Open project archive')+'"')+
   '<div class="case-flight" aria-hidden="true"><div class="case-edge">✦<em>'+f.year+'</em></div><div class="case-cover"><b>✦</b><span>'+f.year+'</span></div></div>'+
   '<div class="folder" inert><div class="folder-back"></div>'+slips+'<div class="folder-lip">'+burst+'</div></div>'
 },
 tokens(){
  const bill='<div class="letterhead">'+burst+'<b>'+f.year+'</b></div>'+
    [[L('输入','Input'),t.input],[L('其中，缓存读取','Cached'),t.cached],[L('输出','Output'),t.output],[L('合计','Total'),t.total]].map(([k,v])=>'<div class="entry">'+k+'<b>'+fmt(v)+'</b></div>').join('')+
    '<i class="barcode"></i><span>'+L('查看用量明细　','View usage ')+'↗</span>';
  const unitText=unit[0];
  const scope=L('用量覆盖 ','Coverage: ')+fmt(t.measured)+' / '+fmt(f.rooms)+L(' 段对话',' chats');
  return '<div class="machine-slot"><div class="roller"></div>'+btn('tokens',bill,'paper','aria-label="'+L('查看用量明细','View usage')+'"')+'</div>'+
   '<div class="bill-copy"><p class="kicker">'+L('年度用量','Token usage')+'</p><h1 class="sum show" style="--digits:'+String(total).length+'">'+number(total)+'<em>'+unitText+'</em><span>Tokens</span></h1>'+
   '<div class="measure late"><span>'+scope+'</span>'+
   (cache===null?'':'<span>'+line(L('缓存读取占输入的 ','Cached input: ')+cache+'%')+'</span>')+'</div>'+save()+'</div>'+receiptBars()
 },
 topics(){
  return '<div class="subject"><p>'+esc(words.topics)+'</p><h1 class="show">'+
    (topics.length>1?btn('subjects','<span id="subject"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8l8 8 8-8"/></svg>','subject-button','aria-haspopup="dialog" title="'+L('查看全部话题','All topics')+'"'):'<span id="subject"></span>')+'</h1></div><div id="halves" class="late"></div>'+
    '<div class="flow-tools late">'+(topics.length>1?btn('cycle',L('下一个 ↻','Next ↻'),'link')+btn('zoom',L('只看这条','Isolate'),'link','aria-pressed="false"'):'')+
    '</div>'+
    '<div class="river show"><canvas aria-label="'+L('横轴上下对称显示各话题的每月输入数','Monthly prompts by topic mirrored across the timeline')+'"></canvas><div id="tip" class="ui-tip" hidden></div><i class="river-guide" hidden></i></div>'+
    '<div class="scale late">'+seq(12,i=>'<span>'+monthLabel(i,true,'')+'</span>')+'</div>'
 },
 night(){
  const n=f.late,rate=f.nightCount/f.count*100,late=+n.time.slice(0,2)<4;
  return '<div class="memory"><p>'+date(n.date)+L('，',', ')+(late?L('凌晨','early morning'):L('深夜','late night'))+'</p><h1 class="show">'+esc(n.time)+'</h1>'+
   note(L('那晚，你还在和 ','You were talking to ')+r.lateAgent+(n.topic?L(' 聊',' about ')+topicLabel(n.topic)+L('。','.'):L(' 对话。','.')))+
   '<div class="clock-note late"><small>'+L('全年有','This year,')+' '+rate.toFixed(1)+'% '+L('的输入发生在凌晨','of prompts came before 4 am')+'</small>'+
    (hasHours?btn('hours',L('看全天分布 ↗','By hour ↗'),'link hours-link'):'')+'</div></div>'+
   '<div class="lampshade show">'+sheet('lampWire','<path d="M97 90.7 Q128 91 139 93 T180 106" fill="none" stroke="#111010" stroke-width="1.46"/>','0 0 100 100')+btn('lamp',art('lamp'),'lamp tilt','aria-label="'+L('切换台灯','Toggle lamp')+'" aria-pressed="true"')+'</div>'
 },
 phrase(){
  const question=esc(s.lines.phrase||words.guess);
  if(!revealed)return scenery+flightKeys()+'<div class="guess"><p>'+question+'</p><h1 class="late">'+L('你单独发了','You sent this')+' '+fmt(r.times)+' '+L('次。','times.')+'</h1></div>'+
    btn('reveal',art('keycap')+'<span><strong><svg aria-hidden="true" viewBox="0 0 80 112" style="display:block;width:.8em;height:1.12em" fill="currentColor"><path d="M18 36 C20 13 62 12 62 35 C62 52 40 50 40 67" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round"/><circle cx="40" cy="91" r="9"/></svg></strong><u>'+L('按下揭晓','Reveal')+'</u></span>','mystery tilt show','aria-label="'+L('按下揭晓','Reveal')+'"');
  return scenery+auroraAnswer()
 },
 end(){
  cardBack=false;
  return '<div class="collect tilt show"><div class="serial">'+stamp+'AGENT REWIND · '+f.year+btn('flip',L('翻面 ↻','Flip ↻'),'flipKey','aria-label="'+L('翻到全年日历','Show calendar')+'" aria-pressed="false"')+'<span>№ '+pad(['band','duo','loop','deep','scout','solo','free','debut'].indexOf(p.id)+1)+'</span></div>'+
   '<div class="pin">'+art('pin-'+p.id)+'</div><div class="identity"><small>'+L('你的年度 AI 人格','Your AI persona')+'</small><h1 style="--chars:'+hero.length+'">'+esc(hero)+'</h1>'+
   '<p>'+esc(reason)+'</p>'+awardFacts()+'<b id="quote" class="ui-quote"></b></div><div class="calendar-back" hidden></div></div>'+
   '<div class="options late">'+btn('preview',L('预览海报','Preview'),'cta previewKey','aria-haspopup="dialog"')+btn('save',L('保存 ↓','Save ↓'),'link')+btn('again',L('再看一遍 ↻','Replay ↻'),'link')+'</div><p class="farewell">'+esc(s.lines.end||words.end)+'</p>'
 },
 work:()=>'<p>'+L('年度代表作','Your highlight')+'</p><h1 class="show">'+esc(r.work)+'</h1>'
};
let anim,hold,waking,turn;
// Transfer only the painted surface. Moving the original canvases preserves their pixels
// without GPU readback, duplicate images, header reflow or re-creating the navigation DOM.
function departing(){
 const copy=stage.cloneNode(false);
 copy.removeAttribute('id');copy.classList.remove('pulse');
 copy.classList.add('frozen');copy.inert=true;copy.setAttribute('aria-hidden','true');
 const moving=stage.getAnimations?.({subtree:true})||[];
 // A rapid second turn must leave a partly entered title where it actually is.
 const poses=new Map();
 for(const animation of moving){
  const node=animation.effect?.target;
  if(!node||!film.contains(node)||poses.has(node)||animation.playState!=='running')continue;
  if(!node.matches('.show,.late,.prize-name h1,.prize-title,.prize-caption,.monitor07,.year07,.guess,.mystery,.key-sky,.answer>p,.echo-line,.coin,.glass07'))continue;
  const css=getComputedStyle(node);poses.set(node,[css.opacity,css.transform])
 }
 for(const [node,[opacity,transform]] of poses){
  node.style.opacity=opacity;node.style.transform=transform
 }
 for(const node of [$('#press'),film]){
  const layer=node.cloneNode(false);
  layer.removeAttribute('id');layer.removeAttribute('aria-live');
  layer.append(...node.childNodes);copy.append(layer)
 }
 copy.querySelectorAll('[id]').forEach(el=>{
  if(['ivory01','alloy01'].includes(el.id))el.id='exit-'+el.id;
  else{el.dataset.former=el.id;el.removeAttribute('id')}
 });
 copy.querySelectorAll('.ui-tip,.day-hint').forEach(n=>n.hidden=true);
 return copy
}
function countUp(){
 const el=$('[data-num]');
 if(!el||reduce.matches||key==='tokens')return;
 const n=el.dataset.num,start=liveNow();
 // Reserve the final width, so a new digit doesn't move its unit.
 el.style.minWidth=el.offsetWidth+'px';
 function tick(){
  if(!el.isConnected)return;
  const now=liveNow();
  const u=clamp01((now-start-(key==="rhythm"?730:0))/700);
  el.textContent=u===1?n:String(Math.round(+n*(1-(1-u)**3)));
  if(u===1)el.style.removeProperty('min-width');
  if(u<1)anim=requestAnimationFrame(tick)
 }
 tick()
}
function show(i){
 if(i<0||i>=order.length||drawer.open||directory.open)return;
 if(tourPaused)stopTour();
 clearTimeout(hold);stopScene();
 cancelAnimationFrame(anim);
 abandonCut()
 const dir=Math.sign(i-pos);
 const seed02=key==='first'&&order[i]==='rhythm'&&stage.classList.contains('first')&&film.querySelector('.inscribed')?film.querySelector('.pair i')?.getBoundingClientRect():null;
 const lastView=dir&&!reduce.matches&&key?departing():null;
 delete stage.dataset.mood;stage.style.removeProperty('--ignition');
 if(order[i]==='band'&&dir)rankingModel=false;
 if(order[i]==='phrase'&&dir>0)revealed=false;
 pos=i;key=order[i];month=-1;focusIndex=-1;revealStart=null;
 stage.className='frame '+key+(key==='phrase'&&revealed?' burst':'');
 archiveUntil=0;
 chapter();
 $('#prev').disabled=!i;$('#next').disabled=i===order.length-1;
 updateTimeline(i);
 $('#press').innerHTML=ground()+yearPlate(key)+botanicalScene(key);darkPlate();
 film.innerHTML=(pages[key]||railScene)();
 chapterMemory();
 if(key==='rhythm')ring();
 if(key==='topics')river();
 if(key==='band')selectAgent(0);

 if(key==='end')options();
 startPerformance();countUp();sceneClock();openFestival();
 if(lastView)handoff(lastView,dir,seed02);
 trackScene();prepareNeighbour()
}
function options(){
 $('#quote').textContent=printPhrase?quoteText():'';
 $('.collect').classList.toggle('imprinted',printPhrase);
 $('.collect').classList.toggle('lots-of-type',podium.reduce((a,n)=>a+typeLength(n),0)>39);

}
function allRails(){
 stopTour();
 const data=railData(),sum=f[key].count;
 $('#more').innerHTML='<h2 id="heading">'+date(f[key].date)+' '+L('的搭档',' · Agents')+'</h2>'+
 data.map(([name,n],i)=>'<button class="line-row" data-rail="'+i+'" aria-pressed="'+(i===focusIndex)+'"><span>'+esc(name)+'</span><b>'+fmt(n)+L(' 条　',' prompts · ')+(n*100/sum).toFixed(1)+'%</b><i style="background:'+railColors[i%railColors.length]+';width:'+n*100/sum+'%"></i></button>').join('');
 for(const button of drawer.querySelectorAll('[data-rail]'))button.onclick=()=>{
  selectRail(+button.dataset.rail);drawer.close()
 };
 drawer.showModal();drawer.scrollTop=0;stage.classList.add('away')
}
function details(type){
 if(type==='agents')return rankingPanel(rankingModel);
 stopTour();
 const info=type==='info',tokens=type==='tokens';
 const value=a=>tokens?a.input+a.output:a.count;
 const list=agents.filter(a=>!tokens||a.measured).sort((a,b)=>value(b)-value(a));
 const report=info?
  '<button class="paperBtn" id="editMany">'+L('改改文字','Edit text')+'</button><p>'+L('数据截至','Through')+' '+esc(f.asOf)+'</p><p>'+L('仅计本地有效输入。雪山峰高表示当月榜首的输入量。缓存计入输入用量，话题可重叠。凌晨指','Local prompts only. Peaks show each monthly leader’s count. Input includes cached reads. Topics may overlap. Early morning runs from')+' 00:00 '+L('至','to')+' 03:59'+L('。','.')+'</p>'+
  '<p>'+L('滚轮或方向键翻页。C 目录，A 连播，M 声音。','Scroll or use arrows. C chapters, A autoplay, M sound. ')+(document.fullscreenEnabled?L('F 全屏。','F full screen. '):'')+(hasQuotes?L('P 隐藏原文，文件仍保留摘录。','P hides text without deleting it.'):'')+'</p>'+
  '<p>'+L('配乐','Music')+' · '+esc(score.dataset.name)+'</p>'+
  (f.year===2026?'<details class="yearart"><summary>'+L('年度印花 · 2026 版','2026 prints')+'</summary><p>'+L('全员共用的年度印花，与个人使用记录无关。月份标的是事件，图案是创作联想。','These prints mark events throughout the year and are independent of your history.')+'</p>'+annualPrints().map(([id,what,title,copy,url])=>'<article>'+seal(id)+'<h3>'+esc(what)+'</h3><strong>'+esc(title)+'</strong><div>'+esc(copy)+'</div><small>'+esc(url)+'</small></article>').join('')+'</details>':'')+
  '<details><summary>'+L('图标与代码许可','Icons and code')+'</summary><pre>'+esc($('#marklicense').content.textContent)+'</pre></details><details><summary>'+L('配乐署名','Music credits')+'</summary><pre>'+esc($('#credit').content.textContent)+'</pre></details><details><summary>Anton '+L('与中文字体授权','and Chinese font licenses')+'</summary><pre>'+esc($('#license').content.textContent)+'</pre></details>':
  list.map(a=>'<article>'+esc(a.name)+'<b>'+fmt(value(a))+'</b><i style="width:'+100*value(a)/Math.max(value(list[0]),1)+'%"></i><small>'+(tokens?L('输入 ','Input ')+fmt(a.input)+L(' · 输出 ',' · Output ')+fmt(a.output)+'<br>'+L('缓存','Cached')+' '+fmt(a.cached):a.days+L(' 天 · ',' days · ')+a.rooms+L(' 段对话',' chats'))+'</small></article>').join('');
 $('#more').innerHTML='<h2 id="heading">'+(info?L('关于光轨','About Rewind'):tokens?L('Tokens 明细','Token details'):L('全部搭档','All agents'))+'</h2>'+report;
 if(info)$('#editMany').onclick=openWriting;
 drawer.showModal();drawer.scrollTop=0;stage.classList.add('away')
}
$('#info').onclick=()=>details('info');
$('#close').onclick=()=>drawer.close();
drawer.onclose=()=>stage.classList.remove('away');
drawer.onclick=e=>{
 if(e.target!==drawer)return;
 const box=drawer.getBoundingClientRect();
 if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)drawer.close()
};
$('#mode').onclick=()=>{
 const dark=stage.toggleAttribute('data-dark');darkPlate();
 $('#mode').setAttribute('aria-pressed',dark);
 $('#mode').setAttribute('aria-label',dark?L('切换印刷色','Light mode'):L('切换暗场','Dark mode'));
 if(performanceScene)performanceScene.draw(reduce.matches?7000:liveNow()-clockStart);
 if(key==='rhythm')ring();
 if(key==='topics'){streamState.staticDrawn=false;drawStream(7000)}
};
function wake(){playBoot()}
buildTimeline();
stage.addEventListener('click',e=>{
 const action=e.target.closest('[data-do]')?.dataset.do;
 if(!action&&key==='end'&&e.target.closest('.collect')&&!e.target.closest('button,canvas')&&window.getSelection()?.isCollapsed!==false){
  stopTour();flipCard();return
 }
 if(!action&&key==='first'&&remembered&&!firstState.inscribed&&e.target.closest('.type-stage')){
  stopTour();inscribeFirst();return
 }
 if(!action)return;
 stopTour();
 const [,cmd,num]=action.match(/^([a-z]+)(-?\d+)?$/);
 switch(cmd){
 case 'go':hidePeek();show(+num);film.focus({preventScroll:true});break;
 case 'wake':wake();break;
 case 'submit':inscribeFirst();break;
 case 'confetti':repeatPaper();break;
 case 'readmonth':tokenPanel(+num,0);break;

 case 'zoom':soloRiver();break;
 case 'book':case 'sense':case 'expression':openMemory(cmd,+num);break;
 case 'month':pick(+num);break;
 case 'days':openCalendar();break;
 case 'rail':selectRail(+num);break;
 case 'lineup':allRails();break;
 case 'extract':case 'unseal':setArchive(true);break;
 case 'project':selectProject(+num);break;
 case 'rankby':rankSwitch(!!+num);break;
 case 'cycleagent':selectAgent((focusIndex+1)%Math.min(rankData(rankingModel).length,3));break;
 case 'agent':{
  const count=Math.min(rankData(rankingModel).length,3);
  if(count===1)details('agents');else selectAgent(focusIndex===+num?(focusIndex+1)%count:+num);break
 }
 case 'seaby':performanceScene.mode(+num);break;
 case 'surf':performanceScene.open(+num);break;
 case 'readsea':performanceScene.open();break;
 case 'prize':rankingPanel(key==='modelstar');break;
 case 'tokens':case 'agents':details(cmd);break;
 case 'subjects':openSubjects();break;
 case 'cycle':case 'topic':topic=num===undefined?(topic+1)%topics.length:+num;river();$('#tip').hidden=true;break;
 case 'lamp':$('.lamp').setAttribute('aria-pressed',!stage.classList.toggle('dimmed'));break;
 case 'hours':openHours();break;
 case 'hour':performanceScene?.select(+num);break;
 case 'backnight':closeHours();break;
 case 'reveal':revealAnswer();break;
 case 'flip':flipCard();break;
 case 'again':restart();break;
 case 'save':poster();break;
 case 'preview':printPreview();break;
 case 'write':openWriting();break;
 }
});
stage.onpointermove=e=>{
 if(e.target.closest('header,footer'))return;
 if(key==='cover'&&!waking&&!tour&&!tourPaused&&!reduce.matches&&e.pointerType==='mouse'&&!bootScroll){
  approach(clamp01((e.clientY/innerHeight-.25)/.62)*.67)
 }
 const b=e.target.closest('.tilt');
 if(!b||reduce.matches||e.pointerType==='touch'||key==='cover')return;
 const box=b.getBoundingClientRect(),x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height;
 b.style.setProperty('--rx',(0.5-y)*10+'deg');b.style.setProperty('--ry',(x-.5)*12+'deg');
 b.style.setProperty('--x',100*x+'%');b.style.setProperty('--y',100*y+'%');
 b.onpointerleave=()=>['--rx','--ry','--x','--y'].forEach(prop=>b.style.removeProperty(prop))
};
let archiveUntil=0;
function setArchive(open){
 if(key!=='projects'||stage.classList.contains('unfiled')===open)return;
 stage.classList.toggle('unfiled',open);
 const rack=film.querySelector('.archive-rack'),folder=film.querySelector('.folder');
 const focused=film.contains(document.activeElement);
 rack.inert=open;folder.inert=!open;
 if(open){selectProject(1);celebrate(580)}
 else{stopFestival();film.querySelector('.foil-fall')?.remove();focusIndex=-1;$('#detail').innerHTML=openArchive}
 if(focused)(open?folder.querySelector('.slip[aria-pressed=true]'):rack).focus({preventScroll:true});
 archiveUntil=liveNow()+(reduce.matches?0:open?850:350)
}
function step(d){
 stopTour();
 if(key==='cover'&&d>0){wake();return}
 if(key==='first'&&d>0&&!firstState.inscribed){inscribeFirst();return}
 if(key==='phrase'&&d>0){
  if(!revealed){revealAnswer();return}
  if(revealStart!==null&&liveNow()-clockStart-revealStart<1150)return
 }
 if(key==='projects'){
  if(stage.classList.contains('unfiled')!==(d>0)){setArchive(d>0);return}
 }
 show(pos+d)
}
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
window.onkeydown=e=>{
 if(drawer.open||directory.open||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
 if(e.key==='Escape'&&e.target.closest('.audio-control')){film.focus({preventScroll:true});return}
 if(e.target===gainControl&&/^(Arrow|Home|End|Page)/.test(e.key))return;
 if(e.code==='KeyF'&&document.fullscreenEnabled){if(!e.repeat)expandScreen();return}
 if(e.key==='Escape'&&stage.classList.contains('city-open')){stopTour();closeHours();return}
 if(e.key==='Escape'&&key==='projects'&&stage.classList.contains('unfiled')){stopTour();setArchive(false);return}
 if(e.code==='KeyC'){if(!e.repeat)directoryView();return}
 if(e.code==='KeyR'&&key==='phrase'&&revealed){
  if(!e.repeat){stopTour();revealed=false;show(pos)}
  return
 }
 if(e.code==='KeyR'&&key==='first'){if(!e.repeat)repeatPaper();return}
 if(e.key==='Home'||e.key==='End'){e.preventDefault();stopTour();show(e.key==='Home'?0:order.length-1);return}
 if(e.code==='KeyA'){if(!e.repeat)toggleTour();return}
 if(e.code==='KeyP'&&hasQuotes){if(!e.repeat)setProtected(!guarded);return}
 if(e.key==='Enter'&&!e.target.matches('button,input')&&(key==='cover'||(key==='first'&&!firstState.inscribed)||(key==='phrase'&&!revealed))){
  e.preventDefault();if(!e.repeat)step(1);return
 }
 if(e.code==='KeyM'){if(!e.repeat)$('#sound').click();return}
 if(e.key===' '&&e.target.matches('button:focus-visible,input'))return;
 const dir=({ArrowDown:1,ArrowRight:1,PageDown:1,' ':e.shiftKey?-1:1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1})[e.key];
 if(dir){e.preventDefault();if(!e.repeat)step(dir)}
};
let wheelStamp=-500,wheelMagnitude=0,wheelDirection=0,lock=-500,delta=0,touch;
window.addEventListener('wheel',e=>{
 if(drawer.open||directory.open||e.ctrlKey||e.target.closest?.('.audio-control'))return;
 const movement=(Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX)*(e.deltaMode===1?35:e.deltaMode===2?innerHeight:1);
 if(!movement)return;
 // Use event time, independent of a slow repaint or a paused playback clock.
 // A delayed decaying tail is still the same flick. A fresh push can break it.
 const now=liveNow(),gap=e.timeStamp-wheelStamp,amount=Math.abs(movement);
 const continuing=wheelDirection===Math.sign(movement);
 const fading=continuing&&gap<490&&amount<wheelMagnitude;
 const push=continuing&&now>=lock&&gap>=54&&amount>Math.max(36,2.3*wheelMagnitude);
 if((gap>155&&!fading)||(wheelDirection&&!continuing)||push){delta=0;wheelDirection=0}
 wheelStamp=e.timeStamp;wheelMagnitude=amount;
 if(wheelDirection||now<archiveUntil)return;
 if(key==='cover'&&!reduce.matches){
  if(movement>0)stopTour();
  if(waking)return;
  bootScroll=Math.max(0,bootScroll+movement);
  if(bootScroll>=70){wheelDirection=1;wake()}else approach(bootScroll/80);
  return
 }
 if(key==='first'&&remembered&&!reduce.matches){
  const dy=movement;
  if(!firstState.inscribed&&(dy>0||firstState.reach>0)){
   delta=0;reachFirst(firstState.reach+dy/240);
   if(firstState.inscribed)wheelDirection=1;
   return
  }
  if(firstState.inscribed&&dy>0&&now<firstState.ignoreUntil){delta=0;return}
 }
 if(now<lock){delta=0;return}
 if(Math.sign(delta)!==Math.sign(movement))delta=0;
 delta+=movement;
 if(Math.abs(delta)>36){wheelDirection=Math.sign(delta);step(wheelDirection);delta=0;lock=now+350}
},{passive:true});
stage.addEventListener('pointerdown',e=>{
 if(e.button===0&&e.target.closest('[data-do="wake"]')){
  clearTimeout(hold);
  hold=setTimeout(()=>{if(key==='cover')wake()},420)
 }
});
for(const event of ['pointerup','pointercancel','pointerleave'])stage.addEventListener(event,()=>clearTimeout(hold));
let touchReach=0;
stage.ontouchstart=e=>{
 touch=e.touches.length===1&&!e.target.closest('nav,header,.audio-control')?e.touches[0]:null;touchReach=firstState?.reach||0
};
stage.ontouchcancel=()=>{touch=null};
stage.ontouchmove=e=>{
 if(!touch||waking)return;
 if(touch.target.closest('.clock-axis')&&scrubHours(touch,e.touches[0]))return;
 if(key==='first'&&remembered&&!firstState.inscribed){
  reachFirst(touchReach+(touch.clientY-e.touches[0].clientY)/145);return
 }
 if(key!=='cover')return;
 const travel=touch.clientY-e.touches[0].clientY;
 if(Math.abs(travel)>6)clearTimeout(hold);
 approach(travel/118)
};
stage.ontouchend=e=>{
 clearTimeout(hold);if(!touch)return;
 const x=touch.clientX-e.changedTouches[0].clientX,y=touch.clientY-e.changedTouches[0].clientY;
 if(touch.target.closest('.clock-axis')&&scrubHours(touch,e.changedTouches[0])){touch=null;return}
 if(key==='first'&&remembered&&y>0&&Math.abs(y)>Math.abs(x)){
  if(!firstState.inscribed){if(firstState.reach>.62)inscribeFirst();touch=null;return}
  if(liveNow()<firstState.ignoreUntil){touch=null;return}
 }
 if(Math.max(Math.abs(x),Math.abs(y))>55)step(Math.sign(Math.abs(x)>Math.abs(y)?x:y));
 else if(key==='cover'&&!waking)approach(0);touch=null
};
let sizeFrame;
window.addEventListener('resize',()=>{
 cancelAnimationFrame(sizeFrame);
 sizeFrame=requestAnimationFrame(()=>{
  if(performanceScene){performanceScene.resize();performanceScene.draw(reduce.matches?7000:liveNow()-clockStart)}
  if(key==='rhythm')ring();
  if(key==='topics'&&streamState){streamState.resize();streamState.staticDrawn=false;drawStream(7000)}
 })
});
reduce.addEventListener('change',()=>show(pos));
installLanguage();
show(0);
