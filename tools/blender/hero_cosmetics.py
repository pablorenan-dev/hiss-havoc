# Gera os cosméticos do boneco no Blender (bpy) e exporta pra js/player/hero-cosmetic-shapes.js.
# Diferente das formas do corpo, estes ficam nas medidas do jogo: cada peça já nasce no lugar dela,
# no quadro do pedaço onde ela vai presa (cabeça, tronco ou braço). Jogo: x pro lado, y pra cima, +z pra frente.
# No Blender: X = x do jogo, Y = -z do jogo, Z = y do jogo.
import bpy,json,math,sys
from mathutils import Vector
OUT=sys.argv[sys.argv.index('--')+1]
def clear():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete()
    global MATS
    MATS=[bpy.data.materials.new('m%d'%i) for i in range(4)]
def apply(o):
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    for m in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
def G(x,y,z):return (x,-z,y)            # ponto do jogo -> Blender
def bevel(o,w,seg=1):
    m=o.modifiers.new('b','BEVEL');m.width=w;m.segments=seg;m.limit_method='ANGLE';m.angle_limit=math.radians(35);apply(o)
MATS=[bpy.data.materials.new('m%d'%i) for i in range(4)]
def mat(o,i):
    o.data.materials.clear()
    for m in MATS:o.data.materials.append(m)
    for p in o.data.polygons:p.material_index=i
    return o
def cube(sz,at,m=0,bv=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=G(*at));o=bpy.context.object;o.scale=(sz[0],sz[2],sz[1]);apply(o)
    if bv:bevel(o,bv)
    return mat(o,m)
def cyl(r,depth,at,n=10,m=0,axis='y',sx=1,sz=1):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=depth,location=G(*at));o=bpy.context.object
    if axis=='z':o.rotation_euler=(math.pi/2,0,0)
    o.scale=(sx,sz,1) if axis=='y' else (sx,1,sz);apply(o);return mat(o,m)
def dome(rx,ry,rz,at,m=0,seg=10,rings=4):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings*2,radius=1,location=(0,0,0));o=bpy.context.object
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='DESELECT');bpy.ops.object.mode_set(mode='OBJECT')
    for v in o.data.vertices:v.select=v.co.z<-1e-4
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.delete(type='VERT');bpy.ops.object.mode_set(mode='OBJECT')
    o.scale=(rx,rz,ry);o.location=G(*at);apply(o);return mat(o,m)
