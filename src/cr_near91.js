/* Street detail. All depth, camera control and walking collision remain with F91. */
const kd=(()=>{
 const UI=$('focusMode'),txt=$('focusLabel'),target=$('originalLens');
 const mapsByCell=new Map();let state='idle',option='auto',cache=null,task=null,active=false,last=0,readyMs=null,error='',zone=null,buffers=0,bytes=0,start=0,native=0,loadAt=0,trees=null,ms=[],sameLens=true;
 const loc=()=>mode!=='orbit'&&pose&&pose.z<55?(Math.hypot(pose.x+1298,pose.y-1177)<91?'gate':Math.hypot(pose.x+1412,pose.y-979)<93?'hall':null):null;
 const stat=()=>({state,mode:option,active,bytes,fpsMs:last,triangles:native,zone:active?'K':null,cell:active?zone:null,loadMs:readyMs,error,buffers,firstFrameMs:loadAt,timings:ms.slice(-20),nativeMaterials:cache?.mats.length||0,textures:cache?.layers||0,shadowBytes:mapsByCell.size*1536*1536*4,treeDetail:active&&options.trees?trees?.stats:null,lens:sameLens});
 function label(){
  let next=option==='off'?'全区快览':state==='failed'?'已回到快览 · 近景资源未加载':state==='loading'?'正在读取本地网格和材质':active?(zone==='gate'?'东门六柱':'晏湖长楼')+'  ·  三维近景':'进入东门或晏湖长楼后加载';
  if(txt.textContent!==next)txt.textContent=next;
  UI.setAttribute('aria-pressed',String(option==='auto'));target.setAttribute('aria-pressed',String(sameLens));
 }
 const nextFrame=()=>new Promise(r=>requestAnimationFrame(r));
 function readScript(file,hook){
  return new Promise((ok,bad)=>{
   const e=document.createElement('script');
   const clear=()=>{e.remove();delete window[hook]};
   window[hook]=(data,more)=>{ok([data,more]);clear()};
   e.onerror=()=>{clear();bad(Error('找不到 '+file))};e.src=new URL(file,location.href);document.head.append(e)
  })
 }
 function bin(s){let src=atob(s),b=new Uint8Array(src.length);for(let i=0;i<b.length;i++)b[i]=src.charCodeAt(i);return b}
 function unpack(u){
  const doc=new DataView(u.buffer);if(doc.getUint32(0,true)!==0x46546c67||doc.getUint32(8,true)!==u.length)throw Error('K GLB');
  const len=doc.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(u.subarray(20,20+len))),start=28+len;
  const att=i=>{let a=g.accessors[i],v=g.bufferViews[a.bufferView],T=({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType];return new T(u.buffer,start+(v.byteOffset||0),a.count*({SCALAR:1,VEC3:3,VEC2:2})[a.type])};
  const masks=new Map();for(const [k,i] of Object.entries(g.extras.hide)){
   const b=new Uint8Array(G[k].idx.length/3);for(let id of att(i)){if(id>=b.length)throw Error('快览层不匹配');b[id]=1}
   masks.set(+k,b);buffers+=b.byteLength
  }
  const zones=[],mats=g.materials.map(m=>m.extras);
  const n=g.meshes.reduce((i,m)=>i+m.extras.triangles,0);native=n;
  const normals=new Float32Array((n+1)*3),material=new Uint16Array(n+1),axis=new Uint8Array(n+1);
  let id=0;buffers+=normals.byteLength+material.byteLength+axis.byteLength;
  for(const m of g.meshes)for(const pr of m.primitives){
   const raw=att(pr.attributes.POSITION),p=new Float32Array(raw.length),t=att(pr.indices),rgb=new Uint32Array(t.length/3);
   for(let i=0;i<raw.length;i+=3){p[i]=raw[i];p[i+1]=-raw[i+2];p[i+2]=raw[i+1]}
   const buckets=new Map(),obj={idx:t,p,p2:new Float32Array(p.length),rgb};
   buffers+=p.byteLength*2+t.byteLength+rgb.byteLength;
   for(let f=0;f<t.length;f+=3){
    const a=t[f]*3,b=t[f+1]*3,c=t[f+2]*3,x=p[a],y=p[a+1],z=p[a+2],u=p[b]-x,v=p[b+1]-y,w=p[b+2]-z,h=p[c]-x,k=p[c+1]-y,l=p[c+2]-z;
    const nx=v*l-w*k,ny=w*h-u*l,nz=u*k-v*h,is=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
    id++;const j=id*3;normals[j]=nx*is;normals[j+1]=ny*is;normals[j+2]=nz*is;material[id]=pr.material;
    axis[id]=Math.abs(nx)>=Math.max(Math.abs(ny),Math.abs(nz))?0:(Math.abs(ny)>=Math.abs(nz)?1:2);
    rgb[f/3]=0x01000000|id;
    const ix=Math.floor((x+(u+h)/3)/20),iy=Math.floor((y+(v+k)/3)/20),key=ix*10000+iy;
    if(!buckets.has(key))buckets.set(key,{x:20*ix+10,y:20*iy+10,z:8,r:1,faces:[],g:obj});
    const tile=buckets.get(key);tile.faces.push(f);
    for(const i of [a,b,c])tile.r=Math.max(tile.r,Math.hypot(p[i]-tile.x,p[i+1]-tile.y,p[i+2]-tile.z))
   }
   for(const tile of buckets.values()){tile.faces=new Uint32Array(tile.faces);zones.push(tile)}
  }
  if(id!==n)throw Error('三角计数不一致');
  const imgs=g.images.map(i=>{const v=g.bufferViews[i.bufferView],off=start+v.byteOffset;return u.subarray(off,off+v.byteLength)});
  const original=new Uint32Array(n+1),gi=att(g.extras.sourceFaces);let slot=n+1-gi.length/2;for(let k=0;k<gi.length;k+=2)original[slot++]=G[gi[k]].rgb[gi[k+1]];buffers+=original.byteLength;
  return {original,zones,masks,mats,normals,material,axis,imgs,g,layers:imgs.length,sun:g.extras.sun,shadow:null};
 }
 async function atlas(a){
  const cvs=document.createElement('canvas'),cx=cvs.getContext('2d',{willReadFrequently:true,alpha:false});
  const packs=new Map();
  for(let j=0;j<a.mats.length;j++){
   let m=a.mats[j];if(!m.tex)continue;
   if(!packs.has(m.tex)){
    const material=a.g.materials[j],rgb=material.pbrMetallicRoughness.baseColorTexture.index;
    const n=m.tex==='pave'||m.tex==='tar'?1024:512;
    const img=async i=>{
     let d=a.imgs[a.g.textures[i].source],im=await createImageBitmap(new Blob([d],{type:'image/jpeg'}),{colorSpaceConversion:'none'});
     cvs.width=cvs.height=n;cx.imageSmoothingQuality='high';cx.drawImage(im,0,0,n,n);im.close();
     return cx.getImageData(0,0,n,n).data
    };
    const color=await img(rgb),nor=material.normalTexture?await img(material.normalTexture.index):null,rough=m.roughImage!=null?await img(m.roughImage):null;
    let avg=0;for(let z=0;z<color.length;z+=4)avg+=color[z]+2*color[z+1]+color[z+2];avg/=n*n*4;
    const b=new Uint8Array(n*n*4);buffers+=b.byteLength;
    for(let i=0;i<b.length;i+=4){
     b[i]=limit(Math.round((color[i]+color[i+1]*2+color[i+2])*32/Math.max(10,avg)),28,236);
     b[i+1]=nor?nor[i]:128;b[i+2]=nor?nor[i+1]:128;b[i+3]=rough?rough[i]:175
    }
    const maps=[{b,n}];
    for(let z=n;z>32;z>>=1){
     const d=maps[maps.length-1].b,t=new Uint8Array(z*z);buffers+=t.byteLength;
     for(let y=0;y<z;y+=2)for(let x=0;x<z;x+=2){
      let dst=y*z+x*2,src=(y*z+x)*4;
      for(let k=0;k<4;k++,src++)t[dst+k]=(d[src]+d[src+4]+d[src+z*4]+d[src+z*4+4]+2)>>2
     }
     maps.push({b:t,n:z>>1})
    }
    packs.set(m.tex,maps);await nextFrame()
   }
   m.tiles=packs.get(m.tex)
  }
  a.imgs=null;cvs.width=cvs.height=1
 }
 function sunMap(a,cell){
  const width=1536,scale=9.2,cx=cell==='gate'?-1298:-1413,cy=cell==='gate'?1177:979;
  const [sx,sy,sz]=a.sun.direction,r=sx/sz,k=sy/sz,offx=width*.5-cx*scale,offy=width*.5-cy*scale;
  const depth=new Float32Array(width*width);depth.fill(-90);
  function face(x0,y0,z0,x1,y1,z1,x2,y2,z2){
   if(Math.max(z0,z1,z2)<.12)return;
   x0=(x0-z0*r)*scale+offx;x1=(x1-z1*r)*scale+offx;x2=(x2-z2*r)*scale+offx;
   y0=(y0-z0*k)*scale+offy;y1=(y1-z1*k)*scale+offy;y2=(y2-z2*k)*scale+offy;
   const l=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),h=Math.min(width-1,Math.floor(Math.max(x0,x1,x2)));if(l>h)return;
   const lo=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),hi=Math.min(width-1,Math.floor(Math.max(y0,y1,y2)));if(lo>hi)return;
   let u=x1-x0,v=y1-y0,w=x2-x0,t=y2-y0,d=u*t-w*v;if(Math.abs(d)<.002)return;
   const a=t/d,b=-w/d,c=-v/d,e=u/d,zA=z1-z0,zB=z2-z0;
   for(let j=lo;j<=hi;j++){
    let s=(l-x0)*a+(j-y0)*b,q=(l-x0)*c+(j-y0)*e,ix=j*width+l;
    for(let i=l;i<=h;i++,s+=a,q+=c,ix++)if(s>=-.00001&&q>=-.00001&&s+q<=1.00001){
     const val=z0+zA*s+zB*q;if(depth[ix]<val)depth[ix]=val
    }
   }
  }
  for(let t of a.zones){
   if(Math.abs(t.x-cx)>t.r+115||Math.abs(t.y-cy)>t.r+115)continue;
   const p=t.g.p,ix=t.g.idx;
   for(let f of t.faces){const x=ix[f]*3,y=ix[f+1]*3,z=ix[f+2]*3;face(p[x],p[x+1],p[x+2],p[y],p[y+1],p[y+2],p[z],p[z+1],p[z+2])}
  }
  if(options.trees)for(let l=0;l<foliage.instances.length;l++){
   const p=foliage.instances[l];if(Math.abs(p[1]-cx)>102||Math.abs(p[2]-cy)>102)continue;
   const [v,t]=foliage.templates[p[0]][2],a=new Float32Array(v.length);
   for(let j=0;j<v.length;j+=3){a[j]=p[1]+v[j]*p[4]+v[j+1]*p[5];a[j+1]=p[2]+v[j]*p[6]+v[j+1]*p[7];a[j+2]=p[3]+v[j+2]*p[8]}
   for(let f=0;f<t.length;f+=3){const x=t[f]*3,y=t[f+1]*3,z=t[f+2]*3;face(a[x],a[x+1],a[x+2],a[y],a[y+1],a[y+2],a[z],a[z+1],a[z+2])}
  }
  return {depth,cell,width,r,k,scale,offx,offy,trees:options.trees}
 }

 function grove(meta,b){
  const by={},slot=new Map(),m=meta.positionScale;let stats={};
  for(const [k,v] of Object.entries(meta.byWeb)){
   by[k]=v.levels.map(q=>{
    const src=new Int16Array(b.buffer,q.vOff,3*q.nv),idx=new Uint16Array(b.buffer,q.iOff,3*q.nt),col=new Uint8Array(b.buffer,q.cOff,q.nt);
    return {src,idx,col,palette:v.palette}
   })
  }
  const rows=new Set(meta.rows);
  const pool=new Map();
  function prepare(thx,thy,dx,dy,fast){
   slot.clear();let cap=90000,draw=0,candidates=[];
   for(const i of rows){
    const a=foliage.instances[i];if(!a||!by[a[0]])continue;
    let x=a[1]-pose.x,y=a[2]-pose.y,z=a[3]-pose.z+5*a[8],dist=Math.sqrt(x*x+y*y);
    if(dist>64)continue;
    let d=(x*cy0+y*cy1)*cp+sp*z,r=8*a[8]+1;
    if(d+r<=near||Math.abs(ry0*x+ry1*y)>d*thx+r*dx||Math.abs(cp*z-sp*(x*cy0+y*cy1))>d*thy+r*dy)continue;
    candidates.push([i,dist])
   }
   // Use the same per-tree level at the same pose, retaining fuller foliage before admitting distant replacements.
   let remaining=candidates.length;
   for(let [i,d]of candidates.sort((a,b)=>a[1]-b[1])){
    remaining--;
    let a=foliage.instances[i],k=(d<12?0:d<25?1:2);
    while(k<3&&draw+by[a[0]][k].col.length>cap)k++;
    if(k<3)while(k>0&&draw+by[a[0]][k-1].col.length+remaining*5482<=cap)k--;
    if(k>2)continue;
    draw+=by[a[0]][k].col.length;
    let id=i+'-'+k;
    if(!pool.has(id)){
     let {src,idx,col,palette}=by[a[0]][k],p=new Float32Array(src.length),rgb=new Uint32Array(col.length);
     for(let j=0;j<src.length;j+=3){p[j]=a[1]+(src[j]*a[4]+src[j+1]*a[5])*m;p[j+1]=a[2]+(src[j]*a[6]+src[j+1]*a[7])*m;p[j+2]=a[3]+src[j+2]*a[8]*m}
     let [sx,sy,sz]=cache.sun.direction;
     for(let j=0;j<col.length;j++){
      let it=palette[col[j]],c=it.srgb,r=idx[3*j]*3,s=idx[3*j+1]*3,t=idx[3*j+2]*3,x=p[s]-p[r],y=p[s+1]-p[r+1],z=p[s+2]-p[r+2],f=p[t]-p[r],g=p[t+1]-p[r+1],h=p[t+2]-p[r+2];
      let nx=y*h-z*g,ny=z*f-x*h,nz=x*g-y*f,dot=(nx*sx+ny*sy+nz*sz)/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1),light=.85+Math.max(0,dot)*.43+it.mix*Math.max(0,-dot);
      rgb[j]=0xff000000|Math.min(255,c[0]*light)|Math.min(255,c[1]*light)<<8|Math.min(255,c[2]*light)<<16
     }
     const o={p,p2:new Float32Array(p.length),rgb,idx,vis:new Uint32Array(p.length/3),faces:Uint32Array.from(col,(_,j)=>j*3)};
     if(pool.size>25)pool.delete(pool.keys().next().value);pool.set(id,o)
    }
    slot.set(i,pool.get(id))
   }
   let bath=0;for(let s of pool.values())bath+=s.p.byteLength*2+s.vis.byteLength+s.rgb.byteLength+s.faces.byteLength;
   stats={rows:slot.size,triangles:draw,candidates:candidates.length,buffers:bath};
  }
  return {prepare,slot,get stats(){return stats}}
 }
 async function load(){
  if(task)return task;
  state='loading';start=performance.now();label();
  task=(async()=>{
   try{
    const [encoded,more]=await readScript('K/detail.js','loadK91');
    const raw=bin(encoded);bytes=raw.length;
    const a=unpack(raw);
    if(a.g.extras.master!=='299772d3d64a6a979ab064a70ecc3b690da904cebb25db95a35694d53567a1ea')throw Error('版本错误');
    if(more){
     const payload=bin(more.bin);bytes+=payload.length;buffers+=payload.byteLength;trees=grove(more.meta,payload)
    }
    await atlas(a);cache=a;
    for(const [k,v]of a.masks)G[k].skip91=v;
    state='ready';readyMs=performance.now()-start;label();paint()
   }catch(e){state='failed';error=String(e);active=false;label();console.error(e)}
  })();
  return task
 }
 async function setMode(x){
  if(x!=='auto'&&x!=='off')throw Error('mode');
  option=x;label();
  if(loc()&&x==='auto')await load();
  if(busy)cancelAnimationFrame(busy);busy=0;render(false);return stat()
 }
 function startFrame(){
  const area=loc();
  active=option==='auto'&&!!area&&state==='ready';zone=area;
  if(option==='auto'&&area&&state==='idle')load();
  if(active&&(!cache.shadow||cache.shadow.cell!==area||cache.shadow.trees!==options.trees)){
   const old=mapsByCell.get(area);
   cache.shadow=old&&old.trees===options.trees?old:sunMap(cache,area);
   mapsByCell.set(area,cache.shadow)
  }
  label()
 }
 function draw(thx,thy,dx,dy,fast){
  if(!active)return;
  for(let t of cache.zones){
   let v=xf(t.x,t.y,t.z),d=v[2],r=t.r;
   if(d+r<=near||d-r>viewFar||Math.abs(v[0])>d*thx+r*dx||Math.abs(v[1])>d*thy+r*dy)continue;
   renderTile(t.g,t.faces,fast)
  }
  if(trees&&options.trees)trees.prepare(thx,thy,dx,dy,fast)
 }
 // Non-filmic display transform, direct sunlight plus a diffuse sky term.
 const lut=new Uint8Array(8192);
 for(let i=0;i<lut.length;i++){let x=i/3072,w=x/(1+.59*x);lut[i]=Math.round(255*limit(w<=.00313?12.92*w:1.055*Math.pow(w,1/2.4)-.055,0,1))}
 function shade(fast){
  if(!active)return;
  const {normals,axis,material,mats,sun,shadow}=cache;
  const [sx,sy,sz]=sun.direction,sunE=sun.energy/Math.PI;
  const {scale,width:sw,depth,offx,offy,r,k}=shadow;
  const inv=1/fx, range=fast?1.4:1;
  let b=0;
  for(let y=0;y<H;y++){
   const vl=(H*.5-y)*inv,d=cp-vl*sp,z=sp+vl*cp;
   let sky=limit(z*1.05,0,1),skycol=0xff000000|(211-53*sky)|((224-33*sky)<<8)|((234-18*sky)<<16);
   for(let i=0;i<W;i++,b++){
    const token=buffer[b],iz=zBuf[b];
    if(!iz){buffer[b]=skycol;continue}
    if((token>>>24)!==1)continue;
    let id=token&0xffffff,j=id*3,ma=mats[material[id]],c=ma.base;
    let dist=1/iz,u=(i-W*.5)*inv,rx=cy0*d+ry0*u,ry=cy1*d+ry1*u;
    let x=pose.x+rx*dist,Y=pose.y+ry*dist,Z=pose.z+z*dist;
    let nx=normals[j],ny=normals[j+1],nz=normals[j+2],f=nx*rx+ny*ry+nz*z;
    if(f>0){nx=-nx;ny=-ny;nz=-nz;f=-f}
    const view=1/Math.sqrt(1+u*u+vl*vl);
    let mul=1,rough=ma.rough,ax=axis[id];
    if(ma.tiles&&dist<160){
     let p=ma.period,q=ma.vertical||p,tu=(ax===0?Y:x)/p,tv=-(ax===2?Y/p:Z/q),m=ma.tiles;
     const footprint=dist*inv*m[0].n/p*range/(.35-.65*f*view);
     let level=limit(Math.floor(Math.log2(Math.max(.65,footprint))),0,m.length-1),tex=m[level],D=tex.b,n=tex.n;
     const at=(((tu-Math.floor(tu))*n|0)+((tv-Math.floor(tv))*n|0)*n)*4;
     mul=1+ma.amp*(D[at]/128-1);
     if(!fast){
      let fa=(D[at+1]-128)/325,fb=(D[at+2]-128)/325;
      if(ax===0){ny+=fa;nz+=fb}else if(ax===1){nx+=fa;nz+=fb}else{nx+=fa;ny+=fb}
      rough=limit(rough+(D[at+3]-175)/680,.085,1)
     }
    }
    const nd=limit(nx*sx+ny*sy+nz*sz,0,1);
    let shadowFactor=1;
    if(nd>.01){
     let A=(x-Z*r)*scale+offx,B=(Y-Z*k)*scale+offy;
     if(A>=1&&A<sw-2&&B>=1&&B<sw-2){
      const ix=Math.floor(A),iy=Math.floor(B),o=iy*sw+ix,m=A-ix,n=B-iy,zz=Z+.026+.061*(1-nd);
      shadowFactor=(1-n)*((1-m)*(depth[o]<=zz)+m*(depth[o+1]<=zz))+n*((1-m)*(depth[o+sw]<=zz)+m*(depth[o+sw+1]<=zz))
     }
    }
    let oc=1;
    if(!fast&&i>5&&i<W-6&&y>5&&y<H-6&&dist<75){
     const ws=5*dist*inv,bias=dist*.001+ws*.4,min=1/(dist+ws*4),ix=5*W;
     let factor=0;
     for(let off=0;off<4;off++){
      let t=zBuf[b+(off===0?5:off===1?-5:off===2?ix:-ix)];
      if(t>min){let dz=dist-1/t;if(dz>bias&&dz<ws*5)factor+=1-dz/(ws*5)}
     }
     oc=1-.082*factor
    }
    let skyLight=oc*(.58+.12*nz),sunlight=shadowFactor*nd*sunE*.82;
    let metal=ma.metal,ndv=limit(-f*view,.005,1),spec=0;
    let rr=0,rg=0,rb=0;
    if(!fast||ma.glass){
     const hh=1/Math.sqrt(Math.max(.0001,2-2*view*(rx*sx+ry*sy+z*sz)));
     const hn=limit((nd+ndv)*hh,0,1),alpha=rough*rough,aa=alpha*alpha,den=hn*hn*(aa-1)+1;
     const F=.04+.76*metal+(.96-.76*metal)*Math.pow(1-ndv,5),K=(rough+1)*(rough+1)/8;
     spec=Math.min(1,nd*shadowFactor*aa*F*sunE/(4*den*den*(ndv*(1-K)+K)*(nd*(1-K)+K)+.001));
     if(ma.glass){
      const reflectZ=z*view+2*ndv*nz,ambient=limit(.46+reflectZ*1.02,.07,1);
      const amount=(.19+.42*F)*(1-.58*rough);
      rr=amount*(.13+.44*ambient);rg=amount*(.20+.53*ambient);rb=amount*(.17+.70*ambient);
     }
    }
    const a=mul*(1-.42*metal);
    const R=(c[0]*a*(skyLight*.93+sunlight)+spec+rr);
    const g=(c[1]*a*(skyLight+sunlight*.939)+spec+rg);
    const h=(c[2]*a*(skyLight*1.075+sunlight*.848)+spec+rb);
    let out=0xff000000|lut[Math.min(8191,R*3072)|0]|lut[Math.min(8191,g*3072)|0]<<8|lut[Math.min(8191,h*3072)|0]<<16;
    if(cache.original[id]&&dist>82){
     const old=cache.original[id],w=limit((dist-82)/38,0,1),v=1-w;
     out=0xff000000|((out&255)*v+(old&255)*w)|((((out>>8)&255)*v+((old>>8)&255)*w)<<8)|((((out>>16)&255)*v+((old>>16)&255)*w)<<16)
    }
    buffer[b]=out
   }
  }
 }
 function focal(old){
  const key=Number(stationKey?.slice(1));
  const mm={216:24,218:43,219:40,220:40,221:28,222:30,223:32};
  return sameLens&&loc()&&mm[key]?W*mm[key]/36*pose.zoom:old
 }
 function done(dt,quick){
  last=dt;if(!active)return;
  if(!loadAt)loadAt=performance.now()-start;
  ms.push([fastRound(dt),quick?1:0]);if(ms.length>54)ms.shift()
 }
 const fastRound=x=>Math.round(10*x)/10;
 UI.onclick=()=>setMode(option==='off'?'auto':'off');
 target.onclick=()=>{sameLens=!sameLens;label();paint()};
 window.campusDetail=Object.freeze({setMode,status:stat});
 label();
 return {startFrame,draw,shade,focal,done,get active(){return active},get trees(){return trees},orbit(){active=false;zone=null;label()}}
})();
