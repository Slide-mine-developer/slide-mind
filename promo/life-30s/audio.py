# Музыка и звуки: всё синтезировано здесь, чужих сэмплов нет
import numpy as np, subprocess
SR=48000; D=41.4; N=int(D*SR); rng=np.random.default_rng(7)
mus=np.zeros(N+SR*3); wet=np.zeros(N+SR*3); fx=np.zeros(N+SR*3); fxw=np.zeros(N+SR*3)
def tt(d): return np.arange(int(d*SR))/SR
def put(bus,x,t,g=1.0):
    i=int(t*SR)
    if i<0: x=x[-i:]; i=0
    n=min(len(x),len(bus)-i); bus[i:i+n]+=x[:n]*g
def M(x,t,g,rv=.35): put(mus,x,t,g); put(wet,x,t,g*rv)
def F(x,t,g,rv=.2): put(fx,x,t,g); put(fxw,x,t,g*rv)
def fade(x,a=.003,b=.02):
    n=max(1,int(a*SR)); m=max(1,int(b*SR)); x=x.copy(); x[:n]*=np.linspace(0,1,n); x[-m:]*=np.linspace(1,0,m); return x
def filt(x,lo=None,hi=None):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); g=np.ones_like(f)
    if lo: g*=1/np.sqrt(1+(lo/np.maximum(f,1e-3))**6)
    if hi: g*=1/np.sqrt(1+(f/hi)**6)
    return np.fft.irfft(X*g,len(x))
NOTE={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def hz(n):
    if isinstance(n,(int,float)): return 440*2**((n-69)/12)
    a=1 if '#' in n else -1 if 'b' in n else 0; return 440*2**((NOTE[n[0]]+a+12*(int(n[-1])+1)-69)/12)
def box(n,d=1.6):   # музыкальная шкатулка
    f=hz(n); t=tt(d); return fade(np.sin(2*np.pi*f*t)*np.exp(-t*3.2)+.38*np.sin(2*np.pi*f*3.01*t)*np.exp(-t*7)+.2*np.sin(2*np.pi*f*6.2*t)*np.exp(-t*16),.001,.05)
def piano(n,d=2.6,v=1): # фетровое пианино
    f=hz(n); t=tt(d); x=sum((1/k**1.7)*np.sin(2*np.pi*f*k*np.sqrt(1+.0004*k*k)*t+k)*np.exp(-t*(1.1+.55*k)) for k in range(1,9))
    h=filt(rng.normal(size=len(t))*np.exp(-t*70),150,1400)*.35; return fade(filt(x+h,None,2600),.004,.2)*v
def pluck(n,d=.7,br=.5): # струна Карплуса — Стронга
    f=hz(n); p=int(SR/f); b=filt(rng.uniform(-1,1,p*4),None,1200+br*5000)[:p]; L=int(d*SR); y=np.empty(L); buf=b.copy(); k=0
    out=[]; 
    while k<L: out.append(buf); buf=.5*(buf+np.roll(buf,1))*.996; k+=p
    y=np.concatenate(out)[:L]; return fade(y/np.max(np.abs(y)+1e-9)*np.exp(-tt(d)[:L]*4.5),.001,.05)
def bass(n,d=.42): f=hz(n); t=tt(d); return fade(np.tanh(1.6*(np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)))*np.exp(-t*4),.004,.05)
def pad(ns,d,a=.4):
    t=tt(d); x=np.zeros(len(t))
    for n in ns:
        for det in (-.12,0,.12): f=hz(n)*2**(det/12); x+=sum(np.sin(2*np.pi*f*k*t+rng.uniform(0,6))/k**1.6 for k in range(1,6))
    return fade(filt(x,120,1800)/len(ns)/3,a,min(.9,d*.4))
