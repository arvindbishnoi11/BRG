import bpy as b,glob,os,numpy as np
from mathutils import Vector,Matrix
b.ops.wm.read_factory_settings(use_empty=True)
for i,name in enumerate(['M4A1 Rifle.fbx','scar heavy.fbx','HK-MP5.fbx','m1014.fbx','SVD.fbx','DesertEagle.fbx']):
 before=set(b.data.objects)
 b.ops.import_scene.fbx(filepath=glob.glob('src/guns/**/'+name,recursive=True)[0])
 obs=[o for o in b.data.objects if o not in before and o.type=='MESH']
 b.ops.object.select_all(action='DESELECT')
 for o in obs:
  mat=o.matrix_world.copy();o.parent=None;o.matrix_world=mat;o.select_set(True);o.data.materials.clear()
 b.context.view_layer.objects.active=obs[0]
 if len(obs)>1:b.ops.object.join()
 o=obs[0];o.name='Weapon'+str(i)
 b.ops.object.transform_apply(location=True,rotation=True,scale=True)
 p=np.array([v.co for v in o.data.vertices]);size=np.ptp(p,0)
 inds=np.argsort(size);m=np.eye(3)[[inds[0],inds[2],inds[1]]];m[0]*=np.linalg.det(m)
 o.data.transform(Matrix(m.tolist()).to_4x4() @ Matrix.Scale([.91,.94,.62,1.01,1.18,.32][i]/max(size),4) @ Matrix.Translation(-Vector((p.min(0)+p.max(0))/2)))
 if len(p)>5000:
  mod=o.modifiers.new('LOD','DECIMATE');mod.ratio=5000/len(p);b.ops.object.modifier_apply(modifier=mod.name)
 print('GUN',name,len(p),size)
b.ops.export_scene.gltf(filepath=os.path.abspath('game/assets/guns.glb'),export_animations=False,export_materials='NONE')
