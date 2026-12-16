// Cut-paper flowers and printer's ornaments. All plates are vector artwork.
// A single set of dies is shared between the live scene and the outgoing copy.
function flowerLibrary(){
 const fill=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>';
 const def=(name,body)=>'<g id="die-'+name+'">'+body+'</g>';
 const ring=(n,unit,offset=0)=>seq(n,i=>group(0,0,i*360/n+offset,1,unit(i)));
 function core(petal,centre,seed){
  return dot(0,0,34,petal)+dot(0,0,30,centre)+ring(22,i=>paths('M0 -19L0 -27',seed,1.5)+dot(0,-24,1.3,petal))+
    dot(0,0,16,seed)+dot(-1,-1,11,centre)+ring(7,i=>dot(0,-7,1.36,petal))+dot(0,0,2.6,petal)
 }
 function anemone(a,b,c,d){
  const petal=fill('M0 2C-11 -16 -50 -63 -29 -88Q-17 -102 -4 -96Q12 -105 25 -91C44 -76 25 -36 0 2',a)+
   fill('M0 -2 Q-36 -56 -20 -76 Q-4 -92 12 -84 C32 -71 15 -36 0 -2',b)+
   fill('M0 -8Q-15 -39 -9 -68Q6 -88 14 -58Q15 -30 0 -8',c)+
   paths('M1 -19Q-13 -53 -4 -70 M5 -18Q18 -49 9 -77','#fff4bd',1.6);
  return ring(8,i=>petal,9)+ring(8,i=>group(0,0,0,.71,fill('M0 -5Q-35 -69 -11 -79Q10 -91 19 -70Q28 -44 0 -5',b)+
    fill('M0 -11Q-16 -63 4 -73Q21 -55 0 -11',c)+paths('M1 -21L4 -57',a,2)),31.5)+core(d,'#3d1c35','#ffc346')
 }
 function dahlia(a,b,c,d){
  const petals=(n,scale,col,alt,tone,angle)=>group(0,0,angle,scale,ring(n,i=>
   fill('M0 0 Q-7 -15 -15 -54 Q-19 -74 0 -106 Q22 -82 14 -52 L0 0',i%2?col:alt)+
   fill('M0 -4Q-4 -32 0 -95Q14 -72 8 -51Z',tone)+paths('M-4 -36 Q-12 -58 -4 -82','#ffecc68c',1.55)));
  return petals(18,1,a,b,d,0)+petals(15,.76,b,c,a,10)+petals(13,.54,c,b,c,4)+core(c,'#7c2334','#fff2b9')
 }
 function daisy(col,shade,petal,centre){
  return ring(13,i=>fill('M0 -8C-12 -22 -27 -85 -6 -98C22 -112 24 -52 0 -8',i%3?col:petal)+
    fill('M0 -10C-4 -18 -16 -58 -5 -88Q-9 -60 5 -23',shade)+paths('M-1 -21Q10 -51 8 -79',shade,1.5))+
    dot(0,0,35,centre)+dot(0,0,29,'#ffbd3c')+
    seq(32,i=>group(0,0,i*137.508,1,dot(0,-Math.sqrt(i)*4.68,2.5,i%2?'#6b3025':'#a43a26')))
 }
 function leaf(a,b,c,style=0){
  const d=['M0 0C-48 -11 -80 -105 -17 -175C-24 -143 73 -65 0 0',
    'M0 0C-39 -18 -43 -50 -37 -63L-50 -62Q-60 -97 -35 -119L-43 -120Q-32 -148 12 -175Q42 -141 35 -116L26 -119C50 -92 44 -70 31 -59L22 -62Q36 -19 0 0',
    'M0 0C-10 -49 3 -151 68 -183Q49 -154 41 -95Q34 -43 0 0'][style];
  const veins=style===2?'M4 -6Q14 -101 52 -158':'M0 -5Q-18 -79 0 -146';
  return fill(d,a)+fill(style===2?'M0 0Q-9 -132 68 -183Q20 -135 0 0':'M0 0Q-18 -79 0 -146 Q-6 -95 0 0',b)+paths(veins,c,2)+
   (style!==2?seq(7,i=>{
    const y=-27-i*14,len=16+Math.sin(i*.55)*10;
    return paths('M-7 '+y+' q'+(-len*.56)+' -6 '+(-len)+' -19M-7 '+y+' q'+(len*.65)+' -6 '+len+' -19',c,1.13)
   }):'')
 }
 function fan(){
  return paths('M0 0Q15 -58 -13 -157','#e4b766',2.6)+seq(8,j=>{
   const y=-13-j*17;return group(0,y,j%2?-39:43,1-j*.045,
   fill('M0 0 Q7 -14 -1 -36 C-19 -41 -17 -12 0 0',j%2?'#ff9646':'#ffd06b')+paths('M0 -6L-5 -25','#ffead4',1.9))
  })+dot(-13,-157,6,'#f76156')
 }
 const gold='#ffd375',cream='#fff3cd';
 return def('peony',anemone('#c53934','#ff6345','#ffad52','#f9c241'))+
  def('coral',dahlia('#f84e36','#fe7157','#ffb27a','#a32642'))+
  def('marigold',dahlia('#f48827','#ffbb35','#fff28a','#ee4d28'))+
  def('aster',dahlia('#665bca','#908bdd','#ffad97','#403889'))+
  def('daisy',daisy('#fff3cf','#ffb74b','#fbe4a9','#bb471f'))+
  def('poppy',daisy('#ff7045','#fb3e31','#ffac55','#842537'))+
  def('jade',leaf('#148a78','#135c53','#91d2aa',1))+
  def('moss',leaf('#a7bf4b','#488147','#f6eaa7'))+
  def('royal',leaf('#45549d','#272a6a','#9999dd',1))+
  def('turquoise',leaf('#15796a','#13545e','#82dcc9'))+
  def('blade',leaf('#50b68b','#1e7661','#bcde8c',2))+
  def('wheat',fan())+
  def('planet',dot(1,1,24,'#ee603e')+paths('M-21 9C-54 31 62 -8 25 -10',gold,4)+dot(-7,-8,6,'#ffbf6b'))+
  def('spark',fill('M0 -48C4 -10 10 -6 40 0C9 3 5 9 0 48C-3 11 -6 4 -40 0C-7 -5 -5 -10 0 -48','currentColor')+dot(0,0,4,cream))+
  def('compass',ring(8,i=>group(0,0,0,i%2?.58:1,fill('M-6 0L0 -48L6 0Z',gold)+fill('M0 0V-48L6 0Z',cream)))+dot(0,0,10,'#cc4730')+dot(0,0,5,cream))+
  def('button',dot(0,0,19,'#d3493b')+dot(0,0,14,cream)+dot(0,0,9,'#ffbc35')+dot(0,0,4,'#371c48'))
}
if(!$('#bloom-dies')){
 const box=document.createElementNS('http://www.w3.org/2000/svg','svg');
 box.id='bloom-dies';box.setAttribute('aria-hidden','true');box.setAttribute('width','0');box.setAttribute('height','0');
 box.style.position='absolute';box.innerHTML='<defs>'+flowerLibrary()+'</defs>';
 document.body.prepend(box)
}
const sprig=(name,x,y,size,rot=0,cls='',ink='#ffe1a0')=>group(x,y,rot,size,'<use href="#die-'+name+'" class="'+cls+'" color="'+ink+'"/>');
function garden(right,kind='summer'){
 const [one,two,three,small]=({
  summer:['peony','marigold','daisy','aster'],
  coral:['marigold','coral','daisy','poppy'],
  night:['aster','daisy','poppy','marigold'],
  jade:['daisy','peony','marigold','coral']
 })[kind];
 const top=paths('M-9 444 Q-10 207 86 147T195 51M9 427Q53 303 117 280Q212 234 278 123M44 436Q93 373 180 361T358 255','#d3aa6f',3.6)+
   sprig('blade',39,239,1.28,-19)+sprig('royal',72,229,.95,50)+sprig('wheat',116,191,.8,35)+
   sprig('moss',67,281,1.08,-24)+sprig('turquoise',122,287,.77,22)+sprig('jade',109,308,1.22,61)+
   sprig('wheat',212,326,.91,54)+sprig('blade',249,374,.92,51)+sprig('royal',132,403,1.07,41);
 const middle=sprig('moss',171,389,1.05,70)+sprig('wheat',298,423,.79,60)+
   sprig('blade',7,333,1.02,69)+sprig('jade',43,407,.81,-33)+sprig('turquoise',62,438,1.21,36)+
   sprig('royal',53,386,.87,86)+sprig('turquoise',188,454,.93,86)+sprig('blade',250,441,.8,64);
 const flowers=sprig(three,174,187,.41,8,'turn-leaf')+sprig(small,299,256,.36,14,'turn-leaf')+
   sprig(two,202,319,.69,-6,'turn-leaf')+sprig(one,69,220,1.01,13,'turn-leaf')+
   sprig(three,79,374,.53,14,'turn-leaf')+sprig('button',352,369,.74)+sprig('button',190,78,.48)+
   sprig('spark',247,144,.33,9,'blink-leaf')+sprig('spark',390,322,.25,-9,'blink-leaf');
 const art='<g class="botany"><g class="wind">'+top+'</g>'+middle+'<g class="florets">'+flowers+'</g></g>';
 return stampBox('garland '+(right?'b-right':'b-left'),art,'0 0 445 457')
}
function flowerStamp(name,x,y,size,rot=0,extra=''){
 return '<span class="posy '+extra+'" style="--x:'+x+'%;--y:'+y+'%;--size:'+size+';--angle:'+rot+'deg">'+
  sheet('petal-print',sprig(name,0,0,1),' -110 -110 220 220')+'</span>'
}
function floatingStars(id,n=38){
 const rand=scatter(99+id.length*89+id.charCodeAt(0)*37);
 const tones=['#ffb047','#fff4cb','#7ddac7','#fa795e','#bab5f3'];
 const glitter=seq(n,j=>{
  const x=j%2?25+Math.pow(rand(),1.38)*350:1415-Math.pow(rand(),1.38)*350;
  const y=90+rand()*695,size=.052+rand()**3*.27;
  const tone=tones[j%tones.length];
  if(j%5===1)return sprig('spark',x,y,size*1.5,7-14*rand(),'blink-leaf',tone);
  if(j%5===3)return dot(x,y,size*14,tone);
  return group(x,y,360*rand(),size,'<path d="M-10 -21Q0 -15 12 -19L9 29Q-2 24 -13 26Z" fill="'+tone+'"/>')
 });
 return sheet('sky-flecks',glitter)
}
function raysOfSun(cx,cy,n=54){
 const body=seq(n,i=>{
  const h=980+i%11*24;
  return group(0,0,i*360/n,1,'<path d="M0 0L-5 -'+h+'L'+(i%3?46:76)+' -'+h+'Z" fill="currentColor"/>')
 });
 return sheet('sun-print',group(cx,cy,0,1,body))
}
function edgeRibbons(){
 const bands=['#ff6645','#ff9742','#ffd160','#ffe6a3','#88cfc3'];
 const rail=(d,dir)=>seq(5,i=>'<path transform="translate(0 '+(i*14*dir)+')" d="'+d+'" fill="none" stroke="'+bands[i]+'" stroke-width="'+(i===0?16:11.4)+'"/>');
 return sheet('festival-ribbon',rail('M-50 59C169 23 144 224 334 116C475 38 440 -91 523 -116',1)+
  rail('M1487 710C1307 644 1459 399 1249 292C1026 178 1235 31 1193 -113',-1))
}
function cinemaWheel(){
 const wheel=dot(0,0,156,'#160f23')+dot(0,0,150,'#ffb176')+dot(0,0,142,'#a15449')+dot(0,0,135,'#e8945f')+
  seq(6,i=>group(0,0,i*60,1,dot(0,-85,36,'#fcd28c')+dot(0,-88,35,'#2e1e34')+dot(0,-88,29,'#432435')+
   paths('M-47 -110Q-57 -101 -63 -82','#fff3b4',2)))+
  dot(0,0,38,'#fff3a5')+dot(0,0,31,'#8e4237')+dot(0,0,24,'#f98e4c')+dot(0,0,12,'#2a1e34');
 return stampBox('cinema-wheel',wheel,'-160 -160 320 320')
}
function miniPrint(id){
 return sheet('mini-ornament','<path d="M-5 97 Q85 128 191 48" stroke="#ffab57" stroke-width="2" fill="none"/>','0 0 180 108')
}
// Curves follow the local subject, keeping the copy area clear.
function rewindSky(id){
 const routes={
  band:['M-60 826 C390 771 779 546 1090 425 S1450 291 1700 57'],
  duet:['M-50 262Q442 -77 812 123T1700 12'],
  projects:['M-30 184 C153 343 302 365 395 524','M1660 18 Q1189 329 1194 551'],
  notebook:['M-60 601 C289 225 435 835 890 563 S1390 118 1690 349'],
  tokens:['M-100 473 Q317 940 697 514 T1700 -74'],
  topics:['M-75 217 Q400 -148 791 45 T1740 -12'],
  night:['M1650 100 Q1290 451 940 402T-50 777'],
  voice:['M-70 67 Q260 84 390 443 T1250 974'],
  end:['M-50 563 C162 843 618 510 873 436 S1440 8 1690 438']
 };
 if(!routes[id])return '';
 const rnd=scatter(251+id.length);
 const points=seq(185,i=>{
  const x=rnd()*1600,y=rnd()*900,k=rnd();
  return k>.977?`<path fill="#fff4cc" transform="translate(${x} ${y}) scale(${k*.77})" d="M0 -19 Q1 -1 13 0 Q1 1 0 19 Q-1 1 -13 0 Q-1 -1 0 -19"/>`:
   `<circle cx="${x}" cy="${y}" r="${.4+1.4*k}" opacity="${.24+.52*k}" fill="#ffefdf"/>`
 });
 const ribbons=routes[id].map(path=>{
  const colors=['#fc6842','#ffad45','#ffe694','#84efdb','#89a6ff'];
  return seq(13,i=>{
   const n=i-4;
   return `<path transform="translate(0 ${n*10})" d="${path}" fill="none" stroke="${colors[i%5]}" stroke-width="${n>=0&&n<=4?7:1.6}" opacity="${n>=0&&n<=4?.94:.43}"/>`
  })+`<path class="spark-run" d="${path}" stroke="#fff9cd" fill="none" stroke-width="3" pathLength="100" stroke-dasharray="4 96"/>`
 }).join('');
 const hub={band:[1150,420],voice:[385,420],night:[1020,455],end:[800,417],tokens:[420,400]}[id];
 const rings=hub?seq(10,i=>`<ellipse cx="${hub[0]}" cy="${hub[1]}" rx="${335+i*21}" ry="${287+i*17}" fill="none" stroke="#fff4d8" opacity="${i===3?.46:.16}" stroke-dasharray="${i%3?'3 7':'none'}" transform="rotate(-23 ${hub.join(' ')})"/>`):'';
 return sheet('chapter-sky',points+rings+'<g class="chapter-rails">'+ribbons+'</g>'+(id==='duet'?chrome05():''),'0 0 1600 900')
}
function awardOrbit(){
 return sheet('award-orbit',seq(4,i=>`<ellipse cx="300" cy="300" rx="${282-i*14}" ry="${121-i*11}" fill="none" transform="rotate(-21 300 300)" stroke="${['#ff7b51','#ffca71','#fbf1db','#81deff'][i]}" stroke-width="${i===1?6:2}"/>`)+
 '<path d="M537 126Q539 160 564 162Q540 165 537 198Q534 165 508 162Q534 160 537 126" fill="#fff9d8"/>','0 0 600 600')
}
function chrome05(){
 const stops=['#fff2cd','#7694c4','#d4e9ff','#fffefa','#565392','#161332','#a895dc','#ffaf79','#fff8d8'];
 const foil='<defs><linearGradient id="foil05" x2=".12" y2="1">'+stops.map((c,i)=>'<stop offset="'+i/8+'" stop-color="'+c+'"/>').join('')+'</linearGradient></defs>';
 const star=(x,y,k,a)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M0 -76 C7 -14 11 -7 61 0 C12 8 7 14 0 76 C-7 14 -11 8 -61 0 C-11 -7 -7 -14 0 -76" stroke="#fffae7" stroke-width="1.5" fill="url(#foil05)"/><path d="M0 -63L4 -6L49 0L4 3L0 62L-4 5L-49 0L-3 -3Z" fill="#ffffec"/></g>`;
 const spring=(x,y,a,k)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${seq(13,i=>`<ellipse cx="${i*16}" cy="${20*Math.sin(i/4)}" rx="${41-i*.9}" ry="${73-i*1.6}" transform="rotate(${i*2-12} ${i*16} 0)" fill="none" stroke="url(#foil05)" stroke-width="6"/>`)}</g>`;
 return foil+spring(-67,561,-29,1.05)+spring(1471,250,-34,.96)+star(232,264,.68,-14)+star(288,240,.21,-9)+star(1402,585,.82,13)+star(1460,535,.31,12)+star(754,676,.36,9)
}

function botanicalScene(id){
 if(!['cover','rhythm','first','tides','phrase'].includes(id))return rewindSky(['long','peak'].includes(id)?'duet':id);

 const pair=(a,b)=>garden(false,a)+garden(true,b);
 switch(id){
  case 'cover':return floatingStars(id,40)+`<svg class="launch" aria-hidden="true" viewBox="0 0 1600 900" preserveAspectRatio="none"><defs><linearGradient id="alloy" x2="0" y2="1"><stop offset="0.0" stop-color="#fffde6"/><stop offset="0.16666666666666666" stop-color="#91c8ff"/><stop offset="0.3333333333333333" stop-color="#fffaff"/><stop offset="0.5" stop-color="#475abc"/><stop offset="0.6666666666666666" stop-color="#201738"/><stop offset="0.8333333333333334" stop-color="#ff9f75"/><stop offset="1.0" stop-color="#fff8d1"/></linearGradient></defs>
<g stroke="currentColor" opacity=".22" fill="none"><path d="M-10 540L-8335 910"/><path d="M8 540L-8132 910"/><path d="M26 540L-7929 910"/><path d="M44 540L-7726 910"/><path d="M62 540L-7523 910"/><path d="M80 540L-7320 910"/><path d="M98 540L-7117 910"/><path d="M116 540L-6914 910"/><path d="M134 540L-6711 910"/><path d="M152 540L-6508 910"/><path d="M170 540L-6305 910"/><path d="M188 540L-6102 910"/><path d="M206 540L-5899 910"/><path d="M224 540L-5696 910"/><path d="M242 540L-5493 910"/><path d="M260 540L-5290 910"/><path d="M278 540L-5087 910"/><path d="M296 540L-4884 910"/><path d="M314 540L-4681 910"/><path d="M332 540L-4478 910"/><path d="M350 540L-4275 910"/><path d="M368 540L-4072 910"/><path d="M386 540L-3869 910"/><path d="M404 540L-3666 910"/><path d="M422 540L-3463 910"/><path d="M440 540L-3260 910"/><path d="M458 540L-3057 910"/><path d="M476 540L-2854 910"/><path d="M494 540L-2651 910"/><path d="M512 540L-2448 910"/><path d="M530 540L-2245 910"/><path d="M548 540L-2042 910"/><path d="M566 540L-1839 910"/><path d="M584 540L-1636 910"/><path d="M602 540L-1433 910"/><path d="M620 540L-1230 910"/><path d="M638 540L-1027 910"/><path d="M656 540L-824 910"/><path d="M674 540L-621 910"/><path d="M692 540L-418 910"/><path d="M710 540L-215 910"/><path d="M728 540L-12 910"/><path d="M746 540L191 910"/><path d="M764 540L394 910"/><path d="M782 540L597 910"/><path d="M800 540L800 910"/><path d="M818 540L1003 910"/><path d="M836 540L1206 910"/><path d="M854 540L1409 910"/><path d="M872 540L1612 910"/><path d="M890 540L1815 910"/><path d="M908 540L2018 910"/><path d="M926 540L2221 910"/><path d="M944 540L2424 910"/><path d="M962 540L2627 910"/><path d="M980 540L2830 910"/><path d="M998 540L3033 910"/><path d="M1016 540L3236 910"/><path d="M1034 540L3439 910"/><path d="M1052 540L3642 910"/><path d="M1070 540L3845 910"/><path d="M1088 540L4048 910"/><path d="M1106 540L4251 910"/><path d="M1124 540L4454 910"/><path d="M1142 540L4657 910"/><path d="M1160 540L4860 910"/><path d="M1178 540L5063 910"/><path d="M1196 540L5266 910"/><path d="M1214 540L5469 910"/><path d="M1232 540L5672 910"/><path d="M1250 540L5875 910"/><path d="M1268 540L6078 910"/><path d="M1286 540L6281 910"/><path d="M1304 540L6484 910"/><path d="M1322 540L6687 910"/><path d="M1340 540L6890 910"/><path d="M1358 540L7093 910"/><path d="M1376 540L7296 910"/><path d="M1394 540L7499 910"/><path d="M1412 540L7702 910"/><path d="M1430 540L7905 910"/><path d="M1448 540L8108 910"/><path d="M1466 540L8311 910"/><path d="M1484 540L8514 910"/><path d="M1502 540L8717 910"/><path d="M1520 540L8920 910"/><path d="M1538 540L9123 910"/><path d="M1556 540L9326 910"/><path d="M1574 540L9529 910"/><path d="M1592 540L9732 910"/><path d="M1610 540L9935 910"/><path d="M0 550H1600"/><path d="M0 557H1600"/><path d="M0 566H1600"/><path d="M0 578H1600"/><path d="M0 594H1600"/><path d="M0 615H1600"/><path d="M0 644H1600"/><path d="M0 685H1600"/><path d="M0 741H1600"/><path d="M0 818H1600"/></g>
<g fill="none" transform="rotate(-18 800 430)" stroke="#ffedcf"><ellipse cx="800" cy="430" rx="868" ry="229" opacity=".56" stroke-width="2"/><ellipse cx="800" cy="430" rx="888" ry="241" opacity=".45" stroke-dasharray="3 8"/></g>
<g fill="none"><path d="M-90 625.0 Q260 660 791 381.0 C1150 187.0 1400 118 1700 89.0" stroke="#ff6348" stroke-width="17"/><path d="M-90 662.8 Q260 681 791 391.92 C1150 197.92 1400 139 1700 121.55000000000001" stroke="#ffa744" stroke-width="17"/><path d="M-90 700.6 Q260 702 791 402.84 C1150 208.84 1400 160 1700 154.10000000000002" stroke="#ffe592" stroke-width="17"/><path d="M-90 738.4 Q260 723 791 413.76 C1150 219.76 1400 181 1700 186.65" stroke="#64efdf" stroke-width="17"/><path d="M-90 776.2 Q260 744 791 424.68 C1150 230.68 1400 202 1700 219.20000000000002" stroke="#789aff" stroke-width="17"/></g><g transform="translate(186 231) rotate(12) scale(0.85)"><g class="prism"><path d="M0 -74 C6 -15 12 -8 56 0 C12 8 6 15 0 74 C-6 15 -12 8 -56 0 C-12 -8 -6 -15 0 -74Z" fill="url(#alloy)" stroke="#fff6dc" stroke-width="1.6"/><path d="M0 -73Q0 0 55 0Q0 0 0 73Q0 0 -55 0Q0 0 0 -73" fill="#fdfaff" opacity=".74"/><path d="M0 -70L3 -9L51 0L4 3L0 70L-4 7L-51 0L-4 -3Z" fill="#fffdf7"/></g></g><g transform="translate(240 261) rotate(12) scale(0.27)"><g class="prism"><path d="M0 -74 C6 -15 12 -8 56 0 C12 8 6 15 0 74 C-6 15 -12 8 -56 0 C-12 -8 -6 -15 0 -74Z" fill="url(#alloy)" stroke="#fff6dc" stroke-width="1.6"/><path d="M0 -73Q0 0 55 0Q0 0 0 73Q0 0 -55 0Q0 0 0 -73" fill="#fdfaff" opacity=".74"/><path d="M0 -70L3 -9L51 0L4 3L0 70L-4 7L-51 0L-4 -3Z" fill="#fffdf7"/></g></g><g transform="translate(1342 625) rotate(14) scale(1.25)"><g class="prism"><path d="M0 -74 C6 -15 12 -8 56 0 C12 8 6 15 0 74 C-6 15 -12 8 -56 0 C-12 -8 -6 -15 0 -74Z" fill="url(#alloy)" stroke="#fff6dc" stroke-width="1.6"/><path d="M0 -73Q0 0 55 0Q0 0 0 73Q0 0 -55 0Q0 0 0 -73" fill="#fdfaff" opacity=".74"/><path d="M0 -70L3 -9L51 0L4 3L0 70L-4 7L-51 0L-4 -3Z" fill="#fffdf7"/></g></g><g transform="translate(1427 568) rotate(14) scale(0.45)"><g class="prism"><path d="M0 -74 C6 -15 12 -8 56 0 C12 8 6 15 0 74 C-6 15 -12 8 -56 0 C-12 -8 -6 -15 0 -74Z" fill="url(#alloy)" stroke="#fff6dc" stroke-width="1.6"/><path d="M0 -73Q0 0 55 0Q0 0 0 73Q0 0 -55 0Q0 0 0 -73" fill="#fdfaff" opacity=".74"/><path d="M0 -70L3 -9L51 0L4 3L0 70L-4 7L-51 0L-4 -3Z" fill="#fffdf7"/></g></g><g transform="translate(1256 689) rotate(14) scale(0.36)"><g class="prism"><path d="M0 -74 C6 -15 12 -8 56 0 C12 8 6 15 0 74 C-6 15 -12 8 -56 0 C-12 -8 -6 -15 0 -74Z" fill="url(#alloy)" stroke="#fff6dc" stroke-width="1.6"/><path d="M0 -73Q0 0 55 0Q0 0 0 73Q0 0 -55 0Q0 0 0 -73" fill="#fdfaff" opacity=".74"/><path d="M0 -70L3 -9L51 0L4 3L0 70L-4 7L-51 0L-4 -3Z" fill="#fffdf7"/></g></g><g transform="translate(316 679) rotate(-12) scale(0.62)"><g class="prism"><path d="M0 -74 C6 -15 12 -8 56 0 C12 8 6 15 0 74 C-6 15 -12 8 -56 0 C-12 -8 -6 -15 0 -74Z" fill="url(#alloy)" stroke="#fff6dc" stroke-width="1.6"/><path d="M0 -73Q0 0 55 0Q0 0 0 73Q0 0 -55 0Q0 0 0 -73" fill="#fdfaff" opacity=".74"/><path d="M0 -70L3 -9L51 0L4 3L0 70L-4 7L-51 0L-4 -3Z" fill="#fffdf7"/></g></g><g transform="translate(356 695) rotate(-12) scale(0.24)"><g class="prism"><path d="M0 -74 C6 -15 12 -8 56 0 C12 8 6 15 0 74 C-6 15 -12 8 -56 0 C-12 -8 -6 -15 0 -74Z" fill="url(#alloy)" stroke="#fff6dc" stroke-width="1.6"/><path d="M0 -73Q0 0 55 0Q0 0 0 73Q0 0 -55 0Q0 0 0 -73" fill="#fdfaff" opacity=".74"/><path d="M0 -70L3 -9L51 0L4 3L0 70L-4 7L-51 0L-4 -3Z" fill="#fffdf7"/></g></g><g transform="translate(1218 162) rotate(-8) scale(0.43)"><g class="prism"><path d="M0 -74 C6 -15 12 -8 56 0 C12 8 6 15 0 74 C-6 15 -12 8 -56 0 C-12 -8 -6 -15 0 -74Z" fill="url(#alloy)" stroke="#fff6dc" stroke-width="1.6"/><path d="M0 -73Q0 0 55 0Q0 0 0 73Q0 0 -55 0Q0 0 0 -73" fill="#fdfaff" opacity=".74"/><path d="M0 -70L3 -9L51 0L4 3L0 70L-4 7L-51 0L-4 -3Z" fill="#fffdf7"/></g></g><g transform="translate(85 570) rotate(0) scale(0.24)"><g class="prism"><path d="M0 -74 C6 -15 12 -8 56 0 C12 8 6 15 0 74 C-6 15 -12 8 -56 0 C-12 -8 -6 -15 0 -74Z" fill="url(#alloy)" stroke="#fff6dc" stroke-width="1.6"/><path d="M0 -73Q0 0 55 0Q0 0 0 73Q0 0 -55 0Q0 0 0 -73" fill="#fdfaff" opacity=".74"/><path d="M0 -70L3 -9L51 0L4 3L0 70L-4 7L-51 0L-4 -3Z" fill="#fffdf7"/></g></g><g transform="translate(1462 324) rotate(0) scale(0.23)"><g class="prism"><path d="M0 -74 C6 -15 12 -8 56 0 C12 8 6 15 0 74 C-6 15 -12 8 -56 0 C-12 -8 -6 -15 0 -74Z" fill="url(#alloy)" stroke="#fff6dc" stroke-width="1.6"/><path d="M0 -73Q0 0 55 0Q0 0 0 73Q0 0 -55 0Q0 0 0 -73" fill="#fdfaff" opacity=".74"/><path d="M0 -70L3 -9L51 0L4 3L0 70L-4 7L-51 0L-4 -3Z" fill="#fffdf7"/></g></g></svg>`;
  case 'rhythm':return '';
  case 'band':return floatingStars(id,31)+flowerStamp('coral',1.5,88,17,28)+flowerStamp('daisy',93.1,15.8,8,-16);
  case 'coast':case 'tides':case 'first':case 'phrase':case 'agentstar':case 'modelstar':return '';
  case 'duet':case 'long':case 'peak':return floatingStars(id,39)+flowerStamp('marigold',8,5,17)+flowerStamp('peony',97,88,16);
  case 'projects':return floatingStars(id,30)+garden(false,'night')+garden(true,'coral');
  case 'notebook':return floatingStars(id,19)+flowerStamp('daisy',10.5,26,11.8,24)+flowerStamp('marigold',90,78,13.7,-5);
  case 'tokens':return garden(false,'coral')+floatingStars(id,29);
  case 'topics':return floatingStars(id,28)+flowerStamp('daisy',54.9,12.8,5.7,15)+flowerStamp('aster',53.1,25.1,6.9,8);
  case 'night':return garden(true,'night');
  case 'voice':return raysOfSun(371,409,43)+floatingStars(id,34)+flowerStamp('daisy',8,86,9,6)+flowerStamp('marigold',93,9.5,13,-10);
  case 'end':return raysOfSun(707,399,62)+floatingStars(id,50)+pair('summer','coral');
  default:return ''
 }
}
