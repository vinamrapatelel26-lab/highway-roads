'use strict';
// The camera owns a copy of the lighting settings. Simulation clocks stay frozen.
function enterPhoto(){
 const yaw=car.heading-.68,r=cfg.model===truckId?14:8;
 photo={x:roadX(car.s,car.d)-sin(yaw)*r,y:rideHeight()+r*.32,z:car.s-cos(yaw)*r,
  yaw,pitch:-.19,fov:51,time:skyTime(),weather:localWeather(),help:true,hud:$('hud').hidden};
 $('hud').hidden=$('touch').hidden=$('msg').hidden=true;
 clearControls();photoKeys={};drag=null;sizeScene()
}
function photoKey(e){
 e.preventDefault();
 const p=photo,k=e.code;photoKeys[k]=true;
 if(e.repeat)return;
 if(k==='Escape'||k===binding.photo){
  $('hud').hidden=p.hud;$('touch').hidden=!touchDrive;photo=null;sizeScene();drag=null;photoKeys={};clearControls();clearTiles()
 }else if(k==='KeyU')p.help=!p.help;
 else if(k==='KeyB'){p.weather=(p.weather+1)%weather.length;clearTiles()}
 else if(k==='Enter')p.capture=true
}
function fly(dt){
 const p=photo,axis=(a,b)=>Number(!!photoKeys[a])-Number(!!photoKeys[b]);
 const speed=(photoKeys.ShiftLeft?21:5)*dt;
 const f=axis('KeyW','KeyS')*speed,r=axis('KeyD','KeyA')*speed;
 p.yaw+=axis('ArrowRight','ArrowLeft')*dt;p.pitch=clamp(p.pitch+axis('ArrowUp','ArrowDown')*dt,-1.52,1.52);
 p.x+=sin(p.yaw)*f*cos(p.pitch)+cos(p.yaw)*r;
 p.z+=cos(p.yaw)*f*cos(p.pitch)-sin(p.yaw)*r;
 p.y+=f*sin(p.pitch)+axis('KeyE','KeyQ')*speed;
 const x=roadX(car.s,car.d),y=rideHeight();
 p.x=clamp(p.x,x-46,x+46);p.z=clamp(p.z,car.s-92,car.s+92);
 p.y=clamp(p.y,ground(p.z,(p.x-center(p.z))/hypot(1,dx(p.z)))+.23,y+55);
 p.time=mod(p.time+axis('BracketRight','BracketLeft')*dt*.4,4);
 p.fov=clamp(p.fov+axis('Minus','Equal')*dt*38,20,100)
}
function photoOverlay(){
 const p=photo;
 if(p.capture){
  p.capture=false;
  const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;
  const c=out.getContext('2d');c.drawImage(canvas,0,0);c.drawImage(fx,0,0,out.width,out.height);
  out.toBlob(blob=>{
   if(!blob)return msg('Capture failed');
   const url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download='Highway-Roads-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
  })
 }
 if(!p.help)return;
 const m=floor((p.time+1)*360)%1440,hh=String(floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 ctx.save();ctx.fillStyle='#05131dea';ctx.fillRect(0,H-71,W,71);
 ctx.textAlign='center';ctx.fillStyle='#ffc16a';ctx.font='bold 14px system-ui';
 ctx.fillText('PHOTO MODE     /     '+hh+'     /     '+weather[p.weather]+'     /     '+Math.round(p.fov)+' deg     /     Enter to save PNG',W/2,H-43,W-32);
 ctx.fillStyle='#ebf4ff';ctx.font='13px system-ui';
 ctx.fillText('WASD move    Q/E height    Shift fast    Drag to aim    +/- lens    [ ] time    B weather    U hide    Esc exit',W/2,H-18,W-32);ctx.restore()
}
function roadEffects(env,cab){
 const c=ctx;c.save();
 if(cfg.blur&&!cab&&!photo&&abs(car.v)>20){
  c.globalAlpha=clamp((abs(car.v)-20)*.003,0,.13);
  for(const z of [.006,.012])c.drawImage(canvas,-W*z,-H*z,W*(1+2*z),H*(1+2*z));
  c.globalAlpha=1
 }
 c.globalAlpha=localWeather()===5&&!inTunnel(car.s)?travel.lightning*.62:0;
 if(c.globalAlpha){c.fillStyle='#e1eaff';c.fillRect(0,0,W,H)}
 c.restore()
}

// Depth-tested soft sprites. UV, intensity and colour class share Mesh's paint slot.
const hazeMesh=new Mesh(),hazeShader=program(
`layout(location=0) in vec3 position;
layout(location=1) in vec4 attr;
uniform vec3 eye,front,rightV,upV;
uniform float zoom,aspect;
out vec4 data;
void main(){
 vec3 p=position-eye;float z=dot(p,front);
 gl_Position=vec4(dot(p,rightV)*zoom/aspect,dot(p,upV)*zoom,z*1.0001-.115,z);
 data=attr;
}`,`in vec4 data;
out vec4 frag;
void main(){
 float q=dot(data.xy,data.xy);if(q>=1.)discard;
 float kind=data.w,k=1.-q;
 vec3 c=kind<.5?vec3(.89,.94,1.):kind<1.5?vec3(1.,.054,.008):kind<2.5?vec3(.58,.66,.71):vec3(.7,.54,.35);
 float a=kind<.5?(.24*k*k+1.35*exp(-q*46.)):k*k;
 if(kind==1.)a*=.63+.23*sin(data.y*79.+data.x*12.)+.13*sin(data.y*133.);
 frag=vec4(c,min(1.,data.z*a));
}`);
function lightEffects(e,mirror=false){
 const m=hazeMesh;
 function patch(p,w,h,alpha,kind,ground=false){
  if(alpha<.002)return;
  let u=ground?[1,0,0]:e.rightV,v=ground?[0,grade(p[2]),1]:e.upV;
  if(cfg.world===5&&kind!==0){
   if(ground){const a=passPlan(p[2]);u=passVector(a,u);v=passVector(a,v)}
   p=passPoint(p)
  }
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])
   m.put([p[0]+u[0]*w*i+v[0]*h*j,p[1]+u[1]*w*i+v[1]*h*j,p[2]+u[2]*w*i+v[2]*h*j],[i,j,alpha],kind)
 }
 for(const t of traffic){
  const point=cfg.world===5?passPlan(t.s,t.d):null,z0=point?point.z:t.s;
  const dz=z0-origin-e.eye[2],dist=point?abs(t.s-car.s):abs(dz);
  if(dist>max(110,e.rangeWet)||!Number.isFinite(t.d))continue;
  const flash=trafficFlash(t);
  if(!flash&&!t.slow&&(!e.dark||!cfg.glare))continue;
  const a=(point?point.yaw:Math.atan(dx(t.s)))+t.yaw,x=point?point.x:roadX(t.s,t.d),d=t.dir;
  const facing=((e.eye[0]-x)*sin(a)-dz*cos(a))*d;
  if(facing>2&&dist<110&&cfg.glare&&trafficLights(t)){
   const intensity=cfg.glare*.01*(flash?1.9:e.dark+.1)*clamp((110-dist)/68);
   for(const side of [-1,1]){
    const z=d*(t.l*.5+.16),l=side*t.w*.34;
    const p=[x+z*sin(a)+l*cos(a),rise(t.s)+grade(t.s)*z+(t.type?.89:.62),z0+z*cos(a)-l*sin(a)];
    patch(p,.94+dist*.021,.49+dist*.012,intensity,0)
   }
  }
  if(facing<0&&t.slow&&e.wet>.38&&e.gloss&&dist<e.rangeWet&&!inTunnel(t.s)){
   const s=t.s-d*(t.l*.5+1.74);
   for(const side of [-1,1])patch([roadX(s,t.d+side*t.w*.34),rise(s)+.046,s],.42,2.21,e.wet*.52*clamp((e.rangeWet-dist)/20),1,true)
  }
 }
 if(!mirror)for(const [x,y,z,born,dirt,cold,spray,splash] of travel.puffs){
  const age=clock-born,f=1-age/.88;
  const r=spray?.13+age*.92:cold?.081+age*.36:.19+age*1.08;
  const h=spray?(splash?age*2.7*f:age*.59):age*.84;
  patch([x+(splash||0)*age*2.8,y+h,z],r,r*(splash?1.55:1),f*(cold?cold*.29:spray?spray*(splash?.45:.155):.32)*(1-e.dark*.55),dirt?3:2)
 }
 if(!m.v.length)return;
 m.upload(true);uniforms(hazeShader,e);
 gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 m.draw();gl.depthMask(true);gl.disable(gl.BLEND)
}
