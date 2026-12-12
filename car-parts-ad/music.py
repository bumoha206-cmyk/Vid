import numpy as np, json, wave
sr=44100; T=29.1; N=int(sr*T); out=np.zeros((N,2))
starts=json.load(open('starts.json'))
rng=np.random.default_rng(7)
def add(sig,t,gain=1.0,pan=0.0):
    i=int(t*sr); j=min(N,i+len(sig))
    if i>=N: return
    s=sig[:j-i]*gain; out[i:j,0]+=s*(1-pan)*0.5*2**.5; out[i:j,1]+=s*(1+pan)*0.5*2**.5
def lp(x,a):
    y=np.empty_like(x); acc=0.0
    for k in range(len(x)): acc+=a*(x[k]-acc); y[k]=acc
    return y
def env(n,att,dec):
    t=np.arange(n)/sr; return np.minimum(1,t/max(att,1e-4))*np.exp(-t/dec)
bpm=120; beat=60/bpm
logo=starts[10]; end=starts[11]
# kick
n=int(.45*sr); t=np.arange(n)/sr; f=45+90*np.exp(-t*30); kick=np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-t*7)
# hat
n=int(.06*sr); hn=rng.standard_normal(n); hat=np.diff(np.concatenate([[0],hn]))*np.exp(-np.arange(n)/sr*70)*.35
# clap
n=int(.2*sr); cl=lp(rng.standard_normal(n),.35)*np.exp(-np.arange(n)/sr*18)*.6
chords=[[220,261.6,329.6],[174.6,220,261.6],[130.8,164.8,196],[196,246.9,293.7]]  # Am F C G
bass=[110,87.3,65.4,98]
b=0; t0=0
while t0<T-0.5:
    bar=int(t0/(4*beat))%4
    if t0<logo-0.05 or t0>=end:
        add(kick,t0,.9)
        if b%2==1: add(cl,t0,.55)
        add(hat,t0+beat/2,.5,.3)
        for k in range(2):
            n=int(beat/2*sr*.9); tt=np.arange(n)/sr; fr=bass[bar]
            saw=2*((fr*tt)%1)-1; add(lp(saw*env(n,.005,.12),.08),t0+k*beat/2,.55)
    if b%4==0:
        n=int(4*beat*sr); tt=np.arange(n)/sr
        pad=sum(np.sin(2*np.pi*f*tt)+.3*np.sin(2*np.pi*2*f*tt) for f in chords[bar])*np.minimum(1,tt/.3)*np.minimum(1,(4*beat-tt)/.4)*.07
        add(pad,t0,1.0)
    t0+=beat; b+=1
# whooshes at cuts
def whoosh(d=.35):
    n=int(d*sr); x=rng.standard_normal(n); e=np.sin(np.pi*np.arange(n)/n)**2
    return lp(x,.25)*e*.5
cuts=list(starts)
for i,s in enumerate([0.8*k for k in range(1,5)]): cuts.append(starts[8]+s)
for s in [0.55,1.1]: cuts.append(starts[9]+s)
for c in cuts:
    if c>0.05: add(whoosh(),c-.2,.8,rng.uniform(-.5,.5))
# impact on logo
n=int(1.6*sr); tt=np.arange(n)/sr; boom=np.sin(2*np.pi*np.cumsum(38+60*np.exp(-tt*8))/sr)*np.exp(-tt*2.2)
shim=sum(np.sin(2*np.pi*f*tt) for f in [880,1318.5,1760])*np.exp(-tt*2)*.08
add(boom+shim,logo,1.0)
# master
fade=np.ones(N); fl=int(1.0*sr); fade[-fl:]=np.linspace(1,0,fl); out*=fade[:,None]
out/=np.max(np.abs(out))*1.12
w=wave.open('music.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
w.writeframes((out*32767).astype('<i2').tobytes()); w.close(); print('ok')
