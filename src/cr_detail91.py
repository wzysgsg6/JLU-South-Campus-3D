"""Local high-detail sub-scene. Read the F91 buffers only. Coordinate system is Blender Z-up, GLB Y-up."""
from cr_log import *
import base64,hashlib,struct,sys,numpy as np,psutil
from cr_walk import pathset
fast=dest/'F91_可漫游版'
base=pathset('91')
data=jobpath('web91')
hd=read(jobpath('web91r')/'raw91.json')
assert hd['master']==read(jobpath('v91')/'native_qa.json')['file_hash'] and sha(data/'raw91.npz')==hd['mesh']
assets=np.load(data/'raw91.npz',allow_pickle=False)
light=next(iter(hd['sun'].values()))
def mem():
 assert psutil.virtual_memory().available>11.25*2**30
 assert not any((p.info['name']or'').lower()=='blender.exe'for p in psutil.process_iter(['name']))
def compact(o):return json.dumps(o,ensure_ascii=False,separators=(',',':'),allow_nan=False)
def pad(b,v=b'\0'):return b+v*((-len(b))%4)
def fromGL(b):
 assert b[:4]==b'glTF'and struct.unpack_from('<II',b,4)==(2,len(b));n=struct.unpack_from('<I',b,12)[0]
 return json.loads(b[20:20+n]),memoryview(b)[28+n:]
