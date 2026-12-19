import bpy as b,glob,os,json,collections,numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
for num,pat in enumerate(['maze','snow','town','de-r','slum','de-c','cs-a']):
 f=glob.glob('src/'+pat+'*/source/*')[0]
 b.ops.wm.read_factory_settings(use_empty=True)
 if f.endswith('glb'):
  import shutil; shutil.copyfile(f,'/tmp/hd/'+str(num)+'.glb');continue
 else:b.ops.import_scene.fbx(filepath=f)
 for m in b.data.materials:
  if not m.use_nodes:continue
  bs=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
  if not bs:continue
  for socket in ['Alpha','Metallic','Roughness','Normal','Emission Color']:
   for link in list(bs.inputs[socket].links):m.node_tree.links.remove(link)
  bs.inputs['Alpha'].default_value=1;bs.inputs['Metallic'].default_value=0;bs.inputs['Roughness'].default_value=1
  bs.inputs['Emission Strength'].default_value=0
  if not f.endswith('glb'):
   files=glob.glob('src/'+pat+'*/textures/*')
   key={'Terrain1_scene51':'5_material_1','CHS_equip':'items_01_d','CHS_walls_EXT_02_NM':'CHS_walls_EXT_02','CHS_water_shadow':'CHS_water','m_items_01':'items_01_d'}.get(m.name,m.name)
   img=next(x for x in files if os.path.basename(x).lower()==key.lower()+'.png')
   tx=m.node_tree.nodes.new('ShaderNodeTexImage');tx.image=b.data.images.load(os.path.abspath(img),check_existing=True)
   m.node_tree.links.new(tx.outputs[0],bs.inputs[0])
 b.ops.export_scene.gltf(filepath='/tmp/hd/'+str(num)+'.glb',export_animations=False,export_image_format='AUTO',export_cameras=False,export_lights=False)
