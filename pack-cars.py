"""Build compact v13 car scripts from the original GLBs. Requires NumPy and Pillow."""
import base64, gzip, hashlib, json, re, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image
import io


root = Path(__file__).resolve().parent
def encode(obj):
    return json.dumps(obj, separators=(',', ':')).encode()
def compact(glb):
    size = struct.unpack_from('<I', glb, 12)[0]
    doc = json.loads(glb[20:20+size])
    data = memoryview(glb)[28+size:]
    output, views, attrs, textures, images = bytearray(), [], [], [], []
    def block(raw):
        output.extend(b'\0'*(-len(output)%4))
        views.append(dict(buffer=0,byteOffset=len(output),byteLength=len(raw)))
        output.extend(raw)
        return len(views)-1
    def original(i):
        v=doc['bufferViews'][i]
        start=v.get('byteOffset',0)
        return data[start:start+v['byteLength']]
    def array(i):
        a=doc['accessors'][i]
        n={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
        dtype={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]
        assert doc['bufferViews'][a['bufferView']].get('byteStride',np.dtype(dtype).itemsize*n)==np.dtype(dtype).itemsize*n
        return np.frombuffer(original(a['bufferView']),dtype,a['count']*n,a.get('byteOffset',0)).reshape(-1,n)
    def save(arr):
        n=arr.shape[1]
        attrs.append(dict(bufferView=block(arr.tobytes()),count=len(arr),componentType=5123 if n==1 else 5126,
                          type={1:'SCALAR',2:'VEC2',3:'VEC3'}[n],min=arr.min(0).tolist(),max=arr.max(0).tolist()))
        return len(attrs)-1
    # Only the base colour maps are sampled.
    used={}
    materials=[]
    for m in doc['materials']:
        src=m.get('pbrMetallicRoughness',{})
        pbr={'baseColorFactor':src.get('baseColorFactor',[1]*4)}
        if 'baseColorTexture' in src:
            tex=doc['textures'][src['baseColorTexture']['index']]['source']
            if tex not in used:
                img=doc['images'][tex]
                used[tex]=len(images)
                raw=original(img['bufferView'])
                # Avoid multi-megabyte maps for details smaller than one pixel in the garage.
                if len(raw)>180000:
                    im=Image.open(io.BytesIO(raw)).convert('RGB')
                    im.thumbnail((768,768),Image.Resampling.LANCZOS)
                    tmp=io.BytesIO()
                    im.save(tmp,'JPEG',quality=88,optimize=True)
                    raw=tmp.getvalue()
                    img['mimeType']='image/jpeg'
                images.append(dict(bufferView=block(raw),mimeType=img['mimeType']))
                textures.append(dict(source=used[tex]))
            pbr['baseColorTexture']={'index':used[tex]}
        materials.append(dict(name=m.get('name',''),alphaMode=m.get('alphaMode','OPAQUE'),pbrMetallicRoughness=pbr))
    before=after=0
    for mesh in doc['meshes']:
        for p in mesh['primitives']:
            a=p['attributes']
            xyz=array(a['POSITION'])
            # Keep vertex positions exact. Merge only matching vertices, including seams.
            cols=[xyz]
            if 'NORMAL' in a: cols.append(np.round(array(a['NORMAL'])*4096)/4096)
            if 'TEXCOORD_0' in a and 'baseColorTexture' in materials[p['material']]['pbrMetallicRoughness']:
                cols.append(array(a['TEXCOORD_0']))
            v=np.ascontiguousarray(np.column_stack(cols),dtype='<f4')
            ix=array(p['indices']).ravel()
            title=doc['asset'].get('extras',{}).get('title','')
            rim=title.startswith('Huracan') and p['material'] in (24,25,28)
            if rim or title=='BMW_M5_CS' and p['material']==30:
                # Reduce dense wheel detail on the two V13 models.
                unit=np.ptp(xyz,axis=0).max()/(112 if rim else 76)
                _,first,remap=np.unique(np.rint(xyz/unit),axis=0,return_index=True,return_inverse=True)
                faces=remap.ravel()[ix].reshape(-1,3)
                faces=faces[(faces!=np.roll(faces,1,axis=1)).all(1)]
                _,indices=np.unique(np.sort(faces,axis=1),axis=0,return_index=True)
                ix=faces[indices].ravel()
                v=np.ascontiguousarray(v[first])
                xyz=v[:,:3]
            assert ix.max()<len(v)<=65535 and np.isfinite(v).all()
            _,first,remap=np.unique(v.view('V'+str(v.strides[0])).ravel(),return_index=True,return_inverse=True)
            order=first.argsort()
            indices=order.argsort()[remap.ravel()[ix]].astype('<u2')
            unique=v[first[order]]
            assert np.array_equal(unique[indices,:3],xyz[ix])
            before+=len(v)
            after+=len(unique)
            p['indices']=save(indices[:,None])
            p['attributes']={'POSITION':save(unique[:,:3])}
            if 'NORMAL' in a:p['attributes']['NORMAL']=save(unique[:,3:6])
            if cols[-1].shape[1]==2:p['attributes']['TEXCOORD_0']=save(unique[:,-2:])
    meta={k:doc[k] for k in ['asset','scene','scenes','nodes','meshes'] if k in doc}
    if images:meta.update(images=images,textures=textures)
    meta.update(materials=materials,accessors=attrs,bufferViews=views,buffers=[{'byteLength':len(output)}])
    output.extend(b'\0'*(-len(output)%4))
    js=encode(meta)
    js+=b' '*(-len(js)%4)
    binary=struct.pack('<4s4I',b'glTF',2,28+len(js)+len(output),len(js),0x4e4f534a)+js+struct.pack('<I4s',len(output),b'BIN\0')+output
    print('vertices',before,'->',after,end=' ')
    return binary

names=['scorpio','punch','creta','nano','carrier','m5cs','huracan']
files=['mahindra_scorpio','tata_punch_tropical_mist','hyundai_creta','tata_nano','indian_truck (1)','bmw_m5_cs','huracan_black-panthertm']
cars=json.loads((root/'cars.js').read_text('utf8').split('=',1)[1].strip().rstrip(';'))[:6]
for i,(name,filename) in enumerate(zip(names,files),6):
    raw=(Path(sys.argv[1])/(filename+'.glb')).read_bytes()
    assert hashlib.sha256(raw).hexdigest() in (root/'CREDITS.md').read_text('utf8')
    glb=compact(raw)
    packed=gzip.compress(glb,compresslevel=7 if i>=11 else 6,mtime=0)
    script=('carPackage('+str(i)+',"'+base64.b64encode(packed).decode()+'");\n').encode()
    digest=hashlib.sha256(script).hexdigest()
    filename=f'{name}.{digest[:12]}.js'
    (root/filename).write_bytes(script)
    cars.append(dict(file=filename,size=len(script),digest=digest))
    print(name,len(raw),len(glb),len(packed),len(script))
(root/'cars.js').write_text('const carFiles='+json.dumps(cars,indent=2)+';\n',encoding='utf8',newline='\n')
