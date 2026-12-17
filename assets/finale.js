// The phrase and print card share a painter. No saved text beyond the allowlisted phrases.
function flightKeys(){
 return `<div class="key-sky" aria-hidden="true"><div class="orb14"></div><svg class="lane14" viewBox="0 0 1440 800" preserveAspectRatio="none">${['#ff7651','#ffb751','#fff2c7','#70eddc','#86acff'].map((c,i)=>'<path d="M-50 320 Q180 515 634 447 T1490 318" transform="translate(0 '+i*6+')" fill="none" stroke="'+c+'" stroke-width="4"/>').join('')}</svg><div class="ripple14"></div>`+
 '<i style="left:25%;top:34%"></i><i style="left:75%;top:72%"></i><i style="left:8%;top:59%"></i><i style="left:70%;top:18%"></i></div>'
}

function auroraAnswer(){
 return '<div class="answer"><p>'+L('你单独发了','You sent this')+' '+fmt(r.times)+' '+L('次','times')+'</p><h1 class="aurora-type">'+esc(example(r.phrase))+'</h1>'+
 '<div class="echo-line">'+esc(target)+'</div>'+save()+'</div>'
}
function skyCurtain(g,w,h,t,dark){
 const stops=dark?['#0c172e','#27224e','#80547f','#e49295','#76537d','#32294d','#11162f']:
  ['#232846','#534270','#ae728b','#ffb28b','#956187','#594981','#222546'];
 g.fillStyle=gradient(g,0,0,0,h,stops.map((c,i)=>[[0,.22,.42,.49,.53,.72,1][i],c]));g.fillRect(0,0,w,h);
 haze(g,w*.76,h*.46,w*.37,h*.44,'#ffad7ec4');
 haze(g,w*.21,h*.46,w*.46,h*.52,'#201944db');
 haze(g,w*.13,h*.12,w*.36,h*.38,'#1ab7bf59');
 haze(g,w*.9,h*.26,w*.37,h*.48,'#f679ab80');
 // Draw luminous ribbons on a low-resolution light field. Reflection uses the same phase.
 g.globalCompositeOperation='screen';
 const palette=['#37b7e6','#93f1cb','#fed873','#ff7b70','#ef83cf','#8970ff'];
 for(let i=0;i<96;i++){
  const u=i/95,k=u*TAU;
  const x=w*(u*1.56-.21),y=h*(.23+.094*Math.sin(k*1.6+t*.33)+.073*Math.sin(k*2.5-t*.29)+.025*Math.sin(36*u+t*.51));
  g.save();g.translate(x,y);g.rotate(.37*Math.sin(k+t*.24)+.46);
  g.globalAlpha=.105+.044*Math.sin(i*7+t);
  const c=palette[Math.min(5,Math.floor(u*6))];
  haze(g,0,-h*.08,w*.104,h*.35,c);
  g.restore()
 }
 // Long curtains bend in the same breeze, each ridge diffused into its neighbour.
 for(let j=0;j<4;j++){
  for(let i=0;i<=110;i++){
   const u=i/110,x=w*(u*1.5-.3);
   const y=h*(.25+.105*j+.084*Math.sin(u*6.4+t*.39+j*.87)+.076*Math.sin(u*10+t*.18+j*1.5));
   const a=.071*(.48+.48*Math.sin(7*u+t*.42+j));
   g.save();g.translate(x,y);g.rotate(.75-.39*Math.cos(u*8+j+t*.31));
   g.globalAlpha=a;
   haze(g,0,-h*.07,w*.036,h*(.18+.036*Math.cos(52*u)),palette[(i>47?j+2:j)%6]);g.restore()
  }
 }
 for(let j=0;j<7;j++){
  const x=w*(.5+.26*Math.sin(t*.22+j*.72)),y=h*(.49+.023*Math.cos(j*.85));
  g.save();g.translate(x,y);g.scale(1,.38);g.rotate(.45*Math.sin(j*.8));
  g.globalAlpha=.39;haze(g,0,0,w*.29,h*.23,palette[j%6]);g.restore()
 }
 g.globalAlpha=1;g.globalCompositeOperation='source-over'
}
const sailFolds=[
  ['M-49 -17 L-7 -28 L46 -19 L27 0 L-27 0Z','#b55653'],
  ['M-36 -17 L-3 -63 L-1 -14Z','#fff6d8'],
  ['M-3 -63 L26 -20 L-1 -14Z','#ffac77'],
  ['M-49 -17 L27 0 L-27 0Z','#ffe2a8'],
  ['M49 -21 L-27 0 L27 0Z','#ff7850']
 ].map(([d,c])=>[new Path2D(d),c]);
