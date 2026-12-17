// Light, paper and brass. Every live flourish uses the viewer's playback clock.
function glimmer(g,x,y,size,ink='#fff6cf'){
 g.save();g.translate(x,y);g.scale(size,size);
 g.beginPath();g.moveTo(0,-1.4);
 g.bezierCurveTo(.09,-.12,.12,-.1,1,0);
 g.bezierCurveTo(.12,.1,.09,.14,0,1.4);
 g.bezierCurveTo(-.09,.14,-.12,.1,-1,0);
 g.bezierCurveTo(-.12,-.1,-.09,-.12,0,-1.4);g.fillStyle=ink;g.fill();g.restore()
}
// Draw the slowly moving curtains on two alternating plates. Crossfade their
// neighbouring samples on the playback clock. Stars and snow still move live.
function northernLights(){
 const plates=[document.createElement('canvas'),document.createElement('canvas')];
 return (g,w,h,time)=>{
  const scale=Math.min(g.getTransform().a,1030/w);
  const width=Math.round(w*scale),height=Math.ceil(h*.42*scale);
  const pos=time*6,frame=Math.floor(pos),mix=pos-frame;
  g.save();g.globalCompositeOperation='screen';
  for(let j=0;j<=1;j++){
   const alpha=j?mix:1-mix;
   if(!alpha)continue;
   const moment=frame+j,plate=plates[moment%2];
   if(plate.width!==width||plate.height!==height||plate.moment!==moment){
    if(plate.width!==width||plate.height!==height){plate.width=width;plate.height=height}
    const p=plate.getContext('2d');
    p.setTransform(1,0,0,1,0,0);p.clearRect(0,0,width,height);
    p.setTransform(scale,0,0,scale,0,0);
    borealis(p,w,h,moment/6);plate.moment=moment
   }
   g.globalAlpha=alpha;g.drawImage(plate,0,0,w,height/scale)
  }
  g.restore();
  polarStars(g,w,h,time)
 }
}
function borealis(g,w,h,time){
 g.save();
 const t=time*.34;
 g.globalCompositeOperation='screen';
 for(let layer=0;layer<2;layer++){
  const path=new Path2D();
  const horizon=x=>h*(.275+layer*.038+.054*Math.sin(7*x+t*.31)+.028*Math.cos(15*x+t*.31+layer));
  const light=gradient(g,0,0,w,0,[[0,'#237fb900'],[.21,'#37c2c449'],[.4,'#62ebbbba'],[.54,'#76ffd9eb'],[.70,'#4fa9fe'],[.83,'#ad95c958'],[1,'#a082ac00']]);
  for(let j=0;j<=180;j++){
   const x=j/180,y=horizon(x);
   if(!j)path.moveTo(0,y);else path.lineTo(w*x,y)
  }
  for(let j=180;j>=0;j--){
   const x=j/180,shine=.5+.5*Math.cos(x*16+t+layer);
   path.lineTo(w*x,horizon(x)-h*(.006+.02*shine))
  }
  g.fillStyle=light;g.globalAlpha=layer?.052:.081;g.fill(path);
  g.strokeStyle=light;g.lineWidth=.8;g.globalAlpha=.46;g.stroke(path);
  const floor=[],rise=[];
  for(let k=0;k<=125;k++){
   const x=k/125;
   floor.push(horizon(x));rise.push(h*(.096+.12*(.5+.5*Math.sin(t+11*x))+.016*Math.sin(x*34-t)))
  }
  for(let j=0;j<36;j++){
   g.beginPath();
   const u=j/36;
   for(let k=0;k<=125;k++){
    const x=k/125,y=floor[k]-u*rise[k];
    if(!k)g.moveTo(0,y);else g.lineTo(w*x,y)
   }
   g.globalAlpha=(1-u)**2*(.29-.13*layer);g.lineWidth=1+u*3;g.stroke()
  }
 }
 g.restore()
}
function polarStars(g,w,h,time){
 g.save();g.globalCompositeOperation='screen';
 for(let i=0;i<62;i++){
  const x=(.033+i*.61803398875)%1,y=.075+.314*((i*87.7)%47)/47;
  if(x<.5&&y<.31||x>.78&&y<.245)continue;
  const s=(.6+.4*Math.sin(i*13+time*1.3))*(.46+.54*Math.sin(i*7)**2);
  g.globalAlpha=.48+s*.43;
  if(i%9===0)glimmer(g,w*x,h*y,(.004+.009*s)*h,'#ffce8e');
  else circle(g,w*x,h*y,h*(.0004+.001*s),'#ffeac6')
 }
 g.restore()
}
function tidalOrbits(g,x,y,r,time){
 g.save();g.translate(x,y);g.rotate(-.26);
 for(let j=0;j<3;j++){
  const rx=r*(1.96+j*.63),ry=rx*(.195+.08*j);
  g.beginPath();g.ellipse(0,0,rx,ry,0,0,TAU);
  g.strokeStyle=['#ffc699b8','#ffe3b358','#d1eafe52'][j];g.lineWidth=Math.max(.9,r*.02);g.stroke();
  const a=.46*time/(j+1)+[.3,2.9,4.9][j],xx=rx*Math.cos(a),yy=ry*Math.sin(a);
  haze(g,xx,yy,r*.32,r*.32,'#ffe4aea8');circle(g,xx,yy,r*(.053+.014*j),j===2?'#88f9e4':'#ffe0a0')
 }
 g.restore()
}
// Draw short firework trails in polar coordinates. The faint second arc
// below the waterline belongs to the same burst as the one in the sky.
const bouquets=(()=>{
 const random=scatter(5026);
 return Array.from({length:110},(_,i)=>{
  const a=i*2.399963;
  const length=(.35+.65*(i%3===0?1:random()))*(.94+.06*random());
  return {x:Math.cos(a)*length,y:Math.sin(a)*length,angle:a,lifetime:1.45+random()*.84,tip:.8+random()*.7,phase:random()*TAU}
 })
})();
function blossomFire(g,x,y,r,age,palette,reflect=false){
 if(age<0||age>=2.38)return;
 g.save();g.globalCompositeOperation='screen';g.lineCap='round';
 const flare=1-smooth(age/.52);
 if(flare>0){
  g.globalAlpha=.84*flare;haze(g,x,y,r*.78,r*.78,palette[1]);glimmer(g,x,y,r*.36*flare)
 }
 const spread=1-Math.exp(-age*2.68),height=age*age*r*.142;
 const tail=Math.max(.02,.41*Math.exp(-age*2.45));
 for(let i=0;i<bouquets.length;i++){
  const p=bouquets[i],progress=age/p.lifetime;
  if(progress>1)continue;
  const xx=x+r*p.x*spread,yy=y+r*p.y*spread+height;
  const dx=r*p.x*tail,dy=r*p.y*tail+age*.018*r;
  const life=(1-smooth((progress-.32)/.68))*(.64+.36*Math.sin(p.phase+age*8)**2);
  const ink=palette[i%palette.length];
  g.globalAlpha=life*.66;g.lineWidth=Math.max(.68,r*.0074*p.tip);
  g.beginPath();g.moveTo(xx-dx,yy-dy);g.lineTo(xx,yy);g.strokeStyle=ink;g.stroke();
  g.globalAlpha=life;circle(g,xx,yy,Math.max(.96,r*.012*p.tip),i%4?ink:'#fffad9');
  if(i%13===0)glimmer(g,xx,yy,r*(.023+.029*life),'#fff7d9');
  if(reflect&&i%2===0){
   g.globalAlpha=life*.24;
   g.fillStyle=ink;g.fillRect(xx+Math.sin(age*5+p.phase)*9,reflect+(reflect-yy)*.4,r*.054,1.2)
  }
 }
 g.restore()
}
const peonyFire=['#ffad54','#ff7645','#ffddb0','#fff5bd','#ffc467'];
const irisFire=['#fffddb','#b497fe','#95f7e0','#ffadb2','#ade1ff'];
function fireworks(g,w,h,ms,type){
 if(w<=h)return;
 const phrase=type==='phrase',s=ms/1000,unit=Math.min(h,w*.61);
 const cadence=beatMs*.001||.682;
 const pattern=phrase?[[.162,.295,.183,0],[.836,.238,.147,1],[.745,.357,.072,2],[.084,.143,.067,4]]:
  [[.116,.27,.18,.3],[.873,.68,.19,1.6],[.79,.198,.091,2.7],[.22,.81,.087,3.8]];
 for(const [i,[u,v,sz,beat]] of pattern.entries()){
  const age=reduce.matches?.59+(.2*i)%1:(s-.18-beat*cadence)%(cadence*10);
  blossomFire(g,w*u,h*v,unit*sz,age,i%2?irisFire:peonyFire,phrase?h*.498:false)
 }
}
function proscenium(g,width,h,t){
 // The piping follows the exact Bezier profile of the two velvet panels.
 g.save();
 const contour=offset=>{
  g.beginPath();g.moveTo(width*1.24-offset,0);
  g.bezierCurveTo(width*1.05-offset,h*.36,width*.36-offset,h*.60,width*.24-offset,h*.72);
  g.quadraticCurveTo(width*.58-offset,h*.88,width*.74-offset,h)
 };
 const thread=gradient(g,0,0,0,h,[[0,'#ffe29b'],[.28,'#b67335'],[.51,'#fdf1be'],[.78,'#e39b44'],[1,'#824523']]);
 g.strokeStyle=thread;
 for(const [line,offset] of [[.005,.0026],[.0012,.014],[.0027,.022]]){
  contour(h*offset);g.lineWidth=h*line;g.stroke()
 }
 contour(h*.038);g.lineWidth=h*.0058;g.lineCap='round';g.setLineDash([.1,h*.026]);g.strokeStyle='#ffdfa1';g.stroke();
 g.setLineDash([]);
 const a=.5+.5*Math.sin(t*2.7);
 const x=width*.24,y=h*.72;
 g.translate(x,y);g.rotate(.1);g.fillStyle='#e99c35';
 g.beginPath();g.moveTo(-h*.009,-h*.015);g.lineTo(-width*.26,-h*.047);g.lineTo(-width*.26,-h*.012);g.lineTo(0,h*.018);g.fill();
 circle(g,0,0,h*.028,'#9f561e');circle(g,0,0,h*.023,'#ffd76b');circle(g,0,0,h*.018,'#bc4220');
 glimmer(g,0,0,h*(.02+a*.008),'#fff9ce');
 g.strokeStyle='#f5b755';g.lineWidth=h*.002;
 for(let j=0;j<2;j++){
  const len=h*(.067+j*.063),shift=h*(.032+j*.048);
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(h*.008,len*.54,shift,len);g.stroke();
  circle(g,shift,len,h*.009,'#fff7b3');
  g.fillStyle=thread;g.beginPath();g.moveTo(shift,len);g.lineTo(shift-h*.012,len+h*.046);g.lineTo(shift+h*.018,len+h*.044);g.fill()
 }
 g.restore()
}
function awardLeaves(){
 let branch=paths('M-128 157C-264 79 -252 -49 -171 -142','#e59739',2.25);
 for(let j=0;j<12;j++){
  const a=(-48+8.08*j)*Math.PI/180,px=-Math.cos(a)*223,py=-Math.sin(a)*195;
  const leaf=col=>'<path d="M0 0Q-18 -12 -6 -47Q15 -24 0 0" fill="'+col+'"/>'+paths('M0 -4L-5 -34','#82401d',1.2);
  branch+=group(px,py,a*180/Math.PI-35,1.04-.018*j,leaf('#ffc759'))+group(px,py,a*180/Math.PI+39,.94-.019*j,leaf('#ffeb9a'))
 }
 branch+=sprig('compass',-161,-161,.41,5,'blink-leaf');
 return sheet('laurel',branch+'<g transform="scale(-1 1)">'+branch+'</g>','-280 -220 560 440')
}
// Folded strips travel up from the stage edges, turn in the air, then fall.
// Keep a clear lane through the middle for the winning name or the final card.
let ticker=null;
function stopFestival(){
 if(ticker){cancelAnimationFrame(ticker.frame);ticker=null}
}
function celebrate(delay=0){
 stopFestival();
 if(innerWidth<=innerHeight||!['agentstar','end','projects'].includes(key))return;
 const end=key==='end',folder=key==='projects';
 let canvas=film.querySelector('.foil-fall');
 if(!canvas){
  canvas=document.createElement('canvas');canvas.className='foil-fall';canvas.setAttribute('aria-hidden','true');
  film.append(canvas)
 }
 const g=canvas.getContext('2d'),rnd=scatter(end?2308:folder?9921:529);
 const foil=['#ffd675','#ff8158','#ffecc0','#aab7ff','#87ecd3','#ffb674','#ffacbb','#f95139'];
 const flakes=Array.from({length:folder?380:end?870:1180},(_,i)=>{
  const branch=i%2;
  return {branch,dy:rnd()*.25,angle:TAU*rnd(),delay:rnd()*(folder?.35:1),
   speed:1.25+rnd()*1.28,lateral:.055+rnd()*(end?.25:.42),spin:(rnd()-.5)*13,depth:.38+.78*rnd(),ink:foil[i%foil.length]}
 });
 const event=ticker={frame:0,start:liveNow()+delay};
 function draw(ms){
  if(ms<0)return;
  const u=Math.min(devicePixelRatio||1,1.6,1910/innerWidth);
  const w=Math.round(innerWidth*u),h=Math.round(innerHeight*u);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  g.resetTransform();g.clearRect(0,0,w,h);
  if(ms>=6300)return;
  const age=ms*(folder?.0014:.001);
  for(const p of flakes){
   const time=age-p.delay;if(time<0)continue;
   const side=p.branch?1:-1;
   const dx=p.lateral*(1-Math.exp(-time*.94));
   const x=.5+side*((folder?.115+dx*.73:.49-dx)+.038*Math.sin(p.angle+time*2.7)+.049*time);
   const y=(folder?.77:.96)-p.dy-(folder?.42:.65)*p.speed*(1-Math.exp(-time*1.72))+.26*time+.021*Math.cos(8*time+p.angle);
   if(y<0||y>1.02||x<-.02||x>1.02)continue;
   const clear=smooth((Math.abs(x-.5)-(end?.269:folder?.255:.14))/(end?.119:.115));
   const safe=1-(1-smooth((y-.065)/.054))*smooth((Math.abs(x-.5)-.28)/.058)*.88;
   const alpha=safe*clear*smooth(time*6)*(1-smooth((time-3.92)/1.53));
   if(alpha<.04)continue;
   const angle=p.angle+p.spin*time*.83+.18*Math.sin(p.angle+time*3),c=Math.cos(angle),s=Math.sin(angle);
   const size=h*(folder?.0073:.0102)*p.depth,spin=Math.cos(time*5+p.angle);
   g.setTransform(c,s,-s,c,x*w,y*h);g.globalAlpha=alpha*.95;g.fillStyle=spin>.76?'#fff3be':p.ink;
   g.fillRect(0,0,size*(.13+.76*Math.abs(spin)),size*1.85)
  }
 }
 function update(){
  if(ticker!==event||!canvas.isConnected)return;
  const age=liveNow()-event.start;
  if(clockHold===null&&!document.hidden)draw(age);
  if(age<6300)event.frame=requestAnimationFrame(update);
  else {canvas.remove();ticker=null}
 }
 if(reduce.matches){draw(1670);ticker=null}
 else event.frame=requestAnimationFrame(update)
}
function openFestival(){
 if(key==='agentstar')celebrate(beatMs*2);
 if(key==='end')celebrate(beatMs*.37);
 if(key==='tokens'){
  const months=all('.receipt-month');
  months.forEach((button,i)=>button.onkeydown=e=>{
   const next=({ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:months.length-1})[e.key];
   if(next===undefined)return;
   e.preventDefault();e.stopPropagation();stopTour();
   const focus=months[(next+months.length)%months.length];
   button.tabIndex=-1;focus.tabIndex=0;focus.focus({preventScroll:true})
  })
 }
}
function receiptBars(){
 const rows=f.tokenMonths;
 if(!rows?.length)return '';
 const peak=Math.max(0,...rows.map(m=>m.total));
 if(!peak)return '';
 const highest=rows.findIndex(m=>m.total===peak);
 return '<div class="receipt-series" role="group" aria-label="'+L('每月 Token 用量','Monthly token usage')+'">'+rows.map((m,j)=>{
  const detail=monthLabel(j,false,' ')+' · '+(m.total?fmt(m.total)+' Tokens':L('未记录','No data'));
  return btn('readmonth'+j,'<i></i><b>'+pad(j+1)+'</b>','receipt-month'+(j===highest?' highest':''),
   'style="--m:'+j+';--amt:'+m.total/peak+'" tabindex="'+(j===highest?0:-1)+'" aria-label="'+detail+'" data-value="'+detail+'" aria-haspopup="dialog"')
 }).join('')+'</div>'
}
