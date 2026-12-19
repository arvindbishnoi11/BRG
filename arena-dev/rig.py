import bpy as b,glob,os
from mathutils import Vector,Matrix
b.ops.wm.read_factory_settings(use_empty=True)
def imp(n):
 before=set(b.context.scene.objects)
 b.ops.import_scene.fbx(filepath=glob.glob('src/charector/**/'+n+'.fbx',recursive=True)[0],ignore_leaf_bones=True)
 return [o for o in b.context.scene.objects if o not in before]
base=imp('Idle')
arm=next(o for o in base if o.type=='ARMATURE')
idle=arm.animation_data.action
idle.name='Idle'
for n,name in [('Fast Run','Run'),('Walking','Walk'),('Rifle Idle','Aim'),('Crouched Walking with gun','Crouch'),('Reloading','Reload'),('Death From The Front','Down'),('Crouch Rapid Fire','Fire'),('Prone Idle with gun','Prone'),('Gunplay','Emote')]:
 objects=imp(n)
 action=next(o for o in objects if o.type=='ARMATURE').animation_data.action
 action.name=name
 action.use_fake_user=True
 print('CLIP',name,action.fcurves[0].data_path)
 for o in objects:b.data.objects.remove(o,do_unlink=True)
for o in base:
 if o.type=='MESH':o.name="Vanguard"
for m in b.data.materials:
 if m.use_nodes:
  for n in m.node_tree.nodes:
   if n.type=='BSDF_PRINCIPLED':
    for l in list(n.inputs['Alpha'].links):m.node_tree.links.remove(l)
    n.inputs['Alpha'].default_value=1
    n.inputs['Metallic'].default_value=0
    n.inputs['Roughness'].default_value=.72
b.ops.import_scene.fbx(filepath='src/Standing Man.fbx')
o=next(x for x in b.context.scene.objects if x not in base and x.type=='MESH')
o.name='Ranger'
mat=b.data.materials.new('RangerTex');mat.use_nodes=True
o.data.materials.clear();o.data.materials.append(mat)
bs=mat.node_tree.nodes.get('Principled BSDF')
im=mat.node_tree.nodes.new('ShaderNodeTexImage');im.image=b.data.images.load(os.path.abspath('skin.jpg'))
mat.node_tree.links.new(im.outputs[0],bs.inputs[0])
o.data.transform(Matrix.Scale(.921,4) @ Matrix.Translation((0,-.016,.952)) @ o.matrix_world)
o.parent=None;o.matrix_world=Matrix.Identity(4)
groups={v.name.split(':')[-1]:o.vertex_groups.new(name=v.name) for v in arm.data.bones}
import bmesh
bm=bmesh.new();bm.from_mesh(o.data)
bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.0002)
bm.to_mesh(o.data);bm.free()
adj=[[] for i in o.data.vertices]
for e in o.data.edges:
 i,j=e.vertices;adj[i].append(j);adj[j].append(i)
arms=set()
for sign in [-1,1]:
 candidates=[v for v in o.data.vertices if .67<v.co.z<1.1]
 start=max(candidates,key=lambda v:sign*v.co.x).index
 todo=[start];arms.add(start)
 for i in todo:
  for j in adj[i]:
   if j not in arms and .65<o.data.vertices[j].co.z<1.18 and sign*o.data.vertices[j].co.x>.181:arms.add(j);todo.append(j)
print('ARMS',len(arms))
for v in o.data.vertices:
 x,y,z=v.co;s=1 if x>0 else -1;side='Left' if s>0 else 'Right';a=abs(x)
 if v.index in arms or (.65<z<1.45 and a>.219) or (1.18<=z<1.45 and a>.174):
  d=max(0,1.43-z)
  v.co.x+=s*d*.56;v.co.z+=d*.21
  bands=[(.68,side+'Hand'),(.97,side+'ForeArm'),(1.23,side+'Arm'),(1.47,side+'Shoulder')]
 elif z<.98:
  bands=[(.09,side+'Foot'),(.31,side+'Leg'),(.45,side+'Leg'),(.61,side+'UpLeg'),(.84,side+'UpLeg'),(.97,'Hips')]
 else:bands=[(.98,'Hips'),(1.12,'Spine'),(1.26,'Spine1'),(1.39,'Spine2'),(1.49,'Neck'),(1.55,'Head')]
 for (lo,k),(hi,l) in zip([(-10,bands[0][1])]+bands,bands+[(10,bands[-1][1])]):
  if lo<=z<hi:
   t=(z-lo)/(hi-lo)
   for key,w in [(k,1-t),(l,t)]:groups[key].add([v.index],w,'ADD')
   break
o.parent=arm;o.matrix_parent_inverse=arm.matrix_world.inverted();o.modifiers.new('Rig','ARMATURE').object=arm
b.context.scene.frame_set(1)
b.ops.export_scene.gltf(filepath=os.path.abspath('game/assets/crew.glb'),export_animation_mode='ACTIONS',export_frame_range=False,export_image_format='JPEG',export_jpeg_quality=83,export_force_sampling=True)
