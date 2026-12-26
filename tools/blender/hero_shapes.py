# Gera as formas do boneco do jogador no Blender (bpy) e exporta pra js/player/hero-shapes.js.
# Cada forma cabe numa caixa unitária [-.5,.5]^3; o jogo estica ela pro tamanho de cada pedaço do corpo.
import bpy,bmesh,json,math,sys
from mathutils import Vector
OUT=sys.argv[sys.argv.index('--')+1]
def clear():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete()
    global MATS
    MATS=[bpy.data.materials.new('m%d'%i) for i in range(4)]
def apply_all(o):
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    for m in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
def bevel(o,w,seg=1):
    m=o.modifiers.new('b','BEVEL');m.width=w;m.segments=seg;m.limit_method='ANGLE';m.angle_limit=math.radians(35)
def cube(name,size=(1,1,1),loc=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.scale=size;apply_all(o);return o
def join(objs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();o=bpy.context.object;o.name=name;return o
def set_mat(o,idx):
    o.data.materials.clear()
    for m in MATS:o.data.materials.append(m)
    for p in o.data.polygons:p.material_index=idx
def deform(o,f):
    for v in o.data.vertices:v.co=Vector(f(v.co.x,v.co.y,v.co.z))
# Blender usa Z pra cima; o jogo usa Y pra cima e +Z pra frente. Na exportação: jogo(x,y,z)=blender(x,z,-y)... frente do jogo = -Y do Blender.
L=Vector((.3,.85,.45)).normalized()
def export(o,ww=None):
    me=o.data;me.calc_loop_triangles()
    vs=[(v.co.x,v.co.z,-v.co.y) for v in me.vertices]
    lo=[min(v[k] for v in vs) for k in range(3)];hi=[max(v[k] for v in vs) for k in range(3)]
    box=ww or (lo,hi)
    lo,hi=box
    norm=lambda v:[round((v[k]-(lo[k]+hi[k])/2)/(hi[k]-lo[k]),3) for k in range(3)]
    V=[norm(v) for v in vs];F=[]
    for p in me.polygons:
        n=p.normal;ng=Vector((n.x,n.z,-n.y))
        k=max(.62,min(1.16,.9+.25*ng.dot(L)))
        F.append([p.material_index,round(k,2)]+list(p.vertices))
    return {'v':[c for v in V for c in v],'f':F}
shapes={}
# 1. caixa arredondada (pedaços em geral)
clear();o=cube('rbox');bevel(o,.13);apply_all(o);shapes['rbox']=export(o)
# 2. membro: cilindro de 8 lados, afinando na ponta, ao longo de Y (coxa, canela) e de Z (braço)
clear();bpy.ops.mesh.primitive_cylinder_add(vertices=8,radius=.5,depth=1);o=bpy.context.object;apply_all(o)
deform(o,lambda x,y,z:(x*(1-.12*(.5-z)),y*(1-.12*(.5-z)),z))
shapes['limbY']=export(o)
deform(o,lambda x,y,z:(x,-z,y));shapes['limbZ']=export(o)    # deita: o eixo vai pra frente do jogo
# 3. tronco: ombros largos, cintura mais fina, peito um pouco pra frente
clear();o=cube('torso')
deform(o,lambda x,y,z:(x*(1 if z>0 else .86),y*(1.0 if z>0 else .92)-(.035 if z>0 and y<0 else 0),z))
bevel(o,.1);apply_all(o);shapes['torso']=export(o)
# 4. cabeça: queixo mais estreito, nariz, orelhas e sobrancelha (material 1 = pele mais escura)
clear();h=cube('head');deform(h,lambda x,y,z:(x*(.84 if z<-.2 else 1),y*(.9 if z<-.2 and y<0 else 1),z));bevel(h,.16,1);apply_all(h);set_mat(h,0)
nose=cube('nose',(.13,.12,.16),(0,-.53,-.05));set_mat(nose,1)
ears=[cube('ear',(.07,.13,.2),(s*.52,.02,0)) for s in (-1,1)]
for e in ears:set_mat(e,1)
brow=cube('brow',(.74,.06,.07),(0,-.505,.17));set_mat(brow,1)
o=join([h,nose,brow]+ears,'headJ')
# normaliza pela cabeça sem nariz e orelhas: a caixa do jogo é a da cabeça
shapes['head']=export(o,ww=([-.5,-.5,-.5],[.5,.5,.5]))
# 5. bota: bico arredondado e mais baixo, salto atrás, sola (material 1)
clear();b=cube('boot');deform(b,lambda x,y,z:(x*(.9 if y>.2 else 1),y,z-(.22 if y<-.25 and z>0 else 0)));bevel(b,.12,1);apply_all(b);set_mat(b,0)
sole=cube('sole',(1.04,1.04,.16),(0,0,-.5));set_mat(sole,1)
o=join([b,sole],'bootJ');shapes['boot']=export(o,ww=([-.5,-.58,-.5],[.5,.5,.5]))
# 6. mão: luva com o polegar do lado de dentro (+x do jogo; o lado esquerdo espelha)
clear();m=cube('hand');bevel(m,.15,1);apply_all(m)
th=cube('thumb',(.34,.55,.36),(.52,-.12,.05));
o=join([m,th],'handJ');shapes['hand']=export(o,ww=([-.5,-.5,-.5],[.5,.5,.5]))
nf=sum(len(s['f']) for s in shapes.values())
js="'use strict';\n// (1.35) Formas do boneco do jogador, geradas no Blender (tools/blender/hero_shapes.py) e exportadas pra cá.\n// Cada uma cabe numa caixa de -0,5 a 0,5; heroPart() estica pro tamanho do pedaço. f = [material, luz, vértices...].\nconst HERO_SHAPES="+json.dumps(shapes,separators=(',',':'))+";\n"
open(OUT,'w').write(js);print('faces',{k:len(v['f']) for k,v in shapes.items()},nf)
