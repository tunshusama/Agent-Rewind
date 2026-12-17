// Playback and keyboard navigation share the same chapter actions. No background timers after exit.
let tour=false,tourTimer=0,tourAt=0,tourEvents=[],tourProgress=null;
let tourPaused=false,clockHold=null,heldTime=0,heldAnimations=[],heldTracks=[],resumeSound=false;
const playingButton=$('#cinema');
// Optional score grid. A manual turn never waits for a beat. The automatic
// player and the film exporter use the same lengths, even for short editions.
const beatMs=+$('#score').dataset.tempo===88?60000/88:0;
const coverTime=beatMs?4*beatMs:2700;
const inscriptionTime=beatMs?6*beatMs-1040:recollectAt+690;
const answerTime=beatMs?4*beatMs:2910;
let revealStart=null;
const sceneBeats={cover:4,first:14,rhythm:14,band:identifiedCount=>identifiedCount?14:10,coast:count=>count?14:9,
 duet:8,peak:8,long:8,projects:12,tokens:9,tides:12,topics:14,night:()=>hasHours?16:9,phrase:16,agentstar:10,modelstar:10,end:10,work:7};
function beatsFor(id){
 const beats=sceneBeats[id];
 return typeof beats==='function'?beats(identified):beats||0
}
// The number of personal pages varies. When the full story fits the score,
// spread the difference across reading pauses by at most one beat per page.
// Short reports keep their own tempo instead of stretching out to fill a song.
const spreads={notebook:[notebooks,'book',6880],voice:[thoughts,'sense',5420]};
function pageTimings(id){
 const beatCount=k=>Math.round(spreads[k][2]/beatMs);
 const pages=order.filter(k=>spreads[k]).flatMap(k=>spreads[k][0].map(()=>k));
 const difference=256-order.reduce((sum,k)=>sum+beatsFor(k),0)-pages.reduce((sum,k)=>sum+beatCount(k),0);
 const adjust=Math.abs(difference)<=pages.length?difference:0;
 const extra=i=>Math.round(i*adjust/pages.length);
 let elapsed=0;
 return pages.flatMap((k,i)=>k===id?[elapsed+=beatMs*(beatCount(k)+extra(i+1)-extra(i))]:[])
}
let cueOrigin=null,awaitingMusic=false;
let fadeFrame=0,musicFade=1;
function taperScore(){
 const began=liveNow(),duration=1370;
 const fade=()=>{
  const progress=clamp01((liveNow()-began)/duration);
  musicFade=Math.cos(Math.PI*.5*progress)**2;
  applyGain();
  if(progress<1)fadeFrame=requestAnimationFrame(fade)
 };
 fade()
}
function finishTour(){
 rewindMusic();
 stopTour()
}
function alignOpening(){
 if(!awaitingMusic||!tour||key!=='cover'||waking)return;
 awaitingMusic=false;
 const elapsed=score.currentTime*1000;
 if(elapsed>1000)return;
 tourAt=liveNow()-elapsed;
 if(tourProgress)tourProgress.currentTime=elapsed;
 schedule()
}
// Keep the score, canvas and CSS on the same elapsed time. A resumed scene
// continues from its remaining cues, including the middle of a memory set.
const liveNow=()=> (clockHold??performance.now())-heldTime;
function holdScene(hold){
 if(hold===(clockHold!==null))return;
 if(hold){
  clockHold=performance.now();
  clearTimeout(tourTimer);
  heldAnimations=document.getAnimations().filter(a=>{
   const node=a.effect?.target;
   return a.playState==='running'&&(node?.closest('main,.ui-press,.frozen,.handoff,.orbit-flash,.segue')||a===tourProgress)
  });
  for(const a of heldAnimations){
   const at=a.currentTime;
   a.pause();
   if(a===tourProgress&&at!==null)a.currentTime=at
  }
  heldTracks=all('svg.tracks').filter(svg=>!svg.animationsPaused());
  for(const svg of heldTracks)svg.pauseAnimations();
  resumeSound=needsSound;
  if(musicRolling)sound(false)
 }else{
  heldTime+=performance.now()-clockHold;clockHold=null;
  for(const a of heldAnimations)if(a.playState==='paused'&&a.effect?.target?.isConnected)a.play();
  for(const svg of heldTracks)if(svg.isConnected)svg.unpauseAnimations();
  heldAnimations=[];heldTracks=[];
  if(tour&&(resumeSound||muted))sound(true);
  resumeSound=false
 }
}
function playbackControl(){
 const label=tour?L('暂停连播','Pause autoplay'):tourPaused?L('继续连播','Resume autoplay'):L('连续播放','Autoplay');
 playingButton.setAttribute('aria-pressed',tour);
 playingButton.title=label+' · A';playingButton.setAttribute('aria-label',label);
 playingButton.querySelector('span').textContent=tour?L('暂停','Pause'):tourPaused?L('继续','Resume'):L('连播','Play');
 stage.toggleAttribute('data-playing',tour)
 updateChrome()
}
function restart(){
 stopTour();rewindMusic();revealed=false;printPhrase=false;wide=innerWidth>innerHeight;topic=Math.max(0,topics.findIndex(([n])=>n===topicLabel(r.topic)));
 bookIndex=voiceIndex=0;show(0)
}
function isFirstMoment(){return key==='first'&&!remembered}
function cueList(id){
 const plan={cover:3800,first:recollectAt+11500,rhythm:5760,band:identified?8600:6490,coast:identified?9300:6200,tides:7900,agentstar:6800,modelstar:7100,duet:4940,long:5040,peak:4820,
  projects:7900,tokens:5250,topics:8100,night:6100,phrase:10700,end:5900,work:4900};
 const cues=[];
 const at=(ms,doit)=>cues.push([beatMs?Math.round(ms/beatMs)*beatMs:ms,doit]);
 if(id==='first')cues.push([inscriptionTime,inscribeFirst]);
 if(id==='rhythm')at(5450,()=>pick(f.months.indexOf(Math.max(...f.months))));
 if(id==='band'){
  if(podium.length>1)at(3390,()=>selectAgent(1));
  if(identified)at(6100,()=>rankSwitch(true))
 }
 if(id==='coast'&&identified)at(4580,()=>performanceScene.mode(1));
 if(id==='tides'){
  at(3430,()=>performanceScene.mode(2));
  at(5920,()=>performanceScene.mode(0))
 }
 if(['duet','long','peak'].includes(id))at(2740,()=>selectRail(0));
 if(id==='projects'){at(2350,()=>setArchive(true));at(5540,()=>selectProject(2))}
 if(id==='night'&&hasHours){
  plan.night=11200;
  at(5400,()=>openHours(+f.late.time.slice(0,2)));
  at(7460,()=>performanceScene?.select(peakHour))
 }
 if(id==='topics'&&topics.length>1){
  at(3340,()=>soloRiver(true));
  at(6100,()=>soloRiver(false));
  at(6820,()=>{topic=(topic+1)%topics.length;river()})
 }
 if(id==='phrase'&&!revealed)cues.push([answerTime,revealAnswer]);
 if(spreads[id]){
  const [array,action,dt]=spreads[id];
  const ends=beatMs?pageTimings(id):array.map((_,i)=>(i+1)*dt);
  plan[id]=ends.at(-1);
  array.forEach((_,j)=>{if(j)at(ends[j-1],()=>openMemory(action,j))})
 }
 if(beatMs&&sceneBeats[id])plan[id]=beatMs*beatsFor(id);
 return {total:plan[id]||5000,cues}
}
function clearScore(){
 clearTimeout(tourTimer);tourTimer=0;tourEvents=[];
 if(tourProgress)tourProgress.cancel();tourProgress=null
}
function stopTour(){
 if(!tour&&!tourPaused)return;
 if(muted&&musicRolling)sound(false);
 cancelAnimationFrame(fadeFrame);musicFade=1;applyGain();
 tour=false;tourPaused=false;awaitingMusic=false;clearScore();resumeSound=false;holdScene(false);playbackControl()
}
function pauseTour(){
 if(!tour)return;
 tour=false;tourPaused=true;holdScene(true);playbackControl()
}
function schedule(){
 if(!tour||clockHold!==null)return;
 clearTimeout(tourTimer);
 const [time,fn]=tourEvents[0]||[];
 if(!fn)return;
 tourTimer=setTimeout(()=>{
  if(!tour||clockHold!==null)return;
  tourEvents.shift();
  // Use the scheduled boundary for the next chapter, not its paint completion.
  // This avoids accumulating a frame of delay at every cut.
  cueOrigin=beatMs?tourAt+time:null;
  try{fn()}finally{cueOrigin=null}
  schedule()
 },Math.max(0,tourAt+time-liveNow()))
}
function trackScene(join=false){
 clearScore();if(!tour||filmSeeking)return;
 const {total,cues}=cueList(key);
 let skip=0;
 if(join){
  const page=({notebook:bookIndex,voice:voiceIndex})[key];
  if(page)skip=cues[page-1][0];
  if(key==='first')skip=firstState?.inscribed?inscriptionTime:Math.min(recollectAt,liveNow()-clockStart)
  if(key==='phrase'&&revealed)skip=answerTime+Math.min(3900,revealStart===null?3900:liveNow()-clockStart-revealStart);
  if(key==='night'&&stage.classList.contains('city-open'))skip=beatMs?8*beatMs:5400;
 }
 tourAt=(cueOrigin??liveNow())-skip;
 tourEvents=cues.filter(([time])=>time>skip+.01);
 if(key==='cover'){
  if(!waking)tourEvents.push([beatMs?coverTime-(reduce.matches?0:bootEnd):940,wake])
 }else if(key==='end')tourEvents.push([total-1400,taperScore],[total,finishTour]);
 else tourEvents.push([total,()=>show(pos+1)]);
 const el=$('nav [aria-current=true] i');
 if(el&&!reduce.matches&&tourEvents.length){
  tourProgress=el.animate([{transform:'scaleX(.03)'},{transform:'scaleX(1)'}],{duration:tourEvents.at(-1)[0],fill:'both'});
  tourProgress.currentTime=liveNow()-tourAt
 }
 schedule()
}
function toggleTour(){
 hidePeek();
 if(tour){pauseTour();return}
 if(tourPaused){
  tour=true;tourPaused=false;holdScene(false);playbackControl();schedule();return
 }
 if(key==='end')restart();
 awaitingMusic=!!beatMs&&key==='cover'&&!musicRolling;
 tour=true;playbackControl();trackScene(true);joinMusic()
}
playingButton.onclick=toggleTour;
document.addEventListener('visibilitychange',()=>{
 if(!tour)return;
 holdScene(document.hidden);
 if(!document.hidden)schedule()
});
// Reveal in place. The water, playback progress, focus and music keep their clocks.
function revealAnswer(){
 if(revealed||key!=='phrase')return;
 const trigger=film.querySelector('.mystery');
 if(!trigger)return;
 if(trigger===document.activeElement)film.focus({preventScroll:true});
 trigger.disabled=true;
 for(const node of film.querySelectorAll('.guess,.mystery'))node.setAttribute('aria-hidden','true');
 revealed=true;revealStart=reduce.matches?null:liveNow()-clockStart;
 film.insertAdjacentHTML('beforeend',auroraAnswer());
 stage.classList.add('burst','clicked');
 const control=film.querySelector('.answer .link');
 if(reduce.matches){
  finishPress();performanceScene.draw(7000)
 }else{
  control.disabled=true;
  lock=liveNow()+1620
 }
}
function finishPress(){
 for(const el of film.querySelectorAll('.guess,.mystery,.key-sky'))el.remove();
 stage.classList.remove('clicked');
 const saveButton=film.querySelector('.answer .link');
 if(saveButton)saveButton.disabled=false
}
function abandonCut(){
 if(turn){turn.exit.cancel();turn.copy.remove();turn.bridge?.remove();turn=null}
}
