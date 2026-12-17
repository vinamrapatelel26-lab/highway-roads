'use strict';
// Horizontal rigid bodies in world metres. Masses are game tuning in kg.
function travelSpeed(){return hypot(car.v+sin(car.heading)*car.kickX+cos(car.heading)*car.kickZ,car.sideV+cos(car.heading)*car.kickX-sin(car.heading)*car.kickZ)}
const masses=[920,1690,2050,1140,1440,1840,1980,1040,1310,650,8650,1935,1470];
function makeBody(t){
 const own=t===car,profile=own?player():t;
 const m=own?masses[cfg.model]:t.special?t.special==='ambulance'?3320:265:t.type?[0,7650,10800,580][t.type]:masses[t.model];
 const w=profile.w*.495,l=profile.l*.498;
 const h=own?car.heading:Math.atan(dx(t.s))+(t.dir<0?PI:0)+t.yaw;
 const c=cos(h),s=sin(h),state=own?null:t.motion;
 return {t,x:roadX(t.s,t.d),z:t.s,c,s,w,l,h,
  vx:own?s*t.v+c*t.sideV+t.kickX:state?state.x:s*t.v,
  vz:own?c*t.v-s*t.sideV+t.kickZ:state?state.z:c*t.v,
  spin:own?t.yawRate+t.spin:state?state.spin:0,
  mass:1/m,inertia:3/(m*(w*w+l*l)),changed:false}
}
function fixedBody(x,z,h,w,l){
 return {x,z,c:cos(h),s:sin(h),w,l,vx:0,vz:0,spin:0,mass:0,inertia:0}
}
function extent(b,x,z){return abs(x*b.c-z*b.s)*b.w+abs(x*b.s+z*b.c)*b.l}
function advanceCrash(t,dt){
 const a=t.motion,base=Math.atan(dx(t.s))+(t.dir===1?0:PI),h=base+t.yaw;
 const x=roadX(t.s,t.d);
 a.time=max(0,a.time-dt);
 const rolling=hypot(a.x,a.z);
 if(a.time>0){
  const skid=abs(a.x*cos(h)-a.z*sin(h));
  const f=max(0,1-dt*(2.2+min(5,skid))/max(.01,rolling));
  a.x*=f;a.z*=f;a.spin*=Math.exp(-dt*1.64);
 }else{
  // Return to traffic progressively after the initial free slide.
  const lateral=clamp((lanePos(t.dir,t.lane)-t.d)*.66,-2.1,2.1);
  const speed=clamp((a.x*sin(base)+a.z*cos(base))+dt*1.7,0,t.top);
  const f=1-Math.exp(-dt*2.6);
  a.x=mix(a.x,speed*sin(base)+lateral*cos(base)*t.dir,f);
  a.z=mix(a.z,speed*cos(base)-lateral*sin(base)*t.dir,f);
  const aim=wrapAngle(base+atan2(lateral*t.dir,max(speed,6))-h);
  a.spin=mix(a.spin,clamp(aim*3.2,-1.5,1.5),1-Math.exp(-dt*6));
 }
 t.s+=a.z*dt;
 t.d=(x+a.x*dt-center(t.s))/hypot(1,dx(t.s));
 t.yaw=wrapAngle(h+a.spin*dt-Math.atan(dx(t.s))-(t.dir===1?0:PI));
 t.v=max(0,a.x*sin(base)+a.z*cos(base));t.slow=a.time>0;t.roll+=dt*(a.x*sin(h)+a.z*cos(h))/.38;
 if(!a.time&&abs(t.yaw)<.045&&abs(t.d-lanePos(t.dir,t.lane))<.12){
  t.motion=null;t.hold=3;t.acc=0;t.yaw=0
 }
}
function commitBody(b){
 if(!b.changed)return;
 const t=b.t;
 t.s=b.z;t.d=(b.x-center(b.z))/hypot(1,dx(b.z));
 if(t===car){
  t.angle=wrapAngle(t.heading-Math.atan(dx(t.s)));
  const forward=b.s*b.vx+b.c*b.vz;
  const dir=t.reverse?-1:1;
  t.v=dir*clamp(dir*forward,0,t.reverse?8.4:player().top*1.12);
  t.sideV=0;
  t.kickX=b.vx-b.s*t.v;t.kickZ=b.vz-b.c*t.v;
  t.spin=clamp(b.spin-t.yawRate,-4.8,4.8);
 }else{
  t.yaw=wrapAngle(b.h-Math.atan(dx(t.s))-(t.dir===1?0:PI));
  t.lane=cfg.lanes&&abs(t.d-lanePos(t.dir,1))<abs(t.d-lanePos(t.dir,0))?1:0;
  t.target=t.lane;t.blink=0;t.acc=0;t.slow=true;t.brakeLamp=.5;
  t.motion={x:b.vx,z:b.vz,spin:clamp(b.spin,-4.8,4.8),time:max(t.motion?.time||0,b.shock||0)};
  t.v=max(0,b.vx*b.s+b.vz*b.c)
 }
}
// Pairwise SAT, using the middle of the overlapping face interval as the contact point.
function collide(a,b){
 const x=b.x-a.x,z=b.z-a.z;
 if(x*x+z*z>(a.l+b.l+a.w+b.w)**2)return false;
 let depth=Infinity,nx,nz;
 for(const [u,v] of [[a.c,-a.s],[a.s,a.c],[b.c,-b.s],[b.s,b.c]]){
  const d=x*u+z*v,over=extent(a,u,v)+extent(b,u,v)-abs(d);
  if(over<=0)return false;
  if(over<depth){depth=over;nx=d<0?-u:u;nz=d<0?-v:v}
 }
 const u=nz,v=-nx,t=x*u+z*v,wa=extent(a,u,v),wb=extent(b,u,v);
 const q=(max(-wa,t-wb)+min(wa,t+wb))*.5,p=extent(a,nx,nz)-depth*.5;
 resolveContact(a,b,nx,nz,nx*p+u*q,nz*p+v*q,depth);
 return true
}
function resolveContact(a,b,nx,nz,ax,az,depth){
 const bx=ax+a.x-b.x,bz=az+a.z-b.z,m=a.mass+b.mass;
 const ux=a.vx+a.spin*az-b.vx-b.spin*bz,uz=a.vz-a.spin*ax-b.vz+b.spin*bx;
 const closing=ux*nx+uz*nz;
 const ra=az*nx-ax*nz,rb=bz*nx-bx*nz;
 const bounce=(b.mass?.19:.24)*clamp((closing-1.1)/6);
 const j=max(0,closing)*(1+bounce)/(m+ra*ra*a.inertia+rb*rb*b.inertia);
 const ta=az*nz+ax*nx,tb=bz*nz+bx*nx;
 const jt=clamp((ux*nz-uz*nx)/(m+ta*ta*a.inertia+tb*tb*b.inertia),-j*.28,j*.28);
 const ix=nx*j+nz*jt,iz=nz*j-nx*jt;
 function push(body,sign,r,t){
  if(!body.mass)return;
  body.changed=true;
  const sep=(depth+.0005)*body.mass*sign/m;
  body.x+=nx*sep;body.z+=nz*sep;
  body.vx+=ix*body.mass*sign;body.vz+=iz*body.mass*sign;
  body.spin+=sign*(r*j+t*jt)*body.inertia;
  if(closing>1.6)body.shock=clamp(.38+closing*.033,.45,1.95)
 }
 push(a,-1,ra,ta);push(b,1,rb,tb);
 if((a.t===car||b.t===car)&&closing>1.35){
  car.cruise=car.auto=false;
  if(!collision){
   collision=.19;
   car.jolt=clamp(closing/22);
   if(cfg.simulation)travel.damage=clamp(travel.damage+max(0,closing-2)*.012);
   tap(clamp(126-closing*2,48,120),.14+.19*car.jolt,.22+.53*car.jolt)
  }
 }
}
function roadContacts(a){
 const s=a.z,h=Math.atan(dx(s)),u=cos(h),v=-sin(h);
 const side=a.t===car?trafficSide():a.t.dir*trafficSide();
 // Signed distance to the median and outer rail in the local road frame.
 const d=(a.x-center(s))*u;
 const low=cfg.lanes&&side===1?.48:-width-3.73-bay(s)*1.21,high=cfg.lanes&&side===-1?-.48:width+3.73;
 const r=extent(a,u,v);
 const sign=d+r>high?1:d-r<low?-1:0;
 if(sign){
  const nx=u*sign,nz=v*sign;
  const lateral=a.c*nx-a.s*nz,long=a.s*nx+a.c*nz;
  const end=a.l*clamp(long*8,-1,1),outer=a.w*clamp(lateral*8,-1,1);
  resolveContact(a,fixedBody(a.x,a.z,h,0,0),nx,nz,outer*a.c+end*a.s,-outer*a.s+end*a.c,sign===1?d+r-high:low-d+r)
 }
 if(hasTolls()){
  const z=nearPlaza(s);
  if(abs(z-s)<13)for(const offset of [4.2,8.38]){
   const yaw=Math.atan(dx(z)),dist=side*offset;
   collide(a,fixedBody(center(z)+cos(yaw)*dist,z-sin(yaw)*dist,yaw,.375,6.2))
  }
 }
}
function contacts(){
 const a=makeBody(car),near=[];
 for(const t of traffic)if(abs(t.s-car.s)<13||t.motion)near.push(makeBody(t));
 // Also allow a struck vehicle to push another vehicle.
 for(let i=0;i<traffic.length;i++){
  const t=traffic[i];if(!t.motion)continue;
  for(const n of traffic)if(abs(n.s-t.s)<12&&!near.some(b=>b.t===n))near.push(makeBody(n))
 }
 for(let n=0;n<3;n++){
  for(const b of near)collide(a,b);
  for(let i=0;i<near.length;i++){
   const b=near[i];
   for(let j=i+1;j<near.length;j++)if(b.changed||b.t.motion||near[j].changed||near[j].t.motion)collide(b,near[j]);
   if(b.changed||b.t.motion)roadContacts(b)
  }
  roadContacts(a)
 }
 commitBody(a);for(const b of near)commitBody(b)
}
