'use strict';
// Offline glTF 2.0 static mesh reader. Only references into the embedded BIN chunk are allowed.
const replacements=new Map();
let pendingModel=null,sceneEnv;
const freightDraws=[];
const factoryInfo={12:'Huracan / SDC PERFORMANCE',11:'M5 CS / Es-star kings',0:'Swift / r34maxpro (GLB: jsa201077)',3:'2017 / dewa',4:'Porsche / ChevroletSS',6:'r34maxpro / jsa201077',7:'Tropical Mist / RahulD',8:'MattDoesBlender',9:'BumpkinCZ',10:'AFJAL ANSARI',1:'Competition / SRT Performance',2:'Low poly / Black Snow',5:'4x4 / MB_Mahesh'};
const builtCars=new Map();
function nodeMatrix(n){
 if(n.matrix)return n.matrix;
 let [x,y,z,w]=n.rotation||[0,0,0,1],[a,b,c]=n.scale||[1,1,1];
 return [(1-2*y*y-2*z*z)*a,2*(x*y+z*w)*a,2*(x*z-y*w)*a,0,
 2*(x*y-z*w)*b,(1-2*x*x-2*z*z)*b,2*(y*z+x*w)*b,0,
 2*(x*z+y*w)*c,2*(y*z-x*w)*c,(1-2*x*x-2*y*y)*c,0,...(n.translation||[0,0,0]),1]
}
// Yield only with the default VAO bound. Other frames can draw between chunks.
function loadCar(bytes,id,factory=false){
 const work=prepareCar(bytes,id,factory);
 let part;do{part=work.next()}while(!part.done);
 return part.value
}
async function streamGeometry(bytes,id){
 const work=prepareCar(bytes,id,true);
 let until=performance.now()+5;
 for(;;){
  const step=work.next();
  if(step.done)return step.value;
  if(performance.now()<until)continue;
  if(globalThis.scheduler?.yield)await scheduler.yield();
  else await new Promise(resolve=>setTimeout(resolve,1));
  until=performance.now()+5
 }
}
function* prepareCar(bytes,id,factory){
 const swift=factory&&id===0,cityCar=factory&&id===3,gt=factory&&id===4,scorpio=factory&&id===6;
 const bmw=factory&&id===1,audi=factory&&id===2,thar=factory&&id===5;
 const dv=new DataView(bytes),check=(p,msg='Invalid or unsupported GLB geometry.')=>{if(!p)throw Error(msg)};
 check(dv.getUint32(0,true)===0x46546c67&&dv.getUint32(4,true)===2&&dv.getUint32(16,true)===0x4e4f534a,'Choose a binary glTF 2.0 model.');
 const len=dv.getUint32(12,true),base=28+len;
 check(len<8000000&&dv.getUint32(base-4,true)===0x004e4942);
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,len)));
 check(!doc.extensionsRequired?.some(x=>/draco|meshopt|basisu/i.test(x))&&!doc.buffers.some(b=>b.uri),'Export a self-contained GLB with compression disabled.');
 let verts=0,tris=0,parts=[],lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x),seen=new Set();
 function view(i){
  const v=doc.bufferViews[i],start=base+(v.byteOffset||0);
  check(!v.buffer&&start>=base&&start+v.byteLength<=bytes.byteLength&&!v.extensions?.EXT_meshopt_compression);
  return {start,length:v.byteLength}
 }
 function attr(i,n){
  let a=doc.accessors[i],v=doc.bufferViews[a.bufferView],r=view(a.bufferView);
  const T=({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType];
  check(T&&!a.sparse&&a.type===['','SCALAR','VEC2','VEC3'][n]&&a.count>0&&Number.isInteger(a.count));
  let size=T.BYTES_PER_ELEMENT,offset=a.byteOffset||0,stride=(v.byteStride||size*n)/size;
  check(offset>=0&&stride>=n&&Number.isInteger(stride)&&offset+((a.count-1)*stride+n)*size<=r.length);
  let data=new T(bytes,r.start+offset,(a.count-1)*stride+n),factor=a.normalized?1/(2**(size*8)-1):1;
  return {data,stride,count:a.count,factor}
 }
 function* visit(i,parent,depth){
  check(!seen.has(i)&&seen.size<8192&&depth<100);seen.add(i);
  let node=doc.nodes[i],local=nodeMatrix(node);check(local.length===16);
  let t=local.map((_,i)=>{let r=i%4,c=i-r;return parent[r]*local[c]+parent[r+4]*local[c+1]+parent[r+8]*local[c+2]+parent[r+12]*local[c+3]});
  if(node.mesh!=null)for(let p of doc.meshes[node.mesh].primitives){
   if(cityCar&&node.name==='shadow_shadow_1Material_0')continue;
   check((p.mode??4)===4&&!p.extensions?.KHR_draco_mesh_compression,'Use uncompressed triangles.');
   const a=p.attributes,pos=attr(a.POSITION,3),norm=a.NORMAL==null?null:attr(a.NORMAL,3),uv=a.TEXCOORD_0==null?null:attr(a.TEXCOORD_0,2),idx=p.indices==null?null:attr(p.indices,1);
   let count=idx?idx.count:pos.count;
   verts+=pos.count;tris+=count/3;check(count%3===0&&verts<=1600000&&tris<=1000000&&parts.length<1024,'Model too complex. Simplify to under a million triangles.');
   check((!norm||norm.count===pos.count)&&(!uv||uv.count===pos.count));
   const vs=new Float32Array(pos.count*8),is=new Uint32Array(count);
   for(let k=0;k<count;k++){let index=idx?idx.data[k*idx.stride]:k;check(Number.isInteger(index)&&index>=0&&index<pos.count);is[k]=index}
   for(let k=0;k<pos.count;k++){
    if(!(k%8192))yield;
    const h=k*8,p=k*pos.stride,d=pos.data;
    for(let r=0;r<3;r++){
     const value=(t[r]*d[p]+t[r+4]*d[p+1]+t[r+8]*d[p+2])*pos.factor+t[r+12];
     lo[r]=min(lo[r],value);hi[r]=max(hi[r],value);vs[h+r]=value;
     if(norm){const q=k*norm.stride,u=norm.data;vs[h+3+r]=t[r]*u[q]+t[r+4]*u[q+1]+t[r+8]*u[q+2]}
    }
    if(uv){vs[h+6]=uv.data[k*uv.stride]*uv.factor;vs[h+7]=uv.data[k*uv.stride+1]*uv.factor}
   }
   if(!norm)for(let k=0;k<count;k+=3){
    let a=is[k]*8,b=is[k+1]*8,c=is[k+2]*8;
    for(let l=0;l<3;l++){let u=(l+1)%3,v=(l+2)%3,n=(vs[b+u]-vs[a+u])*(vs[c+v]-vs[a+v])-(vs[b+v]-vs[a+v])*(vs[c+u]-vs[a+u]);for(let j of [a,b,c])vs[j+3+l]+=n}
   }
   let m=doc.materials?.[p.material]||{},pbr=m.pbrMetallicRoughness||{},name=m.name||'',f=pbr.baseColorFactor||[1,1,1,1];
   let kind=bmw?p.material:/paint|bodywork|carbody/i.test(name)?2:/glass|window/i.test(name)?19:-1;
   if(audi)kind=p.material===0?2:p.material===10?19:p.material===13?7:100+p.material;
   if(thar)kind=p.material===29?19:200+p.material;

   // Separate material ranges keep wheel, glass and light behaviour specific to each GLB.
   if(swift)kind=/^wheels_/.test(node.name)?720:p.material===1?2:p.material===13?19:700+p.material;
   if(cityCar)kind=p.material===4?2:node.name==='kaca_Kaca_0'?19:/^rearLamp_/.test(node.name)?820:
    /^frontLamp_Lamp/.test(node.name)?821:/^spion_Lamp/.test(node.name)?822:800+p.material;
   if(gt)kind=[43,24].includes(p.material)?2:[52,53].includes(p.material)?19:p.material===41?7:500+p.material;
   if(factory&&id>=6){
    const k=p.material;
    kind=1000+(id-6)*100+k;
    if(scorpio)kind=k===2?2:k===3?19:k===9?7:kind;
    if(id===7)kind=k===72||k===0?2:k===12?19:kind;
    if(id===8)kind=k===3||node.name==='Object_12'?2:k===4?19:kind;
    if(id===12)kind=k===6?2:k===7||k===8?19:kind;
    if(id===11)kind=k===8?2:k===1?19:k===2||k===16?7:kind;
    if(id===9)kind=k===1?2:k===6?19:kind
   }
   parts.push({vs,is,kind,count,tint:f.slice(0,3).map(x=>Math.pow(clamp(x),.4545)),alpha:kind===19?.74:kind===7?.22:m.alphaMode==='BLEND'?clamp(f[3],.12,1):1,tex:uv?doc.textures?.[pbr.baseColorTexture?.index]?.source:null})
  }
  for(let c of node.children||[])yield* visit(c,t,depth+1)
 }
 for(let i of doc.scenes[doc.scene||0].nodes)yield* visit(i,nodeMatrix({}),0);
 const ext=lo.map((x,i)=>hi[i]-x),swap=ext[0]>ext[2],scale=fleet[id].l/max(ext[0],ext[2]);
 check(ext.every(x=>x>0&&isFinite(x))&&isFinite(scale),'The model needs a 3D vehicle body.');

 // Batch identical materials once at load time.
 if(factory){
  const buckets=new Map();
  for(const p of parts){
   const key=JSON.stringify([p.kind,p.tint,p.alpha,p.tex]);
   if(!buckets.has(key))buckets.set(key,[]);
   buckets.get(key).push(p)
  }
  parts=Array.from(buckets.values(),group=>{
   if(group.length===1)return group[0];
   const count=group.reduce((n,p)=>n+p.count,0),vs=new Float32Array(group.reduce((n,p)=>n+p.vs.length,0)),is=new Uint32Array(count);
   let v=0,k=0;
   for(let p of group){
    vs.set(p.vs,v);
    for(let i=0;i<p.count;i++)is[k++]=v/8+p.is[i];
    v+=p.vs.length
   }
   return {...group[0],vs,is,count}
  })
 }
 const model={parts:parts.sort((a,b)=>b.alpha-a.alpha),flip:1,textures:new Map(),tris,bmw,series:factory?(id>=6?id+10:swift?7:id):0};
 for(let p of parts){
  const a=p.vs;
  for(let i=0;i<a.length;i+=8){
   if(!(i%65536))yield;
   let x=(a[i]-(lo[0]+hi[0])*.5)*scale,z=(a[i+2]-(lo[2]+hi[2])*.5)*scale;
   a[i]=swap?-z:x;a[i+1]=(a[i+1]-lo[1])*scale;a[i+2]=swap?x:z;
   if(swap){let n=a[i+3];a[i+3]=-a[i+5];a[i+5]=n}
   // The Swift was exported facing backwards with the axle line rotated about 2 degrees.
   if(swift)for(const j of [0,3]){
    const X=a[i+j],Z=a[i+j+2];
    a[i+j]=-.999352*X-.035994*Z;
    a[i+j+2]=.035994*X-.999352*Z
   }
   if(scorpio)for(const j of [0,3]){
    const X=a[i+j],Z=a[i+j+2];
    a[i+j]=.99904*X+.0438*Z+(j?0:.029);a[i+j+2]=-.0438*X+.99904*Z
   }
   // The Huracan GLB was posed in a turn. Undo the baked steering on the
   // entire front assembly before applying the player's live wheel transform.
   if(factory&&id===12&&p.kind>=1624&&p.kind<=1629&&a[i+2]>0){
    const right=a[i]>0,cs=right?.95522:.96515,sn=right?.29589:.26170;
    const x=a[i]-(right?.7923:-.8112),z=a[i+2]-(right?1.1482:1.1828);
    a[i]=cs*x+sn*z+(right?.795:-.808);a[i+2]=cs*z-sn*x+1.1655;
    const nx=a[i+3],nz=a[i+5];a[i+3]=cs*nx+sn*nz;a[i+5]=cs*nz-sn*nx
   }
   if(audi||scorpio||factory&&(id===8||id===9)){for(const j of [0,2,3,5])a[i+j]*=-1}
  }
  p.vao=gl.createVertexArray();gl.bindVertexArray(p.vao);
  const upload=(target,data)=>{let b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);return b};
  p.vb=upload(gl.ARRAY_BUFFER,a);p.ib=upload(gl.ELEMENT_ARRAY_BUFFER,p.is);gl.bindVertexArray(null);
  if(factory&&(id===truckId||p.count>=5500)){
   // Lightweight indices for the depth pass. The colour pass keeps full geometry.
   const cells=id===truckId?16:38;
   const bins=new Map(),idx=new Uint32Array(a.length/8),reduced=[];
   for(let i=0;i<idx.length;i++){
    if(!(i%8192))yield;
    const j=i*8,key=Math.round(a[j]*cells)+256*Math.round(a[j+1]*cells)+65536*Math.round(a[j+2]*cells);
    if(!bins.has(key))bins.set(key,i);
    idx[i]=bins.get(key)
   }
   for(let i=0;i<p.is.length;i+=3){
    if(!(i%49152))yield;
    const x=idx[p.is[i]],y=idx[p.is[i+1]],z=idx[p.is[i+2]];
    if(x!==y&&y!==z&&z!==x)reduced.push(x,y,z)
   }
   gl.bindVertexArray(p.vao);p.lightCount=reduced.length;p.lightIB=upload(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(reduced))
  }
  gl.bindVertexArray(p.vao);gl.bindBuffer(gl.ARRAY_BUFFER,p.vb);
  delete p.vs;delete p.is;
  for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?2:3,gl.FLOAT,false,32,i*12)}
  gl.bindVertexArray(null);
  const img=doc.images?.[p.tex];
  if(img&&img.bufferView!=null&&['image/png','image/jpeg'].includes(img.mimeType)&&!model.textures.has(p.tex)&&model.textures.size<32){
   const {start,length}=view(img.bufferView);model.textures.set(p.tex,null);
   createImageBitmap(new Blob([new Uint8Array(bytes,start,length)],{type:img.mimeType}),{colorSpaceConversion:'none'}).then(b=>{
    if(!model.dead&&b.width<=4096&&b.height<=4096){
     let tex=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);model.textures.set(p.tex,tex);lastBackdrop=""
    }b.close()
   }).catch(()=>{})
  }
 }
 model.dispose=()=>{model.dead=true;for(let p of parts){gl.deleteVertexArray(p.vao);gl.deleteBuffer(p.vb);gl.deleteBuffer(p.ib);if(p.lightIB)gl.deleteBuffer(p.lightIB)}for(let t of model.textures.values())if(t)gl.deleteTexture(t)};
 return model
}
function queueImported(f,id,paint,lit,braking,signal){
 // Drawing never waits for the network. chosenMesh supplies the lightweight version.
 const m=replacements.get(id)||builtCars.get(id);
 pendingModel=m?{m,f,paint,lit,braking,signal}:null;
 return !!m
}
// Shaders for static GPU buffers, shared by the garage, the road and the shadow pass.
const bodyVertex=`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec2 coord;
uniform vec3 anchor,heading,bodyPose,axlePose,travelY;
uniform float kind,spinAngle,lockAngle,isM4,series;
out vec3 localPos,worldPos,normalVec;
out vec2 tex;
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void place(){
 vec3 p=pos,n=norm;
 bool rs=series==2.&&kind>=118.&&kind<=122.;
 bool jeep=series==5.&&(kind==226.||kind==227.)&&abs(p.x)>.49;
 bool swift=series==7.&&kind==720.;
 bool cityCar=series==3.&&kind==808.;
 bool gt=series==4.&&(kind==505.||kind==506.||kind==540.||kind==502.||kind==503.);
 bool scorpio=series==16.&&kind>=1044.&&kind<=1046.;
 bool punch=series==17.&&(kind==1131.||kind==1132.||kind==1177.);
 bool creta=series==18.&&(kind==1212.||(abs(p.x)>.61&&length(vec2(p.y-.355,abs(p.z)-1.298))<.352));
 bool nano=series==19.&&(kind==1319.||kind==1320.);
 bool truck=series==20.&&(kind==1409.||kind==1410.||kind==1411.)&&abs(p.x)>.65&&p.z> -2.9;
 bool m5=series==21.&&kind>=1524.&&kind<=1532.;
 bool bull=series==22.&&kind>=1624.&&kind<=1629.;
 bool wheel=bull||m5||swift||cityCar||gt||scorpio||punch||creta||nano||truck||rs||jeep||(isM4>.5&&(kind==26.||kind==27.));
 if(wheel){
  vec3 hub=vec3(sign(p.x)*.835,.372,p.z>0.?1.529:-1.321);
  if(bull)hub=p.z>0.?vec3(p.x>0.?.795:-.808,.3363,1.1655):vec3(p.x>0.?.8186:-.8319,.3491,-1.4523);
  if(m5)hub=vec3(sign(p.x)*.799,.344,p.z>0.?1.576:-1.386);
  if(rs)hub=vec3(sign(p.x)*.756,.363,p.z>0.?1.539:-1.356);
  if(jeep)hub=vec3(p.x>0.?(p.z>0.?.792:.755):(p.z>0.?-.837:-.788),p.x<0.&&p.z>0.?.427:.410,p.z>0.?1.331:-1.013);
  if(swift)hub=vec3(sign(p.x)*.750-.011,.305,p.z>0.?1.089:-1.325);
  if(cityCar)hub=vec3(sign(p.x)*.713,.3185,p.z>0.?1.3055:-1.3215);
  if(gt)hub=vec3(sign(p.x)*(p.z>0.?.771:.766),p.z>0.?.346:.364,p.z>0.?1.2265:-1.2245);
  if(scorpio)hub=vec3(sign(p.x)*.796,.36,p.z>0.?1.483:-1.231);
  if(punch)hub=vec3(sign(p.x)*.753,.335,p.z>0.?1.132:-1.32);
  if(creta)hub=vec3(sign(p.x)*.757,p.z>0.?.363:.348,p.z>0.?1.293:-1.302);
  if(nano)hub=vec3(sign(p.x)*.76,.246,p.z>0.?1.078:-1.233);
  if(truck)hub=vec3(sign(p.x)*1.13,.421,p.z>2.3?2.985:p.z>.6?1.567:p.z> -1.?-.542:p.z> -1.95?-1.462:-2.416);
  p-=hub;
  bool fixedBrake=kind==1629.||kind==1531.||kind==1532.||kind==502.||kind==503.;
  mat2 roll=turn(fixedBrake?0.:spinAngle);
  p.yz=roll*p.yz;n.yz=roll*n.yz;
  if(hub.z>0.){mat2 steer=turn(-lockAngle);p.xz=steer*p.xz;n.xz=steer*n.xz;}
  p+=hub;
 }
 localPos=p;tex=coord;
 mat2 rot=mat2(heading.x,-heading.y,heading.y,heading.x);
 // Rotate the sprung body about hub height. Wheel hubs follow the road.
 vec3 pose=wheel?axlePose:bodyPose;
 mat2 bank=turn(pose.x),pitch=turn(-pose.y);
 p.xz*=heading.z;n.xz*=heading.z;
 if(wheel)p.y+=(p.z>0.?travelY.x:travelY.y)+sign(p.x)*travelY.z;
 p.y-=pose.z;
 p.xy=bank*p.xy;n.xy=bank*n.xy;
 p.yz=pitch*p.yz;n.yz=pitch*n.yz;
 p.y+=pose.z;
 p.xz=rot*p.xz;n.xz=rot*n.xz;
 normalVec=n;worldPos=anchor+p;
}`;
const carShadow=program(bodyVertex+shadeSource+`
void main(){place();gl_Position=vec4(lightSpace(worldPos),1.);}`,`void main(){}`);
const bodyShader=program(bodyVertex+`
uniform vec3 eye,rightV,upV,front;
uniform float zoom,aspect,offsetX,offsetY;
void main(){
 place();vec3 v=worldPos-eye;float z=dot(v,front);
 gl_Position=vec4(dot(v,rightV)*zoom/aspect+offsetX*z,dot(v,upV)*zoom+offsetY*z,z*1.0001-.115,z);
}`,`
`+shadeSource+`
uniform highp sampler2DShadow depthSun;
uniform vec3 eye,light,sun,sky,horizon,paint,tint,beam,car,bore;
uniform float head,other;
uniform float kind,lit,stopLamp,indicator,isM4,series,alpha,hasMap,studio,dark,truckRange,fog,farD;
uniform sampler2D albedo;
in vec3 normalVec,worldPos,localPos;
in vec2 tex;
out vec4 color;
void main(){
 vec3 N=normalize(normalVec),V=normalize(eye-worldPos);
 if(dot(N,V)<0.)N=-N;
 vec3 R=reflect(-V,N);
 float facing=max(0.,dot(N,V)),fresnel=pow(max(0.,1.-facing),4.);
 vec3 c=tint;
 float distant=smoothstep(10.,95.,truckRange);
 if(hasMap>.5){
  vec4 al=texture(albedo,tex,-.8*distant);if(series==2.&&(kind==114.||kind==117.)&&al.a<.45)discard;
  c*=al.rgb;
 }
 bool b=isM4>.5,coat=kind==2.||(b&&(kind==17.||kind==22.)),glass=kind==19.||kind==7.;
 if(coat)c=paint;
 if(series==20.&&c.r>c.g*1.42&&c.r>c.b*1.31&&c.r>.19&&kind!=1413.){
  c=mix(c,paint*clamp(c.r*1.26,.28,1.25),truckRange>0.?.38:.81);
 }
 // The lorry atlas already contains shadows. Recover the painted panels
 // without brightening the tyres, chassis or player model.
 if(truckRange>0.&&(kind<1406.||kind>=1413.)){
  c=mix(c,sqrt(c),.46+.28*distant);
 }
 if(series==18.&&kind==1200.&&localPos.y>1.58)c=paint;

 if(series==5.&&kind!=230.&&c.r>c.g*1.55&&c.r>c.b*1.5&&c.r>.12){
  coat=true;c=paint*clamp(c.r*1.35,.32,1.14);
 }
 if(series==5.&&(kind==226.||kind==237.||kind==238.))c=max(c,vec3(.072,.078,.089));
 if(series==2.&&kind==122.)c=vec3(.074,.081,.092);
 if(series==2.&&kind==119.)c=vec3(.16,.17,.19);
 if(series==3.||series==7.||series==4.)c=max(c,vec3(.047,.052,.065));
 if(kind==506.)c=vec3(.072,.075,.083);
 if(kind==505.)c=vec3(.45,.47,.50);
 if(kind==502.||kind==503.)c=vec3(.96,.43,.02);

 if(glass)c=vec3(.045,.082,.125);
 if(b){
  if(kind==0.||kind==6.)c=vec3(.063,.072,.08);
  if(kind==26.)c=c*.68+vec3(.19,.2,.22);
  if(kind==25.)c=vec3(.86,.19,.046);
  if(kind==27.)c=c*.52+vec3(.038);
  if(kind==11.)c=vec3(.53,.012,.038);
 }
 float covered=bore.z*smoothstep(0.,4.,min(worldPos.z-bore.x,bore.y-worldPos.z));
 float exposure=(1.-covered)*(1.-smoothstep(.22,.6,dark));
 if(studio<.5&&exposure>0.){
  vec3 uv=lightSpace(worldPos)*.5+.5;
  uv.z-=.0007;
  if(max(abs(uv.x-.5),abs(uv.y-.5))<.49)exposure*=texture(depthSun,uv);
 }
 float d=max(dot(N,sun),0.)*exposure;
 float occlusion=.49+.51*smoothstep(.04,.74,localPos.y);
 vec3 env=mix(horizon,sky,smoothstep(.05,.8,R.y));
 env=mix(vec3(.105,.12,.145)*light,env,smoothstep(-.19,.14,R.y));
 if(covered>0.){
  float lamp=smoothstep(.62,1.,R.y)*smoothstep(.56,1.,cos(.392699*(worldPos.z-bore.x-2.+R.z*7.)));
  env=mix(env,vec3(.114,.135,.161)+lamp*vec3(.54,.48,.32),covered);
 }
 float strip=smoothstep(.953,.993,abs(dot(R,normalize(vec3(.22,1.,.11)))));
 env+=studio*(strip+smoothstep(.966,.99,abs(dot(R,normalize(vec3(1.,.37,.24))))))*.86;
 vec3 base=c*light*(.55+.23*N.y+.42*d)*occlusion;
 float shine=glass?.53:coat?.22:kind==26.?.24:.064;
 base=mix(base,env,shine+fresnel*shine*.79);
 base+=exposure*light*pow(max(0.,dot(R,sun)),180.)*shine*3.;
 if(other>.5&&head>.5){
  vec3 q=worldPos-car;float z=dot(q,beam);
  float spread=abs(dot(q.xz,vec2(beam.z,-beam.x)));
  float cone=smoothstep(1.,3.,z)*(1.-smoothstep(15.,42.+40.*head,z))*(1.-smoothstep(1.+z*.12,2.+z*.33,spread));
  base+=c*vec3(1.,.94,.83)*cone*(.54+.58*dark)*max(.12,dot(N,-beam))*(1.-smoothstep(1.,1.6+head,abs(q.y)));
 }
 if(b){
  if(kind==11.||((kind==7.||kind==16.)&&localPos.z<-1.8&&localPos.y>.8))base+=vec3(.46+stopLamp*.74,.028+stopLamp*.062,.015);
  if((kind==21.||kind==14.)&&lit>.5)base+=vec3(1.,1.,.95);
  if((kind==7.||kind==11.||kind==21.)&&indicator!=0.&&abs(localPos.x)>.59&&(indicator==2.||indicator==sign(localPos.x)))base=vec3(1.8,.57,.014);
 }
 if(series==2.||series==5.){
  bool rs=series==2.;
  float x=abs(localPos.x),y=localPos.y,z=localPos.z;
  bool tail=rs?(kind==111.||kind==7.)&&z< -1.9:(kind==230.||kind==225.)&&z< -1.6&&x>.52;
  bool lamp=rs?(kind==112.||kind==7.)&&z>1.92&&y>.54:(kind==201.||kind==202.||kind==203.||kind==239.)&&z>1.56&&y>.72;
  if(tail)base+=vec3(.54,.018,.015)*(1.+stopLamp*1.4);
  if(lamp&&lit>.5)base+=vec3(.96,1.,1.04);
  bool blink=indicator==2.||indicator==sign(localPos.x);
  if(blink&&indicator!=0.&&((tail&&x>(rs?.63:.55))||(lamp&&x>(rs?.65:.54))||(!rs&&kind==204.&&x>.58)))base=vec3(1.7,.48,.013);
 }
 if(series==7.||series==3.){
  float x=abs(localPos.x),y=localPos.y,z=localPos.z;
  bool swift=series==7.;
  bool rear=swift?kind==712.&&z< -1.38&&x>.48&&y>.65&&y<1.12:kind==820.;
  bool head=swift?kind==711.&&z>1.26&&x>.41&&y>.57:kind==821.;
  if(rear)base=base*.32+vec3(.49,.012,.008)*(1.+stopLamp*1.6);
  if(head&&lit>.5)base+=vec3(1.,1.,.95);
  if(indicator!=0.&&(indicator==2.||indicator==sign(localPos.x))&&
     ((rear&&x>.62)||(head&&x>.61)||kind==822.))base=vec3(1.8,.49,.012);
 }
 if(series==4.||series>=16.){
  float x=abs(localPos.x),y=localPos.y,z=localPos.z;
  bool rear=series==22.?(kind>=1616.&&kind<=1619.||kind==1603.):series==21.?(kind==1505.||kind==1506.||kind==7.&&z< -2.1&&y>.78&&y<.94&&x>.41):series==4.?(kind==544.||(kind==507.&&z< -1.7&&y>.65)):
    series==16.?((kind==1000.||kind==7.)&&z< -1.8&&x>.59&&y>.65):
    series==17.?(kind==1137.||kind==1116.||kind==1113.):
    series==18.?kind==1206.:
    series==19.?kind==1305.:kind==1413.&&x>.8&&y>.7&&y<.97;
  bool frontLamp=series==22.?(kind==1609.||kind==1610.||kind==1612.||kind==1623.):series==21.?z>2.04&&x>.42&&y>.615&&y<.76&&(kind==7.||kind==1515.):series==4.?kind==507.&&z>1.7:
    series==16.?z>1.96&&x>.44&&y>.73&&y<.93&&kind!=2.:
    series==17.?kind==1123.||kind==1106.&&z>1.5:
    series==18.?kind==1210.:
    series==19.?kind==1303.&&z>1.03&&x>.38&&y>.72:
    z>3.7&&abs(x-.89)<.17&&(abs(y-.72)<.077||abs(y-1.05)<.075);
  if(rear)base=base*.31+vec3(.55,.016,.018)+vec3(.8,.091,.043)*stopLamp;
  if(frontLamp)base=mix(base*.35+vec3(.44,.51,.61),vec3(1.3,1.35,1.4),lit);
  bool blink=indicator==2.||indicator==sign(localPos.x);
  if(blink&&indicator!=0.&&((rear||frontLamp)&&x>(series==20.?.94:series==19.?.55:.61)||kind==1308.))base=vec3(1.8,.49,.012);
 }
 if(truckRange>0.){
  float range=length(eye-worldPos);
  float haze=max(smoothstep(.5*farD,farD,range),1.-exp(-range*fog));
  base=mix(base,mix(horizon,vec3(.118,.138,.16),covered),haze);
 }
 color=vec4(base,alpha);
}`);
function drawImported(shadowOnly=false){
 if(pendingModel)drawBody(pendingModel,shadowOnly);
 for(const truck of freightDraws){
  const dz=truck.f.npc.s-car.s;
  if(shadowOnly&&abs(dz)>132)continue;
  if(!shadowOnly&&sceneEnv.vw&&(abs(dz)>225||dz*sceneEnv.front[2]<-12))continue;
  drawBody(truck,shadowOnly)
 }
}
function drawBody({m,f,paint,lit,braking,signal,lod},shadowOnly){
 const road=f.m===moving,npc=f.npc;
 const prog=shadowOnly?carShadow:bodyShader;
 uniforms(prog,{...shadowView,...(shadowOnly?{}:sceneEnv),other:+!!npc,travelY:road&&!npc?travel.axles:[0,0,0],anchor:[f.x,f.y,f.z-origin],heading:[f.c,f.s,m.flip],bodyPose:f.pose||[0,Math.atan(f.k),0],axlePose:f.axle?.pose||[0,Math.atan(f.k),0],paint:rgb(paint),spinAngle:npc?npc.roll:road?car.rollWheel:0,lockAngle:npc?npc.lock:road?car.lock:0,isM4:+m.bmw,series:m.series,truckRange:npc&&m.series===20?abs(npc.s-car.s):0,lit:+!!lit,stopLamp:+!!braking,indicator:signal});
 if(!shadowOnly){gl.activeTexture(gl.TEXTURE1);gl.uniform1i(uniformSlot(prog,'albedo'),1)}
 let blending=false;
 for(let p of m.parts){
  const tex=m.textures.get(p.tex);
  if(p.alpha<1&&!shadowOnly&&!blending){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);blending=true}
  if(!shadowOnly)gl.bindTexture(gl.TEXTURE_2D,tex||blankAlbedo);
  if(shadowOnly)gl.uniform1f(uniformSlot(prog,'kind'),p.kind);
  else uniforms(prog,{kind:p.kind,tint:p.tint,alpha:p.alpha,hasMap:+!!tex});
  gl.bindVertexArray(p.vao);
  const reduced=(shadowOnly||lod||sceneEnv.vw)&&p.lightCount>0;
  if(p.lightIB)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,reduced?p.lightIB:p.ib);
  gl.drawElements(gl.TRIANGLES,reduced?p.lightCount:p.count,gl.UNSIGNED_INT,0)
 }
 gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE0);
 if(blending){gl.depthMask(true);gl.disable(gl.BLEND)}
}
const blankAlbedo=gl.createTexture();
gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,blankAlbedo);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);