def noise(d,lo,hi,dec): t=tt(d); return fade(filt(rng.normal(size=len(t)),lo,hi)*np.exp(-t*dec),.001,.01)
def kick(d=.3): t=tt(d); return fade(np.sin(2*np.pi*(48*t+ (150-48)/28*(1-np.exp(-28*t))))*np.exp(-t*11),.001,.03)
def clap(): 
    x=np.zeros(int(.25*SR)); 
    for o in (0,.011,.023): put(x,noise(.2,900,5200,34),o,1)
    return x
def sweep(f0,f1,d,dec=0,k=1): t=tt(d); q=(t/d)**k; f=f0*(f1/f0)**q; return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*dec)
def whoosh(d,up=True,lo=300,hi=5000):
    n=int(d*SR); x=rng.normal(size=n); out=np.zeros(n); B=12; e=np.linspace(0,1,n)
    for i in range(B):
        c=lo*(hi/lo)**(i/(B-1)); p=i/(B-1) if up else 1-i/(B-1); out+=filt(x,c*.8,c*1.25)*np.exp(-((e-p)*4.2)**2)
    return fade(out*np.sin(np.pi*e)**.6,.01,.03)
def splash(big=1): return fade(whoosh(.5*big,False,400,6000)*.9+np.pad(sweep(500,170,.12,12),(0,int(.5*big*SR)-int(.12*SR)))*.8,.001,.05)
def thud(): return np.concatenate([kick(.35)*1.2])+np.pad(noise(.12,80,900,30),(0,int(.35*SR)-int(.12*SR)))*.9
def popn(f=520): return fade(sweep(f*.55,f*1.7,.085,14),.001,.01)
def chime(ns,t0,g,bus=F,st=.06): 
    for i,n in enumerate(ns): bus(box(n,1.8),t0+i*st,g,.6)
def tick(v=1,f=2100): t=tt(.05); return fade(np.sin(2*np.pi*f*t)*np.exp(-t*140)+.5*np.sin(2*np.pi*f*.52*t)*np.exp(-t*110),.0005,.01)*v

# ---- музыка: 120 ударов = ровно два на секунду жизни ----
TH=[(0,'E5'),(.5,'G5'),(1,'C6'),(2,'B5'),(2.5,'G5'),(3,'E5'),(4,'F5'),(4.5,'A5'),(5,'D6'),(6,'C6'),(6.5,'A5'),(7,'G5')]
def theme(f,t0,bt,g,until=99,tr=0,rv=.45):
    for b,n in TH:
        t=t0+b*bt
        if t<until: M(f(69+12*np.log2(hz(n)/440)+tr),t,g,rv)
theme(box,.5,.5,.17); theme(box,4.5,.5,.17,5.95)
for t,n in [(.5,'C4'),(1.5,'G4'),(2.5,'F4'),(3.5,'G4'),(4.5,'C4'),(5.5,'G4')]: M(box(n),t,.09)
def groove(t0,ch,g=1,cl=True,sh=True):
    V={'C':['C4','E4','G4'],'Am':['A3','C4','E4'],'F':['F3','A3','C4'],'G':['G3','B3','D4'],'Dm':['D4','F4','A4'],'E':['E3','G#3','B3']}; R={'C':'C2','Am':'A1','F':'F2','G':'G1','Dm':'D2','E':'E2'}
    for i,c in enumerate(ch):
        t=t0+i
        M(bass(R[c]),t,.24*g,.05); M(bass(R[c],.3),t+.5,.15*g,.05); M(kick(),t,.2*g,.05)
        for q in (.25,.5,.75,.875): 
            for j,n in enumerate(V[c]): M(pluck(n,.5,.7),t+q+j*.012,.062*g,.3)
        if cl: M(clap(),t+.5,.075*g,.5)
        if sh:
            for q in np.arange(0,1,.25): M(noise(.05,5000,None,70),t+q,(.05 if q%.5 else .028)*g,.1)
