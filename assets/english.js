// An offline English edition. Only fixed labels and fictional examples are localized.
function showEnglishReport() {
  const get = id => document.getElementById(id);
  const data = JSON.parse(get('data').textContent);
  const {facts:f,story:s,edition:e={},feedback} = data;
  const root = get('stage');
  root.className = 'rewind-en';
  root.removeAttribute('data-dark');
  document.title = f.year + ' · Agent Rewind';
  const fmt = value => value.toLocaleString('en-US');
  const date = iso => new Date(iso+'T12:00:00').toLocaleDateString('en-US',{month:'long',day:'numeric'});
  const names = {'Kimi 桌面版':'Kimi Desktop','ChatGPT 导出':'ChatGPT',
    '视频创作':'Video','学习备考':'Study','界面设计':'UI design','编程调试':'Programming',
    '数据分析':'Data analysis','产品与增长':'Product','智能体':'AI agents','写作表达':'Writing',
    '语言学习':'Languages','游戏制作':'Game design','办公整理':'Organization','研究阅读':'Research','生活规划':'Planning'};
  const label = key => Object.hasOwn(names,key) ? names[key] : key;
  const agents = Object.values(f.agents);
  const persona = f.personas[0].id;
  const personas = {band:'The Conductor',duo:'The Collaborator',loop:'The Regular',deep:'The Deep Diver',
    scout:'The Explorer',solo:'The Soloist',free:'The Improviser',debut:'The Newcomer'};
  const sections = ['cover',...s.tracks,'end'];
  if (e.notebooks?.length) sections.splice(sections.indexOf(sections.includes('projects')?'projects':'coast')+1,0,'notebook');
  if (feedback) sections.splice(sections.indexOf(sections.includes('phrase')?'phrase':'agentstar'),0,'voice');
  const titles = {cover:'Overture',first:'First prompt',rhythm:'Activity',band:'Your agents',coast:'Monthly leaders',
    duet:'Collaboration',peak:'Busiest day',long:'Longest chat',projects:'Projects',notebook:'Highlights',
    tokens:'Token receipt',tides:'Monthly tokens',topics:'Topics',night:'After hours',voice:'Feedback',
    phrase:'Signature phrase',agentstar:'Top agents',modelstar:'Top models',end:'Your year',work:'Featured work'};
  const tracks = [get('score'),get('secondScore')];
  let index=0, privateMode=false, timer=null, track=0, touchX=null;
  root.innerHTML = `
    <div class="en-head"><b>AGENT REWIND</b><small></small>
      <button id="en-lang" lang="zh-CN">中文</button>
      <button id="en-sound">Music off</button><button id="en-track" title="Switch soundtrack">♫ 1</button>
      <button id="en-play">Play</button></div>
    <div class="en-scene" aria-live="polite"></div>
    <div class="en-foot"><select id="en-list" aria-label="Chapter"></select>
      <button id="en-hide">Hide text</button><button id="en-save">Save poster ↓</button>
      <button id="en-prev" aria-label="Previous">←</button><button id="en-next" aria-label="Next">→</button></div>
    <div class="en-progress"></div>`;
  const scene = root.querySelector('.en-scene');
  const node = (parent,tag,text,cls) => {
    const el=document.createElement(tag);
    if(cls) el.className=cls;
    if(text!=null) el.textContent=text;
    parent.append(el);
    return el;
  };
  sections.forEach((k,i)=>get('en-list').add(new Option((i+1)+' / '+titles[k],i)));
  const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  function draw() {
    const key=sections[index], t=f.tokens;
    root.dataset.scene=key;
    root.dataset.ink=['blue','paper','red','dark'][index%4];
    root.querySelector('small').textContent=(f.demo?'DEMO  /  ':'')+f.year+'   ·   '+(index+1)+' / '+sections.length;
    root.querySelector('.en-progress').style.width=(index+1)/sections.length*100+'%';
    get('en-list').value=index;
    get('en-prev').disabled=index===0;
    get('en-next').textContent=index===sections.length-1?'↺':'→';
    scene.replaceChildren();
    const left=node(scene,'div',null,'en-copy'), right=node(scene,'div',null,'en-visual');
    node(left,'div',titles[key],'en-label');
    function headline(title,caption) {
      node(left,'h1',title);
      node(left,'p',caption);
    }
    function image(id) {
      const source=get('art-'+id)||get('art-terminal');
      node(right,'img').src=source.src;
    }
    function row(name,value) {
      const item=node(right,'div',null,'en-row');
      node(item,'span',name);
      node(item,'b',value);
    }
    function chart(values,unit){
      const max=Math.max(1,...values);
      const group=node(right,'div',null,'en-bars');
      const caption=node(right,'div',null,'en-caption');
      values.forEach((n,i)=>{
        const bar=node(group,'button');
        node(bar,'i').style.height=(n/max*87)+'%';
        node(bar,'span',months[i]);
        bar.setAttribute('aria-label',months[i]+' '+fmt(n)+' '+unit);
        bar.onfocus=bar.onclick=bar.onmouseenter=()=>{
          caption.textContent=months[i]+' · '+fmt(n)+' '+unit;
          for(const b of group.children) b.classList.toggle('chosen',b===bar);
        };
      });
      group.children[values.indexOf(Math.max(...values))].onclick();
    }
    function ranking(list){
      const sorted=[...list].sort((a,b)=>b.count-a.count);
      const top=sorted[0].count;
      headline(sorted.filter(x=>x.count===top).map(x=>label(x.name)).join(' / '),
        fmt(top)+' prompts at the top. '+(key==='modelstar'?'Only identified models are ranked.':'Ranked by prompts across the year.'));
      for (const a of sorted) row(label(a.name),fmt(a.count));
    }
    switch(key) {
      case 'cover':
        headline('Your year\nwith AI',fmt(f.count)+' prompts across '+fmt(f.days)+' active days.');
        node(left,'button','Start the rewind  ↗','en-cta').onclick=()=>move(1);
        image('terminal'); break;
      case 'first':
        headline(date(f.first), 'Your first recorded prompt of '+f.year+' went to '+label(s.refs.firstAgent)+'.');
        if(!privateMode && data.memories?.length)
          node(right,'blockquote', f.demo?'I want to build a talking city map. Walk down a street and hear its story.':data.memories[0].excerpt);
        else image('genesis');
        break;
      case 'rhythm':
        headline(fmt(f.days)+' days', 'Your longest streak lasted '+f.streak.days+' days. Explore your prompts by month.');
        chart(f.months,'prompts'); break;
      case 'band':
        headline(agents.length+(agents.length===1?' agent':' agents'),fmt(f.rooms)+' conversations. You used multiple agents on '+f.multiDays+' days.');
        for(const a of agents) row(label(a.name),fmt(a.count));
        break;
      case 'coast':
        headline('Month by month','Your most used agents each month, ranked by prompt count.');
        months.forEach((m,i)=>{
          const max=Math.max(...agents.map(a=>a.months[i]));
          if(max) row(m,agents.filter(a=>a.months[i]===max).map(a=>label(a.name)).join(' / ')+' · '+fmt(max));
        }); break;
      case 'duet': case 'peak': {
        const day=f[key];
        headline(date(day.date),fmt(day.count)+' prompts across '+Object.keys(day.agents).length+' agents that day.');
        for(const [k,n] of Object.entries(day.agents)) row(label(f.agents[k].name),fmt(n));
        break;
      }
      case 'long':
        headline(fmt(f.longest)+' prompts','Your longest conversation, measured in user inputs.');
        (f.topLongest||[f.longest]).forEach((n,i)=>row('Chat #'+(i+1),fmt(n))); break;
      case 'work':
        headline('Featured work',privateMode?'Details hidden':String(s.refs.work)); image('terminal'); break;
      case 'projects':
        headline(fmt(f.projects)+' projects','Distinct folders linked to your conversations.');
        row('Used on one day',f.newProjects); row('Revisited',f.returned); row('Most active project',f.favoriteDays+' days'); break;
      case 'notebook':
        headline('In the works',privateMode?'Details hidden':'Highlights from your conversations.');
        if(privateMode) image('terminal');
        else for(const [i,b] of e.notebooks.entries()){
          const demo=[['City map','Planning routes and troubleshooting location data.'],['Writing','Choosing an opening and a title.'],['Audio','Trimming recordings and selecting sounds.']];
          const [title,summary]=f.demo&&demo[i]?demo[i]:[b.title,b.summary];
          node(right,'b',title); node(right,'p',summary);
        } break;
      case 'tokens':
        headline(fmt(t.total),'Tokens recorded in '+fmt(t.measured)+' of '+fmt(f.rooms)+' conversations.');
        row('Input',fmt(t.input)); row('Of which cached',fmt(t.cached)); row('Output',fmt(t.output)); row('Total',fmt(t.total)); break;
      case 'tides':
        headline('Token tides','Monthly usage from recorded calls. Cached reads are already included in input.');
        chart(f.tokenMonths.map(m=>m.total),'tokens'); break;
      case 'topics':
        headline('On your mind','Topics can overlap. One prompt may count toward several.');
        for(const [k,v] of Object.entries(f.topics)) row(label(k),fmt(v.count)); break;
      case 'night':
        headline(f.late.time,date(f.late.date)+' with '+label(s.refs.lateAgent)+'. You sent '+fmt(f.nightCount)+' prompts between 10 pm and 4 am.');
        image('lamp'); break;
      case 'voice':
        headline('Your feedback','Signals from your messages. Tone and sarcasm can be hard to read.');
        for(const k of ['praise','criticism']){
          row(k==='praise'?'Praise':'Criticism',feedback.totals[k]);
          if(!privateMode && feedback.samples[k]?.length)
            node(right,'p',f.demo?(k==='praise'?'The interface looks great.':'These subtitles are hard to read.'):feedback.samples[k].join(' · '));
        } break;
      case 'phrase':
        headline(fmt(s.refs.times)+' times','One phrase kept coming back.');
        image('keycap');
        if(!privateMode) {
          const reveal=node(left,'button','Reveal phrase','en-cta');
          reveal.onclick=()=>reveal.replaceWith(document.createTextNode(f.demo?'Review the slides':s.refs.phrase));
        } break;
      case 'agentstar': ranking(agents); break;
      case 'modelstar': ranking(f.models); break;
      case 'end':
        headline(personas[persona],fmt(f.count)+' prompts. '+fmt(f.days)+' days. Your '+f.year+' in one poster.');
        image('pin-'+persona);
        node(left,'button','Save my poster ↓','en-cta').onclick=poster; break;
    }
    const h=left.querySelector('h1');
    if(h.textContent.length>15) h.className='en-long';
    scene.scrollTop=0;
  }
  function poster(){
    const c=document.createElement('canvas'), ctx=c.getContext('2d');
    c.width=1080; c.height=1440;
    ctx.fillStyle='#193edb';ctx.fillRect(0,0,1080,1440);
    ctx.fillStyle='#fff3d4';ctx.font='bold 32px sans-serif';
    ctx.fillText('AGENT REWIND   /   '+f.year+(f.demo?'   ·   DEMO':''),70,95);
    ctx.font='112px Anton, sans-serif';ctx.fillText(personas[persona],70,270,940);
    const pin=get('art-pin-'+persona);
    if(pin?.naturalWidth) ctx.drawImage(pin,290,330,500,500);
    [['PROMPTS',f.count],['ACTIVE DAYS',f.days],['CONVERSATIONS',f.rooms]].forEach(([k,n],i)=>{
      const y=970+155*i;
      ctx.fillRect(70,y-90,940,2);ctx.font='bold 36px sans-serif';ctx.textAlign='left';ctx.fillText(k,70,y);
      ctx.font='78px Anton, sans-serif';ctx.textAlign='right';ctx.fillText(fmt(n),1010,y,530);
    });
    const a=document.createElement('a');a.href=c.toDataURL();a.download='Agent-Rewind-'+f.year+'.png';a.click();
  }
  function play(on){
    clearInterval(timer);
    timer=on?setInterval(()=>move(1),8500):null;
    get('en-play').textContent=on?'Pause':'Play';
  }
  function move(step){
    index=Math.max(0,(index+step)%sections.length);
    if(index===sections.length-1) play(false);
    draw();
  }
  async function music(on){
    const audio=tracks[track];
    audio.volume=0.4;
    if(on) await audio.play().catch(()=>{}); else audio.pause();
    get('en-sound').textContent=audio.paused?'Music off':'Music on';
  }
  get('en-lang').onclick=()=>switchLanguage('zh');
  get('en-play').onclick=()=>play(!timer);
  get('en-save').onclick=poster;
  get('en-hide').onclick=()=>{
    privateMode=!privateMode;
    get('en-hide').textContent=privateMode?'Show text':'Hide text';
    draw();
  };
  get('en-sound').onclick=()=>music(tracks[track].paused);
  get('en-track').onclick=()=>{
    const on=!tracks[track].paused;
    tracks[track].pause();track=1-track;music(on);
    get('en-track').textContent='♫ '+(track+1);
  };
  get('en-prev').onclick=()=>move(-1);
  get('en-next').onclick=()=>move(1);
  get('en-list').onchange=event=>{index=Number(event.target.value);play(false);draw()};
  window.addEventListener('keydown',event=>{
    if(event.target.tagName==='SELECT'||event.ctrlKey||event.metaKey||event.altKey) return;
    if(event.key==='ArrowRight'||(event.key==='Enter'&&event.target.tagName!=='BUTTON')) move(1);
    if(event.key==='ArrowLeft') move(-1);
    const id={m:'sound',a:'play',p:'hide'}[event.key.toLowerCase()];
    if(id) get('en-'+id).click();
  });
  scene.ontouchstart=event=>{touchX=event.touches[0].clientX};
  scene.ontouchend=event=>{
    const dx=touchX-event.changedTouches[0].clientX;
    if(Math.abs(dx)>70) move(Math.sign(dx));
  };
  draw();
}
