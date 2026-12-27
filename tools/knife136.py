# Golpe de faca (1.36): cinco opções montadas a partir de gravações CC0 do jogo (whoosh, blade, metalhit, deathflesh,
# snap) e de uma varredura de ruído. O jogo usa a "faca-silvo" (Silvo rápido, escolha do Lobo na 1.36.1) em três tons.
# Precisa de numpy e ffmpeg. Uso: py tools/knife136.py [pasta-para-salvar-as-opções]
import subprocess,numpy as np,io,wave,os,sys
SR=22050
# Pasta onde salva as 5 opções pra comparar (opcional): py tools/knife136.py pasta-de-saida
OUT=(sys.argv[1].rstrip('/')+'/') if len(sys.argv)>1 else None
def load(p,start=None,dur=None):
    cmd=['ffmpeg','-v','error']
    if start is not None:cmd+=['-ss',str(start)]
    if dur is not None:cmd+=['-t',str(dur)]
    cmd+=['-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-']
    return np.frombuffer(subprocess.run(cmd,capture_output=True,check=True).stdout,dtype=np.float32).astype(np.float64)
def trim(a,thr=.06,tail=.012,pre=.002):
    pk=np.max(np.abs(a)) or 1
    i=np.argmax(np.abs(a)>pk*thr);i=max(0,i-int(pre*SR))
    j=len(a)-np.argmax(np.abs(a[::-1])>pk*tail)
    a=a[i:j].copy();f=int(.002*SR);a[:f]*=np.linspace(0,1,f);fo=min(len(a)//3,int(.03*SR));a[-fo:]*=np.linspace(1,0,fo);return a
def norm(a,p=.9):return a*(p/(np.max(np.abs(a)) or 1))
def mixz(*parts):
    n=max(len(x) for x,_ in parts);o=np.zeros(n)
    for x,g in parts:o[:len(x)]+=norm(x)*g
    return norm(o)
def biquad(x,f0,q,kind='bp'):
    w=2*np.pi*f0/SR;al=np.sin(w)/(2*q);c=np.cos(w)
    if kind=='bp':b=[al,0,-al];a=[1+al,-2*c,1-al]
    elif kind=='hp':b=[(1+c)/2,-(1+c),(1+c)/2];a=[1+al,-2*c,1-al]
    else:b=[(1-c)/2,1-c,(1-c)/2];a=[1+al,-2*c,1-al]
    b=[v/a[0] for v in b];a=[v/a[0] for v in a];y=np.zeros_like(x);x1=x2=y1=y2=0.0
    for n in range(len(x)):
        xn=x[n];yn=b[0]*xn+b[1]*x1+b[2]*x2-a[1]*y1-a[2]*y2;x2=x1;x1=xn;y2=y1;y1=yn;y[n]=yn
    return y
def env(n,att,rel,sus=1.0):
    t=np.arange(n)/SR;d=n/SR;e=np.minimum(1,t/att)*np.clip((d-t)/rel,0,1);return e
def save(name,a):
    a=np.clip(norm(a),-1,1);pcm=(a*32767).astype(np.int16).tobytes()
    b=io.BytesIO();w=wave.open(b,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(pcm);w.close()
    if OUT is None:return
    subprocess.run(['ffmpeg','-v','error','-y','-f','wav','-i','-','-c:a','libvorbis','-q:a','5',OUT+name+'.ogg'],input=b.getvalue(),check=True)
    print(name,'%.2fs'%(len(a)/SR))
rng=np.random.default_rng(11)
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','dist','sounds','sfx')+os.sep
def L(n):return trim(load(D+n+'.ogg'))
def speed(a,r):idx=np.arange(0,len(a)-1,r);return np.interp(idx,np.arange(len(a)),a)
def sweep(dur,f0,f1,q=3):
    n=int(dur*SR);x=rng.standard_normal(n);y=np.zeros(n);seg=256
    for i in range(0,n,seg):
        u=i/n;f=f0*(f1/f0)**u;y[i:i+seg]=biquad(x[max(0,i-512):i+seg],f,q)[-len(x[i:i+seg]):]
    return y*np.sin(np.linspace(0,np.pi,n))**1.5
w1,w2,w3=L('whoosh-1'),L('whoosh-2'),L('whoosh-3');bl=L('blade-1');mh=L('metalhit-3');fl=L('deathflesh-2');sn=L('snap-1')
opts={}
opts['faca-corte-seco']=mixz((speed(w2,1.6),1),(biquad(bl,3000,.7,'hp')[:int(.12*SR)],.45))
opts['faca-lamina']=mixz((speed(w1,1.3),1),(biquad(mh,4200,4)[:int(.35*SR)]*env(int(.35*SR),.002,.3),.28))
opts['faca-rasgo']=mixz((speed(w3,1.5),1),(np.concatenate([np.zeros(int(.05*SR)),fl[:int(.18*SR)]]),.55))
opts['faca-silvo']=mixz((sweep(.17,1800,6500,2.5),1),(biquad(bl,5000,.7,'hp')[:int(.06*SR)],.3))
opts['faca-facao']=mixz((speed(w1,1.0),1),(biquad(sn,900,1.2,'lp')[:int(.15*SR)],.5))
for k,a in opts.items():save(k,a)
# padrão no jogo: silvo rápido (escolha do Lobo na página de sons, 1.36.1), em três tons
import shutil
base=opts['faca-silvo']
for i,r in enumerate([1.0,1.08,.93],1):
    a=np.clip(norm(speed(base,r)),-1,1);pcm=(a*32767).astype(np.int16).tobytes();b=io.BytesIO();w=wave.open(b,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(pcm);w.close()
    subprocess.run(['ffmpeg','-v','error','-y','-f','wav','-i','-','-c:a','libvorbis','-q:a','5',D+'knife-%d.ogg'%i],input=b.getvalue(),check=True)
print('ok')
