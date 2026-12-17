// Evidence comes from the local compiler. Display copy cannot create or edit a quote.
const memories=payload.memories||[];
const edition=payload.edition||{};
const {synopses=[],notebooks=[],first=null}=edition;
const hasPersonal=!!(payload.edition||payload.feedback);
const hasQuotes=!!(memories.length||edition.echoes?.length||
 Object.values(payload.feedback?.samples||{}).some(lines=>lines.length));
let thoughts;
onLanguage(()=>{thoughts=payload.feedback?[{name:L('夸奖','Praise'),mood:'grin',field:'praise'},{name:L('吐槽','Criticism'),mood:'sigh',field:'criticism'}].filter(t=>payload.feedback.totals[t.field]>0):[]});
let guarded=false;
Object.assign(labels,{notebook:'PROJECTS',voice:'FEEDBACK'});
onLanguage(()=>Object.assign(titles,{notebook:L('年度项目','Projects'),voice:L('年度反馈','Feedback')}));
function installChapters(){
 const after=(anchor,id)=>order.splice(order.indexOf(anchor)+1,0,id);
 if(notebooks.length)after(order.includes('projects')?'projects':'coast','notebook');
 const closing=order.includes('phrase')?'phrase':'agentstar';
 if(thoughts.length)order.splice(order.indexOf(closing),0,'voice')
}
let bookIndex=0,voiceIndex=0;
function firstLine(){return first===null?null:example(guarded?synopses[first]:memories[first].excerpt)}
function firstLabel(){
 const row=memories[first];
 return date(row.date)+' · '+row.agent+' · '+(guarded?L('回顾','Recap'):row.summarized?L('摘要','Summary'):row.whole?L('原文','Original'):L('摘录','Excerpt'))
}
function tabs(items,now,action){
 if(items.length<2)return '';return '<div class="pickers">'+items.map((item,j)=>btn(action+j,esc(example(item.tab||item.name||item.code)),'tab','aria-pressed="'+(j===now)+'"')).join('')+'</div>'
}
function projectScreen(){
 const b=notebooks[bookIndex];
 const icon=b.glyph==='cut'?
 '<path d="M5 10H43V38H5Z M5 16H43M5 32H43M14 10V16M24 10V16M34 10V16M14 32V38M24 32V38M34 32V38"/><path d="M21 20L28 24L21 28Z" fill="currentColor"/>':
 b.glyph==='talk'?'<path d="M5 24V27M11 18V32M17 11V37M23 16V33M29 6V42M35 14V34M41 20V28"/>':
 '<path d="M8 7H38V41H8ZM14 17L17 20L22 14M14 29L17 32L22 26M28 17H32M28 29H32"/>';
 return `<div class="glass07" aria-live="polite">
     <svg aria-hidden="true" viewBox="0 0 48 48" stroke="currentColor" stroke-width="3" fill="none">${icon}</svg>
     <h2>${esc(example(b.title))}<span></span></h2>
     <p>${esc(example(b.summary))}</p>
    </div>`
}
function renderProjects(){
 const bezel=film.querySelector('.bezel07');
 if(!bezel){film.innerHTML=notebook();return}
 bezel.innerHTML=projectScreen();
 film.querySelectorAll('.panel07 .tab').forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===bookIndex)))
}
function notebook(){
 return `<h1 class="year07">${L('这一年，你和 Agent 一起做了哪些项目？','What did you build together?')}</h1>
 <section class="monitor07" aria-label="${L('年度项目回顾','Project recap')}">
  <div class="foot07"></div>
  <div class="shell07">
   <div class="bezel07">
    ${projectScreen()}
   </div>
   <div class="panel07">
    <div class="badge07"><i></i>REWIND</div>
    ${tabs(notebooks,bookIndex,'book')}
    <div class="vent07" aria-hidden="true"><i></i></div>
   </div>
  </div>
 </section>`
}
function badgeFace(mood){
 const sad=mood==='unsure'||mood==='sigh',wide=mood==='wow';
 const decor=seq(20,j=>'<i style="--a:'+j*18+'deg"></i>');
 const mouth=wide?'<ellipse cx="150" cy="187" rx="17" ry="23" fill="#292029"/>':
   '<path d="'+(sad?'M115 199 Q148 166 185 192':'M94 172 C104 243 204 244 215 171')+'" fill="none" stroke="#282027" stroke-width="10" stroke-linecap="round"/>';
 const face='<g class="eyes"><ellipse cx="103" cy="119" rx="10" ry="22"/><ellipse cx="197" cy="119" rx="10" ry="22"/></g>'+
 (sad?'<path d="M82 90 Q101 89 111 75 M189 75 Q200 89 218 90" fill="none" stroke="#282027" stroke-width="8" stroke-linecap="round"/>':'')+
 '<g class="mouth">'+mouth+'</g><ellipse cx="68" cy="164" rx="20" ry="9" fill="#f55830" opacity=".72"/><ellipse cx="231" cy="164" rx="20" ry="9" fill="#f55830" opacity=".72"/>';
 return '<div class="face '+mood+'"><div class="sunbeams">'+decor+'</div>'+sheet('face-drawing',face,'0 0 300 300')+'</div>'
}
function yourVoice(){
 const m=thoughts[voiceIndex],stats=payload.feedback;
 const n='<em>'+fmt(stats.totals[m.field])+(english?'':' 条')+'</em>';
 const title=english?(m.field==='praise'?'You sent '+n+'<br>compliments':'You shared '+n+'<br>critiques'):m.field==='praise'?'你的 Agent 收到了你的<br>'+n+'夸奖':'你的 '+n+'吐槽，<br>Agent 也稳稳接住了';
 const sumSet=new Set(stats.summarized?.[m.field]||[]);
 const quotes=guarded?'':stats.samples[m.field].map((text,i)=>sumSet.has(i)?'<li class="is-summary">'+esc(example(text))+'</li>':'<li>「'+esc(example(text))+'」</li>').join('');
 return '<div class="feeling"><div class="feelmark">'+(thoughts.length>1?btn('expression',badgeFace(m.mood),'face-hit','aria-label="'+L('切换反馈类型','Switch feedback')+'"'):'<div class="face-hit">'+badgeFace(m.mood)+'</div>')+'</div>'+
 '<div class="yourwords" aria-live="polite"><h1>'+title+'</h1>'+
 (quotes?'<ul class="feedback-quotes">'+quotes+'</ul>':'')+'</div></div>'+tabs(thoughts,voiceIndex,'sense')
}
function chapterMemory(){
 if(key==='notebook')renderProjects();
 if(key==='voice')film.innerHTML=yourVoice();
 if(key==='voice')stage.dataset.mood=thoughts[voiceIndex].mood;
}
function openMemory(cmd,n){
 const focused=film.contains(document.activeElement)?document.activeElement.dataset.do:null;
 if(cmd==='book'&&n===bookIndex||cmd==='sense'&&n===voiceIndex)return;
 if(cmd!=='book')stage.classList.add('new-entry');
 if(cmd==='book')bookIndex=n;
 else if(cmd==='sense')voiceIndex=n;
 else if(cmd==='expression')voiceIndex=(voiceIndex+1)%thoughts.length;
 chapterMemory();
 if(focused)film.querySelector('[data-do="'+focused+'"]')?.focus({preventScroll:true})
}
function setProtected(on){
 if(turn)abandonCut();
 guarded=on;
 syncQuoteControl();
 document.documentElement.toggleAttribute('data-guard',on);
 if(key==='voice'){
  stage.classList.add('new-entry');chapterMemory()
 }
 if(key==='phrase'&&performanceScene)performanceScene.draw(reduce.matches?7000:liveNow()-clockStart);
 if(key==='first'&&first!==null&&$('.prompt-fragment')){
  $('.prompt-fragment').textContent=firstLine();$('.prompt-fragment').setAttribute('aria-label',firstLabel());
  $('.citation-label').textContent=firstLabel()
 }
}
