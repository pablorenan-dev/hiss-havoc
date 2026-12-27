# Caixinha de música (1.36): três melodias originais com timbre de caixinha (lâmina de metal: seno + parciais
# inarmônicos, ataque seco e decaimento rápido), em loop. Saída: ogg 44.1k mono.
import numpy as np,subprocess,sys,os
SR=44100
def tine(f,dur,vel=1,detune=0):
    t=np.arange(int(SR*dur))/SR;f=f*(1+detune)
    env=np.exp(-t*3.2)*(1-np.exp(-t*900))
    s=np.sin(2*np.pi*f*t)+.42*np.sin(2*np.pi*f*3.01*t)*np.exp(-t*7)+.2*np.sin(2*np.pi*f*5.93*t)*np.exp(-t*12)+.08*np.sin(2*np.pi*f*8.2*t)*np.exp(-t*20)
    click=np.random.randn(len(t))*np.exp(-t*600)*.08
    return (s*env+click)*vel
N={'C':-9,'D':-7,'E':-5,'F':-4,'G':-2,'A':0,'B':2}
def freq(n):
    name=n[0];acc=0;i=1
    if n[1:2]=='#':acc=1;i=2
    elif n[1:2]=='b':acc=-1;i=2
    o=int(n[i:]);return 440*2**((N[name]+acc+(o-4)*12)/12)
def render(seq,bpm,detune=0,wobble=0,tail=2.0):
    beat=60/bpm;total=sum(d for _,d in seq)*beat+tail;out=np.zeros(int(SR*total));t=0
    for notes,d in seq:
        for n in (notes.split('+') if notes else []):
            dt=detune*(np.random.rand()-.5)*2
            s=tine(freq(n),min(3.5,d*beat+2.2),.6 if '+' in notes else .75,dt)
            i=int(t*SR);out[i:i+len(s)]+=s[:len(out)-i]
        t+=d*beat
    if wobble:  # caixinha velha: a mola perdendo força (velocidade varia)
        idx=np.arange(len(out))+np.cumsum(np.sin(np.arange(len(out))/SR*2*np.pi*.23))*wobble
        idx=np.clip(idx,0,len(out)-1);out=np.interp(idx,np.arange(len(out)),out)
    # caixa de madeira: um pouco de corpo e reverb curto
    from numpy.fft import rfft,irfft
    ir=np.random.randn(int(SR*.9))*np.exp(-np.arange(int(SR*.9))/SR*6)*.05;ir[0]=1
    n=len(out)+len(ir);out=irfft(rfft(out,n)*rfft(ir,n),n)[:len(out)]
    out/=np.max(np.abs(out))+1e-9;return out*.8
def save(x,path):
    raw=(np.clip(x,-1,1)*32767).astype(np.int16).tobytes()
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','libvorbis','-q:a','5',path],input=raw,check=True)
# 1) Valsa da Filha: valsa em lá menor, 3/4, que sobe e cai como quem dança sozinha
q=1
valsa=[('A4',1),('C5',1),('E5',1),('D5',2),('C5',1),('B4',1),('G#4',1),('B4',1),('A4',3),
       ('E5',1),('F5',1),('E5',1),('D5',2),('B4',1),('C5',1),('B4',1),('A4',1),('G#4',3),
       ('A4',1),('C5',1),('E5',1),('A5',2),('G5',1),('F5',1),('E5',1),('D5',1),('C5',2),('E5',1),
       ('D5',1),('C5',1),('B4',1),('A4',1),('G#4',1),('B4',1),('A4+E4',3)]
# 2) Canção de ninar: mais lenta, em ré menor, notas repetidas e uma resposta mais grave
ninar=[('F5',1),('E5',1),('D5',2),('A4',2),('D5',1),('E5',1),('F5',2),('E5',2),('C5',1),('D5',1),('E5',2),('A4',2),
       ('Bb4',1),('A4',1),('G4',2),('A4',4),('F5',1),('E5',1),('D5',2),('A4',2),('Bb4',1),('C5',1),('D5',2),('F5',2),('E5',1),('C#5',1),('D5',4),('D4+A4',2)]
# 3) Desafinada: a valsa tocando numa caixinha velha, com a mola cansada e lâminas tortas
out={}
out['caixinha-valsa']=render(valsa,132)
out['caixinha-ninar']=render(ninar,92)
out['caixinha-desafinada']=render(valsa,118,detune=.018,wobble=55)
D=sys.argv[1]
for k,v in out.items():save(v,os.path.join(D,k+'.ogg'));print(k,round(len(v)/SR,1),'s')
