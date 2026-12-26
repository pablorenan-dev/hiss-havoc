# Música própria do menu (1.36), feita do zero com numpy: lenta, escura, com ambiente de terror.
# Duas versões. Melodia e harmonia nossas (ré menor), sem tirar nada de música de outro jogo.
import numpy as np,subprocess,io,wave,sys
SR=32000;rng=np.random.default_rng(1335)
OUT=sys.argv[1] if len(sys.argv)>1 else '/home/user/sompage/v2/'
def N(t):return int(t*SR)
def hz(m):return 440*2**((m-69)/12)
def fft_filter(x,lo=None,hi=None,peaks=()):
    X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);g=np.ones_like(f)
    if hi:g*=1/np.sqrt(1+(f/hi)**4)
    if lo:g*=1/np.sqrt(1+(lo/np.maximum(f,1))**4)
    if peaks:
        p=np.zeros_like(f)
        for fc,bw,a in peaks:p+=a*np.exp(-((f-fc)/bw)**2)
        g*=(.15+p)
    return np.fft.irfft(X*g,len(x))
def reverb(x,secs=4.5,mix=.45,seed=3):
    r=np.random.default_rng(seed);n=N(secs);t=np.arange(n)/SR
    ir=r.standard_normal(n)*np.exp(-t*6.9/secs);ir=fft_filter(ir,lo=120,hi=4200);ir[:N(.02)]*=np.linspace(0,1,N(.02))
    L=len(x)+n;y=np.fft.irfft(np.fft.rfft(x,L)*np.fft.rfft(ir,L),L)[:len(x)+n]
    y=y/np.max(np.abs(y))*np.max(np.abs(x));out=np.zeros(L);out[:len(x)]+=x*(1-mix);out+=y*mix;return out
def adsr(n,a,r):
    e=np.ones(n);na=min(n,N(a));nr=min(n,N(r));e[:na]=np.linspace(0,1,na);e[n-nr:]*=np.linspace(1,0,nr);return e
def piano(m,dur,vel=1,detune=0):
    # piano velho e meio desafinado: parciais com decaimento, um batimento entre duas cordas e o martelo
    n=N(dur);t=np.arange(n)/SR;f=hz(m)*(1+detune);y=np.zeros(n)
    for k,a in enumerate([1,.5,.28,.16,.09,.05],1):
        fk=f*k*(1+.0007*k*k);y+=a*np.sin(2*np.pi*fk*t)*np.exp(-t*(1.1+k*.9))
        y+=a*.6*np.sin(2*np.pi*fk*1.0021*t)*np.exp(-t*(1.3+k*.9))
    y+=.2*rng.standard_normal(n)*np.exp(-t*90)
    return y*vel*adsr(n,.004,.3)
def pad(ms,dur,bright=900):
    n=N(dur);t=np.arange(n)/SR;y=np.zeros(n)
    for m in ms:
        for d in (-.004,.0,.0045):
            f=hz(m)*(1+d);ph=rng.random()*6.28
            y+=2/np.pi*np.arctan(5*np.sin(2*np.pi*f*t+ph))*.5      # meio quadrada, meio seno
    y=fft_filter(y,lo=60,hi=bright)
    return y*adsr(n,dur*.35,dur*.4)
def drone(dur):
    n=N(dur);t=np.arange(n)/SR;y=np.zeros(n)
    for m,a in ((38,1),(45,.6),(50,.25)):
        f=hz(m);y+=a*(np.sin(2*np.pi*f*t)+.3*np.sin(2*np.pi*f*2.003*t))*(1+.25*np.sin(2*np.pi*.05*t+m))
    return fft_filter(y,hi=400)
def wind(dur):
    n=N(dur);t=np.arange(n)/SR;x=rng.standard_normal(n)
    sw=.5+.5*np.sin(2*np.pi*t/13+1)*np.sin(2*np.pi*t/7.3)
    return fft_filter(x,lo=200,hi=1400)*(.3+.7*sw)