groove(6,['C','Am','F','G']); theme(lambda n:pluck(n-12,.8,.9),6,.5,.15,9.9)
M(sweep(330,60,.32,2)*.5+0,9.92,.12,.3)                       # плёнка встала
for i,t in enumerate(np.arange(10.55,11.9,.0833)): M(pluck(['B2','F3'][i%2],.16,.3),t,.05+.006*i,.4)
seq=[('A',0),('Bb',1),('B',2)]                                # паника: каждые полторы секунды на полтона выше
for i,t in enumerate(np.arange(12.0,16.2,.125)):
    k=min(2,int((t-12)/1.4)); n=[57,60,64,69,64,60,63,64][i%8]+k; M(pluck(n,.2,.95),t,.115+.03*(t-12)/4.2,.15)
    if i%4==0: M(kick(),t,.2,.05); M(bass(33+k+(0 if i%8 else 0),.22),t,.2,.05)
    if i%4==2: M(noise(.06,3000,None,50),t,.07,.1)
for i,t in enumerate(np.arange(16.62,18.28,.104)): M(box(['C5','E5','G5','B5','D6','G5','B5','D6','E6','G6','B5','D6','E6','G6','B6','C7'][min(i,15)],1.2),t,.05+.004*i,.7)
M(pad(['C3','G3','D4','E4'],1.9,.3),16.5,.16,.5)
groove(18.5,['C','F','G']); 
for b,n in [(0,'C6'),(.5,'G5'),(1,'A5'),(2,'B5'),(2.5,'D6'),(3,'G5'),(4,'E5'),(4.5,'G5'),(5,'C6')]: M(pluck(n,.7,.9),18.5+b*.5,.13,.4)
for i,c in enumerate([('A1',['A3','C4','E4']),('A1',['A3','C4','E4']),('F1',['F3','A3','C4']),('F1',['F3','A3','C4']),('D2',['D3','F3','A3']),('E1',['E3','G#3','B3']),('E1',['E3','G#3','B3'])]): # конвейер
    t=21.6+i*.5; M(bass(c[0],.3),t,.27,.05); M(kick(),t,.24,.05); M(noise(.04,2500,None,60),t+.25,.07,.1)
    for n in c[1]: M(pluck(n,.22,.45),t+.25,.09,.15)
for t,n,v in [(25.15,'A4',.9),(25.65,'C5',.9),(26.15,'E5',1),(27.0,'D5',.8),(27.5,'B4',.8),(28.0,'G4',.8),(28.6,'F4',.75),(29.1,'A4',.7),(29.5,'B4',.65)]: M(piano(n),t,.2*v,.6)
for t,ns in [(25.15,['A2','E3']),(26.15,['F2','C3']),(27.0,['G2','D3']),(28.0,['C3','G3']),(28.6,['F2','C3']),(29.1,['G2','D3'])]:
    for n in ns: M(piano(n,3),t,.12,.5)
cut=int(30.0*SR); k=int(.05*SR); mus[cut:cut+k]*=np.linspace(1,0,k); mus[cut+k:]=0                # жизнь кончилась — музыка тоже
for t,n in [(33.7,'G4'),(34.62,'A4'),(35.45,'B4')]: M(piano(n,1.8),t,.17,.7)             # вводный тон ждёт разрешения
C=36.55; theme(box,C,.5,.17); theme(lambda n:piano(n-12,2),C,.5,.12)
M(pad(['C3','E3','G3','C4','E4'],2.2,.05),C,.26,.6); M(pad(['F3','A3','C4','F4'],1.6,.2),C+1.95,.24,.6); M(pad(['C3','G3','C4','E4'],1.3,.2),C+3.0,.24,.6)
for i,(r,ns) in enumerate([('C2',['C4','E4','G4']),('C2',['C4','E4','G4']),('F2',['F3','A3','C4']),('G2',['G3','B3','D4'])]):
    M(bass(r,.6),C+i,.22,.05)
    for q in (.5,.75):
        for j,n in enumerate(ns): M(pluck(n,.6,.7),C+i+q+j*.015,.06,.35)
    M(clap(),C+i+.5,.05,.6)

