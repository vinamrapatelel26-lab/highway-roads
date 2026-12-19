'use strict';
// +Z is the road-generation axis. The body keeps its own world heading.
// The lane coordinate is recovered after movement, never used as a steering target in manual.
const wrapAngle=a=>atan2(sin(a),cos(a));
function resetMotion(){
 const heading=Math.atan(dx(car.s));
 Object.assign(car,{scan:null,slide:0,tracks:[],lastPrint:null,heading,follow:heading,backView:0,lock:0,yawRate:0,sideV:0,reverse:false,dwell:0,
  kickX:0,kickZ:0,spin:0,jolt:0,absActive:false,noseDive:0,diveRate:0,pitch:grade(car.s),bank:0,rollWheel:0,rollRate:0,brakePressure:0,throttle:0,angle:0});
}
function rideHeight(){return cfg.world===4?rise(car.s):rise(car.s)-.046*max(0,abs(car.d)-width-.6)}
function roadAttitude(){
 const k=grade(car.s)*hypot(dx(car.s),1),edge=cfg.world===4?0:-Math.sign(car.d)*.046*clamp(abs(car.d)-width+.15);
 return [k*cos(car.heading)+edge*sin(car.angle),-k*sin(car.heading)+edge*cos(car.angle)]
}
function steerAuto(speed,axles){
 const s=car.s,x=roadX(s,car.d),look=autoProfile().attack?clamp(2.3+speed*.37,3.6,32):clamp((pilot.blink?2.7:4)+speed*.58,pilot.blink?3.5:5,28);
 const z=s+look/hypot(1,dx(s));
 // Steer against residual sideways motion before crossing the lane centre.
 const lead=autoProfile().attack?clamp((sin(car.angle)*speed+car.sideV)*.146,-1.05,1.05):0;
 const target=cfg.world===5?passAim(s,car.d,z,pilot.d-lead):atan2(roadX(z,pilot.d-lead)-x,z-s);
 const error=wrapAngle(target-car.heading);
 return Math.atan(2*axles*sin(error)/look)
}
function pedals(dt,traction,slope,cornerGain=1){
 const v=car.v,speed=abs(v),sign=car.reverse?-1:1;
 const brake=car.reverse?keys.gas:keys.brake,drive=car.reverse?keys.brake:keys.gas;
 const control=car.auto||car.cruise;
 let acc=0;
 const changing=brake&&!drive&&!keys.hand&&!control;
 if(changing&&speed<.001&&hypot(car.kickX,car.kickZ)<.2){
  car.dwell+=dt;
  if(car.dwell>=.34){
   car.reverse=!car.reverse;car.gear=1;car.shift=0;car.dwell=0;car.brakePressure=0;car.throttle=0;
   msg(car.reverse?'Reverse':'Drive')
  }
 }else car.dwell=0;
 // Hydraulic pressure has a short take-up and a faster release.
 const pressureRate=brake?14:32;
 car.brakePressure=mix(car.brakePressure,brake||0,1-Math.exp(-dt*pressureRate));
 const tyre=[.94,1.09,1.04,.97,1.15,.82,.91,.93,.98,.88,.8,1.09,1.17][cfg.model];
 const rolling=.53+.0019*speed+.0008*speed*speed;
 const brakeForce=car.brakePressure*(10.9+1.55*clamp(speed/24))*tyre;
 const overrun=travel.engine&&!drive&&!car.reverse&&!car.shift&&!control?
    clamp((speed-4)/3)*clamp((rpmAt(car.gear)-970)/4600)*ratios[car.gear]*(cfg.model===truckId?.87:.49):0;
 car.throttle=mix(car.throttle,drive&&!brake&&!keys.hand?Number(drive):0,1-Math.exp(-dt*10));
 if(control){
  const target=car.auto?pilot.limit:min(player().top,cfg.cruise/3.6);
  acc=clamp((target-v)*(car.auto&&autoProfile().attack?3.8:1.68),-10,min(player().acc*(car.auto&&pilot.defend?1.58:1),car.auto?autoProfile().accel:4.3))
 }else if(keys.hand||brake){
  acc=-sign*max(keys.hand?6.25:0,brakeForce+rolling);
 }else if(drive){
  const maxV=car.reverse?8.4:player().top*1.22;
  const force=car.reverse?min(3.05,player().acc*.56):player().acc*1.58*[1,.92,.97][cfg.drive];
  acc=sign*force*car.throttle*(1-speed/maxV)
 }else acc=-sign*(rolling+brakeForce);
 if(travel.engine){
  acc=powertrain(dt,acc)-overrun;
  if(acc*sign>0)acc*=(1+cfg.performance*.065)*(travel.launch>0?1.38:1);
  if(travel.launch>0&&keys.brake||keys.gas&&keys.hand)car.rpm=3850
 }else{
  if(acc*sign>=0)acc=-sign*rolling;
  car.rpm=car.load=0
 }
 const lateral=clamp(abs(car.yawRate*v)/(10.8*traction*cornerGain),0,.94);
 const reserve=sqrt(1-lateral*lateral);
 const capacity=traction*reserve*10.75*tyre;
 const locked=!!brake&&speed>2.1&&brakeForce>capacity;
 car.absActive=locked;
 const limit=acc*sign<0?capacity:[10.6,7.6,8.8][cfg.drive]*traction*reserve;
 acc=clamp(acc,-limit,limit);
 if(!control&&!keys.hand)acc-=9.81*slope*clamp(speed/2);
 if(cfg.world!==4)acc-=v*clamp(abs(car.d)-width+.15)*(cfg.model===5?.105:.23);
 if(hasTolls())acc=sign*max(-capacity,sign*applyToll(acc,dt));
 let next=clamp(sign*(v+dt*acc),0,car.reverse?8.4:player().top*1.12);
 if(next<.035&&!control&&(!drive||brake||keys.hand))next=0;
 car.v=next*(car.reverse?-1:1);
 car.braking=!!(brake||keys.hand||collision>0||(speed>.15&&(next-speed)/dt<-2.5));
 return (car.v-v)/dt
}
function step(dt){
 clock+=dt;advanceSky(dt);systemsStep(dt);collision=max(0,collision-dt);
 const steer=Number(keys.right||0)-Number(keys.left||0);
 if(steer)car.auto=false;
 if(keys.hand||keys.gas||keys.brake)car.auto=car.cruise=false;
 if(!car.auto&&pilot)resetPilot();
 movingTraffic(dt);
 const s=car.s,d=car.d,h=car.heading,v=car.v,speed=abs(v),x=roadX(s,d);
 const dirt=cfg.world===4?0:clamp(abs(d)-width+.32);
 const grip=cfg.grip*.01*(localWeather()===4?.64:1-rainfall()*.275)*(1-dirt*(cfg.model===5?.23:.49))*
 (1-travel.water*.42);
 if(car.auto)planDrive(dt,grip);
 const axles=player().ax*2;
 // A finite rack speed permits fine key taps. Only the road wheels self-centre.
 // Manual steering gets more cornering authority at speed. Smoothly blend in
 // from 55 km/h so parking, reverse and Autodrive keep their existing response.
 const t=car.auto?0:clamp((speed-15)/39);
 const highway=t*t*(3-2*t);
 const cornerGain=1+highway*(.56+.4*(player().turn-1));
 const lowLock=cfg.model===truckId?.81:.685+.058*(player().turn-1);
 const lockMax=mix(lowLock,.63*player().turn,clamp((speed-3)/10))/(1+.011*speed*speed);
 const desired=car.auto?clamp(steerAuto(speed,axles),-.64,.64):steer*min(lowLock+.015,lockMax*(1+.15*highway));
 // Short taps give smaller corrections on fast roads. Keep full lock at parking speeds.
 const fast=clamp((speed-7)/20),counter=steer*car.lock<0;
 const rate=car.auto?14:(steer?(counter?10.8+6.2*highway:6.6-1.2*fast+1.8*highway)*cfg.sensitivity*.01:9.7+2.7*fast+6.5*highway);
 car.lock=mix(car.lock,desired,1-Math.exp(-dt*rate));
 if(!steer&&!car.auto&&abs(car.lock)<.00018)car.lock=0;
 car.steer=car.lock/.64;
 const [slope,camber]=roadAttitude(),acc=pedals(dt,grip,slope,cornerGain);
 const longitudinal=(car.v+v)*.5,motionSpeed=abs(longitudinal);
 const steerRate=longitudinal*Math.tan(car.lock)/axles;
 const maxYaw=grip*10.2*cornerGain/max(3,motionSpeed);
 const hand=keys.hand?clamp(motionSpeed/7):0;
 // On rear-drive cars, break traction with power and steering or a handbrake tap.
 const rear=!car.auto&&!car.cruise&&!car.reverse&&cfg.drive===2&&motionSpeed>6;
 const slip=rear?clamp((abs(steerRate)/maxYaw-.68)*2.5)*car.throttle*clamp((33-motionSpeed)/11):0;
 const loose=rear?max(hand,slip,abs(car.slide)*car.throttle*.93):0;
 const direction=abs(car.slide)>.2?Math.sign(car.slide):Math.sign(car.lock);
 car.slide=mix(car.slide,direction*loose,1-Math.exp(-dt*(loose?5:3.5)));
 const targetYaw=clamp(steerRate,-maxYaw,maxYaw)*(1+.48*hand)+car.slide*maxYaw*.55;
 const response=(14-4*clamp(motionSpeed/35)+4.8*highway)*sqrt(grip)*(cfg.drive===1?.91:1);
 car.yawRate=mix(car.yawRate,targetYaw,1-Math.exp(-dt*response));
 if(motionSpeed<.02||abs(car.yawRate)<.00002&&car.lock===0)car.yawRate=0;
 else car.yawRate=clamp(car.yawRate,-motionSpeed*.335,motionSpeed*.335);
 // The rear axle follows the wheelbase arc. Lateral inertia grows when tyres lose grip.
 const sideTarget=car.yawRate*(axles*.5-longitudinal*(.018/grip+hand*.23))-car.slide*motionSpeed*.32;
 car.sideV=mix(car.sideV,sideTarget,1-Math.exp(-dt*max(3,21*grip*(1-hand*.74))));
 if(motionSpeed<.02)car.sideV=0;
 const dh=(car.yawRate+car.spin)*dt,mid=h+dh*.5;
 const moveX=(sin(mid)*longitudinal+cos(mid)*car.sideV+car.kickX)*dt;
 const moveZ=(cos(mid)*longitudinal-sin(mid)*car.sideV+car.kickZ)*dt;
 if(moveX||moveZ||dh){
  car.heading=wrapAngle(h+dh);car.s=s+moveZ;
  if(cfg.world===5){
   // Account for the shorter path at the inside of the turn, then rebase
   // the local heading. With no steering the world heading stays fixed.
   const p=passPlan(s);
   car.s=s+moveZ/(1-p.bend*d);
   const change=passPlan(car.s).yaw-p.yaw;
   car.heading=wrapAngle(car.heading-change);car.follow=wrapAngle(car.follow-change)
  }
  car.d=(x+moveX-center(car.s))/hypot(1,dx(car.s));
  car.angle=wrapAngle(car.heading-Math.atan(dx(car.s)));
 }
 // Preserve momentum as an impact spins the chassis, then let the tyres recover grip.
 if(abs(car.spin)>.001){
  car.kickX+=(sin(h)-sin(car.heading))*car.v;
  car.kickZ+=(cos(h)-cos(car.heading))*car.v
 }
 const slide=hypot(car.kickX,car.kickZ),damping=max(0,1-dt*grip*(6.8+3.2*car.brakePressure+.28*slide)/max(.001,slide));
 car.kickX*=damping;car.kickZ*=damping;car.spin*=Math.exp(-dt*(1.62+grip));
 if(abs(car.spin)<.002)car.spin=0;
 car.jolt*=Math.exp(-dt*7.9);
 contacts();tyreMarks();if(!car.auto&&pilot)resetPilot();
 const actual=cfg.world===5?hypot(moveX,moveZ):hypot(roadX(car.s,car.d)-x,car.s-s);
 car.trip+=actual;car.rollWheel=(car.rollWheel+(moveX*sin(mid)+moveZ*cos(mid))/player().r)%TAU;
 const bank=camber+clamp(car.yawRate*longitudinal*.0031*(player().h/1.4)*(1-.11*cfg.performance),-.043,.043);
 car.rollRate+=(83*(bank-car.bank)-13.8*car.rollRate)*dt;car.bank+=car.rollRate*dt;
 const diveTarget=clamp(acc*(player().h/1.46)*.0025,-.033,.024);
 car.diveRate+=(108*(diveTarget-car.noseDive)-15*car.diveRate)*dt;
 car.noseDive+=car.diveRate*dt;
 car.pitch=mix(car.pitch,slope+car.noseDive,1-Math.exp(-dt*16));
 // Let the chase camera trail the turn without snapping across the yaw wrap.
 const trail=car.reverse?0:clamp(car.yawRate*.17,-.105,.105)*clamp(motionSpeed/10);
 const gap=wrapAngle(car.heading-trail-car.follow);
 car.follow=wrapAngle(car.follow+gap*(1-Math.exp(-dt*(4.5+3*clamp(abs(gap)-.38)))));
 car.backView=clamp(car.backView+(car.reverse?1:-1)*dt*1.21);
 if(!drag&&cfg.cam!==3){orbit*=Math.exp(-dt*5);tilt*=Math.exp(-dt*5)}
}

function tyreMarks(){
 const t=car.tracks;
 while(t.length&&(clock-t[0][0]>32||t.length>230))t.shift();
 if(abs(car.v)<3||abs(car.d)>width||!(keys.hand||abs(car.slide)>.27||car.absActive||abs(car.sideV)>3)){
  car.lastPrint=null;return
 }
 const x=roadX(car.s,car.d),last=car.lastPrint;
 if(last&&hypot(last.x-x,last.s-car.s)<.46)return;
 const h=car.heading,r=player().ax;
 const edges=[-.41,.41].flatMap(side=>[-.092,.092].map(a=>{
  const d=side*player().w+a,z=car.s-r*cos(h)-d*sin(h);
  const point=[x+d*cos(h)-r*sin(h),rise(z)+.028,z];return cfg.world===5?passPoint(point):point
 }));
 if(last&&abs(car.s-last.s)<4)t.push([clock,last.edges,edges]);
 car.lastPrint={x,s:car.s,edges}
}
function drawTracks(m){
 for(const [time,a,b] of car.tracks||[]){
  const color=blend(0x232327,0x494a4c,clamp((clock-time-20)/12));
  for(const i of [0,2])m.quad(a[i],a[i+1],b[i+1],b[i],color)
 }
}