// The folded paper hull touches the same point as its rippled reflection.
function paperSail(g,x,y,size,t){
 g.save();g.translate(x,y);g.scale(size/100,size/100);
 const roll=.042*Math.sin(t*1.5);
 function fold(){
  g.rotate(roll);
  for(const [path,c] of sailFolds){g.fillStyle=c;g.fill(path)}
 }
 for(let i=0;i<14;i++){
  g.save();g.beginPath();g.rect(-60,i*3,120,2.1);g.clip();
  g.translate(Math.sin(i*1.8+t*2)*i*.54,0);g.scale(1,-.69);
  g.globalAlpha*=.52*(1-i/14);fold();g.restore()
 }
 g.shadowColor='#ffb27599';g.shadowBlur=size*.13;fold();g.restore()
}
function makeAurora(){
 const rnd=scatter(372),points=Array.from({length:360},()=>[rnd(),rnd(),rnd(),rnd()]);
 const light=document.createElement('canvas'),lg=light.getContext('2d');
 const type=document.createElement('canvas'),tg=type.getContext('2d');
 const beams=document.createElement('canvas'),bg=beams.getContext('2d');
 let cache=-1,origin,letterSize,shadow,land;
 const echoes=edition.echoes?.length?edition.echoes.map(example):Object.entries(f.phrases)
  .filter(([word,n])=>word!==r.phrase&&n>1).slice(0,4).map(([word,n])=>example(word)+' × '+fmt(n));
 function resize(w,h){
  land=w>h;cache=-1;
  light.width=land?480:260;light.height=land?270:480;
  const density=Math.min(1,930/Math.max(w,h));
  beams.width=Math.round(w*density);beams.height=Math.round(h*.64*density);
  bg.setTransform(beams.width/w,0,0,beams.height/(h*.64),0,0);
  origin=.487*h;
  const face='"Songti SC","STSong","SimSun",Baskerville,RewindHan,serif';
  tg.font='400 100px '+face;
  const len=Math.max(1,tg.measureText(example(r.phrase)||'?').width/100);
  letterSize=Math.min((land?.253:.181)*h,(land?.73:.81)*w/len);
  const d=Math.min(devicePixelRatio||1,2,2200/w);
  type.width=w*d;type.height=Math.ceil(letterSize*1.43*d);
  tg.setTransform(d,0,0,d,0,0);
  tg.font='400 '+letterSize+'px '+face;tg.textAlign='center';
  const text=example(r.phrase)||'?',m=tg.measureText(text);
  tg.fillStyle='#fffdf4';
  tg.shadowBlur=letterSize*.068*d;tg.shadowColor='#fff8d77a';
  tg.fillText(text,w/2,letterSize*1.16-(m.actualBoundingBoxDescent||0),w*.88);
  shadow=type.height/d
 }
 function draw(g,w,h,ms,card=false){
  const answer=card||revealed;
  const time=ms*.001;
  const elapsed=card?ms:!answer?-1:revealStart===null||reduce.matches?5900+ms:Math.max(0,ms-revealStart);
  if(!card&&answer&&elapsed>=4440&&stage.classList.contains('clicked'))finishPress();
  // Cache the diffuse field independently of foreground lines.
  const stamp=Math.floor(ms/66)*2+(stage.hasAttribute('data-dark')?1:0);
  if(cache!==stamp){skyCurtain(lg,light.width,light.height,time,!!(stamp%2));cache=stamp}
  g.drawImage(light,0,0,w,h);
  const horizon=h*.488,y0=h*.594,twilight=answer?smooth((elapsed-1430)/1510):0;
  if(answer){
   const hush=smooth((elapsed-180)/890)*(1-smooth((elapsed-1640)/2100));
   g.fillStyle='rgba(12,13,44,'+(.58*hush)+')';g.fillRect(0,0,w,h)
  }
  g.save();
  g.globalCompositeOperation='screen';
  // Refract a compressed copy of the sky into the water without a hard horizon.
  g.save();
  for(let i=0;i<48;i++){
   const u=i/48;
   g.globalAlpha=.23*(1-u)**2;
   g.drawImage(light,0,light.height*(.49-.48*u),light.width,light.height*.011,0,horizon+u*h*.42,w,h*.0091)
  }
  g.restore();
  for(let i=0;i<44;i++){
   const u=i/44,x=w*(u+.1*Math.cos(7*u+time*.23));
   const alpha=.032+.024*Math.sin(i*37);
   g.fillStyle=gradient(g,x,horizon,x,h*.9,[[0,'#ffdd8900'],[.21,'rgba(255,212,174,'+alpha+')'],[1,'#f68eaa00']]);
   g.beginPath();g.moveTo(x,horizon);g.lineTo(x+w*.061,horizon);
   g.lineTo(x+(x-w*.61)*.58,h*.9);g.fill()
  }
  for(const [u,v,z,q] of points){
   if(v<.49){g.globalAlpha=(.35+.34*Math.sin(time+u*54))*(1-v*1.27);circle(g,u*w,v*h,z*1.3+.2,'#fff9e5');continue}
   g.globalAlpha=.06+.28*z*Math.sin(u*23+time)**2;g.fillStyle='#fff2d7';
   g.fillRect(u*w+Math.sin(v*182+time)*3,v*h,w*.021*q+.5,.6+z)
  }
  g.restore();
  if(answer&&elapsed>460&&elapsed<5520){
   bg.clearRect(0,0,w,h*.64);poolLights(bg,w,h,elapsed,horizon);
   g.save();g.globalCompositeOperation='lighter';g.drawImage(beams,0,0,w,h*.64);g.restore()
  }
  if(twilight>0){
   const y=origin-letterSize*1.16-.008*h;
   g.save();g.globalAlpha=twilight;
   g.save();g.beginPath();g.rect(0,0,w,horizon);g.clip();
   g.drawImage(type,0,y+(1-twilight)*h*.092,w,shadow);g.restore();
   // Scan the actual glyph raster in reverse strips for irregular water reflections.
   const sourceBottom=letterSize*1.16/shadow*type.height;
   for(let i=0;i<74;i++){
    const u=i/74;
    g.globalAlpha=twilight*.4*(1-u)**2*(.75+Math.sin(time*2+i*5)*.23);
    const dx=w*(.002+.011*u)*Math.sin(i*2.85+time*2.13);
    g.drawImage(type,0,sourceBottom*(1-u-.013),type.width,sourceBottom*.015,dx,horizon+letterSize*.87*u,w,letterSize*.013+.55)
   }
   g.restore()
  }
  g.save();g.translate(w/2,y0);
  g.scale(1,land?.18:.36);
  for(let i=0;i<30;i++){
   const q=(i/30+time*.033)%1,R=w*q*.72;
   const fade=Math.min(1,(1-q)*2.3)*(.35+.65*twilight);
   g.beginPath();g.ellipse(0,0,R,R,0,0,TAU);
   g.lineWidth=i%4===0?1.42:.82;g.strokeStyle='rgba(255,236,214,'+fade*(i%4===0?.5:.23)+')';g.stroke();
   const a=4*Math.sin(i*1.3)+time*.14;
   g.beginPath();g.arc(0,0,R+.8,a,a+.3);g.lineWidth=2;g.strokeStyle='rgba(255,251,234,'+fade*.74+')';g.stroke()
  }
  g.restore();
  if(!answer)return;
  if(elapsed>2810)fireworks(g,w,h,elapsed-2810,'phrase');
  const rise=smooth((elapsed-2210)/1390);
  if(rise>0){
   const size=Math.min(h*.134,w*.22);
   const lift=size*.66*(1-rise),cy=y0+lift;
   g.save();g.globalAlpha=rise;
   haze(g,w*.5,y0-h*.048,h*.065,h*.108,'#fff0c390');
   g.beginPath();g.rect(w*.5-size,0,2*size,y0+rise*size*.46);g.clip();
   paperSail(g,w*.5,cy,size,time);
   g.restore()
  }
  if(card||guarded)return;
  const slots=land?[[.245,.575,-.045],[.76,.576,.043],[.195,.715,-.064],[.803,.709,.058]]:
   [[.214,.54,-.089],[.79,.55,.088],[.204,.652,-.11],[.802,.66,.114],[.32,.724,-.06]];
  for(let i=0;i<echoes.length;i++){
   const word=echoes[i],[x,y,angle]=slots[i];
   const size=Math.min(w*(land?.016:.025),h*.029);
   const emerge=smooth((elapsed-2590-i*174)/1110);
   if(!emerge)continue;
   g.save();g.translate(w*x,h*y+Math.sin(time*.71+i)*h*.007+(1-emerge)*h*.046);g.rotate(angle);
   g.textAlign='center';g.font='550 '+size+'px RewindHan,"PingFang SC",sans-serif';
   const text=word,limit=w*(land?.334:.39);
   g.shadowColor='#382c54';g.shadowBlur=5;
   g.globalAlpha=emerge*(.72+.14*Math.sin(i*7+time*.54));g.fillStyle='#fff7e5';
   g.fillText(text,0,0,limit);g.scale(1,-.68);g.globalAlpha*=.2;g.fillText(text,0,-size*.67,limit);g.restore()
  }
 }
 return {resize,draw}
}

