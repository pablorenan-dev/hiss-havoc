# (1.37.1) Ícone da cabeça da cobra, de frente, em pixel art, a partir do render do próprio modelo do jogo
# (tools/snake-icon-render.js). Gera o ícone do menu (32x32) e os favicons (16, 32, 48 e 180).
# Cada pixel do ícone fica com a cor que mais aparece no pedaço do render que ele cobre (sem misturar cores),
# e os detalhes pequenos (brilho e preto do olho) ganham quando cobrem um quarto do pedaço.
# Uso: py tools/snake_icon.py cabeca.png   (precisa de Pillow)
import os,sys
from collections import Counter
from PIL import Image
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','dist')
src=Image.open(sys.argv[1] if len(sys.argv)>1 else 'cabeca.png').convert('RGBA')
src=src.crop(src.getbbox());w,h=src.size;S=max(w,h)
sq=Image.new('RGBA',(S,S),(0,0,0,0));sq.paste(src,((S-w)//2,(S-h)//2))
def pixel(n,k=8,thr=.22):
    big=sq.resize((n*k,n*k),Image.NEAREST);bp=big.load()
    out=Image.new('RGBA',(n,n),(0,0,0,0));op=out.load()
    for y in range(n):
        for x in range(n):
            c=Counter()
            for yy in range(k):
                for xx in range(k):
                    r,g,b,a=bp[x*k+xx,y*k+yy]
                    c[(r//6*6,g//6*6,b//6*6,255) if a>127 else (0,0,0,0)]+=1
            best=c.most_common(1)[0][0]
            for col,m in c.items():
                if col[3] and m>=k*k*thr and (min(col[:3])>200 or max(col[:3])<70):best=col;break
            op[x,y]=best
    return out
i32=pixel(32)
i32.save(os.path.join(D,'img-menu-snake.png'))
i32.save(os.path.join(D,'favicon-32.png'))
big=pixel(36).resize((144,144),Image.NEAREST);a=Image.new('RGBA',(180,180),(0,0,0,0));a.paste(big,(18,18));a.save(os.path.join(D,'apple-touch-icon.png'))
# no 16x16 o olho ocupa pouco de cada pedaço, então ele ganha com menos
i16,i48=pixel(16,thr=.12),pixel(48)
i48.save(os.path.join(D,'favicon.ico'),sizes=[(16,16),(32,32),(48,48)],append_images=[i16,i32])
print('ok')
