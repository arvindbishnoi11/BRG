import bpy as b,glob,os,json,collections,numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
for num,pat in enumerate(['maze','snow','town','de-r','slum','de-c','cs-a']):
 f=glob.glob('src/'+pat+'*/source/*')[0]
 b.ops.wm.read_factory_settings(use_empty=True)
 if f.endswith('glb'):b.ops.import_scene.gltf(filepath=f)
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
   img=next((x for x in files if m.name.lower().split('.')[0] in x.lower()),files[0])
   tx=m.node_tree.nodes.new('ShaderNodeTexImage');tx.image=b.data.images.load(os.path.abspath(img),check_existing=True)
   m.node_tree.links.new(tx.outputs[0],bs.inputs[0])
 verts=[];polys=[]
 for o in list(b.context.scene.objects):
  if o.type!='MESH':continue
  if any(m and 'sky' in m.name.lower() for m in o.data.materials) and len(o.data.materials)==1:
   b.data.objects.remove(o,do_unlink=True);continue
  n=len(verts);verts.extend(o.matrix_world@v.co for v in o.data.vertices);polys.extend([n+i for i in p.vertices] for p in o.data.polygons)
 tree=BVHTree.FromPolygons(verts,polys)
 pts=np.array(verts);mn=pts.min(0);mx=pts.max(0)
 x0=int(mn[0]);z0=int(-mx[1]);w=int((mx[0]-x0)*2);h=int((-mn[1]-z0)*2)
 floors={};hist=collections.Counter()
 for j in range(h):
  for i in range(w):
   x=x0+i*.5;z=z0+j*.5;y=mx[2]+1
   for k in range(12):
    hit,normal,_,d=tree.ray_cast((x,-z,y),(0,0,-1))
    if hit is None:break
    if abs(normal.z)>.69 and (not k or d>1.63):
     floors.setdefault(j*w+i,[]).append(hit.z);hist[round(hit.z*2)]+=1
    y=hit.z-.025
 mode=hist.most_common(1)[0][0]/2
 ground={}
 for q,v in floors.items():
  y=min(v,key=lambda y:abs(y-mode));x=x0+q%w*.5;z=z0+q//w*.5
  if any(tree.find_nearest((x,-z,y+t),.27)[0]!=None for t in [.38,.88,1.41]):continue
  ground[q]=round(y,2)
 clusters=[]
 while ground:
  q=next(iter(ground));c={q:ground.pop(q)};todo=[q]
  for u in todo:
   for v in [u-1,u+1,u-w,u+w]:
    if v in ground and abs(c[u]-ground[v])<.46 and abs(u%w-v%w)<=1:
     c[v]=ground.pop(v);todo.append(v)
  clusters.append(c)
 best=max(clusters,key=len)
 print('MAP',num,len(best),w,h,mode,hist.most_common(5),flush=True)
 json.dump([x0,z0,w,h,[best.get(i,None) for i in range(w*h)]],open('game/assets/'+str(num)+'.json','w'),separators=(',',':'))
 b.ops.export_scene.gltf(filepath=os.path.abspath('game/assets/'+str(num)+'.glb'),export_animations=False,export_image_format='JPEG',export_jpeg_quality=76,export_cameras=False,export_lights=False)