function awardPage(model){
 const rows=rankData(model),a=rows[0],n=typeLength(a.name),tie=tied(rows);
 const copy= (tie?L('并列第一 · ','Tied · '):'')+fmt(a.count)+L(' 条输入　',' prompts · ')+a.days+L(' 天　',' days · ')+(model?(a.total?scaled(a.total)+' Tokens':L('用量未记录','No usage data')):fmt(a.rooms)+L(' 段对话',' chats'));
 const note=model?L('占已识别模型输入的 ','Share of known prompts: ')+pct(a.count,identified)+L('　·　已识别 ',' · Identified ')+fmt(identified)+' / '+fmt(f.count)+L(' 条',' prompts'):L('你把全年 ','You sent ')+pct(a.count,f.count)+L(' 的输入交给了它。',' of prompts to this agent.');
 return scenery+'<section class="prize-title">'+L('你的年度','Your top')+(model?L('模型',' model'):L(' Agent',' agent'))+'</section>'+
  (model?'':'<div class="medallion">'+awardOrbit()+'<div class="coin"><div class="coin-core">'+badgeMark(a)+'</div></div></div>'+
    '<div class="runners">'+rows.slice(1,10).map((v,i)=>'<i style="--order:'+i+';--theta:'+(i*360/Math.min(9,rows.length-1))+'deg">'+badgeMark(v)+'</i>').join('')+'</div>')+
  '<div class="prize-name"><h1 style="--length:'+Math.max(n,5)+'">'+esc(a.name)+'</h1></div>'+
  '<section class="prize-caption"><p>'+copy+'</p><small>'+note+'</small>'+btn('prize',L('查看排名 ↗','Rankings ↗'),'link')+'</section>'
}
function makeAward(model){
 if(model)return ballRoom();
 const random=scatter(937),velvet=document.createElement('canvas');
 const dots=Array.from({length:410},()=>[random(),random(),random(),random()]);
 return {resize(){},draw(g,w,h,ms){
  theatre(g,w,h,reduce.matches?7:ms*.001,dots,stage.hasAttribute('data-dark'),velvet)
 }}
}
// The folds are fixed in curtain coordinates. Draw them once at full extension
// and move the two sides with the same scale and timing as the opening.
function prepareVelvet(texture,g,w,h,dark){
 const d=g.getTransform().a,width=w*.5;
 const px=Math.ceil(width*1.24*d),py=Math.ceil(h*d);
 if(texture.width===px&&texture.height===py&&texture.dark===dark)return;
 texture.width=px;texture.height=py;texture.dark=dark;
 const c=texture.getContext('2d');
 c.setTransform(px/(width*1.24),0,0,py/h,0,0);
 for(let j=0;j<=16;j++){
  const x=(j-1)*width*.09;
  const stripe=gradient(c,x,0,x+width*.091,0,[[0,'#340e1e'],[.52,dark?'#584e98':'#b53e3d'],[.72,'#651127'],[1,'#340e1e']]);
  c.save();c.transform(1,0,-.12*x/h,1,0,0);c.fillStyle=stripe;c.fillRect(x,0,width*.095,h);c.restore()
 }
 c.globalCompositeOperation='destination-in';
 c.beginPath();c.moveTo(0,0);c.lineTo(width*1.24,0);c.bezierCurveTo(width*1.05,h*.36,width*.36,h*.60,width*.24,h*.72);
 c.quadraticCurveTo(width*.58,h*.88,width*.74,h);c.lineTo(0,h);c.closePath();c.fillStyle='#fff';c.fill()
}
function theatre(g,w,h,t,dots,dark,velvet){
 const y=h*.367,R=w<=h?Math.min(w*.29,h*.163):Math.min(w*.137,h*.191),cx=w*.5;
 g.fillStyle=gradient(g,0,0,0,h,[[0,dark?'#160f1c':'#45181f'],[.51,'#3b2852'],[.75,'#201936'],[1,'#160f1c']]);g.fillRect(0,0,w,h);
 const open=smooth((t-.1)/1.86);
 prepareVelvet(velvet,g,w,h,dark);
 for(const side of [-1,1]){
  g.save();g.translate(side<0?0:w,0);g.scale(-side,1);
  const width=w*(.5-open*.31);
  g.drawImage(velvet,0,0,width*1.24,h);
  if(w>h)proscenium(g,width,h,t);
  g.restore();
  g.save();g.translate(cx+side*w*.34,0);g.rotate(side*Math.atan2(w*.34,h*.55)+Math.sin(t*.67)*.041);
  const beam=gradient(g,0,0,0,h,[[0,'#ffe39e42'],[.6,'#ffc86b17'],[1,'#ffc69300']]);
  g.fillStyle=beam;g.beginPath();g.moveTo(-w*.018,0);g.lineTo(w*.018,0);g.lineTo(w*.19,h);g.lineTo(-w*.19,h);g.fill();g.restore()
 }
 haze(g,cx,y,R*2.6,R*2.6,'#ffad53ab');
 for(let i=0;i<100;i++){
  const b=i/100*TAU+t*.026;
  const radius=R*(1.1+.28*Math.sin(57*i)+.72*(i%3?0:1));
  g.strokeStyle=i%5?'#ffe39b3b':'#ffe9a778';g.lineWidth=i%3?.71:1.6;
  g.beginPath();g.moveTo(cx+R*.5*Math.cos(b),y+R*.5*Math.sin(b));g.lineTo(cx+radius*Math.cos(b),y+radius*Math.sin(b));g.stroke()
 }
 const floor=y+R*1.043;
 for(let i=4;i>=0;i--){
  g.beginPath();g.ellipse(cx,floor+i*h*.007,R*(1.69+i*.32),R*(.11+i*.03),0,0,TAU);
  g.fillStyle=gradient(g,cx-R*1.85,0,cx+R*1.85,0,[[0,'#260f1e'],[.46,'#9b4d39'],[1,'#260f1e']]);g.fill();g.strokeStyle='#f7bd766e';g.lineWidth=1.24;g.stroke()
 }
 haze(g,cx,floor,R*1.4,R*.14,'#ffeeb7b8');
 for(const [u,v,z,q] of dots){
  const x=(u+.034*Math.sin(q*44+t*.59))*w,dy=((v+t*(.019+.026*z))%1)*h;
  if(dy>h*.54&&Math.abs(cx-x)<w*.3)continue;
  g.save();g.translate(x,dy);g.rotate(t*z+73*q);g.globalAlpha=(.45+.37*Math.sin(q*22+t))*open;
  g.fillStyle=z<.4?'#f97b4a':'#ffe59a';g.fillRect(0,0,z*6+.8,1+2.5*q);g.restore()
 }
}
