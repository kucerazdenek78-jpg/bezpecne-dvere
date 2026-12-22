import bpy,math,sys,os
from mathutils import Vector,Matrix
OUT=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'out'
os.makedirs(OUT,exist_ok=True)
MM=.001;H=150*MM;W=.881*H;D=.545*H;T=.6*MM
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;col=sc.collection
def mat(n,img=None,rgb=None,rough=.5):
  m=bpy.data.materials.new(n)
  try: m.use_nodes=True
  except Exception: pass
  b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED');b.inputs['Roughness'].default_value=rough
  if img:
    t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(os.path.abspath(f'tex/{img}.jpg'));m.node_tree.links.new(t.outputs['Color'],b.inputs['Base Color'])
  else: b.inputs['Base Color'].default_value=(*rgb,1)
  return m
s2l=lambda v:tuple(((c/255+.055)/1.055)**2.4 for c in v)
M={k:mat(k,k,rough=.42) for k in('front','back','right','left','top','bottom')}
M['paper']=mat('paper',rgb=s2l((226,224,218)),rough=.7);M['kraft']=mat('kraft','kraft',rough=.85)
M['blue']=mat('blue',rgb=s2l((62,172,232)),rough=.42)
def obj(n,vs,fs):
  me=bpy.data.meshes.new(n);me.from_pydata(vs,[],fs);me.update();o=bpy.data.objects.new(n,me);col.objects.link(o);return o
def box(n,a,b):
  v=[(x,y,z) for z in(a[2],b[2]) for y in(a[1],b[1]) for x in(a[0],b[0])]
  return obj(n,v,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)])
def apply(o):
  bpy.context.view_layer.objects.active=o;o.select_set(True)
  for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
  o.select_set(False)
def bevel(o,w,s=3): m=o.modifiers.new('b','BEVEL');m.width=w;m.segments=s;m.limit_method='ANGLE';apply(o)
def cut(o,c):
  m=o.modifiers.new('x','BOOLEAN');m.object=c;m.operation='DIFFERENCE';m.solver='EXACT';apply(o);bpy.data.objects.remove(c)
def prism(n,pts,ext):  # pts: 3D obrys, ext: vektor
  k=len(pts);e=Vector(ext);v=[Vector(p) for p in pts]+[Vector(p)+e for p in pts]
  o=obj(n,v,[tuple(range(k)),tuple(range(2*k-1,k-1,-1))]+[(i,i+k,(i+1)%k+k,(i+1)%k) for i in range(k)])
  bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');o.select_set(False);return o
