'use strict';
const $=q=>document.querySelector(q), all=q=>[...stage.querySelectorAll(q)];
const payload=JSON.parse($('#data').textContent),{facts:f,story:s}=payload,r=s.refs;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const words={...payload.words};
const editedWords=new Set();
onLanguage(()=>{
 for(const [key,value] of Object.entries(payload.words)){
  if(!editedWords.has(key)) words[key]=english&&Object.hasOwn(captions,value)?captions[value]:value;
 }
});
const fmt=x=>x.toLocaleString('en-US'),pad=x=>String(x).padStart(2,'0');
const date=v=>english?monthName(+v.slice(5,7)-1)+' '+Number(v.slice(8)):+v.slice(5,7)+' 月 '+ +v.slice(8)+' 日',short=v=>v.slice(5).replace('-','.');
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const hint=(label,text)=>'<span class="hint" aria-label="'+esc(label)+'">'+text+'</span>';
const btn=(a,label,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-do="'+a+'" '+attrs+'>'+label+'</button>';
const art=(k,cls='')=>'<img alt="" draggable="false" class="'+cls+'" src="'+$('#art-'+k).src+'">';
const sheet=(cls,body,box='0 0 1440 900')=>'<svg aria-hidden="true" class="'+cls+'" viewBox="'+box+'" preserveAspectRatio="none">'+body+'</svg>';
const stripe=['#cd3422','#ef512d','#f58236','#f6ad3c','#f5c955'];
const film=$('#film'),stage=$('#stage'),drawer=$('#drawer'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const order=['cover',...s.tracks,'end'];
let titles;
onLanguage(()=>{titles={cover:L('序幕','Opening'),first:L('初遇','First prompt'),rhythm:L('活跃日历','Activity'),band:L('年度搭档','Agents'),duet:L('同日协作','Together'),peak:L('输入峰值','Peak day'),long:L('最长对话','Longest chat'),projects:L('项目足迹','Projects'),tokens:L('用量凭条','Tokens'),topics:L('话题流向','Topics'),night:L('深夜一刻','After hours'),phrase:L('年度口头禅','Signature phrase'),end:L('年度人格','Persona'),work:L('代表作','Highlight')}});
const labels={first:'FIRST INPUT',rhythm:'ACTIVITY',band:'TOP AGENT',duet:'IN PARALLEL',peak:'PEAK DAY',long:'LONG SESSION',projects:'ARCHIVE',tokens:'RECEIPT',topics:'TOPICS',night:'AFTER HOURS',phrase:'CATCHPHRASE',work:'FEATURE'};
let pos=0,key,month=-1,topic=0,focusIndex=-1,wide=innerWidth>innerHeight,printPhrase=false,revealed=false;
const agents=Object.values(f.agents),topics=Object.entries(f.topics),t=f.tokens,p=f.personas[0];
topic=Math.max(0,topics.findIndex(([k])=>k===r.topic));
const topicKeys=topics.map(([name])=>name);
onLanguage(()=>topics.forEach((pair,i)=>pair[0]=topicLabel(topicKeys[i])));
let hero;
onLanguage(()=>{hero=s.alias===p.label?english?personaNames[p.id]:({free:'自由探索者',debut:'初次启程'})[p.id]||p.label:s.alias});
let reason;
onLanguage(()=>{reason=english?reasonEnglish(f):p.id==='debut'?f.days+' 天，'+f.count+' 条输入。':p.reason});
const podium=agents.slice(0,3).map(a=>a.name);
const cache=t.input?Math.round(t.cached/t.input*100):null;
let unit;
onLanguage(()=>{unit=english?englishUnits(t.total).reverse():t.total>=1e8?['亿',1e8]:t.total>=1e4?['万',1e4]:['',1]});
let total;
onLanguage(()=>{total=(t.total/unit[1]).toFixed(unit[1]>1?2:0)});
const winner=Object.entries(f.phraseAgents?.[r.phrase]||{}).sort((a,b)=>b[1]-a[1])[0];
let target;
onLanguage(()=>{target=winner?L('其中 ','Of these, ')+winner[1]+L(' 次发给了 ',' went to ')+f.agents[winner[0]].name:L('全年单独发送 ','Sent ')+r.times+L(' 次',' times')});
const quoteText=()=>example(r.phrase)+' × '+r.times;
const number=n=>'<strong data-num="'+n+'">'+n+'</strong>';
const line=copy=>esc(s.lines[key]||copy);
const note=copy=>'<p class="late">'+line(copy)+'</p>';
const save=()=>btn('save',L('保存此页卡片 ↓','Save card ↓'),'link late');
const stamp='<span class="stamp"><i></i><i></i><i></i></span>';
const burst='<span class="spark">✦</span>';
function chapter(){
 const icon=key==='cover'||key==='end'
   ?''
   :'<b class="index">'+pad(pos)+'</b>'+labels[key];
 $('#chapter').innerHTML=icon+(f.demo?'<sup>'+L('样例','Demo')+'</sup>':'');
}
function corners(){
 return seq(2,j=>sheet('corner c'+j,seq(5,i=>{
  const n=14*i;
  return '<path d="M-20 '+(180+n)+'H72A'+(108+n)+' '+(108+n)+' 0 0 0 '+(180+n)+' 72V-20" stroke="'+stripe[i]+'" stroke-width="11.5" fill="none"/>';
 }),'0 0 250 250'))+'<i class="dots z1"></i><i class="dots z2"></i>'
}
// Printed curves are generated once per scene. No per-frame SVG mutation.
function contour(cls,shape,n=19){
 return sheet(cls,seq(n,i=>'<path d="'+shape(i)+'"/>'))
}
function ground(){
 switch(key){
  case 'cover':return '';
  case 'first':return '<div class="warmglow"></div>'+sheet('sprint',seq(4,i=>'<path d="M'+(1030+i*33)+' '+(858-i*33)+'L1500 '+(670-i*21)+'" stroke="'+stripe[i]+'" stroke-width="10"/>'))+'<i class="dots z1"></i>';
  case 'rhythm':return '';
  case 'band':return '';
  case 'long':case 'duet':case 'peak':
   return '<i class="dots z2"></i>'+sheet('contours field',seq(22,i=>'<ellipse cx="720" cy="438" rx="'+(581+i*23)+'" ry="'+(292+i*14)+'" transform="rotate('+(i*.92-10)+' 720 438)"/>'));
  case 'projects':return '<i class="ledger"></i><i class="punches"></i><i class="ruler"></i>';
  case 'tokens':return '<i class="square-grid"></i>';
  case 'topics':return '<i class="dots z2"></i>'+contour('contours current',i=>'M-100 '+(400+i*14)+' Q140 '+(24+i*10)+' '+(595-i*12)+' -80 M1130 980 Q1330 '+(500+i*16)+' 1630 '+(540+i*12),17);
  case 'night':
   return sheet('stars',seq(120,i=>'<circle cx="'+((i*891.013+45)%1440)+'" cy="'+(55+((i*i*13.9+33*i)%765))+'" r="'+(i%4*.38+.58)+'" opacity="'+(.25+i%7*.1)+'"/>'))+contour('contours hills',i=>'M-60 '+(847+i*6)+' C220 '+(657+i*12)+' 308 '+(1009-i*2)+' 631 '+(785+i*7)+' S1116 '+(991-i*5)+' 1530 '+(716+i*8),17)+'<i class="starlet s1">✦</i><i class="starlet s2">✦</i><i class="starlet s3">✦</i>';
  case 'agentstar':case 'modelstar':case 'tides':case 'coast':return '';
  case 'phrase':return revealed?'':'<div class="wall">'+seq(9,i=>'<div>'+esc(((revealed?r.phrase:'?')+' ').repeat(20))+'</div>')+'</div>';
  case 'end':return signature();
  case 'notebook':case 'voice':return '<i class="dots z2"></i>';
  default:return corners()
 }
}
function signature(){
 const group=3,columns=[];
 for(let i=0;i<f.calendar.length;i+=group)columns.push(f.calendar.slice(i,i+group).reduce((a,b)=>a+b,0));
 const max=Math.max(...columns,1);
 return '<div class="signature">'+columns.map(n=>'<i style="height:'+(n?6+Math.sqrt(n/max)*94:1)+'%"></i>').join('')+'</div>'
}
// The cords meet the two sockets of the cropped terminal model.
function cord(right){
 const path=right?'M-10 15C201 12 424 64 392 -80C353 -243 75 -133 275 38S684 242 1060 -40':'M570 15C387 44 257 234 61 94C-113 -91 230 -349 312 -181C383 -38 167 -11 -450 -247';
 const side=right?'east':'west',view='0 -300 550 600';
 // Animate the travelling light independently of the broad static glow.
 const halo='<g class="cable-glow" fill="none">'+seq(9,i=>'<path d="'+path+'" stroke-width="'+(22+i*10)+'" opacity="'+(.056*Math.exp(-.32*i))+'"/>')+'</g>';
 return sheet('cord '+side,halo+'<g>'+[15,9,3].map((w,i)=>'<path d="'+path+'" stroke="'+['#191614','#35322f','#635d55'][i]+'" stroke-width="'+w+'" transform="translate(0 '+(-i*1.5)+')" fill="none"/>').join('')+'</g>',view)+
  sheet('cord '+side+' current','<path d="'+path+'" class="pulse-cord" pathLength="1" stroke-width="8" fill="none"/>',view)
}
