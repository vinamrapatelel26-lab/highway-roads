'use strict';
const wiperNames=['Automatic','Off','Low','High'];
let lastGlassTruck=false,lastWipe=0,sweep=0,prevBlade=0,beads=[];
function glassWeather(f){
 const wet=rainfall()>.08||localWeather()===4&&!inTunnel(car.s);
 const dt=clamp(clock-lastWipe,0,.12);lastWipe=clock;
 const speed=[wet?(localWeather()===4?.76:.5+rainfall()):0,0,.74,1.48][cfg.wipers];
 if(speed||sweep){sweep+=dt*(speed||1);if(sweep>=1)sweep=speed?sweep%1:0}
 const a=.055+1.54*(.5-.5*cos(sweep*TAU)),suv=[5,6,7,8,truckId].includes(cfg.model),dir=-trafficSide();
 const truck=truckView(),pivots=truck?[-.115,.966]:[-.025,.746],radius=truck?.637:.738;
 const top=truck?.264:suv?.221:.164,base=truck?1.052:suv?.965:1.107,front=truck?.978:suv?.54:.397;
 const height=hypot(top+.28,base-front);
 const p=(x,y,z=0)=>[dir*x,-.28+y*(top+.28)/height,base-.021+y*(front-base)/height+z];
 if(lastGlassTruck!==truck){beads=[];lastGlassTruck=truck}
 if(wet){
  for(let i=0;i<dt*433&&dt>0&&beads.length<620;i++){
   const y=Math.random()*height;
   beads.push([(Math.random()*2-1)*(truck?1.103:.805-.154*y/height),y,.0011+Math.random()*.0021,1+Math.random()*1.9])
  }
  beads=beads.filter(b=>{
   b[3]-=dt;b[1]-=b[2]*dt*11;
   if(b[3]<0||b[1]<0)return false;
   const [x,y,r]=b;
   for(let pivot of pivots){
    const angle=atan2(y,pivot-x),dist=hypot(pivot-x,y);
    if(dist<radius&&dist>.083&&angle>=min(prevBlade,a)-.025&&angle<=max(prevBlade,a)+.025)return false
   }
   f.m.tri(p(x-r,y),p(x+r,y),p(x,y+r*1.66),0x9fbacc,14);
   f.m.tri(p(x-r,y),p(x+r,y),p(x,y-r),0x324555,13);return true
  })
 }else beads=[];
 prevBlade=a;
 for(let pivot of pivots){
  const point=(r,w)=>p(pivot-r*cos(a)+w*sin(a),r*sin(a)+w*cos(a),-.014);
  for(let [r,t,w,c] of [[0,.49,.007,0x353c46],[.085,radius,.011,0x131720],[.12,.701,.002,0x535862]]){
   f.quad(point(r,-w),point(t,-w),point(t,w),point(r,w),c,13)
  }
 }
}

// Fixed seeds keep the two panes stable when the driver turns to look.
function sideRain(f){
 const wet=rainfall(),top=.119-travel.window*.446;
 if(wet<.04||top<=-.31)return;
 const rand=randomAt(712),speed=abs(car.v);
 for(const side of [-1,1]){
  const x=side*(player().w*.45-.004);
  for(let i=0;i<wet*118;i++){
   const rate=.022+.14*rand(),size=.0008+.0018*rand();
   const z=mod(rand()+clock*rate*speed*.047,1)*.69-.345;
   const y=mod(rand()-clock*rate,1)*.425-.309-travel.window*.446;
   if(y<-.31||y>top)continue;
   f.m.tri([x,y,z-size],[x,y,z+size],[x,y+size*1.6,z+size*speed*.045],0xb4ccd8,14);
   f.m.tri([x,y,z-size],[x,y,z+size],[x,y-size,z],0x2c4759,13)
  }
 }
}