# ---- звуки ----
F(sweep(1500,420,.42,0)*np.linspace(.2,1,int(.42*SR)),.02,.05); F(thud(),.45,.4); F(splash(),.46,.22)
for s in range(1,30): F(tick(1,2100 if s%2 else 1750),s,.05 if s<26 else .11+.03*(s-26),.25)
F(sweep(500,1900,1.25,0)*np.sin(np.linspace(0,np.pi,int(1.25*SR))),4.22,.035,.6)
for g in (5.95,8.1,11.92,21.55,27.15): F(popn(),g,.26); F(whoosh(.25,True,600,4000),g,.06)
for i in range(18): F(fade((np.sin(2*np.pi*1980*tt(.09))+.6*np.sin(2*np.pi*3170*tt(.09)))*np.exp(-tt(.09)*20)),6.68+i*.058,.055,.4)
F(popn(700),8.38,.2); chime(['E6','G6','B6','E6','G6','C7'],8.95,.05,st=.15)
F(whoosh(.3,True,200,1500),9.5,.12); F(whoosh(.3,True,400,8000),9.84,.42); F(sweep(500,2400,.22,3),9.86,.09); F(sweep(520,180,.4,3),10.12,.07)
F(whoosh(.6,True,120,700),10.65,.16); F(whoosh(.35,False,150,900),11.5,.14)
F(whoosh(.14,False,500,4000),11.82,.25); F(thud(),11.95,.55); F(noise(.2,700,6000,18),11.95,.22)
F(popn(620),13.55,.2); F(popn(420),14.72,.14); F(whoosh(.2,True,500,3500),13.3,.12)
F(popn(800),16.25,.22); chime(['G6'],16.25,.08); F(whoosh(.35,True,300,3500),16.5,.17)
for i in range(17): F(noise(.03,1500+rng.uniform(0,900),7000,110),16.52+i*.0295,.16+.05*rng.random(),.05)
F(whoosh(.2,True,900,3000),17.05,.05); F(noise(.02,1200,6500,160),17.5,.42,.05); F(noise(.02,1600,7500,180),17.56,.26,.05)
for i in range(7): F(whoosh(.09,True,900,7000),17.66+i*.1,.17); F(tick(1,900*2**(i/6)),17.68+i*.1,.09)
F(whoosh(.35,True,300,6000),18.22,.26); chime(['C6','E6','G6','C7'],18.3,.09,st=.03); F(kick(),18.3,.35)
for i in range(26): F(clap(),18.42+rng.uniform(0,.95),.03+.02*rng.random(),.5)
F(whoosh(.4,True,400,5000),19.12,.1)
chime(['G6','D7'],19.05,.11,st=.09); F(popn(300),20.86,.24); F(noise(.12,2500,8000,20),20.82,.09)
F(popn(360),22.45,.12); F(sweep(1300,300,.3,0),22.55,.05); F(thud(),22.86,.6); F(noise(.3,200,3000,12),22.86,.26)
for o in (0,.05,.11,.15): F(noise(.035,900,4800,90),23.86+o,.5,.1)
F(whoosh(.3,False,300,2500),25.0,.1); F(splash(1.3),25.33,.34)
for s in (27,28,29): F(kick(.22),s+.0,.26,.1); F(kick(.2),s+.22,.17,.1)
F(thud(),30.0,.62,.5)
F(sweep(420,70,.5,2),32.55,.13,.4)
F(tick(1,1200),33.5,.12); F(sweep(900,190,.36,0)*.8,33.58,.05); F(splash(.9),33.95,.2)
for t in (34.55,34.75): F(noise(.06,300,1800,45),t,.2)
chime(['G6','D7'],35.42,.12,st=.09); F(whoosh(.35,False,500,4000),36.15,.08)
F(noise(.03,900,6000,130),C,.6); F(kick(),C,.45,.3); chime(['C6','E6','G6','C7','E7'],C,.09,st=.035); F(whoosh(.7,True,500,9000),C-.05,.11); F(splash(1.1),C+.5,.15)
F(whoosh(.4,True,500,3000),36.78,.07)
x=np.zeros(int(.76*SR)); t=tt(.76); x=np.sin(2*np.pi*np.cumsum(500+1500*(t/.76)**1.5+260*np.sin(2*np.pi*19*t))/SR)*.5+filt(rng.normal(size=len(t)),1500,6000)*(.5+.5*np.sign(np.sin(2*np.pi*26*t))); F(fade(x,.02,.06),40.6,.09,.1)
amb=filt(rng.normal(size=N+SR*3),90,700)*(.6+.4*np.sin(2*np.pi*.23*np.arange(N+SR*3)/SR)); amb/=np.std(amb)
g=np.full(N+SR*3,.0055); g[int(30*SR):int(36.4*SR)]=.011; g=np.convolve(g,np.ones(4800)/4800,'same'); amb*=g