def arr(d,b,a):
 ac=d['accessors'][a];bv=d['bufferViews'][ac['bufferView']]
 v=np.frombuffer(b,dtype={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[ac['componentType']],offset=bv.get('byteOffset',0)+ac.get('byteOffset',0),count=ac['count']*dict(VEC2=2,VEC3=3,VEC4=4,SCALAR=1)[ac['type']])
 return v.reshape(ac['count'],-1)
def fmt(h,key):
 name=hd['items'][str(h)]['materials'][int(key)]
 return name
def pbr(name):
 m=hd['materials'][name];nodes=list(m['nodes'].values())
 bs=next((x for x in nodes if x['kind']=='BSDF_PRINCIPLED'),None)
 inputs={k:v for k,v,links in bs['inputs']}if bs else{}
 c=inputs.get('Base Color',m['color'])[:3];r=inputs.get('Roughness',m['rough']);metal=inputs.get('Metallic',m['metal'])
 ramps=[x['colors']for x in nodes if x['kind']=='VALTORGB']
 if ramps and len(ramps[0])==2 and not any(k in name for k in ('反射','幕墙')):c=np.mean([x[1][:3]for x in ramps[0]],axis=0).tolist()
 pattern='';period=1.;amp=0.
 tags=' '.join(str(x.get('image',''))+' '+x.get('group','')for x in nodes)
 for tok,tex,scale,amplitude in [('concrete_pavement_02','pave',4.6,.53),('aerial_asphalt','tar',8.2,.84),('granite_tile','stone',1.8,.33),('concrete_wall','wall',1.8,.43),('white_plaster','wall',1.8,.28),('leafy_grass','grass',2.,.84)]:
  if tok in tags:pattern,period,amp=tex,scale,amplitude;break
 if pattern in ('pave','tar'):
  for q in nodes:
   if q.get('op')=='SCALE':
    for k,t,v in q['inputs']:
     if k=='Scale' and t and t>0 and not v:period=round(1./t,4)
 if name.startswith('清湖 | 西侧草面'):
  c=[.118,.173,.038];pattern='grass';period=2.;amp=.82;r=.87
 isGlass=any(s in name for s in ('玻璃','外窗反射','幕墙'))and '乳白'not in name
 if isGlass:pattern='';amp=0.
 vertical=period
 for n in nodes:
  if n.get('group')in hd['groups']:
   g=hd['groups'][n['group']]
   vec=next(x['inputs'][1][1]for x in g.values() if x['kind']=='VECT_MATH')
   period=round(1/vec[0],5);vertical=round(1/vec[2],5)
   for key,v,links in n['inputs']:
    if key=='Tint'and v is not None and not links:c=v[:3]
 return dict(name=name,vertical=vertical,base=[round(float(min(1,max(.001,i))),6)for i in c],rough=round(r,5),metal=round(metal,5),tex=pattern,period=period,amp=amp,glass=isGlass)
maps={'stone':['granite_tile_03_diff_1k.jpg','granite_tile_03_nor_gl_1k.jpg','granite_tile_03_rough_1k.jpg'],
      'wall':['concrete_wall_004_diff_1k.jpg','concrete_wall_004_nor_gl_1k.jpg','concrete_wall_004_rough_1k.jpg'],
      'pave':['concrete_pavement_02_Diffuse.jpg'],'tar':['aerial_asphalt_01_Diffuse.jpg'],'grass':['leafy_grass_Diffuse.jpg']}
class Packet:
 def __init__(self):
  self.b=bytearray()
  self.doc={'asset':{'version':'2.0','generator':'JLU F91 · K 区实物近景','copyright':'Original JLU Campus Blender © ZhangKX5522 CC BY 4.0, adaptation. Texture sources Poly Haven CC0.'},'scenes':[dict(nodes=[])],'scene':0,'extras':dict(sun=light,master=hd['master'],base=sha(base/'south.glb'))}
  for k in ['bufferViews','accessors','materials','meshes','nodes','textures','images']:self.doc[k]=[]
  self.mat={};self.tex={};self.proof={};self.hidden={};self.ledger={};self.ground_ix=[]
 def add(self,k,row):
  n=len(self.doc[k]);self.doc[k].append(row);return n
 def block(self,b):
  offset=len(self.b);self.b.extend(pad(b))
  return self.add('bufferViews',dict(buffer=0,byteOffset=offset,byteLength=len(b)))
 def array(self,x,fmt,position=False):
  z=np.asarray(x,dtype=fmt)
  t=dict(bufferView=self.block(z.tobytes()),componentType={'<f4':5126,'<u4':5125,'<u2':5123}[fmt],count=len(z),type='SCALAR'if z.ndim==1 else 'VEC'+str(z.shape[1]))
  if position:t.update(min=z.min(0).tolist(),max=z.max(0).tolist())
  return self.add('accessors',t)
 def load(self,n):
  if n not in self.tex:
   src=read(here/'texture_support.json')['evidence'][n];p=data/n
   assert src[0]==sha(p)==hd['textures'][n]['sha']
   self.proof[n]=src
   i=self.add('images',dict(name=n,mimeType='image/jpeg',bufferView=self.block(p.read_bytes())))
   self.tex[n]=self.add('textures',dict(name=n,source=i))
  return self.tex[n]
 def surface(self,name):
  if name in self.mat:return self.mat[name]
  p=pbr(name);mr=dict(baseColorFactor=p['base']+[1.],metallicFactor=p['metal'],roughnessFactor=p['rough'])
  material=dict(name=name,doubleSided=True,pbrMetallicRoughness=mr,extras=p)
  if p['tex']:
   # In the standalone glTF use white-balanced reflectance multiplier. The software viewer evaluates Tint independently.
   mr['baseColorFactor']=[round(min(1.,q*1.65),5)for q in p['base']]+[1.]
   tex=[self.load(n)for n in maps[p['tex']]]
   mr['baseColorTexture']=dict(index=tex[0])
   if len(tex)>1:
    material['normalTexture']=dict(index=tex[1],scale=.42)
    p['roughImage']=tex[2]
    # Roughness source is monochrome, not metallic-roughness channel packed.
  j=self.add('materials',material)
  self.mat[name]=j
  return j
 def layer(self,label,groups,kind):
  prim=[];total=0
  for name,g in groups.items():
   tri=np.asarray(g,dtype='f').reshape(-1,3,3)
   m=self.surface(name);p=self.doc['materials'][m]['extras']
   N=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
   ok=np.linalg.norm(N,axis=1)>1.e-8
   if not ok.any():continue
   tri,N=tri[ok],N[ok]
   dirs=np.argmax(abs(N),axis=1);v=tri.reshape(-1,3)
   uv=v[:,:2].copy();x=np.repeat(dirs==0,3);y=np.repeat(dirs==1,3);uv[x,:]=v[x,1:];uv[y,1]=v[y,2]
   uv/=p['period'];uv[:,1]*=-1;uv[x|y,1]*=p['period']/p['vertical']
   # Split at projection-axis seams. Retain all actual subcentimetre relief.
   v=np.column_stack([v[:,0],v[:,2],-v[:,1],uv]).astype('<f4')
   _,idx,inv=np.unique(np.ascontiguousarray(v).view('V20').ravel(),return_index=True,return_inverse=True)
   v=v[idx];i=inv.ravel();total+=len(i)//3
   attr=dict(POSITION=self.array(v[:,:3],'<f4',True),TEXCOORD_0=self.array(v[:,3:],'<f4'))
   prim.append(dict(attributes=attr,indices=self.array(i,'<u2'if len(v)<65535 else'<u4'),material=m,mode=4))
  if not prim:return
  mesh=self.add('meshes',dict(name=label,primitives=prim,extras=dict(kind=kind,triangles=total)))
  self.doc['scenes'][0]['nodes'].append(self.add('nodes',dict(name=label,mesh=mesh)))
  self.ledger[label]=total
 def native(self,k,mask):
  t=assets['t'+k][mask];slot=assets['m'+k][mask];v=assets['v'+k]
  self.layer(hd['items'][k]['name'],{fmt(k,s):v[t[slot==s]]for s in np.unique(slot)},'native')
 def hide(self,layer,ids):
  now=self.hidden.setdefault(str(layer),set());ids=set(map(int,ids))
  assert not (ids&now),(layer,len(ids&now));now.update(ids)
 def streets(self):
  # Material assignments for actual F91 street primitives, retaining index-walk topology.
  raw=np.load(base/'local.npz')
  names={(211,199,173):'火烧花岗岩',(104,116,122):'柏油细骨料',(200,135,114):'红陶步道',(240,238,224):'道路标线',(242,194,99):'交通黄',(186,185,175):'路缘 · 细凿花岗岩'}
  for layer in (0,1,42):
   v,c,t=[raw[k+str(layer)]for k in 'pci'];t=t.reshape(-1,3);group={};V=v[t]
   lo=V[:,:,:2].min(1);hi=V[:,:,:2].max(1)
   take=((lo[:,0]<-1188)&(hi[:,0]>-1441)&(lo[:,1]<1288)&(hi[:,1]>1075))|((lo[:,0]<-1322)&(hi[:,0]>-1502)&(lo[:,1]<1075)&(hi[:,1]>855))
   skip=list(self.hidden.get(str(layer),[]));take[skip]=False
   ix=np.flatnonzero(take)
   if layer==0:group[fmt('turf',0)]=V[ix];self.hide(0,ix);self.ground_ix.extend([[0,int(i)]for i in ix])
   else:
    from units31.trees.review91 import ground
    for name,sel in ground.groups(layer,ix).items():
     group[name]=V[sel];self.hide(layer,sel)
     self.ground_ix.extend([[layer,int(i)]for i in sel if np.linalg.norm(np.cross(V[i,1]-V[i,0],V[i,2]-V[i,0]))>1.e-8])
   self.layer(['原位草坪','原位道路与铺装','门前铺地与嵌条'][(0,1,42).index(layer)],group,'ground')
 def encode(self):
  self.doc['extras']['sourceFaces']=self.array(np.array(self.ground_ix).ravel(),'<u4')
  self.doc['extras']['hide']={k:self.array(np.array(sorted(v)),'<u4')for k,v in self.hidden.items()}
  self.doc['buffers']=[dict(byteLength=len(self.b))]
  head=pad(compact(self.doc).encode(),b' ')
  return struct.pack('<4sIIII',b'glTF',2,28+len(head)+len(self.b),len(head),0x4e4f534a)+head+struct.pack('<II',len(self.b),0x004e4942)+self.b
def detail():
 from units31.trees.review91 import mask
 mem();s=Packet();hi=mask.high(assets)
 hi[235]=hi[235][(hi[235]<23864)|(hi[235]>=23884)]
 for k,ids in hi.items():s.native(str(k),ids)
 for i,sel in mask.masks_for(hi).items():s.hide(i,np.flatnonzero(sel))
 print('Native',s.ledger,flush=True)
 s.streets()
 assert sum(m["extras"]["triangles"] for m in s.doc["meshes"] if m["extras"]["kind"]=="ground")==len(s.ground_ix)
 bits=s.encode();d,b=fromGL(bits);assert d['buffers'][0]['byteLength']==len(b)
 original,p=fromGL((base/'south.glb').read_bytes());raw=np.load(base/'local.npz')
 for ix,key in d['extras']['hide'].items():
  m=original['meshes'][int(ix)]['primitives'][0]
  actual=arr(original,p,m['indices']).ravel();assert np.array_equal(actual,raw['i'+ix].ravel())
  pp=arr(original,p,m['attributes']['POSITION'])[:,[0,2,1]];pp[:,1]*=-1
  err=np.max(abs(pp-raw['p'+ix]));assert err<.00015,(ix,err)
  assert np.max(arr(d,b,key))<len(actual)//3
 for m in d['meshes']:
  for t in m['primitives']:
   v=arr(d,b,t['attributes']['POSITION']);i=arr(d,b,t['indices'])
   assert np.isfinite(v).all()and len(i)%3==0 and i.max()<len(v)
   assert t['material']<len(d['materials'])and len(arr(d,b,t['attributes']['TEXCOORD_0']))==len(v)
 for i in d['images']:
  bv=d['bufferViews'][i['bufferView']];offset=bv['byteOffset']
  assert hashlib.sha256(b[offset:offset+bv['byteLength']]).hexdigest()==s.proof[i['name']][0]
 print('PKT',len(bits),len(s.mat),len(s.tex),s.ledger,{k:len(q)for k,q in s.hidden.items()})
 return bits,dict(master=hd['master'],geometry=hd['mesh'],glb=hashlib.sha256(bits).hexdigest(),bytes=len(bits),triangles=s.ledger,sun=light,materials=list(s.mat),removed={k:len(q)for k,q in s.hidden.items()},images=s.proof)
def generate(version):
 payload,info=detail();folder=here/('cr_K'+version);folder.mkdir(exist_ok=True)
 f=folder/'K.glb'
 if not f.exists():
  with f.open('xb')as w:w.write(payload)
 assert sha(f)==info['glb']
 note(folder/'K.json',compact(info));print(info['glb'])
if __name__=='__main__':generate(sys.argv[1])