def scrape(dur):
    # metal arrastando ao longe: ruído com ressonâncias que descem
    n=N(dur);t=np.arange(n)/SR;x=rng.standard_normal(n)
    y=np.zeros(n)
    for fc in (1800,2650,3400):
        ph=np.cumsum(2*np.pi*(fc*(1-.25*t/dur))/SR);y+=np.sin(ph)*fft_filter(x,lo=50,hi=60)*40
    return y*adsr(n,dur*.4,dur*.5)*.5
def thump(dur=.9):
    n=N(dur);t=np.arange(n)/SR;f=55*np.exp(-t*3);return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*5)
def place(buf,x,at,g=1):
    i=N(at);j=min(len(buf),i+len(x));buf[i:j]+=x[:j-i]*g
def song(version):
    bar=4.0;bars=24;L=bar*bars;tail=6.0;T=L+tail;buf=np.zeros(N(T));piano_b=np.zeros(N(T))
    # harmonia (ré menor): Dm | Bb | Gm | A(sus4→A) , cada acorde 2 compassos
    prog=[[50,53,57],[46,50,53],[43,46,50],[45,50,52]]
    for i in range(bars//2):
        ch=prog[i%4];place(buf,pad([m+12 for m in ch],bar*2+2.5,700 if version==1 else 1100),i*bar*2,.32)
    place(buf,drone(T),0,.4)
    place(buf,wind(T),0,.22)
    # melodia nossa, esparsa, num piano velho (notas MIDI, tempo em compassos)
    mel1=[(0,74,1),(1.5,77,.8),(2,76,.7),(3,69,.9),(5,72,.8),(5.5,70,.6),(6,69,.9),(8,74,1),(9.5,77,.8),(10,81,.7),(10.5,80,.5),(11,76,.9),
          (13,74,.8),(13.5,73,.6),(14,69,1),(16,62,.7),(16.5,65,.6),(17,64,.7),(18,61,.9),(20,62,.8),(21,69,.6),(22,74,.7)]
    mel2=[(0,62,.9),(.75,63,.5),(1,62,.8),(3,69,.7),(4,70,.8),(4.75,69,.5),(5,67,.7),(7,65,.8),(8,62,.9),(8.75,63,.5),(9,62,.8),
          (11,74,.6),(12,73,.8),(13,70,.7),(14,69,.9),(16,62,.7),(18,58,.7),(20,57,.8),(22,62,.6)]
    for b,m,v in (mel1 if version==1 else mel2):
        place(piano_b,piano(m,4.5,v,detune=rng.normal(0,.0025)),b*bar,.95)
        if version==1 and rng.random()<.5:place(piano_b,piano(m-12,4.5,v*.5),b*bar+.03,.3)
    # sustos: metal arrastando e um baque grave de vez em quando
    for at in ((6.3,14.2,21.1) if version==1 else (3.2,11.6,19.4)):place(buf,scrape(5.0),at*bar,.12)
    if version==2:
        for k in range(bars):place(buf,thump(),k*bar,.35);place(buf,thump(),k*bar+.42,.22)   # batimento lento
    mix=buf+reverb(piano_b,5.5,.55)[:len(buf)]
    mix=reverb(mix,3.0,.25)[:len(mix)]
    # laço sem emenda: o rabo do fim entra por cima do começo
    loop=mix[:N(L)].copy();loop[:N(tail)]+=mix[N(L):N(L)+N(tail)]
    return loop/np.max(np.abs(loop))*.85
def save(name,a):
    pcm=(np.clip(a,-1,1)*32767).astype(np.int16).tobytes();b=io.BytesIO();w=wave.open(b,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(pcm);w.close()
    subprocess.run(['ffmpeg','-v','error','-y','-f','wav','-i','-','-c:a','libvorbis','-q:a','4',OUT+name+'.ogg'],input=b.getvalue(),check=True);print(name,len(a)/SR)
save('menu-nevoa',song(1));save('menu-gancho',song(2))
