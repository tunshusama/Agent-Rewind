"""回车之后 / Return Light. Original 64-bar score for Agent Rewind.
Build tool only, not imported by the viewer. See README for piano attribution.
"""
from pathlib import Path
from functools import lru_cache
from fractions import Fraction
import argparse, subprocess, json, math, hashlib
import numpy as np
from scipy import signal,ndimage
ap=argparse.ArgumentParser()
ap.add_argument('--samples',type=Path,default=Path('output/audio/piano'))
ap.add_argument('--out',type=Path,default=Path('output/audio/return-light.wav'))
ap.add_argument('--bars',type=int,default=64)
ap.add_argument('--start',type=int,default=0)
opt=ap.parse_args()
if opt.start < 0 or opt.bars < 1 or opt.start+opt.bars > 64:
 ap.error('选择的范围必须在 64 小节内')
sources=json.loads(Path(__file__).with_name('sources.json').read_text(encoding='utf-8'))
piano_samples=[]
for name,digest in sorted(sources.items()):
 p=opt.samples/name
 if not p.is_file() or hashlib.sha256(p.read_bytes()).hexdigest()!=digest:
  ap.error('请核对钢琴采样 '+name+'，详见 README.md')
 piano_samples.append(p)
sr=44100;beat=60/88
offset=opt.start*4;length=opt.bars*4;tail=3
N=round(sr*(length*beat+tail))
rng=np.random.default_rng(261215)
sin=np.sin
pi=np.pi
def wave(t):return np.sin(t*(2*pi))
def hz(m):return 440*2**((m-69)/12)
def secs(d):return np.arange(round(sr*d),dtype=np.float32)/sr
def buf():return np.zeros((N,2),dtype=np.float32)
keys,pads,lead,bottom,drums,air=[buf() for i in range(6)]
def filt(x,f,kind='lowpass',n=2):
 sos=signal.butter(n,f,btype=kind,fs=sr,output='sos')
 return signal.sosfilt(sos,x,axis=0).astype(np.float32)
def normal(x,target=.2,duration=.38):
 m=x[:int(sr*duration)]
 return x*(target/max(.00001,float(np.sqrt(np.mean(m*m)))))
def fade(t,attack,d,r):
 return np.minimum(t/attack,1)**1.35*np.exp(-np.maximum(0,t-d)*r)
def play(bus,b,x,v=1,pan=0,human=0):
 i=round(((b-offset)*beat+human)*sr)
 a=max(0,-i);z=min(len(x),N-i)
 if a>=z:return
 amp=v*np.sqrt(np.array([1-pan,1+pan],dtype=np.float32))
 y=x[a:z]
 bus[i+a:i+z]+=(y if y.ndim==2 else y[:,None])*amp

