import bpy,math,sys,os
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath=os.path.abspath('out/tedee-go2-krabice.blend'))
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=True;sc.render.film_transparent=False;sc.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w');sc.world=w
try:w.use_nodes=True
except Exception:pass
b=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND');b.inputs[0].default_value=(.9,.93,.95,1);b.inputs[1].default_value=.55
TR='t' in sys.argv
sc.render.film_transparent=TR
if not TR:
  me=bpy.data.meshes.new('p');me.from_pydata([(-3,-3,0),(3,-3,0),(3,3,0),(-3,3,0)],[],[(0,1,2,3)]);sc.collection.objects.link(bpy.data.objects.new('p',me))
def light(loc,e,s):
  l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=s;o=bpy.data.objects.new('l',l);o.location=loc;o.rotation_euler=(Vector((0,0,.07))-Vector(loc)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o)
light((-.5,-.7,.8),3.6,.5);light((.7,-.3,.5),1.6,.5);light((.2,.8,.7),2.4,.5)
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);sc.camera=co;c.lens=60
sc.render.resolution_x=560;sc.render.resolution_y=640
V={'a':(32,16),'b':(-32,16),'c':(150,18),'d':(28,50),'e':(205,14)}
if TR: sc.render.resolution_x=sc.render.resolution_y=900;sc.cycles.samples=48;c.lens=50
for k in [a for a in sys.argv[sys.argv.index('--')+1:] if a!='t']:
  az,el=map(math.radians,V[k]);r=.46;p=Vector((r*math.sin(az)*math.cos(el),-r*math.cos(az)*math.cos(el),.085+r*math.sin(el)))
  co.location=p;co.rotation_euler=(Vector((0,0,.085))-p).to_track_quat('-Z','Y').to_euler();sc.render.filepath=os.path.abspath(f'out/{'t' if TR else 'r'}_{k}.png');bpy.ops.render.render(write_still=True)
