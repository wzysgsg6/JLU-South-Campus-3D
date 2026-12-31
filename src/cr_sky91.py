assert sc['cr_stage']==91 and mode=='tune'and argv==['cr_sky91']
assert Path(db.filepath).resolve()==(jobs/'da31_cr_F91/master.blend').resolve()
def readsky91():
 w=sc.world.node_tree;rot=w.nodes['Vector Rotate'];i=w.nodes['Environment Texture'].image
 assert i.name=='kloofendal_48d_partly_cloudy_puresky_2k.hdr'
 p=job/i.name
 with p.open('xb')as f:f.write(i.packed_file.data)
 assert sha(p)=='5244534e9cf5b606f2ff513aa00ddb161b0a4826ffd88a0d3bd03ac29247d198'
 info=dict(name=i.name,sha=sha(p),rotation=rot.rotation_type,inverted=rot.invert,angle=rot.inputs['Angle'].default_value,color=i.colorspace_settings.name,size=list(i.size),projection=w.nodes['Environment Texture'].projection)
 print('SKY91',info,flush=True);dump(job/'sky91.json',info)
readsky91()
