include('utils3')
assert sc['cr_stage']==91 and mode=='tune'and argv==['cr_grove91']
def probeGrove91():
 f=jobs/'da31_cr_F91/master.blend'
 assert f.resolve()==Path(db.filepath).resolve()and sha(f)=='299772d3d64a6a979ab064a70ecc3b690da904cebb25db95a35694d53567a1ea'
 in0=read(jobs/'da31_br_export/live.json')['objects'];mesh={};mat={};obj={};env={};refs={}
 def nodes(t):
  if t is None:return {}
  res={}
  for n in t.nodes:
   def socket(i):
    if i.type in ('RGBA','VECTOR')and hasattr(i,'default_value'):return list(i.default_value)
    elif i.type in ('VALUE','INT','BOOLEAN')and hasattr(i,'default_value'):return float(i.default_value)
   row=dict(kind=n.type,inputs=[[i.name,socket(i),[[k.from_node.name,k.from_socket.name]for k in i.links]]for i in n.inputs if i.is_linked or i.enabled])
   if n.type=='RGB':row['rgb']=list(n.outputs[0].default_value)
   if n.type=='VALTORGB':row['colors']=[[l.position,list(l.color)]for l in n.color_ramp.elements]
   if n.type in ('TEX_IMAGE','TEX_ENVIRONMENT')and n.image:row['image']=n.image.name
   if n.type=='GROUP'and n.node_tree:row['group']=n.node_tree.name
   if n.type=='MATH' or n.type=='VECT_MATH':row['op']=n.operation
   res[n.name]=row
  return res
 def meshes(key,o,evaluate,geo):
  e=o.evaluated_get(dg)if evaluate else o;m=e.data;M=np.array(e.matrix_world)
  obj[key]=dict(name=o.name,matrix=M.tolist(),materials=[l.name if l else None for l in m.materials],faces=len(m.polygons),tris=len(m.loop_triangles),points=len(m.vertices))
  for ma in m.materials:
   if ma and ma.name not in mat:mat[ma.name]=dict(color=list(ma.diffuse_color),rough=ma.roughness,metal=ma.metallic,nodes=nodes(ma.node_tree))
  if geo:
   V=coords(m);tri=m.loop_triangles;T=np.empty((len(tri),3),'i');I=np.empty(len(tri),'i')
   tri.foreach_get('vertices',T.ravel());tri.foreach_get('material_index',I)
   mesh['v'+key]=(V@M[:3,:3].T+M[:3,3]).astype('f')if evaluate else V
   mesh['t'+key]=T;mesh['m'+key]=I.astype('u2')
 dg=bpy.context.evaluated_depsgraph_get()
 co=db.collections[read(jobs/'da31_br_F61/crowns.json')['template']]
 for o in co.objects:
  k=o['br_template']
  if k in (0,1,2,6,7,19,20,21,22,34,35):meshes('r'+str(k),o,False,True)
 for name in list(mat):
  for n in list(mat[name]['nodes'].values()):
   if n.get('group')and n['group']not in refs:refs[n['group']]=nodes(db.node_groups[n['group']])
 for o in sc.objects:
  if o.type=='LIGHT'and not o.hide_render and o.data.type=='SUN':
   env[o.name]=dict(energy=o.data.energy,angle=o.data.angle,direction=np.asarray(o.matrix_world,float)[:3,2].tolist(),color=list(o.data.color))
 images={}
 npz=job/'grove91.npz'
 np.savez(npz,**mesh)
 dump(job/'grove91.json',json.loads(json.dumps(dict(master=sha(f),mesh=sha(npz),items=obj,materials=mat,world=nodes(sc.world.node_tree),sun=env,textures=images,groups=refs),default=lambda x:x.tolist())))
 print('WEB91',len(obj),len(mat),len(images),env,flush=True)
probeGrove91()
