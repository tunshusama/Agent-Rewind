// Small reusable light textures. Geometry stays in CSS pixels and follows the show clock.
const beamCache=new Map();
function coneTexture(color){
 if(beamCache.has(color))return beamCache.get(color);
 const plate=document.createElement('canvas');
 plate.width=144;plate.height=336;
 const c=plate.getContext('2d');
 // Density is higher inside the narrow part of the fan. Soft edges, no animated blur.
 const ramp=gradient(c,0,0,0,336,[[0,color+'00'],[.075,color+'dd'],[.35,color+'a0'],[.76,color+'68'],[1,color+'00']]);
 c.translate(72,0);c.fillStyle=ramp;
 for(let j=0;j<20;j++){
  const k=j/19,foot=8+k*63,neck=.75+k*4.6;
  c.globalAlpha=.055+.068*(1-k);
  c.beginPath();c.moveTo(-neck,0);c.lineTo(neck,0);
  c.lineTo(foot,336);c.lineTo(-foot,336);c.closePath();c.fill();
 }
 beamCache.set(color,plate);
 return plate
}
function lightCone(g,x,y,u,v,radius,color,alpha){
 if(alpha<.002)return;
 const d=Math.hypot(u-x,v-y);
 g.save();g.globalAlpha*=clamp01(alpha);
 g.translate(x,y);g.rotate(Math.atan2(v-y,u-x)-Math.PI/2);
 g.drawImage(coneTexture(color),-radius,0,2*radius,d);
 g.restore()
}
// Four lights find the point at which the word will break the surface.
function poolLights(g,w,h,elapsed,yd){
 if(elapsed<460||elapsed>5520)return;
 const t=elapsed*.001,cx=w*.5,unit=Math.min(w*.79,h);
 const pulse=smooth((t-.52)/1.1)*(1-smooth((t-2.6)/2.7));
 g.save();
 g.globalCompositeOperation='lighter';
 const beams=[[.017,.1,-1,.49,'#65e7ff'],[.992,.125,1,.69,'#ffb56d'],
  [.26,-.12,-1,.86,'#ab9bff'],[.754,-.145,1,1.04,'#ffabc9']];
 for(const [u,v,side,at,c] of beams){
  const progress=smooth((t-at)/1.37),q=smooth((t-at)/.54)*(1-smooth((t-2.55)/2.34));
  const focus=cx+side*w*(.044+.31*(1-progress)+.014*Math.cos(t*2+u));
  const tx=focus+(focus-u*w)*.18,ty=yd+h*.03;
  lightCone(g,u*w,v*h,tx,ty,unit*(.163+progress*.082),c,q*.64);
  lightCone(g,u*w,v*h,tx,ty,unit*.076,c,q*.18);
  g.globalAlpha=q*.55;haze(g,focus,yd-h*.012,unit*.22,unit*.038,c);
  g.globalAlpha=1
 }
 g.globalAlpha=pulse*.72;
 haze(g,cx,yd,unit*.41,unit*.031,'#ffdb98');
 haze(g,cx,yd,unit*.29,unit*.13,'#ffe8c570');
 for(let i=0;i<56;i++){
  const tx=cx+Math.cos(i*31.12)*unit*.4,ty=yd-(unit*(i%13)/13)*.38*smooth((t-.91-i%4*.07)/2);
  const a=pulse*(.35+.32*Math.sin(i*17+t*2.7));
  g.globalAlpha=a;glimmer(g,tx,ty,unit*(.0012+.0038*a))
 }
 g.restore()
}
