/* Fixed print plates for the edition, identical for every report. Only foreground charts use records. */
const emblem=(name,cls='')=>'<img class="symbol '+cls+'" src="'+$('#mark-'+name).src+'" alt="" draggable="false">';
const seal=(name,extra='')=>'<span class="enamel '+extra+'">'+emblem(name)+'</span>';
const stampBox=(cls,content,viewBox='0 0 400 480')=>'<div class="print-object '+cls+'">'+sheet('illustration',content,viewBox)+'</div>';
const glint=(l,t,size,delay)=>'<span class="glint" style="left:'+l+'%;top:'+t+'%;--gl:'+size+';animation-delay:-'+delay+'s">✦</span>';
const paths=(d,c,w=1,cls='')=>'<path d="'+d+'" class="'+cls+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const group=(x,y,rot,scale,body)=>'<g transform="translate('+x+' '+y+') rotate('+rot+') scale('+scale+')">'+body+'</g>';
const five=['#f8572b','#ffab31','#fbd565','#47a289','#5546aa'];
const rays=(count,start,end,color,weight=5)=>seq(count,i=>group(0,0,360*i/count,1,paths('M0 '+start+'V'+(end*(i%3===0?1.14:1)),color,weight)));
function starburst(scale=1,primary='#ec4c25',secondary='#ffdc67'){
 const petals=seq(14,i=>group(0,0,i*360/14+1.4*Math.sin(14*i),1,'<path d="M-7 -12L-12 -'+(56+8*Math.sin(i*5))+' Q-3 -'+(65+8*Math.sin(i*5))+' 8 -'+(58+8*Math.sin(i*5))+'L7 -11Z" fill="'+(i%4?primary:secondary)+'"/>'));
 return group(0,0,0,scale,petals+dot(0,0,19,primary))
}
function foliage(side,kind){
 // Circuit traces branch at solder dots. The leaf print inherits the sheet's ink.
 const nocturnal=kind==='dusk',mint=kind==='mint',mini=kind==='small';
 const colors=nocturnal?['#10162d','#2c4077','#5869a0','#eeb771','#263054']:mint?['#164745','#277062','#277b63','#c7ea9b','#125747']:['#164f49','#327762','#42936b','#a1b75b','#216156'];
 const main=colors[0],detail=nocturnal?'#a4b2f1':'#ffecb3',bloom=nocturnal?'#efb24c':mint?'#fa8a65':'#df4f25';
 function leaf(x,y,theta,sz,index,mark=0){
  let path=mark?'M0 0 Q-30 -7 -38 -37 Q-44 -67 -25 -87 Q-39 -89 -29 -122 L-6 -160 Q29 -139 35 -107 L24 -85 Q43 -71 32 -42 Q28 -13 0 0Z':'M0 0C-36 -12 -61 -74 -10 -151C-3 -129 78 -79 0 0Z';
  let texture=seq(9,j=>{
   const z=-20-j*11;
   return paths('M'+(Math.sin(j*.37)*7)+' '+z+' l'+((j%2?-1:1)*(20+6*Math.sin(j)))+' -17',detail,1.13)
  });
  return group(x,y,theta,sz,'<path d="'+path+'" fill="'+colors[index%colors.length]+'"/>'+paths('M0 0 Q19 -42 -8 -135',detail,1.9)+'<g opacity=".58">'+texture+'</g>'+dot(1,-14,3,detail))
 }
 let a=paths('M6 491Q32 277 125 193Q165 161 172 97',main,6);
 a+=leaf(27,379,-29,1.06,0,1)+leaf(34,342,53,1.23,2)+leaf(59,293,-36,1.23,1)+leaf(88,248,51,1.01,0,1)+leaf(120,202,-24,.9,3)+leaf(141,173,55,.61,1);
 a+=paths('M31 369L76 324V293L123 246V229',detail,2.2)+dot(122,227,6,detail)+dot(122,227,2.8,main);
 const head=side==='left'?starburst(.92,bloom,'#fb9454')+dot(0,0,22,'#fdd766')+dot(0,0,11,main):
   seq(9,i=>group(0,0,i*40,1,'<ellipse cx="0" cy="-33" rx="16" ry="26" fill="'+(i%3===0?'#f68d40':'#e3532f')+'"/>'))+dot(0,0,26,main)+dot(0,0,14,detail);
 if(!nocturnal)a+=group(174,89,6,mini?.88:1,'<g class="turnBloom">'+head+'</g>');
 else a+=dot(172,97,8,bloom)+dot(172,97,3,detail);
 let b=paths('M8 490 Q126 431 179 342 T294 201',main,6);
 b+=leaf(45,465,-20,1.2,2)+leaf(67,451,58,1.04,0)+leaf(136,400,10,1.04,3)+leaf(169,352,89,.9,1,1)+leaf(217,284,48,.72,2)+leaf(234,250,-14,.54,4);
 b+=paths('M143 390L203 330H231L254 307',detail,2.5)+dot(255,307,6,detail)+dot(255,307,2.3,main)+
    dot(294,200,17,main)+dot(294,200,13,bloom)+dot(294,200,7,detail);
 let c=paths('M10 490 Q81 423 259 462 T391 366',main,7);
 for(let i=0;i<5;i++)c+=leaf(88+i*59,463+11*Math.sin(i*1.8),17+i*12,.79-i*.059,i%4,i%2);
 c+=group(329,367,10,.49,starburst(.9,bloom,detail));
 const plate='<g class="grove"><g class="stem s-a">'+a+'</g><g class="stem s-b">'+b+'</g><g class="stem s-c">'+c+'</g></g>';
 return stampBox('plant '+side+' '+kind,plate)
}
function circuitPlate(upper){
 const body=seq(12,i=>{
  const top=94+19*i,step=83+21*i;
  const path='M-12 '+top+'H'+step+'l75 75h64l57 57v'+(81+i*4);
  return paths(path,'currentColor',2.1)+dot(step+196,top+213+i*4,4.5,'currentColor')+
    (i%2?'':paths(path,'#ffcc77',4.2,'pulse-line'))
 });
 return stampBox('routing '+(upper?'upper':'lower'),body,'0 0 546 574')
}
function constellation(){
 const points=[[0,102],[76,167],[141,125],[206,195],[260,109],[286,246],[396,151],[474,218],[547,128],[641,196],[718,139],[809,213],[872,149],[952,232],[1000,132]];
 const path=points.map(([x,y],j)=>(j?'L':'M')+x+' '+y).join('');
 return sheet('meshLines',paths(path,'currentColor',1.45)+paths(path,'#fff6bb',4,'pulse-line')+
  seq(points.length,i=>{const [x,y]=points[i];return dot(x,y,i%3?4:7,'currentColor')+dot(x,y,2.5,'#fff5c6')}),'0 0 1000 320')
}
function orbitals(){
 return '<div class="swarm">'+seq(3,j=>'<div class="route route-'+j+'">'+seq(6,i=>'<b style="--idx:'+i+';--dot:'+five[(i+j)%5]+'"></b>')+'</div>')+'</div>'
}
function cornerFlower(){
 return stampBox('flower',group(207,205,0,1,starburst(2.64,'#df5030','#ff8851')+dot(0,0,59,'#f7a044')+
  group(0,0,0,.8,rays(18,33,54,'#293d46',6))+dot(0,0,20,'#f5e6ac')),'0 0 420 420')
}
function meteorRain(){
 // Start x/y (%), travel (vw), size and phase. Leave the clock and caption clear.
 const lanes=[
  [55,2,24,1,.23],[32,5,24,.8,.52],[87,1,23,.86,.08],
  [11,18,15,.72,.38],[102,20,17,.96,.17],[52,30,10,.71,.61],
  [68,5,23,.94,.45],[103,47,18,.78,.32],[10,44,15,.85,.76],
  [42,72,21,.94,.02],[62,69,18,.74,.84],[23,9,23,.72,.91],
  [104,64,16,.84,.56]
 ];
 return [...sleeves.map(([name])=>name),'codex'].map((name,i)=>{
  const [x,y,travel,size,phase]=lanes[i%lanes.length];
  return '<div class="meteor pass'+i+'" style="--mx:'+x+'%;--my:'+y+'%;--travel:-'+travel+'vw;--size:'+size+';animation-delay:-'+phase*4.8+'s"><div class="tail"></div>'+seal(name)+'<i></i><i></i><i></i></div>'
 }).join('')
}
function skyline(){
 let houses='';
 for(let j=0;j<52;j++){
  const x=j*29-10,height=28+Math.round(57*(1+Math.sin(j*1.88))*.5)+27*Math.cos(j*.3);
  const y=912-height;
  houses+='<path fill="#0d142f" d="M'+x+' 960 V'+y+'h31V960Z"/>';
  if(j%4===0)houses+=paths('M'+(x+12)+' '+y+'v-25','#131933',3)+dot(x+12,y-26,2.5,'#ffe3a3');
  for(let k=0;k<Math.floor(height/19)-1;k++)houses+=seq(2,i=>'<rect x="'+(x+7+i*12)+'" y="'+(y+9+k*15)+'" width="6" height="7" fill="'+((j+k+i*7)%8===0?'#ffcf78':'#233267')+'"/>')
 }
 return sheet('skyline',houses)
}
// A procession on an open arch. Each cover wraps only while off screen.
const sleeves=[
 ['gemini','#302054','#ff7676','#65ccff'],
 ['claude','#502138','#ff925b','#eb477a'],
 ['ball','#101872','#00cce0','#8881ff'],
 ['cursor','#202642','#8aacc9','#bd5e39'],
 ['deepseek','#172b76','#64bfff','#8c64fb'],
 ['claw','#530c39','#ff9442','#fc3b8c'],
 ['agy','#261963','#ff6380','#5fe6de'],
 ['hermesagent','#512528','#ff6c3e','#ffc447'],
 ['lovart','#45104f','#ff7c97','#7e47ff'],
 ['grokbot','#153851','#77ebc8','#4675ba'],
 ['cloud','#352075','#818efa','#ff87cd'],
 ['zai','#153b40','#c5ea77','#0cba97']
];
let orbitItems=[];
function coverOrbit(){
 return '<div class="decals">'+sleeves.map(([name,base,a,b],i)=>
  '<div class="sleeve" style="--base:'+base+';--a:'+a+';--b:'+b+';--spin:'+i*47+'deg">'+
  emblem(name,'orbit-icon')+'</div>').join('')+'</div>'
}
// x%, y%, pitch, yaw, roll, scale. Flat on arrival, face-on at the left shoulder.
const wideArch=[
 [68,117,86,-8,-8,1.17],[83,83,71,-17,-24,1.16],[91,43,39,-28,-22,1.04],
 [78,14,10,-20,17,.91],[50,6,42,1,4,.82],[22,15,7,12,-13,.96],
 [9,44,-5,4,-18,1.11],[15,83,-24,24,15,1.2],[26,121,-58,32,29,1.26]
];
const tallArch=[
 [81,118,87,-7,-10,1.1],[93,80,73,-14,-20,1.1],[98,44,42,-27,-23,.99],
 [88,17,14,-20,19,.92],[50,10,23,0,1,.85],[12,17,8,14,-14,.93],
 [3,43,-4,5,-18,1.03],[3,78,-23,19,12,1.02],[19,119,-57,34,28,1.23]
];
function drawOrbit(ms){
 const mobile=innerWidth<=innerHeight;
 const path=mobile?tallArch:wideArch;
 // The first card starts at the left shoulder. No previous lap on first paint.
 const spacing=1.15, clock=ms/2000, count=orbitItems.length;
 orbitItems.forEach((node,i)=>{
  const progress=clock+5.4-i*spacing;
  const u=progress%(count*spacing);
  if(u<0||u>=8){node.style.visibility='hidden';return}
  node.style.visibility='visible';
  const k=Math.floor(u),t=u-k;
  // Catmull-Rom keeps position and velocity continuous through the bends.
  const [x,y,pitch,yaw,roll,size]=path[k].map((b,j)=>{
   const a=path[Math.max(0,k-1)][j],c=path[k+1][j],d=path[Math.min(8,k+2)][j];
   return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
  });
  const focus=smooth((y-6)/29);
  node.style.transform='translate3d('+x+'vw,'+y+'vh,0) translate(-50%,-50%) perspective(78vmin) rotateZ('+roll+'deg) rotateY('+yaw+'deg) rotateX('+pitch+'deg) scale('+size+')';
  node.style.opacity=.60+.27*focus;
  const blur=Math.round((.09+.22*(1-focus))*40)/40;
  if(node.blurAmount!==blur){node.blurAmount=blur;node.style.filter='blur('+blur+'vmin)'}
 })
}
function stampRail(){
 return '<div class="punch-tape">'+seq(4,j=>'<div class="matrix m'+j+'">'+seq(90,i=>'<b style="opacity:'+((i*23+j)%7<3?.13:.64)+'"></b>')+'</div>')+'</div>'
}
function flare(){
 const text=['&gt;_','{ }','/','*','↵','✦'];
 return '<div class="celebration">'+seq(32,i=>'<i style="--angle:'+i*11.25+'deg;--reach:'+(28+(i*47)%25)+'vw;--fly:'+(.71+.066*(i%8))+'s;--tone:'+five[i%5]+'">'+text[i%6]+'</i>')+'</div>'
}
function yearPlate(scene){
 switch(scene){
 case 'cover':return coverOrbit();
 case 'first':return circuitPlate(true)+circuitPlate(false)+'<div class="horizon"></div>';
 case 'rhythm':return '';
 case 'night':return constellation()+meteorRain()+skyline();
 case 'tokens':return circuitPlate(true);
 case 'duet':case 'peak':case 'long':return orbitals();
 case 'phrase':return '';
 case 'end':return '';
 default:return ''
 }
}

