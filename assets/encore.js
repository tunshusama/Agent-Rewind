// Rankings and the two reveals share the same ordering and coverage rules.
onLanguage(()=>Object.assign(titles,{band:L('年度排行','Rankings'),coast:L('每月搭档','Monthly agents'),tides:L('Token 潮汐','Token tides'),agentstar:L('年度 Agent','Top Agent'),modelstar:L('年度模型','Top model')}));
Object.assign(labels,{band:'LINEUP',coast:'MONTH BY MONTH',tides:'TOKEN TIDES',agentstar:'AGENT OF THE YEAR',modelstar:'MODEL OF THE YEAR'});
const productKeys={codex:'codex',agy:'agy',kimi:'kimi',work:'kimi',office:'kimi',claude:'claude',cursor:'cursor',
 deepseek:'deepseek',claw:'claw',hermes:'hermesagent',gemini:'gemini',chatgpt:'openai'};
const agentRows=Object.entries(f.agents).map(([id,a])=>({...a,id,mark:productKeys[id]})).sort((a,b)=>b.count-a.count);
function familyMark(name){
 const n=name.split('/').pop();
 if(/^(gpt|o[134](-|$)|chatgpt)/.test(n))return 'openai';
 if(/^(kimi|k[23])/.test(n))return 'kimi';
 if(/^claude/.test(n))return 'claude';
 if(/^gemini/.test(n))return 'gemini';
 if(/^deepseek/.test(n))return 'deepseek';
 if(/^glm/.test(n))return 'zai';
 if(/^composer/.test(n))return 'cursor';
 if(/^grok/.test(n))return 'grokbot';
}
function modelTitle(id){
 return id.replace(/^gpt-/i,'GPT-').replace(/^glm-/i,'GLM-').replace(/^k(?=\d)/,'K')
  .replace(/^(claude|gemini|kimi|composer|grok|deepseek)-/,(_,a)=>(a==='deepseek'?'DeepSeek':a[0].toUpperCase()+a.slice(1))+' ')
  .replace(/\b(opus|sonnet|haiku|pro|flash|astra|sol|luna|terra|neon|carbon|hydrogen|codex)\b/g,a=>a[0].toUpperCase()+a.slice(1));
}
const modelRows=(f.models||[]).map(m=>({...m,id:m.name,name:modelTitle(m.name),mark:familyMark(m.name)}));
const knownModels=modelRows.filter(a=>a.count>0).sort((a,b)=>b.count-a.count||b.days-a.days);
const identified=knownModels.reduce((n,m)=>n+m.count,0);
const pct=(n,d)=>d?(n/d*100).toFixed(1).replace(/\.0$/,'')+'%':'—';
const units=n=>english?englishUnits(n):n>=1e8?[1e8,'亿']:n>=1e4?[1e4,'万']:[1,''];
function scaled(n,precision=2){
 const [base,suffix]=units(n);return base===1?fmt(n):+(n/base).toFixed(precision)+suffix
}
function badgeMark(a){
 return a.mark?emblem(a.mark,['cursor','kimi','hermesagent','zai'].includes(a.mark)?'dark-badge':''):'<span class="initials">'+esc(Array.from(a.name.trim()).slice(0,2).join('').toUpperCase())+'</span>'
}
const rankData=asModel=>asModel?knownModels:agentRows;
const tied=rows=>rows.length>1&&rows[0].count===rows[1].count;
const topLabel=rows=>rows.length?rows[0].name+(tied(rows)?L('（并列）',' (tie)'):''):L('未记录','No data');
function trackTabs(cmd,items,selected,title){
 return '<div class="track-tabs" role="group" aria-label="'+esc(title)+'">'+items.map((v,i)=>
 btn(cmd+i,esc(v),'','aria-pressed="'+(selected===i)+'"')).join('')+'</div>'
}
let rankingModel=false;
function lineup(){
 const rows=rankData(rankingModel),cards=rows.slice(0,3);
 return '<div class="cast-copy">'+(identified?trackTabs('rankby',['Agent',L('模型','Model')],+rankingModel,L('年度排行','Rankings')):'')+
 '<p id="rank"></p><h1 id="agentName" class="show"></h1><p id="detail" class="ui-detail late"></p>'+
 '<div class="actions late">'+(cards.length>1?btn('cycleagent',L('换一张 ↻','Next ↻'),'link'):'')+
 btn('agents',L('查看全部 ','All ')+rows.length+L(' 个',' ')+(rankingModel?L('模型','models'):L('搭档','agents'))+' →','link')+'</div></div>'+
 '<div class="disks show count'+cards.length+'">'+cards.map((a,i)=>btn('agent'+i,diskLabel(a,i),'disk tilt','aria-label="'+esc(a.name)+L('，',', ')+a.count+' '+L('条输入','prompts')+'"')).join('')+'</div>'
}
function rankSwitch(asModel){
 if(key!=='band'||!identified||asModel===rankingModel)return;
 rankingModel=asModel;
 // Retain the selector and copy column so the heading does not replay its page entrance.
 const fragment=document.createElement('template');
 fragment.innerHTML=lineup();
 const disks=fragment.content.querySelector('.disks');
 disks.classList.add('restacked');
 const actions=fragment.content.querySelector('.actions');
 actions.classList.remove('late');
 film.querySelector('.disks').replaceWith(disks);
 film.querySelector('.actions').replaceWith(actions);
 all('.cast-copy .track-tabs button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===+asModel)));
 selectAgent(0)
}
function panel(title,html){
 stopTour();
 $('#more').innerHTML='<h2 id="heading">'+esc(title)+'</h2>'+html;
 drawer.showModal();drawer.scrollTop=0;stage.classList.add('away')
}
function rankingPanel(asModel,idx=-1){
 const annual=idx<0;
 const rows=rankData(asModel).map(a=>({...a,n:annual?a.count:a.months[idx]})).filter(a=>a.n).sort((a,b)=>b.n-a.n);
 const recorded=rows.reduce((n,a)=>n+a.n,0),count=annual?f.count:f.months[idx];
 const label=asModel?L('模型','Model'):'Agent';
 let body=asModel?'<p>'+L('已识别','Known')+' '+fmt(recorded)+' / '+fmt(count)+L(' 条输入。未识别 ',' prompts. The remaining ')+fmt(count-recorded)+' '+L('条，不参与排名。占比按已识别输入计算。','are excluded from model shares.')+'</p>':'<p>'+L('共','Total')+' '+fmt(count)+' '+L('条输入','prompts')+'</p>';
 if(asModel)body+='<details><summary>'+L('统计口径','Method')+'</summary><p>'+L('按本地记录的模型标识统计。每条输入只计一次，优先使用该轮首个回答的型号，或采用明确的轮次、输入和会话配置。自动路由与缺失型号不推测。用量按各次响应独立归属，缓存已含在输入中。','Based on local model IDs. Each prompt counts once, using the first response or the saved selection. Unknown routes stay unknown. Token counts follow individual responses and already include cached reads.')+'</p></details>';
 body+=rows.map((a,i)=>{
  const sources=asModel?Object.entries(a.agents).map(([k,n])=>esc(f.agents[k].name)+' '+fmt(n)).join(' · '):'';
  const stats=annual?'<br>'+fmt(a.days)+L(' 天 · ',' days · ')+fmt(a.rooms)+L(' 段对话',' chats')+(asModel?'<br>'+sources:'')+
   '<br>'+((a.input+a.output)?fmt(a.input+a.output)+' Tokens':L('用量未记录','No usage data')):'';
  return '<article class="rank-item"><div><span>'+pad(rows.findIndex(v=>v.n===a.n)+1)+'　'+esc(a.name)+'</span><b>'+fmt(a.n)+' '+L('条','prompts')+'</b></div>'+
    '<i style="width:'+100*a.n/rows[0].n+'%"></i><small>'+pct(a.n,recorded)+stats+'</small></article>'
 }).join('');
 if(!rows.length)body+='<p>'+(count?L('没有可识别的型号','No model IDs'):L('当月无输入记录','No prompts this month'))+'</p>';
 if(annual&&asModel){
  for(const m of modelRows.filter(a=>!a.count))body+='<p>'+esc(m.name)+L(' · 仅记录到 ',' · Usage only: ')+fmt(m.total)+' Tokens</p>';
  if(f.unknownModelTokens?.total)body+='<p>'+L('另有','Another')+' '+fmt(f.unknownModelTokens.total)+' Tokens '+L('未标注模型。','have no model ID.')+'</p>'
 }
 if(!annual){
  const arrow=(delta,label)=>'<button data-shift="'+delta+'" aria-label="'+label+'">'+(delta<0?'←':'→')+'</button>';
  body='<div class="rank-nav">'+arrow(-1,L('上个月','Previous month'))+
   (identified?'<div class="track-tabs" role="group" aria-label="'+L('排行类型','Rank by')+'"><button data-kind="0" aria-pressed="'+!asModel+'">Agent</button><button data-kind="1" aria-pressed="'+asModel+'">'+L('模型','Model')+'</button></div>':'')+
   arrow(1,L('下个月','Next month'))+'</div>'+body
 }
 panel((annual?L('年度','Annual'):monthLabel(idx,false,' '))+(asModel?L('模型排行',' model ranking'):L(' Agent 排行',' Agent ranking')),body);
 if(!annual){
  const move=(m,mode,selector)=>{
   if(mode!==asModel)performanceScene.mode(+mode);
   performanceScene.select(m);
   rankingPanel(mode,m);
   drawer.querySelector(selector).focus({preventScroll:true})
  };
  for(const el of drawer.querySelectorAll('[data-shift]'))el.onclick=()=>move((idx+12+(+el.dataset.shift))%12,asModel,'[data-shift="'+el.dataset.shift+'"]');
  for(const el of drawer.querySelectorAll('[data-kind]'))el.onclick=()=>move(idx,!!+el.dataset.kind,'[data-kind="'+el.dataset.kind+'"]');
  drawer.querySelector('.rank-nav').onkeydown=e=>{
   if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
   e.preventDefault();
   drawer.querySelector('[data-shift="'+(e.key==='ArrowRight'?1:-1)+'"]').click()
  }
 }
}
function awardFacts(){
 return '<div class="honours">'+[[L('年度 Agent','Top Agent'),topLabel(agentRows)],[L('年度模型','Top model'),topLabel(knownModels)]].map(([title,value])=>
  '<div><small>'+title+'</small><b style="--length:'+Math.max(7,typeLength(value))+'">'+esc(value)+'</b></div>').join('')+'</div>'
}
let performanceScene=null,nextPlate=null,prepareFrame=0,prepareIdle=0;
function sceneDensity(id,w,h){
 // Bound animated pixels independently of native text, poster and UI resolution.
 const dense=id==='coast'||id==='tides',area=dense?1480000:2200000;
 return Math.min(devicePixelRatio||1,2,Math.sqrt(area/(w*h)),(dense?1740:2210)/Math.max(w,h))
}
function newPlate(id){
 if(id==='coast'||id==='tides')return makeSea(id==='coast');
 if(id==='phrase')return makeAurora();
 return makeAward(id==='modelstar')
}
function prepareNeighbour(){
 clearTimeout(prepareFrame);
 if(prepareIdle&&window.cancelIdleCallback)cancelIdleCallback(prepareIdle);
 nextPlate=null;
 const id=order[pos+1],here=key;
 if(filmSeeking||reduce.matches||!['coast','tides','modelstar'].includes(id))return;
 // Keep at most one neighbour, never a hidden playback loop or a second set of controls.
 function prime(){
  if(key!==here||document.hidden||clockHold!==null||drawer.open||directory.open||reduce.matches)return;
  const w=innerWidth,h=innerHeight;
  const scene=newPlate(id);
  const target=document.createElement('canvas');
  target.width=target.height=1;
  const g=target.getContext('2d'),d=sceneDensity(id,w,h);
  g.scale(d,d);scene.resize(w,h);
  scene.draw(g,w,h,0,id==='tides');
  nextPlate={id,scene};
  if(id==='tides'){
   // The sky and water are independent paints. Yield between them for input and animation.
   const water=()=>{
    if(nextPlate?.scene===scene&&key===here&&!document.hidden&&clockHold===null)scene.draw(g,w,h,0)
   };
   if(window.requestIdleCallback)prepareIdle=requestIdleCallback(water,{timeout:710});
   else prepareFrame=setTimeout(water,76)
  }
 }
 prepareFrame=setTimeout(()=>{
  if(window.requestIdleCallback)prepareIdle=requestIdleCallback(prime,{timeout:850});
  else prime()
 },1150)
}
function startPerformance(){
 const canvas=film.querySelector('canvas.scenescape');
 if(!canvas)return;
 const g=canvas.getContext('2d');
 let w=0,h=0,ratio=1;
 const scene=canvas.closest('.hour-city')?makeHours():nextPlate?.id===key?nextPlate.scene:newPlate(key);
 scene.mount?.();
 function resize(){
  w=innerWidth;h=innerHeight;
  ratio=sceneDensity(key,w,h);
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  g.setTransform(ratio,0,0,ratio,0,0);
  scene.resize(w,h);
 }
 resize();
 performanceScene={...scene,resize,draw(ms){g.save();scene.draw(g,w,h,Math.max(0,ms));g.restore()}};
 if(!reduce.matches)performanceScene.draw(0)
}
const scenery='<canvas class="scenescape" aria-hidden="true"></canvas>';
function scatter(seed){
 let x=seed;return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)
}
function gradient(g,x,y,u,v,stops){
 const l=g.createLinearGradient(x,y,u,v);
 for(const [p,c] of stops)l.addColorStop(p,c);
 return l
}
function haze(g,x,y,rx,ry,color,edge='transparent'){
 g.save();g.translate(x,y);g.scale(rx,ry);
 const l=g.createRadialGradient(0,0,0,0,0,1);l.addColorStop(0,color);l.addColorStop(1,edge);
 g.fillStyle=l;g.fillRect(-1,-1,2,2);g.restore()
}
function circle(g,x,y,r,c){
 g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()
}