def arc(cx,cy,r,a0,a1,n): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def rrect(x0,y0,x1,y1,r,n=6): return arc(x1-r,y0+r,r,-90,0,n)+arc(x1-r,y1-r,r,0,90,n)+arc(x0+r,y1-r,r,90,180,n)+arc(x0+r,y0+r,r,180,270,n)
# obal: predek y=0, zadek y=D
sh=box('obal',(0,0,0),(W,D,H));bevel(sh,.7*MM)
cut(sh,box('i',(T,T,T),(W-T,D-T,H-T)))
zt=H*(1-77/676);zb=H*(1-183/676);r=2.2*MM
xw=W*(527/595);yw=D*(176/368)
cut(sh,prism('w1',[(x,-5*MM,z) for x,z in rrect(xw,zb,W+20*MM,zt,r)],(0,yw*.5+5*MM,0)))
cut(sh,prism('w2',[(xw+(W-xw)*.5,y,z) for y,z in rrect(-20*MM,zb,yw,zt,r)],(30*MM,0,0)))
R=13.9*MM;xf=W*(1-296.5/595)
cut(sh,prism('f1',[(x,D-5*MM,z) for x,z in arc(xf,0,R,0,360,48)[:-1]],(0,20*MM,0)))
cut(sh,prism('f2',[(x,y,-5*MM) for x,y in arc(xf,D,R,0,360,48)[:-1]],(0,0,10*MM)))
# vnitrni krabicka
g=T+.35*MM;inn=box('vnitrek',(g,g,g),(W-g,D-g,H-g-.5*MM));bevel(inn,.8*MM)
# viko
o=.35*MM;rc=2.6*MM;n0,n1=W*.345,W*.66;nd=1.1*MM
pts=[(-o,-o),(W+o,-o)]+arc(W+o-rc,D+o-rc,rc,0,90,6)+[(n1,D+o),(n1-.6*MM,D+o-nd),(n0+.6*MM,D+o-nd),(n0,D+o)]+arc(-o+rc,D+o-rc,rc,90,180,6)
lid=prism('viko',[(x,y,H-.05*MM) for x,y in pts],(0,0,.6*MM))
# zavesny jazycek
tw=.5*W;tx=.476*W;ty=D*(1-290/558);th=30*MM;tt=1.1*MM
tab=prism('jazycek',[(x,-tt/2,z) for x,z in [(-tw/2,-1*MM),(tw/2,-1*MM)]+arc(tw/2-1*MM,th-1*MM,1*MM,0,90,4)+arc(-tw/2+1*MM,th-1*MM,1*MM,90,180,4)],(0,tt,0))
s=[(x,-5*MM,z) for x,z in arc(17*MM,9.5*MM,3.2*MM,-90,90,10)+[(8.6*MM,12.7*MM)]+arc(0,11.2*MM,7.4*MM,16,164,16)+[(-8.6*MM,12.7*MM)]+arc(-17*MM,9.5*MM,3.2*MM,90,270,10)]
cut(tab,prism('s',s,(0,10*MM,0)))
tab.matrix_world=Matrix.Translation((tx,ty,H+.5*MM))@Matrix.Rotation(math.radians(-16),4,'X')
bpy.context.view_layer.update();tab.data.transform(tab.matrix_world);tab.matrix_world=Matrix()
# materialy + UV
def setup(o,f):
  o.data.materials.clear();names=[];uv=o.data.uv_layers.new(name='UVMap')
  for p in o.data.polygons:
    n,fn=f(p)
    if n not in names: names.append(n);o.data.materials.append(M[n])
    p.material_index=names.index(n)
    for li in p.loop_indices: uv.data[li].uv=fn(o.data.vertices[o.data.loops[li].vertex_index].co)
F={'front':lambda c:(c.x/W,c.z/H),'back':lambda c:(1-c.x/W,c.z/H),'right':lambda c:(c.y/D,c.z/H),'left':lambda c:(1-c.y/D,c.z/H),'top':lambda c:(c.x/W,c.y/D),'bottom':lambda c:(1-c.x/W,c.y/D)}
def side(n):
  a=max(range(3),key=lambda i:abs(n[i]));return [('left','right'),('front','back'),('bottom','top')][a][n[a]>0]
e=1.0*MM
def fsh(p):
  c=p.center;k=side(p.normal);dist={'front':c.y,'back':D-c.y,'left':c.x,'right':W-c.x,'bottom':c.z,'top':H-c.z}[k]
  if dist<.45*MM: return ('paper' if k=='top' else k),F[k]
  return 'paper',F[k]
setup(sh,fsh)
def fkr(p):
  a=max(range(3),key=lambda i:abs(p.normal[i]));u,v=[(1,2),(0,2),(0,1)][a];return 'kraft',lambda c:(c[u]/(60*MM),c[v]/(37.5*MM))
setup(inn,fkr)
setup(lid,lambda p:('top',F['top']) if p.normal.z>.5 else('paper',F['top']))
ax=Matrix.Rotation(math.radians(-16),3,'X')@Vector((0,1,0))
setup(tab,lambda p:('blue' if abs(p.normal.dot(ax))>.9 else 'paper',F['front']))
root=bpy.data.objects.new('tedee-go2-krabice',None);col.objects.link(root)
for ob in(sh,inn,lid,tab):
  ob.data.transform(Matrix.Translation((-W/2,-D/2,0)));ob.parent=root
  for p in ob.data.polygons: p.use_smooth=False
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(f'{OUT}/tedee-go2-krabice.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.abspath(f'{OUT}/tedee-go2-krabice.glb'),export_format='GLB',export_image_format='AUTO',export_yup=True)
print('GLB kB',os.path.getsize(f'{OUT}/tedee-go2-krabice.glb')//1024,'troj',sum(len(p.vertices)-2 for ob in(sh,inn,lid,tab) for p in ob.data.polygons))