def sphere(r,at,m=0,seg=8,rings=4,s=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings,radius=r,location=G(*at));o=bpy.context.object;o.scale=(s[0],s[2],s[1]);apply(o);return mat(o,m)
def cone(r1,r2,depth,at,n=8,m=0):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r1,radius2=r2,depth=depth,location=G(*at));o=bpy.context.object;apply(o);return mat(o,m)
def join(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();return bpy.context.object
L=Vector((.3,.85,.45)).normalized()
def export(o):
    me=o.data;V=[];[V.extend([round(v.co.x,3),round(v.co.z,3),round(-v.co.y,3)]) for v in me.vertices];F=[]
    for p in me.polygons:
        n=p.normal;g=Vector((n.x,n.z,-n.y));k=max(.62,min(1.16,.9+.25*g.dot(L)))
        F.append([p.material_index,round(k,2)]+list(p.vertices))
    return {'v':V,'f':F}
S={}
def make(name,fn):
    clear();objs=fn();o=join(objs) if len(objs)>1 else objs[0];S[name]=export(o)
# ---- cabeça (a cabeça vai de y≈.05 a .335; frente em +z) ----
# cabelo de trás (aparece com chapéu) e cabelo cheio (sem chapéu): 0 = cabelo
make('hairBack',lambda:[cube((.3,.13,.09),(0,.255,-.115),0,.03),cube((.035,.11,.16),(-.143,.24,-.04),0),cube((.035,.11,.16),(.143,.24,-.04),0)])
make('hairFull',lambda:[dome(.16,.07,.16,(0,.31,-.01),0),cube((.3,.13,.09),(0,.255,-.115),0,.03),
    cube((.035,.12,.2),(-.143,.25,-.02),0,.01),cube((.035,.12,.2),(.143,.25,-.02),0,.01),cube((.24,.045,.05),(.02,.325,.135),0,.015)])
# boné: copa redonda (0 cor), aba curva (1 cor escura), botão em cima (2)
def cap():
    crown=dome(.162,.1,.162,(0,.3,-.01),0)
    brim=cube((.3,.02,.14),(0,.305,.18),1,.008)
    for v in brim.data.vertices:
        gx=v.co.x;v.co.z-=(gx*gx)*.9;v.co.z-= max(0,-v.co.y-.15)*.25   # curva nas pontas e desce na frente
    return [crown,brim,sphere(.022,(0,.4,-.01),2,6,3)]
make('cap',cap)
# touca: copa alta (0), barra dobrada (1), pompom (2)
make('beanie',lambda:[dome(.165,.15,.165,(0,.31,-.01),0,10,4),cyl(.168,.06,(0,.315,-.01),12,1),sphere(.055,(0,.47,-.01),2,8,4)])
# chapéu de mago: aba larga (0), cone torto pra trás (1), faixa (2)
def wizard():
    brim=cyl(.33,.03,(0,.335,-.01),14,0)
    c=cone(.17,.0,.62,(0,.66,-.01),9,1)
    for v in c.data.vertices:
        t=max(0,(v.co.z-.35)/.62);v.co.y+=t*t*.28            # entorta pra trás (+Y do Blender = -z do jogo)
    band=cyl(.174,.05,(0,.385,-.01),14,2)
    return [brim,c,band]
make('wizard',wizard)
# (1.36) cartola: aba (0), copa alta (1), faixa (2)
def tophat():
    brim=cyl(.25,.028,(0,.33,-.01),16,0,'y',1,.92)
    for v in brim.data.vertices:
        gx=v.co.x;v.co.z+=(gx*gx)*.55          # aba sobe dos lados
    crown=cyl(.15,.36,(0,.52,-.01),14,1,'y',1,.92);band=cyl(.153,.06,(0,.375,-.01),14,2,'y',1,.92)
    return [brim,crown,band]
make('tophat',tophat)
# chapéu de cowboy: aba larga virada pra cima dos lados (0), copa com amassado em cima (1), faixa (2)
def cowboy():
    brim=cyl(.36,.025,(0,.33,-.01),18,0,'y',1,.85)
    for v in brim.data.vertices:
        gx=v.co.x;v.co.z+=max(0,abs(gx)-.14)**2*1.9;v.co.z-=max(0,-v.co.y-.18)*.12
    crown=cyl(.15,.2,(0,.44,-.01),14,1,'y',1,.88)
    for v in crown.data.vertices:
        if v.co.z>.5:v.co.z-=.05*max(0,1-abs(v.co.x)/.1)    # amassado no meio da copa
    band=cyl(.153,.045,(0,.36,-.01),14,2,'y',1,.88)
    return [brim,crown,band]
make('cowboy',cowboy)
# coroa: aro (0), pontas (0), pedras (1)
def crown():
    ring=cyl(.165,.08,(0,.35,-.01),14,0)
    pts=[cone(.04,.0,.12,(math.sin(a)*.155,.44,-.01+math.cos(a)*.155),4,0) for a in [i*math.pi/3 for i in range(6)]]
    gems=[sphere(.022,(math.sin(a)*.168,.35,-.01+math.cos(a)*.168),1,6,3) for a in [i*math.pi/3+math.pi/6 for i in range(6)]]
    return [ring]+pts+gems
make('crown',crown)
# ---- tronco (a jaqueta vai de y 0 a .72; costas em -z) ----
# mochila: corpo (0), aba (1), bolso da frente (0)
make('backpack',lambda:[cube((.4,.5,.14),(0,.38,-.215),0,.035),cube((.38,.13,.155),(0,.6,-.218),1,.02),cube((.26,.16,.05),(0,.27,-.3),0,.015)])
# alças da mochila: 0
make('straps',lambda:[cube((.05,.72,.31),(-.14,.36,0),0,.006),cube((.05,.72,.31),(.14,.36,0),0,.006)])
# ombreiras: 0
make('shoulders',lambda:[dome(.08,.05,.16,(-.28,.65,0),0,8,2),dome(.08,.05,.16,(.28,.65,0),0,8,2)])
# cinto (0), fivela (1), bolsas (2)
make('belt',lambda:[cyl(.275,.085,(0,.05,0),12,0,'y',1,.58),cube((.1,.07,.025),(0,.05,.165),1,.008),cube((.1,.13,.08),(-.2,.04,.13),2,.012),cube((.1,.13,.08),(.2,.04,.13),2,.012)])
# gola de camiseta: 0
make('jacketCollar',lambda:[cyl(.158,.1,(0,.64,-.01),12,0,'y',1.78,1)])
make('collar',lambda:[cyl(.15,.035,(0,.715,0),12,0,'y',1,1)])
# (1.36) terno: lapelas (0), camisa branca no meio (1), gravata (2), lenço no bolso (1)
def suit():
    shirt=cube((.14,.3,.02),(0,.56,.146),1,.004)
    lap=[]
    for s in [-1,1]:
        l=cube((.1,.34,.025),(s*.085,.5,.15),0,.004)
        for v in l.data.vertices:
            if v.co.z>.55:v.co.x+=s*.05*(v.co.z-.55)/.17   # lapela abre em cima
        lap.append(l)
    knot=cube((.05,.045,.03),(0,.68,.162),2,.006);tie=cube((.06,.3,.02),(0,.5,.162),2,.004)
    for v in tie.data.vertices:
        if v.co.z<.4:v.co.x*=.6
    hank=cube((.07,.035,.02),(-.15,.56,.15),1,.004)
    return [shirt]+lap+[knot,tie,hank]
make('suit',suit)
# ---- braço (o braço é ao longo de +z) ----
# munhequeira com tachas: anel (0), tachas (1); fica centrada em z=0 e o jogo leva pro punho
make('wristband',lambda:[cyl(.058,.07,(0,0,0),10,0,'z')]+[cube((.022,.022,.022),(math.cos(a)*.06,math.sin(a)*.06,0),1) for a in [i*math.pi/3 for i in range(6)]])
make('cuff',lambda:[cyl(.058,.06,(0,0,0),10,0,'z')])
nf={k:len(v['f']) for k,v in S.items()}
js="'use strict';\n// (1.36) Cosméticos do boneco, gerados no Blender (tools/blender/hero_cosmetics.py). Ficam nas medidas do jogo,\n// já no lugar certo do pedaço onde vão presos. f = [material, luz, vértices...]; o catálogo diz a cor de cada material.\nconst HERO_COS_SHAPES="+json.dumps(S,separators=(',',':'))+";\n"
open(OUT,'w').write(js);print(nf,sum(nf.values()))
