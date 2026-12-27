# (1.37) Ícone da cabeça da cobra, de frente, em pixel art (32x32), no clima das cobras do jogo: cabeça verde
# arredondada que afina no focinho, olhos grandes com brilho, bochecha rosada e a língua bifurcada.
# Gera o ícone do menu e os favicons. Uso: py tools/snake_icon.py  (precisa de Pillow)
import os
from PIL import Image
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','dist')
N=32
OUT=(26,42,18);DK=(56,112,40);MD=(92,168,66);LT=(132,204,96);HI=(190,236,150);SN=(176,212,120)
EYE=(20,16,26);WH=(245,245,240);BL=(226,118,146);TG=(196,50,74)
def inside(x,y):
    x+=.5;y+=.5
    a=((x-16)/12.6)**2+((y-12.5)/9.6)**2<=1
    b=((x-16)/7.4)**2+((y-20.5)/9.0)**2<=1
    return a or b
def draw():
    im=Image.new('RGBA',(N,N),(0,0,0,0));px=im.load()
    for y in range(N):
        for x in range(N):
            if not inside(x,y):continue
            edge=any(not inside(x+dx,y+dy) for dx,dy in((1,0),(-1,0),(0,1),(0,-1)))
            if edge:px[x,y]=OUT+(255,);continue
            # luz de cima à esquerda: mistura de faixas
            k=(x-16)*.55+(y-12)*.9
            c=HI if k<-9 else LT if k<-3 else MD if k<6 else DK
            # focinho mais claro embaixo, no meio
            # queixo um pouco mais claro só na ponta
            if y>=26 and abs(x-16)<=2 and c==DK:c=MD
            px[x,y]=c+(255,)
    # escamas no alto da cabeça
    for x,y in((12,6),(16,5),(20,6),(14,8),(18,8),(10,9),(22,9)):px[x,y]=DK+(255,) if px[x,y][:3] in(LT,MD) else px[x,y]
    # olhos: ovais pretos com brilho, um pouco pros lados
    for cx in(9,22):
        for y in range(11,17):
            for x in range(cx,cx+4):
                if (x-(cx+1.5))**2/4.2+(y-13.5)**2/7.5<=1:px[x,y]=EYE+(255,)
        px[cx+1,12]=WH+(255,);px[cx+2,12]=WH+(255,);px[cx+1,13]=WH+(255,)
    # bochechas
    for cx in(6,23):
        for x in range(cx,cx+3):
            for y in(18,19):px[x,y]=BL+(255,)
    # narinas e boca
    for x in(14,17):px[x,22]=OUT+(255,)
    for x,y in((13,26),(14,27),(15,27),(16,27),(17,27),(18,26)):px[x,y]=OUT+(255,)
    # língua bifurcada saindo da boca, pra baixo do queixo
    for y in(28,29):px[15,y]=TG+(255,);px[16,y]=TG+(255,)
    for x,y in((14,30),(13,31),(17,30),(18,31)):px[x,y]=TG+(255,)
    return im
im=draw()
im.save(os.path.join(D,'img-menu-snake.png'))
im.save(os.path.join(D,'favicon-32.png'))
big=im.resize((160,160),Image.NEAREST);a=Image.new('RGBA',(180,180),(0,0,0,0));a.paste(big,(10,10));a.save(os.path.join(D,'apple-touch-icon.png'))
im.save(os.path.join(D,'favicon.ico'),sizes=[(16,16),(32,32),(48,48)])
print('ok')
