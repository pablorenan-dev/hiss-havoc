import sys;sys.argv=['x'];exec(open('/home/claude/sndtools/build_v2.py').read().split("rng=np.random")[0])
rng=np.random.default_rng(11)
D='/home/claude/pablorenan-dev/hiss-havoc/dist/sounds/sfx/'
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