# ---- реверберация, приглушение под голос, сведение ----
n=int(1.7*SR); ir=filt(rng.normal(size=n),250,5200)*np.exp(-tt(1.7)*4.2); ir/=np.sqrt(np.sum(ir**2))
def conv(x): L=1<<int(np.ceil(np.log2(len(x)+n))); return np.fft.irfft(np.fft.rfft(x,L)*np.fft.rfft(ir,L),L)[:len(x)]
voice=np.load('out/voice.npy').astype(float); voice=np.pad(voice,(0,SR*3))
e=np.sqrt(np.convolve(voice**2,np.ones(2400)/2400,'same')); e=np.clip(e/.16,0,1); w=int(.16*SR); e=np.convolve(e,np.hanning(w)/np.hanning(w).sum(),'same')
auto=np.interp(np.arange(len(mus))/SR,[0,5.8,6.1,11.9,12,16.2,16.5,18.2,18.5,21.4,21.6,25,25.2,30,36.5,36.6,38,42],[.72,.72,.85,.85,1.05,1.05,.62,.62,.9,.9,.85,.85,.62,.62,.8,.8,.55,.5])
music=(mus+conv(wet)*.9)*auto*(1-.55*e); sfx=(fx+conv(fxw)*.8)*(1-.22*e)
room=conv(voice)*.05
out=voice*1.0+room+music*1.0+sfx*.95+amb
out=out[:N]; out[-int(.03*SR):]*=np.linspace(1,0,int(.03*SR))
rms=lambda x,a,b: 20*np.log10(np.sqrt(np.mean(x[int(a*SR):int(b*SR)]**2))+1e-9)
for a,b,l in [(.5,6,'малыш'),(6,10,'школа'),(12,16.2,'паника'),(16.6,18.3,'Slide-Mind'),(18.3,21.4,'готово'),(21.6,25,'работа'),(25.1,30,'старость'),(30.5,33.5,'тишина'),(36.6,40.5,'финал')]: print(f"{l:11s} голос {rms(voice,a,b):6.1f}  музыка {rms(music,a,b):6.1f}  звуки {rms(sfx,a,b):6.1f} дБ")
print('пик до лимитера',np.max(np.abs(out)))
st=np.stack([out,out],1); d=int(.011*SR); wd=(conv(wet)+conv(fxw)*.6)[:N]*.35; st[:,0]+=wd; st[d:,1]+=-wd[:-d]
st.astype(np.float32).tofile('out/mix.f32')
subprocess.run('ffmpeg -v error -y -f f32le -ar 48000 -ac 2 -i out/mix.f32 -af "acompressor=threshold=-20dB:ratio=2.2:attack=12:release=160:makeup=1.5" -c:a pcm_f32le out/pre.wav',shell=True,check=True)

import re
I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',subprocess.run('ffmpeg -hide_banner -i out/pre.wav -af ebur128 -f null -',shell=True,capture_output=True,text=True).stderr)[-1])
subprocess.run(f'ffmpeg -v error -y -i out/pre.wav -af "volume={-14-I+.4:.2f}dB,aresample=192000,alimiter=limit=0.82:attack=3:release=60:level=0,aresample=48000" -c:a pcm_s16le out/mix.wav',shell=True,check=True); print('было',I,'LUFS')
