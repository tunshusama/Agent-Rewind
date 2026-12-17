// Both languages use the same scene tree, event handlers and canvas painters.
// Only translate interface strings. Never apply replacements to arbitrary user text.
let english=document.documentElement.lang==='en';
const L=(zh,en)=>english?en:zh;
const translations=[];
function onLanguage(update){translations.push(update);update()}
const monthName=i=>'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[i];
const englishUnits=n=>n>=1e9?[1e9,'B']:n>=1e6?[1e6,'M']:n>=1e3?[1e3,'K']:[1,''];
const topicNames={'视频创作':'Video','学习备考':'Study','界面设计':'UI design','编程调试':'Coding',
 '数据分析':'Data','产品与增长':'Product','智能体':'AI agents','写作表达':'Writing','语言学习':'Languages',
 '游戏制作':'Games','办公整理':'Files','研究阅读':'Research','生活规划':'Planning','封面':'covers','剪辑':'editing','逐字稿':'scripts','论文':'papers','考试':'exams','课件':'slides','界面':'interfaces','排版':'layout','调试':'debugging','统计':'statistics','翻译':'translation','视频':'video','代码':'code',
 '学习':'study','图片':'images','文案':'writing','生活':'life','设计':'design','工作':'work'};
const topicLabel=name=>english&&Object.hasOwn(topicNames,name)?topicNames[name]:name;
const personaNames={band:'Conductor',duo:'Sidekick',loop:'Marathoner',deep:'Sculptor',
 scout:'Explorer',solo:'Improviser',free:'Freestyler',debut:'Newcomer'};
function reasonEnglish(f){
 const first=Object.values(f.agents)[0];
 return {
  band:'Multiple agents on '+f.multiDays+' of '+f.days+' active days.',
  duo:Math.round(100*first.count/f.count)+'% of prompts went to '+first.name+'.',
  loop:'You returned to one project over '+f.favoriteSpan+' days.',
  scout:'You tried '+f.newProjects+' of '+f.projects+' projects for just a day.',
  deep:Math.round(100*f.longTurns/f.count)+'% of prompts were in chats with 10+ turns.',
  solo:f.shortSessions+' of '+f.rooms+' chats lasted just one or two prompts.',
  free:f.rooms+' chats across '+f.days+' active days.',
  debut:f.days+' active days and '+f.count+' prompts.'
 }[f.personas[0].id]
}
const captions={
 '你和 Agent 的这一年':'Your year in AI','还记得你按下回车等它回答那几秒吗？':'Remember hitting Enter?',
 '今年，最常找的搭档是':'Your top agent','这一年，你常常聊起':'You talked about',
 '猜猜看，你最爱说哪句话？':'Your favorite phrase?', '还记得这句话吗？':'Remember this phrase?',
 '谢谢当时的你，按下了回车。':'Thanks for pressing Enter.'
};
function example(text){
 const examples=payload.demoEnglish;
 return english&&f.demo&&examples&&Object.hasOwn(examples,text)?examples[text]:text
}
const printCopy=[
 ['Agent Swarm','A task splits into parallel paths that meet again.'],
 ['Workspace','The terminal lights up as you type the first line.'],
 ['Agent Teams','Orange petals branch out like tasks shared by a team.'],
 ['Multimodal video','Text, pictures, sound and video share one filmstrip.'],
 ['Lobster craze','A red lobster pins itself to a folder.'],
 ['Antigravity','A mark streaks across the night like a meteor.'],
 ['Cloud runs','A spark follows a circuit into the city at night.'],
 ['Twins','Two circuit plants grow on opposite sides of a tree ring.']
];
function annualPrints(){
 return payload.yearArt.map(([id,what,title,copy,url],i)=>english&&printCopy[i]?
  [id,what.replace('桌面应用','Desktop').replace(' 与 ',' and '),...printCopy[i],url]:[id,what,title,copy,url])
}
function translateControls(){
 const lang=$('#language');
 lang.textContent=L('EN','中文');
 lang.title=L('English','切换到中文');
 lang.setAttribute('aria-label',L('Switch to English','切换到中文'));
 const captions=[
  ['#contents span','目录','Chapters'],['#directoryTitle','章节目录','Chapters'],
  ['#info','关于','About'],['#trackName button','回车之后','After Enter']
 ];
 for(const [selector,zh,en] of captions) $(selector).textContent=L(zh,en);
 for(const [sel,zh,en] of [
  ['#contents','章节目录','Chapters'],['#trackName','配乐','Music'],['#gain','配乐音量','Music volume'],
  ['nav','章节','Chapters'],['#prev','上一幕','Previous'],['#next','下一幕','Next'],
  ['#exitDirectory','关闭目录','Close chapters'],['#close','关闭','Close']
 ]) $(sel).setAttribute('aria-label',L(zh,en));
 $('#mode').title=L('切换印刷色与暗场','Toggle color mode');
 $('#mode').setAttribute('aria-label',stage.hasAttribute('data-dark')?L('切换印刷色','Light mode'):L('切换暗场','Dark mode'));
 $('#contents').title=L('章节目录','Chapters')+' · C';
 $('#info').title=L('统计与授权','Stats and licenses');
 $('#exitDirectory').title=L('关闭','Close')+' · Esc';
 $('#score').dataset.name=L('回车之后','After Enter')+' · Agent Rewind';
 document.title=f.year+' '+words.cover;
 fullscreenLabel();playbackControl();syncSound();syncQuoteControl();
}
function installLanguage(){
 translateControls();
 $('#language').onclick=()=>{
  hidePeek();
  english=!english;
  document.documentElement.lang=L('zh-CN','en');
  translations.forEach(update=>update());
  translateControls();
  [...timeline.children].forEach((button,i)=>button.setAttribute('aria-label',titles[order[i]]));
  // Rebuild this chapter in place and restore its selections, without new listeners.
  const back=cardBack, dim=stage.classList.contains('dimmed');
  const opened=stage.classList.contains('unfiled'), selected=focusIndex;
  const hour=film.querySelector('.hour-city')?.dataset.hour;
  const oldMonth=month, day=selectedDay, solo=streamState?.solo;
  const ocean=performanceScene?.selection?.();
  const submitted=firstState?.inscribed;
  nextPlate=null;
  show(pos);
  if(key==='first'&&submitted)inscribeFirst();
  if(key==='rhythm'&&oldMonth>=0)pick(oldMonth,day);
  if(key==='band'&&selected>0)selectAgent(selected);
  if(key==='projects'&&opened){setArchive(true);if(selected>=0)selectProject(selected)}
  if(['duet','long','peak'].includes(key)&&selected>=0)selectRail(selected);
  if(key==='topics'&&solo)soloRiver(true);
  if(ocean){performanceScene.mode(ocean.view);performanceScene.select(ocean.active)}
  if(key==='end'&&back)flipCard(true);
  if(key==='night'&&dim){
   stage.classList.add('dimmed');
   film.querySelector('.lamp')?.setAttribute('aria-pressed','true')
  }
  if(hour!==undefined)openHours(+hour);
 }
}
function monthLabel(i,padded,space){
 return english?monthName(i):(padded?pad(i+1):i+1)+space+'月'
}
