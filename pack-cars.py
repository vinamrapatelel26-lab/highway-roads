"""Build compact v11 car scripts from v10 source, Swift GLB and City GLB. Requires NumPy."""
import base64, gzip, hashlib, json, re, struct, sys
from pathlib import Path
import numpy as np

source = Path(sys.argv[1])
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
        dtype={5126:'<f4',5125:'<u4'}[a['componentType']]
        assert doc['bufferViews'][a['bufferView']].get('byteStride',4*n)==4*n
        return np.frombuffer(original(a['bufferView']),dtype,a['count']*n,a.get('byteOffset',0)).reshape(-1,n)
    def save(arr):
        n=arr.shape[1]
        attrs.append(dict(bufferView=block(arr.tobytes()),count=len(arr),componentType=5123 if n==1 else 5126,
                          type={1:'SCALAR',2:'VEC2',3:'VEC3'}[n],min=arr.min(0).tolist(),max=arr.max(0).tolist()))
        return len(attrs)-1
    # Only base colour maps are sampled by the game. Preserve their exact bytes.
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
                images.append(dict(bufferView=block(original(img['bufferView'])),mimeType=img['mimeType']))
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

cars=[]
for i,name in enumerate(['swift','m4','rs7','city2017','gt3','thar','fortuner']):
    if i in (0,3):
        raw=Path(sys.argv[2 if i==0 else 3]).read_bytes()
    else:
        files=[source/(name+suffix) for suffix in ['.part1.js','.js']]
        payload=''.join(re.search('[A-Za-z0-9+/=]{500,}',f.read_text('utf8'))[0] for f in files if f.exists())
        raw=base64.b64decode(payload,validate=True)
    assert hashlib.sha256(raw).hexdigest() in (root/'CREDITS.md').read_text('utf8')
    glb=compact(raw)
    packed=gzip.compress(glb,compresslevel=6,mtime=0)
    script=('carPackage('+str(i)+',"'+base64.b64encode(packed).decode()+'");\n').encode()
    digest=hashlib.sha256(script).hexdigest()
    filename=f'{name}.{digest[:12]}.js'
    (root/filename).write_bytes(script)
    cars.append(dict(file=filename,size=len(script),digest=digest))
    print(name,len(raw),len(glb),len(packed),len(script))
(root/'cars.js').write_text('const carFiles='+json.dumps(cars,indent=2)+';\n',encoding='utf8',newline='\n')