// Iridescent sheets for the dark edition. Rasterise a pair once, move only the two layers.
const glassCache=new Map();
function diffraction(seed){
 if(glassCache.has(seed))return glassCache.get(seed);
 const c=document.createElement('canvas');c.width=570;c.height=1260;
 const g=c.getContext('2d'),curve=(a)=>{
  const p=new Path2D(),x0=140+seed*42;
  p.moveTo(-80+a*210,-40);
  p.bezierCurveTo(455-a*280,128,-120+370*a,196,x0+152*(1-a),413);
  p.bezierCurveTo(433-270*a,596,36+632*a,539,93+119*a,752);
  p.bezierCurveTo(-240+367*a,943,489-a*604,955,94+200*a,1290);
  return p
 };
 const fog=g.createLinearGradient(140,0,385,1250);
 const tones=seed?['#0d0758','#6036fa','#ca55fd','#e05745','#f6ad56','#24ebff','#213cb4','#192155']:['#1b1843','#512dfc','#60f1f2','#74fac8','#4d7fff','#ac44ff','#fd797e','#431e7a'];
 tones.forEach((col,i)=>fog.addColorStop(i/(tones.length-1),col));
 g.globalCompositeOperation='lighter';g.lineCap='round';g.strokeStyle=fog;
 for(let j=0;j<19;j++){
  g.globalAlpha=.043;g.lineWidth=78+j*6;g.stroke(curve(j/18))
 }
 for(let i=0;i<103;i++){
  const u=i/102,phase=Math.sin(u*Math.PI);
  g.lineWidth=i%11===0?2.2:.9;
  g.strokeStyle=(i===0||i===102)?'#fffcde':fog;
  g.globalAlpha=(i%11===0?.49:.135)+Math.pow(1-phase,3)*.35;g.stroke(curve(u))
 }
 const img=c.toDataURL('image/webp',.92);glassCache.set(seed,img);return img
}
function darkPlate(){
 if(['agentstar','modelstar','coast','tides','phrase'].includes(key))return;
 const surface=$('#press');if((!stage.hasAttribute('data-dark')&&key!=='cover')||stage.classList.contains('burst')||surface.querySelector('.glints'))return;
 surface.insertAdjacentHTML('afterbegin','<div class="glints">'+seq(2,j=>'<img draggable="false" alt="" src="'+diffraction(j)+'">')+'</div>')
}

// Fine strands fan out at the edges and cross behind the calendar.
function skyBands(){
 return seq(2,k=>'<svg aria-hidden="true" class="skyBand band'+k+'" viewBox="0 0 1440 380" preserveAspectRatio="none" fill="none">'+
  seq(35,i=>{
   const u=i/34;
   return '<path d="M-40 '+(60+220*u)+' C320 '+(350-130*u)+' 415 '+(-170+310*u)+' 760 '+(55+80*u)+' S1180 '+(280-245*u)+' 1490 '+(60-170*u)+'" stroke="currentColor" stroke-width="'+(i%11===0?1.35:.8)+'" opacity="'+(.09+.29*Math.pow(1-u,3))+'"/>'
  })+
  seq(58,i=>'<circle cx="'+((i*379+65*k)%1440)+'" cy="'+(25+(i*i*31+17*k)%300)+'" r="'+(i%9===0?1.9:.85)+'" fill="#ffedbf" opacity="'+(.25+i%5*.1)+'"/>')+'</svg>')
}
