'use strict';
// Render from the vehicle, independently of the driver's look direction.
// Each mirror retains its own colour texture and depth buffer between frames.
const mirrorViews=new Map();
let reflectionKey='';
function invalidateViews(){reflectionKey=''}
function viewMount(side){
 if(truckView())return side?[side*1.306,-.075,.807,.218,.35]:[driverSeat()*.19,.14,.797,.336,.102];
 const w=player().w*.464,seat=driverSeat(),suv=[5,6,7,8,truckId].includes(cfg.model);
 if(!side)return [seat*.29,suv?.098:.086,.556,.255,.077];
 return [side*(w+.125),-.169,.765,.202,.132]
}
function mirrorCamera(env,side,local){
 const a=car.heading+(cfg.world===5?passPlan(car.s).yaw:0),dy=local.eye[1],dx=local.eye[0]-driverSeat();
 const [x,y,mountZ]=viewMount(side),z=mountZ+(truckView()?2.78:0),swivel=side*(truckView()?.265:.36)-dx*.47;
 const yaw=a-swivel,h=-(car.pitch*.82)-(side?.128:.058)-dy*.6;
 const eye=[env.car[0]+x*cos(a)+z*sin(a),env.car[1]+eyeHeight()+y+z*car.pitch,env.car[2]-x*sin(a)+z*cos(a)];
 // Retain the car's right vector when facing back to get a mirror image.
 const rightV=[cos(yaw),0,-sin(yaw)],front=[-sin(yaw)*cos(h),sin(h),-cos(yaw)*cos(h)],upV=[sin(yaw)*sin(h),cos(h),cos(yaw)*sin(h)];
 const tall=side&&truckView();
 const vw=(side?[144,216,288]:[288,416,576])[cfg.mirrorDetail?cfg.mirrorDetail-1:min(cfg.quality,2)],vh=tall?Math.round(vw*1.61):side?vw*2/3:Math.round(vw*.30);
 return {...env,eye,front,rightV,upV,zoom:tall?1.86:side?2.83:5.65,vw,vh,aspect:vw/vh,farD:234,head:0,gloss:min(1,env.gloss)}
}
function rearTarget(side,cam){
 let t=mirrorViews.get(side);
 if(t&&t.w===cam.vw&&t.h===cam.vh)return t;
 if(t){t.geometry.dispose();gl.deleteTexture(t.tex);gl.deleteFramebuffer(t.fb);gl.deleteRenderbuffer(t.depth)}
 t={w:cam.vw,h:cam.vh,tex:gl.createTexture(),fb:gl.createFramebuffer(),depth:gl.createRenderbuffer(),next:-1,geometry:new CabinMesh()};
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,t.tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,cam.vw,cam.vh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);
 gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t.tex,0);
 gl.bindRenderbuffer(gl.RENDERBUFFER,t.depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,cam.vw,cam.vh);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,t.depth);
 t.ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
 gl.bindRenderbuffer(gl.RENDERBUFFER,null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 mirrorViews.set(side,t);return t
}
function reflectRoad(env,local){
 const key=[truckView(),cfg.mirrors,cfg.quality,cfg.mirrorDetail,cfg.model,cfg.world,cfg.lanes,cfg.weather,cfg.time,cfg.tolls,cfg.density,origin].join('/');
 const fresh=key!==reflectionKey;
 reflectionKey=key;
 const i=floor(car.s/section);
 let road;
 let refreshed=0;
 for(const side of cfg.mirrors===2?[0,-1,1]:[0]){
  const cam=mirrorCamera(env,side,local),t=rearTarget(side,cam);
  if(!t.ok||(!fresh&&clock<t.next&&abs(car.s-t.s)<5&&abs(wrapAngle(t.heading-car.heading))<.06))continue;
  // Avoid paying for all three render targets on the same high-refresh frame.
  if(!fresh&&refreshed&&t.ok&&clock-t.next<.009&&abs(car.s-t.s)<5)continue;
  refreshed++;
  if(!road){
   road=cfg.world===5?[valleyView(car.s)]:[];
   for(let id=i-3;id<=i+3;id++){
    if((id-i)*cos(car.heading)>1.1)continue;
    if(!tiles.has(id))tiles.set(id,makeTile(id));
    road.push(tiles.get(id))
   }
  }
  t.s=car.s;t.heading=car.heading;
  t.next=clock+1/(touchDrive?(side?[10,14,20]:[15,22,30]):(side?[12,20,30]:[18,30,45]))[cfg.mirrorDetail?cfg.mirrorDetail-1:min(cfg.quality,2)];
  gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);
  projectScene(cam);
  for(const part of road)part.draw(true);
  moving.draw();drawImported();lightEffects(cam,true);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 }
}
const mirrorShader=program(`
layout(location=0) in vec3 position;
layout(location=1) in vec4 attr;
uniform vec3 eye,front,rightV,upV;
uniform float zoom,aspect;
out vec2 uv;
void main(){
 vec3 p=position-eye;float z=dot(p,front);
 gl_Position=vec4(dot(p,rightV)*zoom/aspect,dot(p,upV)*zoom,z*1.0001-.115,z);
 uv=attr.xy;
}`,`
uniform sampler2D reflected;
uniform float wing;
in vec2 uv;
out vec4 col;
void main(){
 vec2 p=uv*2.-1.;
 float ar=wing>1.5?.621:wing>.5?1.52:3.31;
 float corner=wing>1.5?.15:wing>.5?.50:.32;
 vec2 q=abs(p*vec2(ar,1.))-vec2(ar,1.)+corner;
 float edge=length(max(q,0.))+min(max(q.x,q.y),0.)-corner;
 if(edge>0.)discard;
 if(wing>1.5)edge*=2.3;
 vec3 c=vec3(.034,.045,.061)+.031*uv.y;
 if(edge<-.045&&edge>-.076)c+=vec3(.14,.16,.19)*uv.y;
 if(edge<-.142){
  float rim=wing>1.5?.062:.142;
  vec2 sampleUV=.5+.5*p/vec2(1.-rim/ar,1.-rim);
  c=texture(reflected,sampleUV).rgb*vec3(.91,.97,1.)+.012;
  c+=.033*pow(uv.y,4.);
  c*=.88+.12*smoothstep(.142,.28,-edge);
 }
 col=vec4(c,1.);
}`);
function drawGlass(local){
 const {zoom,aspect}=sceneEnv;
 uniforms(mirrorShader,{...local,zoom,aspect});
 gl.activeTexture(gl.TEXTURE2);gl.uniform1i(uniformSlot(mirrorShader,'reflected'),2);
 for(const [side,t] of mirrorViews){
  if(!t.ok||side&&cfg.mirrors!==2)continue;
  const [x,y,z,w,h]=viewMount(side);
  const theta=atan2(x-driverSeat(),z)*(side?.8:.56),mesh=t.geometry;
  if(t.model!==cfg.model||t.seat!==driverSeat()){
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    const l=(u-.5)*w;
    mesh.put([x+l*cos(theta),y+(v-.5)*h,z-l*sin(theta)],[u,v,0],0)
   }
   mesh.upload();t.model=cfg.model;t.seat=driverSeat()
  }
  gl.bindTexture(gl.TEXTURE_2D,t.tex);
  gl.uniform1f(uniformSlot(mirrorShader,'wing'),abs(side)*(truckView()?2:1));
  mesh.draw()
 }
 gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0)
}
function mirrorStems(f){
 if(!cfg.mirrors)return;
 if(truckView())return truckCab.brackets(f);
 const [x,y,z]=viewMount(0);
 f.box(x,y+.019,z+.024,.028,.11,.03,coal,13);
 if(cfg.mirrors===2)for(const side of [-1,1]){
  const [a,b,c]=viewMount(side);
  f.box(a-side*.092,b-.119,c+.018,.19,.024,.043,coal,13);
  f.box(a-side*.047,b-.118,c+.068,.042,.073,.041,leather,13);
  f.box(a-side*.137,b-.167,c+.016,.051,.063,.058,ink,13)
 }
}