function modelDialog(){
 const id=previewId,dlg=$('models'),file=$('glbFile'),note=$('glbNote');
 function update(){
  const m=replacements.get(id);
  note.textContent=fleet[id].name+' / '+(m?m.name+' / '+m.tris.toLocaleString()+' triangles':factoryInfo[id]?factoryInfo[id]+' / '+(builtCars.get(id)?.tris??({0:86675,1:206593,2:13212,3:27285,4:239088,5:200598,6:76205,7:201880,8:308997,9:136866,10:169976,11:207757})[id]).toLocaleString()+' triangles':'Original model');
  $('flipModel').hidden=$('resetModel').hidden=!m
 }
 update();dlg.showModal();
 $('exitModel').onclick=()=>dlg.close();
 $('flipModel').onclick=()=>{replacements.get(id).flip*=-1;stopUntil=performance.now()+3000;dlg.close()};
 $('resetModel').onclick=()=>{replacements.get(id)?.dispose();replacements.delete(id);dlg.close();goScreen('garage')};
 $('chooseGLB').onclick=()=>{file.value='';file.click()};
 file.onchange=async()=>{
  const f=file.files[0];if(!f)return;
  if(f.size>60000000||!f.name.toLowerCase().endsWith('.glb')){note.textContent='Choose a .glb file under 60 MB.';return}
  note.textContent='Reading model...';
  try{
   const bytes=await f.arrayBuffer();if(!dlg.open||id!==previewId)return;
   const m=loadCar(bytes,id);m.name=f.name;replacements.get(id)?.dispose();replacements.set(id,m);
   update();goScreen('garage');dlg.close()
  }catch(e){note.textContent='Could not load this file. '+e.message}
 }
}