@lru_cache(None)
def get_key(m,layer):
 k=3*round(m/3)
 base={0:'C',3:'D#',6:'F#',9:'A'}[k%12]+str(k//12-1)
 options=sorted((p for p in piano_samples if p.stem.startswith(base+'v')),key=lambda p:abs(int(p.stem.split('v')[-1])-layer))
 assert options,base
 raw=subprocess.check_output(['ffmpeg','-v','error','-t','6','-i',str(options[0]),'-ar',str(sr),'-ac','2','-f','f32le','-'])
 x=np.frombuffer(raw,dtype='<f4').reshape(-1,2)
 # Bring the first front of the two spaced microphones closer together
 # before narrowing the stereo image on low notes. Avoid thin mono playback.
 window=x[:int(sr*.38)]
 mid=window.mean(axis=0)
 r=signal.correlate(window[:,0]-mid[0],window[:,1]-mid[1],mode='full',method='fft')
 lim=80;center=len(window)-1
 part=r[center-lim:center+lim+1]
 lag=np.argmax(part-abs(part).max()*.13*np.abs(np.arange(-lim,lim+1)/lim))-lim
 if lag>0:x=np.column_stack([x[lag:,0],x[:-lag,1]])
 if lag<0:x=np.column_stack([x[:lag,0],x[-lag:,1]])
 x=filt(x,34,'highpass')
 if k!=m:
  ratio=Fraction(2**((k-m)/12)).limit_denominator(1400)
  x=signal.resample_poly(x,ratio.numerator,ratio.denominator,axis=0).astype('f')
 x=x[int(.007*sr):]
 mid=x.mean(axis=1,keepdims=True)
 x=mid+(x-mid)*(.4 if m<53 else .72)
 if layer==3:x=filt(x,6100)
 return normal(x,.164,.29)

def piano(b,m,d=1,v=.45,hand=0,soft=False):
 if not offset-8<=b<=offset+length:return
 layer=3 if soft or v<.23 else 6 if v<.56 else 10
 x=get_key(m,layer)[:round(sr*(d*beat+.68))]
 t=secs(len(x)/sr)
 env=fade(t,.002,d*beat,8.8)
 env*=np.minimum((t[-1]-t)*30,1)
 pan=np.clip((m-60)*.022,-.33,.36)+hand
 play(keys,b,x*env[:,None],v,float(pan),rng.normal(0,.005))

# Rounded electric keys, a soft bell octave and a quiet stereo tape echo.
def glass(b,m,d,v,pan=0):
 if not offset-8<=b<=offset+length:return
 t=secs(d*beat+1.45);p=t*hz(m)
 attack=1-np.exp(-t*190)
 mod=(1.36*np.exp(-t*6.5)+.06)*wave(p*2.001)
 x=wave(p+.057*mod+.003*wave(t*4.21))+.39*wave(2.003*p)*np.exp(-2.8*t)
 x+=.17*wave(3.991*p)*np.exp(-7*t)+.28*wave(.9991*p)
 x=x*attack*np.exp(-1.7*t)*fade(t,.009,d*beat,5.3)*v
 play(lead,b,x,1,pan)
 play(lead,b+.75,x,.23,-.52)
 play(lead,b+1.5,x,.105,.58)
 play(lead,b+2.25,x,.047,-.48)

def cloud(b,notes,d,amp,voice=0):
 if not offset-13<=b<=offset+length:return
 t=secs(d*beat+2.3)
 env=(1-np.exp(-t*2.2))**1.7*np.exp(-np.maximum(0,t-d*beat)*2.4)
 for i,m in enumerate(notes):
  phase=rng.random(3)
  p=t*hz(m)
  pair=[]
  for side in (-1,1):
   pitch=p*(1+side*.00184)+.027*wave(t*.31+phase[1])+.024*wave(t*(.16+side*.015)+phase[2])
   x=.79*wave(pitch+phase[0])+.43*wave(2*pitch+.2)+.18*wave(3*pitch+.4)
   if voice:x+=.13*wave(4.0004*pitch)+.069*wave(5.002*pitch+.41)+.047*wave(7.003*pitch)
   pair.append(x)
  pad=np.column_stack(pair)*env[:,None]
  play(pads,b,pad,amp/(1+.1*i),(-1)**i*.16)
def low(b,m,d,v):
 if not offset-8<=b<=offset+length:return
 t=secs(d*beat+.34);p=hz(m)*(t+.003*(1-np.exp(-t*42)))
 x=wave(p)+.32*wave(p*2+.04)+.16*wave(p*3+.08)*np.exp(-3*t)+.08*wave(p*4)*np.exp(-10*t)
 x=np.tanh(.94*x)*fade(t,.018,d*beat,19)*(.64+.36*np.exp(-4*t))
 play(bottom,b,x,v)
def noise(t,lo,hi):
 x=rng.standard_normal(len(t),dtype=np.float32)
 return normal(filt(x,[lo,hi],'bandpass'),1)
@lru_cache(None)
def hit(k,alt):
 if k=='bd':
  t=secs(.52);p=52*t+2.82*(1-np.exp(-37*t))+.28*(1-np.exp(-178*t))
  x=(wave(p)+.105*wave(2*p)*np.exp(-t*14))*np.exp(-t*10.7)
  x+=.038*noise(t,2000,7000)*np.exp(-127*t)
  x=np.tanh(1.64*x)*np.exp(-t*1.48)
 elif k=='rim':
  t=secs(.36)
  x=wave(514*t+.21*(1-np.exp(-33*t)))*np.exp(-t*59)
  x+=.64*wave(881*t)*np.exp(-t*82)+.5*wave(1388*t)*np.exp(-t*101)
  x+=.41*noise(t,1500,7400)*np.exp(-t*57)
 elif k=='sd':
  t=secs(.48)
  x=noise(t,995,7200)*(.52*np.exp(-19*t)+.22*np.exp(-9*t))
  x+=.61*wave(179*t+.92*(1-np.exp(-t*33)))*np.exp(-28*t)
  x+=noise(t,660,3700)*(.42*np.exp(-100*t)+.33*np.exp(-73*abs(t-.019)))
 elif k=='clap':
  t=secs(.55)
  x=noise(t,990,6200)*(.19*np.exp(-t*8)+sum(.62*np.exp(-240*abs(t-p)) for p in [.003,.009,.018,.026]))
 elif k=='hat' or k=='air':
  t=secs(.42 if k=='hat' else .86)
  x=(noise(t,6650,15700)+.13*noise(t,3310,7800))*(1-np.exp(-2200*t))*np.exp(t*(-58 if k=='hat' else -10))
  x+=.25*sum(wave(t*i)*np.exp(-t*95) for i in [5244,8364,11061])
 elif k=='shake':
  t=secs(.13);x=noise(t,4900,14300)*np.exp(-((t-.025)/.015)**2)
 else:raise ValueError(k)
 return (x*np.minimum(1,t*780)*np.minimum(1,(t[-1]-t)*160)).astype('f')
kickpos=[]
def drum(b,k,vol,pan=0):
 if not offset-1<=b<=offset+length:return
 x=hit(k,int(rng.integers(3)))
 if k=='bd':kickpos.append((b,vol))
 drift=0 if k=='bd' else rng.normal(.007,.0034)
 play(drums,b,x,vol,pan,drift)
def lift(b,d,amp):
 if not offset-2<=b<=offset+length:return
 t=secs(d*beat+1.85);pos=t-d*beat
 env=np.where(pos<0,np.exp(pos*2.12),np.exp(-pos*3.7))
 for side in [-1,1]:
  x=noise(t,1020,12700)*env*fade(t,.23,d*beat+1.1,9)
  play(air,b-d,x,amp,side*.8)

# D major, with a recurring F#–A–B–E figure. Each voicing leaves room for
# the melodic pickup. The final eight measures are written through.
chords={
 'D': (38,[54,57,61,64]), 'DF':(30,[50,57,62,64]), 'Db':(37,[52,57,61,64]),
 'G':(31,[54,57,59,62]),'Ge':(31,[52,57,59,62]),'A':(33,[52,57,59,61]),
 'As':(33,[52,55,59,62]), 'F':(30,[52,57,61,66]),
 'B':(35,[54,57,61,62]),'Bm':(35,[50,54,57,62]),
 'E':(28,[50,55,59,66]), 'Es':(28,[50,54,55,59]),
 'Dm':(38,[54,57,62,66]), 'Gm':(31,[53,58,62,64]),
 'BC':(35,[51,57,59,66]),'D7':(38,[54,57,60,64])}
seq=[
 'D Db B G Ge F E As',              # screen and fingertips
 'G A F B E A D D7',                # calendar, floppy and summits
 'G A B DF G A B Bm',               # collaboration, archive and notebook
 'Ge A F B E As D D',               # paper, receipt and tide
 'G A F B Ge A D D7',               # current and questions
 'E F B Db G DF E As',              # night lighting up
 'G A F B E F Ge As',               # emotional beats
 'G A B DF E As D Dm'               # two awards and the return
]
progression=' '.join(seq).split()
# Motifs are played with space for the reading, rather than a continuous solo.
A=[
 [(0,66,1.3),(1.48,69,.56),(2,71,1.7),(3.75,69,.24)],
 [(0,76,1.3),(1.5,73,.6),(2.25,69,1.27)],
 [(0,66,1.5),(1.5,64,.62),(2,62,1.44)],
 [(.5,59,.5),(1,62,.7),(2.5,69,1.34)],
 [(0,71,1.5),(1.5,69,.62),(2,66,1.5)],
 [(0,64,1.2),(1.25,66,.67),(2,69,1.38)],
 [(0,66,1.6),(1.5,64,.67),(2.5,62,.85)],
 [(0,64,2.7),(3.48,69,.51)]]
B=[
 [(0,71,.89),(1,74,1.58),(2.74,71,.65),(3.5,69,.54)],
 [(0,69,1.36),(1.5,64,.44),(2,66,1.03),(3.25,64,.5)],
 [(0,61,.82),(1,64,.74),(1.77,66,1.6)],
 [(.5,69,.51),(1,71,1.45),(3,66,.84)],
 [(0,64,.88),(1,66,.95),(2,67,1.52)],
 [(0,69,1.63),(1.75,71,.64),(2.5,73,1.08)],
 [(0,74,2.55),(3,69,.67)],[(0,66,.94),(1.52,64,.6),(2,62,1.42)]]
C=[
 [(0,74,1),(1.5,71,.48),(2,69,1.67)],[(.5,64,.86),(1.5,69,1.75)],
 [(0,66,1.5),(1.5,64,.47),(2,61,1.44)],[(0,62,2.65),(3.52,66,.48)],
 [(0,67,.89),(1,69,.85),(2.5,71,1.18)],[(0,73,.62),(.75,69,1.04),(2,64,1.5)],
 [(0,62,2.68)],[]]
for bar,label in enumerate(progression):
 b=bar*4;section=bar//8;index=bar%8
 root,ch=chords[label];nextRoot=chords[progression[(bar+1)%64]][0]
 if b<offset-12 or b>offset+length:continue
 groove=1 if 8<=bar<=20 or 28<=bar<=39 or 56<=bar<=61 else .6 if 48<=bar<54 else 0
 # A real hand spreads the chord over a few milliseconds; lower register
 # gets a slightly earlier attack. Some phrases reach the bar on an upbeat.
 anticip=-.23 if bar in (11,15,19,25,35,39,49,53,59) else 0
 last=bar==63
 if not last:
  piano(b+anticip,root+12,2.72,.29 if groove else .42,soft=not groove)
  piano(b+.47,root+19,1.74,.19 if groove else .224,soft=True)
  for j,note in enumerate(ch):
   piano(b+anticip+.016*j,note,1.35 if groove else 2.18,(.155 if groove else .196)*[1,.81,.95,.76][j],soft=not groove)
  if groove:
   for when,gain,order in [(1.55,.143,[1,2,3]),(2.78,.158,[0,1,3])]:
    for j,k in enumerate(order):piano(b+when+j*.007,ch[k],.43,gain)
  elif bar not in [1,2,3,4,5,42,43,54]:
   for when,pos in [(1.5,1),(2.0,3),(2.76,2),(3.51,1)]:
    piano(b+when,ch[pos],.96,.202 if pos==3 else .153,soft=True)
 # Wide, very slow chords around the piano.
 if bar not in (0,1,42,54,63):
  cloud(b-.21,ch[1:]+[ch[0]+12],3.9,.020 if groove else .018,1 if bar in range(44,54) or 56<=bar<=62 else 0)
 if bar==0:cloud(.05,[57,61,64,69],3.75,.026)
 if bar in [4,7,10,12,15,19,20,23,27,31,37,39,45,47,51,53,55,59,61]:
  lift(b+4,2.15,.0082 if bar in [7,15,27,39,55,61] else .0036)
 if groove:
  # Warm, short bass plays against the off-beat chords.
  for delta,note,dur,vol in [(0,root,1.34,.18),(1.55,root+12,.29,.112),(2,root,.62,.161),(2.8,root+7,.42,.119),(3.54,nextRoot,.30,.104)]:
   if delta and ((bar%2 and delta==2.8) or (bar in [15,20,27,39,53,61] and delta>2.3)):continue
   low(b+delta,note,dur,vol*(.64+.25*groove))
  for pos in [0,2]+([1.52] if bar%4 in (1,3) else [])+([2.79] if bar%4==2 else []):
   drum(b+pos,'bd',(.396 if pos==0 else .3 if pos==2 else .214)*groove)
  for pos in (1,3):
   drum(b+pos,'rim',(.065 if pos==1 else .076)*groove,-.06)
   drum(b+pos+.012,'sd',(.071 if pos==1 else .083)*groove,.08)
   if bar>=12:drum(b+pos+.016,'clap',.049*groove,-.23)
  for j in range(8):
   vol=(.035 if j%2 else .016)*groove
   if j==7 and not bar%2:drum(b+3.52,'air',.023*groove,.22)
   else:drum(b+j*.5+.027*(j%2),'hat',vol*(.95+.12*rng.random()),.23)
  if section in [2,4,7]:
   for j in range(16):
    if j%4==0:continue
    drum(b+.25*j+.018*(j%2)-.03,'shake',(.015 if j%2 else .020)*groove,-.44)
  if bar in [11,19,31,39,51,59]:
   drum(b+3.55,'sd',.055);drum(b+3.78,'rim',.075)
 elif bar in range(4,8) or bar in range(23,28) or bar in range(44,48) or bar==55:
  low(b,root,2.21,.117)
  drum(b,'bd',.153)
  if bar not in (4,27,44,55):
   drum(b+2,'rim',.057,-.22)
   for j in range(4):drum(b+.5+j,'shake',.023,.33)
 # Primary motifs. The opening conversation has a long pause before the hands meet.
 motif=(A,B,C,C,B,A,B,C)[section][index]
 if bar in [1,2,3,4,5,17,18,20,26,33,40,41,42,43,52,53,54,55,61,62,63]:motif=[]
 for j,(at,note,dur) in enumerate(motif):
  volume=(.53 if groove else .475)*(1 if j==0 else .85 if dur>.8 else .73)
  if section in (1,4,6) and index<4:
   glass(b+at,note,dur,.066 if j==0 else .05,.025)
   piano(b+at,note,dur,volume*.64)
  else:
   piano(b+at,note,dur,volume)
  if bar in [8,15,28,36,48,56,57,60] and j==0:
   glass(b+at+.01,note+12,dur*.7,.021,-.25)
 if bar in [12,13,16,17,18,19,29,30,31,32,33,36,37,38,45,46,52,53,56,57,58,59,60]:
  motif2=[0,2,1,2,3,1,2,0]
  for j,k in enumerate(motif2):
   if bar%2 and j in (0,4,6):continue
   glass(b+j*.5+.022*(j%2),ch[k]+12,.23,.014 if j%2==0 else .022,(-1)**j*.36)
# Long, high countermelodies at the summits and awards. Leave the
# notebook and night desk free of the extra voice.
for start,notes in [(48,[71,73,69,66]),(64,[74,73,71,69]),(112,[71,73,74,76]),(128,[74,73,69,66]),(224,[74,76,78,76]),(240,[71,73,74])]:
 for i,m in enumerate(notes):
  cloud(start+4*i-.35,[m,m+12],3.6,.009,1)
# First keystrokes, arcing into a piano response.
for i,n in enumerate([64,66,69,73,71,69,66,64,62,61,62]):
 glass(6.25+.575*i,n,.44,.036 if i in (0,4,7) else .024,(-1)**i*.29)
for t,m,d,v in [(13,71,1.2,.43),(14.5,69,1,.39),(16,67,2.72,.46),(18.5,69,1.3,.32),(20,76,.82,.52),(21,73,.8,.47),(22,69,1,.44),(23,66,.9,.36)]:
 piano(t,m,d,v)
for center in [20,32,84,112,174,219,228,248]:
 for j,n in enumerate([74,78,81,86,81,78]):
  glass(center+j*.142,n,.48,(.031 if center in (20,219) else .015)*(.93**j),(-1)**j*.46)
# Ebb into a sparse nocturne, a held breath, then a cadence.
for t,n,d,v in [(160,67,2,.40),(162,66,1.3,.32),(164,64,2.3,.4),(166.5,61,1,.34),(168,62,3.1,.38),
 (171,66,1,.37),(172,69,1.5,.38),(174,73,1,.33),(175,76,.62,.45),(176,74,2.6,.51),(178.5,71,1,.36),(180,69,1.72,.44),
 (208,64,1.2,.45),(209.5,66,1.2,.39),(211,67,.75,.43),(212,69,1.5,.48),(214,64,1.6,.35),
 (216,62,2.5,.32),(219,74,1.35,.49),(220.5,71,1.15,.4),(222,69,1.54,.43),(224,66,2.5,.5),
 (226,69,.5,.38),(227,71,1.5,.52),(229,74,1.15,.51),(231,76,1.05,.43),(245,64,1.7,.46),
 (247,69,1,.58),(248,66,1.42,.55),(249.5,64,1.4,.39),(251,62,2.85,.40)]:
 piano(t,n,d,v,soft=v<.39)
for j,n in enumerate([38,45,50,57,62,66,69,74]):
 piano(251.98+j*.035,n,3.13,[.44,.21,.16,.23,.26,.28,.23,.37][j],soft=True)
glass(252.5,81,1.3,.019,.21)

# Shared space: short early reflections followed by a tapered, high-passed
# stereo field. No third-party impulse responses or drum recordings.
def room(x,decay,rnd):
 t=secs(decay*1.18)
 def ir(channel):
  reverb=filt(rnd.standard_normal(len(t),dtype='f'),[230,7800],'bandpass')
  reverb*=np.exp(-t*6.9/decay)*(1-np.exp(-np.maximum(0,t-.023)*47))
  reverb/=(np.sqrt(np.sum(reverb**2))+.00001)
  for j,p in enumerate([.014,.024,.032,.043,.055,.081,.104]):
   i=int((p+rnd.uniform(-.002,.002))*sr)
   reverb[i]+=(-1)**(j+channel)*.32*.81**j
  return reverb
 y=np.empty_like(x)
 for c in range(2):y[:,c]=signal.oaconvolve(x[:,c]*.72+x[:,1-c]*.28,ir(c),mode='full')[:N]
 return y
def rms(x):return float(10*np.log10(np.mean(x**2)+1e-10))
# Modest ducking only in the lower register so the piano retains its attack.
envelope=np.ones(N,dtype='f')
for b,v in kickpos:
 idx=round((b-offset)*sr*beat)
 t=secs(.45)
 if idx>=0 and idx+len(t)<N:
  envelope[idx:idx+len(t)]*=1-.93*v*np.exp(-12.7*t)
pads*=envelope[:,None]
bottom*=envelope[:,None]
keys=filt(keys,52,'highpass')
lead=filt(lead,136,'highpass')
pads=filt(pads,115,'highpass')
for k in ['keys','pads','lead','bottom','drums','air']:
 print(k,'rms',round(rms(globals()[k]),2),flush=True)
space=room(keys+.82*lead+.48*pads,2.44,np.random.default_rng(762))
small=room(drums,.74,np.random.default_rng(34))
mix=keys+lead+pads+bottom+drums+air+.19*space+.075*small
mix=filt(mix,30,'highpass')
# Preserve presence on laptop speakers without sharpening the hats.
mix+=.215*filt(keys+lead,[1150,4600],'bandpass')
mix-=.12*filt(mix,[230,520],'bandpass')
del space,small
mix=mix[:round(sr*beat*length)].copy()
mix[:int(.023*sr)]*=np.linspace(0,1,int(.023*sr))[:,None]
mix[-int(1.63*sr):]*=(.5+.5*np.cos(np.linspace(0,pi,int(1.63*sr))))[:,None]
# Linked, low-ratio bus compression; slow release keeps the rhythm intact.
power=ndimage.uniform_filter1d(np.mean(mix**2,axis=1),int(sr*.42))
db=10*np.log10(np.maximum(1e-10,power))
gain=np.power(10.,-.32*np.maximum(0,db+18)/20)
mix*=gain[:,None]
mix*=10**((-17.7-rms(mix))/20)
peak=np.max(np.abs(mix),axis=1)
target=np.minimum(1,.74/np.maximum(.0001,ndimage.maximum_filter1d(peak,int(sr*.068))))
limit=ndimage.uniform_filter1d(target,int(sr*.026))
mix*=limit[:,None]
assert not np.isnan(mix).any()
print('length',len(mix)/sr,'rms',rms(mix),'peak',20*np.log10(np.max(abs(mix))),'max limiting',20*np.log10(np.min(limit)),flush=True)
print('block rms',[round(rms(a),1) for a in np.array_split(mix,max(1,opt.bars//2))],flush=True)
opt.out.parent.mkdir(parents=True,exist_ok=True)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-c:a','pcm_s24le',str(opt.out)],
 input=mix.astype('<f4').tobytes(),check=True)
