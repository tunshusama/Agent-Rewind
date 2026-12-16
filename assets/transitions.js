// Outgoing DOM stays inert. Bridges paint once, then animate opacity and transforms only.
function handoff(copy,dir,seed02){
 const previous=copy.classList,forward=dir>0;
 const boot=forward&&previous.contains('cover')&&key==='first';
 const award=forward&&previous.contains('agentstar')&&key==='modelstar';
 const fold=forward&&previous.contains('notebook')&&key==='tokens';
 const drift=forward&&(key==='tides'||key==='topics'||key==='coast');
 const beam=forward&&['night','voice','agentstar','end'].includes(key);
 const tube=forward&&(key==='notebook'||fold);
 const accent=seed02||award||drift||beam||tube||boot;
 const time=seed02?1160:award?1050:boot?820:tube?890:beam?920:drift?878:forward?740:555;
 const ease='cubic-bezier(.36,.03,.19,1)';
 function move(el,frames,duration=time,delay=0,easing=ease){
  return el?.animate(frames,{duration,delay,easing,fill:'both'})
 }
 function cast(selector,fn){copy.querySelectorAll(selector).forEach(fn)}
 function fly(selector,transform,duration=.72,stagger=0){
  cast(selector,(el,i)=>move(el,[{},{
   transform:typeof transform==='function'?transform(i):transform,opacity:0
  }],duration*time,i*stagger))
 }
 const layer=(type)=>{
  const el=document.createElement('div');el.className='segue '+type;
  el.setAttribute('aria-hidden','true');document.body.append(el);return el
 };
 const bloom=(x,y)=>{
  const el=layer('halo-cut');
  el.style.left=x+'px';el.style.top=y+'px';
  const k=previous.contains('phrase')?.24:1;
  for(let i=0;i<4;i++){
   const circle=document.createElement('i');circle.style.color=danceInk[i];
   el.append(circle);
   move(circle,[{transform:'scale(.12,'+(.12*k)+')',opacity:0},
    {transform:'scale(.66,'+(.66*k)+')',opacity:.8,offset:.36},
    {transform:'scale(2.42,2.1)',opacity:0}],time-i*50,i*50,'cubic-bezier(.35,.03,.32,1)')
  }
  const flare=document.createElement('b');el.append(flare);
  move(flare,[{opacity:0,transform:'scale(.04)'},{opacity:.83,transform:'scale(.85)',offset:.45},
   {opacity:0,transform:'scale(1.6)'}],time,0,'ease-in-out');
  return el
 };
 let bridge=null;
 document.body.append(copy);
 if(seed02)bridge=orbitLaunch(seed02);
 else if(boot){
  const terminal=copy.querySelector('.cube');
  move(terminal,[{transform:terminal?.style.transform||'none'},
   {transform:'perspective(1100px) rotateX(0deg) translateY(0) scale(2.42)'}],time,0,'cubic-bezier(.26,.29,.45,1)');
  cast('.gate',el=>move(el,[{opacity:el.style.opacity||0,transform:el.style.transform||'none'},
   {opacity:.49,transform:'scale(7,5)',offset:.52},{opacity:0,transform:'scale(9,7)'}]));
  cast('.decals,.launch,.pointer,.cord,.year,.begin',el=>move(el,[{},{opacity:0}],time*.57))
 }else if(award){
  // The brass medal shrinks into the hanging facets, keeping the same centre line.
  const tall=innerWidth<=innerHeight;
  const y=innerHeight*(tall?.213:.186);
  const el=copy.querySelector('.medallion'),rect=el?.getBoundingClientRect();
  if(rect){
   const ratio=Math.min(innerHeight*.244,innerWidth*.312)/rect.width;
   const end='translateY('+(y-rect.top-rect.height*.5)+'px) scale('+ratio+')';
   move(el,[{transform:'none',opacity:1},{transform:end,opacity:.94,offset:.65},
    {transform:end,opacity:0}],time*.94,0,'cubic-bezier(.36,0,.26,1)')
  }
  bridge=bloom(innerWidth*.5,y);
  fly('.prize-caption,.prize-name,.prize-title','translateY(3vh)',.45)
 }else if(tube){
  // A soft horizontal CRT trace folds the file drawer into the project monitor.
  bridge=layer('trace-cut');bridge.innerHTML='<i></i><b></b>';
  move(bridge.firstChild,[{transform:'scale(.04,.1)',opacity:0},
   {transform:'scale(1,.026)',opacity:.94,offset:.42},
   {transform:'scale(.85,.54)',opacity:.32,offset:.62},{transform:'scale(.95,1)',opacity:0}],time,0,'ease-in-out');
  move(bridge.lastChild,[{transform:'scaleX(.04)',opacity:0},{transform:'scaleX(1)',opacity:.93,offset:.48},
   {transform:'scaleX(.42)',opacity:0}],time*.77,time*.095);
  if(fold){
   move(copy.querySelector('.glass07'),[{}, {transform:'scale(1,.035)',opacity:.75,offset:.72},{transform:'scale(.02,.035)',opacity:0}],time*.54);
   fly('.monitor07','scale(.92) translateY(2vh)',.83)
  }else{
   fly('.slip',i=>'translateY('+(10+i*2)+'vh) scale(.71)',.66,35);
   fly('.archive-rack,.folder','translateY(8vh) scale(.89)',.72)
  }
 }else if(drift){
  // The same band changes curvature between mountains, the crest and the topic river.
  bridge=layer('sweep-cut');
  const route=key==='topics'?'M-60 105 C170 -10 315 216 600 90 S930 10 1260 92':
   key==='coast'?'M-60 185 Q242 -40 581 76 T1260 12':'M-60 145 C260 186 310 63 650 43 S1040 182 1260 103';
  bridge.innerHTML=sheet('segue-rail',danceInk.map((c,i)=>
   '<path d="'+route+'" fill="none" stroke="'+c+'" stroke-width="'+(i===2?5:3.4)+'" transform="translate(0 '+(6*i)+')"/>').join(''),'0 0 1200 240');
  move(bridge,[{transform:'translate3d(-15vw,19vh,0) scaleY(.4)',opacity:0},
   {transform:'translate3d(0,0,0)',opacity:.91,offset:.42},
   {transform:'translate3d(12vw,-16vh,0) scaleY(.5)',opacity:0}],time,0,'cubic-bezier(.46,0,.21,1)');
  if(key==='coast')fly('.disk',i=>'translate3d('+((i-1)*10)+'vw,18vh,0) scale(.54)',.74,46);
  if(key==='tides')fly('.machine-slot,.receipt-calendar','translateY(-13vh)',.79);
  if(key==='topics')fly('.sea-heading,.sea-controls','translateY(-4vh)',.68)
 }else if(beam){
  const point=key==='night'?'.lampshade':key==='voice'?'.face-hit':key==='end'?'.pin':'.medallion';
  const rect=film.querySelector(point)?.getBoundingClientRect();
  const x=rect?rect.left+rect.width*(key==='night'?.292:.50):innerWidth*.5;
  const y=previous.contains('phrase')?innerHeight*.594:rect?rect.top+rect.height*.48:innerHeight*.5;
  bridge=bloom(x,y);
  if(previous.contains('topics'))fly('.river','scaleY(.13)',.8);
  if(previous.contains('night')&&!previous.contains('city-open'))fly('.lampshade','scale(.92)',.75)
 }else if(forward){
  if(key==='band')fly('.dial','translate3d(16vw,0,0) rotate(36deg) scale(.77)',.94);
  if(key==='projects')fly('.waypoint',i=>'translateX('+(i%2?7:-7)+'vw) scale(.87)',.75,35);
  if(key==='phrase')fly('.feelmark','translateX(11vw) scale(.78)',.81);
  if(['duet','peak','long'].includes(key))fly('.sea-heading,.sea-controls','translateY(-3.5vh)',.72);
 }
 if(!award&&(previous.contains('agentstar')||previous.contains('modelstar'))){
  fly('.prize-caption,.prize-name,.prize-title','translateY(-2.2vh)',.39)
 }
 if(!boot)fly('.intro,.archive-head,.case-top,.cast-copy,.memory,.recollect,.subject,.cross,.bill-copy,.yourwords,.answer,.options,.edge-note,.year07',forward?'translateY(-3.2vh)':'translateY(3vh)',.6);
 // The exit owns the lifetime of every transient element, even on a second click.
 const frames=boot?[{opacity:1},{opacity:.79,offset:.24},{opacity:0}]:
  forward?[{opacity:1},{opacity:.95,offset:accent?.19:.14},{opacity:0,offset:seed02?.72:.94},{opacity:0}]:
  [{opacity:1,transform:'none'},{opacity:0,transform:'translateX(3.2vw)'}];
 const exit=move(copy,frames,time,0,boot?'cubic-bezier(.3,0,.26,1)':'cubic-bezier(.4,0,.29,1)');
 turn={copy,exit,bridge,time};
 exit.onfinish=()=>{copy.remove();bridge?.remove();if(turn?.copy===copy)turn=null}
}
