// Let the browser stream the inlined MP3s. No AudioContext/device startup and no
// full-song PCM allocation on the animation's first frame.
let muted=false,playing=false,needsSound=false,musicRolling=false,backgroundSound=false;
const tracks=[$('#score'),$('#secondScore')],defaultGain=Number(tracks[0].dataset.volume);
let score=tracks[0],playbackGain=defaultGain,mix=null,mixFrame=0;
const gainControl=$('#gain'),levelReadout=$('.audio-pop output');
const trackButtons=all('.music-choices button');
const playhead=()=>Number.isFinite(score.currentTime)?score.currentTime:0;
const passageStart=()=>order.slice(0,pos).reduce((sum,id)=>sum+cueList(id).total,0);
function syncGain(){
 gainControl.value=Math.round(playbackGain*100);
 levelReadout.textContent=muted?L('静音','Muted'):gainControl.value+'%';
 gainControl.setAttribute('aria-valuetext',levelReadout.textContent)
}
function syncSound(){
 playing=needsSound&&!score.paused;
 $('#sound').setAttribute('aria-pressed',playing);
 $('#trackName').setAttribute('aria-busy',!!mix);
 $('#sound').setAttribute('aria-label',tourPaused?(resumeSound?L('继续时静音','Mute on resume'):L('继续时播放声音','Play on resume')):playing?L('暂停声音','Pause music'):L('播放声音','Play music'));
 syncGain()
}
function applyGain(){
 const level=muted?0:playbackGain*musicFade;
 for(const track of tracks){
  const part=track===score?(mix?mix.fade:1):mix?.old===track?1-mix.fade:0;
  track.volume=clamp01(level*part*Number(track.dataset.trim));
  track.muted=muted
 }
}
function stopMix(){
 cancelAnimationFrame(mixFrame);
 if(mix&&mix.old!==score)mix.old.pause();
 mix=null;applyGain()
}
function seekTrack(track,pos){
 // Setting currentTime before metadata is supported differently across browsers.
 const seek=()=>{track.currentTime=Number.isFinite(track.duration)&&track.duration>0?pos%track.duration:pos};
 track.onloadedmetadata=null;
 if(track.readyState)seek();else track.onloadedmetadata=seek
}
for(const track of tracks){
 track.onpause=track.onplay=()=>{if(track===score)syncSound()};
 track.onplaying=()=>{
  if(track!==score){if(mix?.old!==track)track.pause();return}
  if(!musicRolling){track.pause();return}
  if(mix&&!mix.started){
   const current=mix;
   current.started=performance.now();
   const blend=()=>{
    if(mix!==current)return;
    mix.fade=smooth((performance.now()-current.started)/265);applyGain();
    if(mix.fade<1)mixFrame=requestAnimationFrame(blend);
    else{stopMix();syncSound()}
   };
   blend()
  }
  syncSound();alignOpening();
  if(!tour||clockHold!==null||!beatMs)return;
  // Correct short device-start delays without ever delaying a manual page turn.
  const lag=liveNow()-tourAt+passageStart()-playhead()*1000;
  if(Math.abs(lag)>32&&Math.abs(lag)<1250){
   tourAt+=lag;
   if(tourProgress)tourProgress.currentTime=Math.max(0,liveNow()-tourAt);
   schedule()
  }
 }
}
function sound(on){
 musicRolling=on;needsSound=on&&!muted;
 if(!on){stopMix();score.pause();syncSound();return}
 applyGain();
 if(score.paused){
  const requested=score;
  score.play().catch(()=>{
   if(requested!==score||!musicRolling)return;
   stopMix();needsSound=false;musicRolling=false;awaitingMusic=false;syncSound()
  })
 }
 syncSound()
}
gainControl.oninput=()=>{
 playbackGain=clamp01(+gainControl.value/100);
 muted=!playbackGain;applyGain();syncGain();
 if(tourPaused){resumeSound=!muted;syncSound();return}
 if(needsSound!==!muted)sound(tour||!muted)
};
$('#sound').onclick=()=>{
 if(!playbackGain)playbackGain=defaultGain;
 if(tourPaused){muted=resumeSound;resumeSound=!muted;syncSound();return}
 resumeSound=false;muted=needsSound;sound(tour||!muted)
};
function rewindMusic(){
 sound(false);
 for(const track of tracks)seekTrack(track,0)
}
function joinMusic(){
 if(beatMs)seekTrack(score,key==='cover'?0:(passageStart()+Math.max(0,liveNow()-tourAt))/1000);
 sound(true)
}
trackButtons.forEach((b,i)=>{
 const next=tracks[i];b.title=next.dataset.name;
 b.onpointerenter=()=>{if(next!==score&&next.preload==='none')next.preload='metadata'};
 b.onclick=()=>{
  if(score!==next){
   stopMix();
   const at=playhead(),old=score;
   if(!old.paused)mix={old,fade:0,started:0};
   score=next;seekTrack(score,at);
   trackButtons.forEach((el,j)=>el.setAttribute('aria-pressed',i===j))
  }
  if(!playbackGain)playbackGain=defaultGain;
  muted=false;
  if(tourPaused){resumeSound=true;syncSound();return}
  sound(true)
 }
});
applyGain();syncGain();
document.addEventListener('visibilitychange',()=>{
 if(tour||tourPaused)return;
 if(document.hidden){backgroundSound=needsSound;if(backgroundSound)sound(false)}
 else if(backgroundSound){backgroundSound=false;if(!muted)sound(true)}
});
