'use strict';
cfg.wipers=0;cfg.warmGarage=true;
const car={rollWheel:0,s:0,d:0,v:0,angle:0,steer:0,signal:0,braking:false,auto:false,cruise:false,trip:0};
let approachingGroup=0;
let traffic=[],keys={},paused=true,panelOpen=false,collision=0,clock=0,orbit=0,tilt=0,drag=null,sound=null,blinker=false,turnStart=0,trafficRandom;
const cameraNames=['Chase','Far chase','Cockpit','Orbit'],modes=['AWD','FWD','RWD'];
const binding={gas:'KeyW',brake:'KeyS',left:'KeyA',right:'KeyD',boost:'ShiftLeft',hand:'Space',leftSignal:'KeyZ',rightSignal:'KeyX',hazard:'KeyV',auto:'KeyF',cruise:'KeyJ',faster:'KeyI',slower:'KeyK',camera:'KeyC',lights:'KeyH',reset:'KeyR',pause:'KeyP',mute:'KeyM',hide:'KeyU',down:'KeyQ',up:'KeyE',gearMode:'KeyG',wipers:'KeyB'};
const labels=['Accelerate','Brake / reverse','Steer left','Steer right','Boost','Handbrake','Left indicator','Right indicator','Hazards','Autodrive','Cruise control','Speed +5','Speed −5','Change camera','Headlights','Return to lane','Pause','Mute','Toggle HUD','Shift down','Shift up','Transmission','Wipers'];
const defaults={...binding};
function save(){try{localStorage.setItem('hr.settings.v11',JSON.stringify({cfg,binding}))}catch{}}
try{let data=JSON.parse(localStorage.getItem('hr.settings.v11')||localStorage.getItem('hr.settings.v10')||localStorage.getItem('hr.settings.v9')||localStorage.getItem('hr.settings.v8')||localStorage.getItem('hr.settings.v7')||localStorage.getItem('hr.settings.v6')||localStorage.getItem('hr.settings.v5'));if(data){Object.assign(cfg,data.cfg);
 if(!localStorage.getItem('hr.settings.v11')){
  cfg.paint=Array.from(cfg.paint||[]);
  for(const id of [0,3])cfg.paint[id]=fleet[id].color;
  if([0,3].includes(cfg.model))cfg.model=1
 }
 Object.assign(binding,data.binding)}}catch{}
if(!Number.isInteger(cfg.model)||!fleet[cfg.model])cfg.model=1;
cfg.paint=fleet.map((v,i)=>Number.isInteger(cfg.paint?.[i])&&paints[cfg.paint[i]]?cfg.paint[i]:v.color);
if(![0,1,2].includes(cfg.autoMode))cfg.autoMode=1;
cfg.autoSpeeds=autoProfiles.map((p,i)=>Number.isFinite(cfg.autoSpeeds?.[i])?clamp(cfg.autoSpeeds[i],20,180):p.speed);
function headlights(){return cfg.lights===1||cfg.lights===0&&(cfg.time===3||cfg.time===0||cfg.weather>=2)}
function flash(){return !!car.signal&&(clock-turnStart)%.76<.38}
function msg(s){let el=$('msg');el.textContent=s;el.hidden=false;clearTimeout(msg.id);msg.id=setTimeout(()=>el.hidden=true,1950)}
const colors=[0xedede6,0xbb3430,0x4d7c9f,0x243444,0xe7b344,0x599184,0x939fa8];
function addTraffic(z,dir,lane=0){
 let r=trafficRandom,u=r(),type=u<.51?0:u<.72?1:u<.88?2:3;
 const city=cfg.world===4;
 if((city||lane)&&type===3)type=0;
 const taxi=city&&type===0&&r()<.37;
 const model=type===0?(taxi?3:[0,0,2,6,3,1,6,3][floor(r()*8)]):0;
 const style=floor(r()*4),patience=.85+r()*.38;
 const paint=taxi?0xffb514:city&&type===2?0xf0f4f6:colors[floor(r()*colors.length)];
 let top=([25,14,17,9][type]+r()*8)+(lane?4:0);if(city)top*=.88;
 traffic.push({s:z,dir,type,top,model,taxi,style,patience,acc:0,roll:0,brakeLamp:0,v:min(top,hasTolls()?tollSpeed(nearPlaza(z)-z):Infinity),w:type?[0,2.54,2.52,1.43][type]:fleet[model].w,l:type?[0,7.8,9.5,2.66][type]:fleet[model].l,c:paint,lane,d:lanePos(dir,lane),yaw:0,target:lane,hold:0,blink:0})
}
function fillTraffic(){
 if(!cfg.density){traffic=[];return}
 const gap=cfg.lanes?3950/cfg.density:2900/cfg.density;
 for(const dir of [1,-1])for(let lane=0;lane<=cfg.lanes;lane++){
 let lo=Infinity,hi=-Infinity;
 for(let t of traffic)if(t.dir===dir&&(t.lane===lane||t.target===lane)){lo=min(lo,t.s);hi=max(hi,t.s)}
 const spacing=gap*(lane?1.52:1);
 if(hi===-Infinity){
  hi=car.s+max(39,spacing*(.46+trafficRandom()*.65));lo=car.s-spacing*.72-22;
  if(hi-car.s<620||spacing>450)addTraffic(hi,dir,lane);
  if(car.s-lo<620)addTraffic(lo,dir,lane)
 }
 // The edges stay out of sight and never spawn beside an existing vehicle.
 const put=z=>{if(!traffic.some(t=>dir===t.dir&&abs(t.s-z)<14&&abs(t.d-lanePos(dir,lane))<2.8))addTraffic(z,dir,lane)};
 while(hi<car.s+(!cfg.lanes&&dir===-1?1150:480)){// Groups of oncoming cars leave occasional passing windows on quieter roads.
  let interval=spacing*(.83+.34*trafficRandom());
  if(!cfg.lanes&&dir===-1&&cfg.density<=45&&spacing<500){
   const size=Math.ceil(1320/spacing);
   interval=approachingGroup++%size===size-1?spacing*size-(size-1)*max(26,spacing*.32):max(26,spacing*.32)
  }
  hi+=interval;put(hi)}
 while(lo>car.s-480){lo-=spacing*(.83+.34*trafficRandom());put(lo)}
 }
}
function resetTraffic(){approachingGroup=0;trafficRandom=randomAt(24680+floor(car.s));traffic=[];fillTraffic()}
function resetLane(){resetPilot();invalidateViews();
 Object.assign(car,{d:lanePos(1,0),gear:1,rpm:850,shift:0,load:0,limiter:false,v:0,angle:0,steer:0,signal:0,auto:false,cruise:false,braking:false});collision=0;keys={};orbit=tilt=0;resetMotion();resetTraffic()
}
function newWorld(){seedWorld();car.s=car.trip=0;resetLane();save()}
function signal(n){if(car.auto){car.auto=false;resetPilot()}car.signal=car.signal===n?0:n;turnStart=clock}
function camera(which){cfg.cam=which;orbit=which===3?-.79:0;tilt=0;save();msg(cameraNames[which])}
function action(k){if(k==='wipers'){cfg.wipers=(cfg.wipers+1)%4;save();msg('Wipers / '+wiperNames[cfg.wipers]);return}
 if(k==='pause'){if(stage==='road')goScreen('pause');else if(stage==='pause')goScreen('road');return}
 if(paused)return;
 if(k==='leftSignal'||k==='rightSignal'||k==='hazard')signal(k==='leftSignal'?-1:k==='rightSignal'?1:2);
 if(k==='gearMode'&&(car.auto||car.cruise)){msg('Take manual control to shift');return}
 if(k==='gearMode'){cfg.transmission=1-cfg.transmission;save();msg(cfg.transmission?'Manual · Q down / E up':'Automatic')}
 if(k==='up'||k==='down')shiftGear(car.gear+(k==='up'?1:-1),true);
 if((k==='auto'||k==='cruise')&&car.reverse){msg('Shift to forward drive first');return}
 if(k==='auto'&&!car.auto&&abs(car.angle)>1.15){msg('Face the direction of traffic first');return}
 if(k==='auto'){
  car.auto=!car.auto;car.cruise=false;
  if(car.auto)startPilot();else resetPilot();
  msg(car.auto?'Autodrive · '+autoProfile().name+' · '+autoKmh()+' km/h':'Manual driving')
 }
 if(k==='cruise'){resetPilot();car.cruise=!car.cruise;car.auto=false;msg(car.cruise?'Cruise · '+cfg.cruise+' km/h':'Cruise off')}
 if(k==='faster'||k==='slower'){
  const value=clamp((car.auto?autoKmh():cfg.cruise)+(k==='faster'?5:-5),20,180);
  if(car.auto)cfg.autoSpeeds[cfg.autoMode]=value;else cfg.cruise=value;
  msg((car.auto?autoProfile().name:'Cruise')+' · '+value+' km/h');save()
 }
 if(k==='camera')camera((cfg.cam+1)%4);
 if(k==='lights'){cfg.lights=(cfg.lights+1)%3;msg('Headlights · '+['Auto','On','Off'][cfg.lights]);save()}
 if(k==='reset'){resetLane();msg(cfg.world===4?'Back in the right lane':'Back in the left lane')}
 if(k==='mute'){cfg.mute=!cfg.mute;msg(cfg.mute?'Muted':'Sound on');save()}
 if(k==='hide'){$('hud').hidden=!$('hud').hidden;syncCar()}
}
function trafficSignal(t){return t.blink&&clock%.72<.36?t.blink:0}
function changeClear(t,lane){
 const dest=lanePos(t.dir,lane);
 if(t.dir===1&&(abs(car.d-dest)<2.85||car.auto&&pilot?.to===lane)){
  let dz=car.s-t.s;
  if(dz>0?dz<16+max(0,t.v-car.v)*3:-dz<18+max(0,car.v-t.v)*3.6)return false
 }
 for(let b of traffic){
  if(b.dir!==t.dir||b===t||b.target!==lane&&b.lane!==lane)continue;
  let dz=(b.s-t.s)*t.dir,margin=(b.l+t.l)/2;
  if(dz>0?dz<margin+9+max(0,t.v-b.v)*2.6:-dz<margin+10+max(0,b.v-t.v)*2.6)return false
 }
 return true
}
function movingTraffic(dt){
 let limit=520+max(130,6750/max(1,cfg.density));
 traffic=traffic.filter(t=>abs(t.s-car.s)<limit||!cfg.lanes&&t.dir===-1&&t.s>car.s&&t.s<car.s+2820);
 if(clock>=(movingTraffic.next||0)){fillTraffic();movingTraffic.next=clock+.32}
 traffic.sort((a,b)=>a.s-b.s);
 for(let i=0;i<traffic.length;i++){
  let t=traffic[i],dir=t.dir,dist=t.s-car.s,range=(player().l*abs(cos(car.angle))+player().w*abs(sin(car.angle))+t.l)*.5;
  if(t.motion){
   advanceCrash(t,dt);
   continue
  }
  let zone=hasTolls()?abs(nearPlaza(t.s)-t.s):Infinity,desired=min(t.top,tollSpeed(zone)),ahead=Infinity,pace=0;
  t.hold=max(0,t.hold-dt);
  for(let j=i+dir;j>=0&&j<traffic.length;j+=dir){
   let b=traffic[j];if(b.dir!==dir)continue;
   let dz=abs(b.s-t.s);if(dz>125)break;
   if(b.lane!==t.lane&&b.target!==t.lane&&b.lane!==t.target&&b.target!==t.target)continue;
   ahead=dz-(t.l+b.l)/2;pace=b.v;break
  }
  if(dir===1&&dist<0&&-dist-range<ahead&&(car.auto&&pilot?.to===t.lane&&cfg.lanes||abs(car.d-t.d)<(player().w+.04+t.w)*.5||abs(car.d-lanePos(dir,t.target))<2.49)){
   ahead=-dist-range;pace=max(0,car.v*cos(car.angle))
  }
  if(cfg.lanes&&t.hold===0&&t.lane===t.target&&zone>157&&t.type!==3){
   let pass=t.lane===0&&ahead<max(44,t.v*2.9)&&pace<t.top-1.9&&ahead>3;
   let back=t.lane===1&&ahead>24;
   if((pass||back)&&changeClear(t,1-t.lane)){
    t.target=1-t.lane;t.blink=trafficSide()*(t.target?-1:1);t.delay=.79*t.patience;t.progress=0;t.hold=6.5*t.patience
   }else t.hold=.37
  }
  if(t.target!==t.lane){
   t.delay-=dt;
   if(t.delay<=0&&t.progress===0&&!changeClear(t,t.target)){t.target=t.lane;t.blink=0;t.hold=1.3}
   else if(t.delay<=0){
    let u=t.progress=clamp(t.progress+dt*min(1,t.v/5)/(t.patience*(t.type===0?2.65:3.6))),before=t.d;
    t.d=mix(lanePos(dir,t.lane),lanePos(dir,t.target),u*u*(3-2*u));
    t.yaw=clamp(atan2((t.d-before)*dir,dt*max(t.v,8)),-.15,.15);
    if(u>=1){t.lane=t.target;t.blink=0;t.yaw=0}
   }
  }
  const headway=([1.1,1.48,1.37,1.05][t.type])*t.patience;
  if(ahead<125){
   const safe=sqrt(pace*pace+2*4.7*max(0,ahead-3));
   desired=min(desired,safe,max(0,pace+(ahead-3.2-t.v*headway)*.72));
  }
  const urgent=ahead<max(3,(t.v-pace)*1.36);
  const accel=clamp((desired-t.v)*1.6,-6.8,[2.95,1.42,1.73,1.98][t.type]/t.patience);
  t.acc=urgent?-10.7:t.acc+clamp(accel-t.acc,-dt*9,dt*4.8);
  if(urgent&&pace>=t.v)t.acc=min(0,accel);
  const old=t.v;
  t.v=clamp(t.v+t.acc*dt,0,t.top);
  if(ahead<1.6)t.v=min(t.v,max(0,pace));
  t.brakeLamp=old-t.v>.64*dt||t.v<.3?.42:max(0,t.brakeLamp-dt);
  t.slow=t.brakeLamp>0;
  t.roll=(t.roll+t.v*dt/(t.type===0?fleet[t.model].r:t.type===3?.266:.427))%TAU;
  t.s+=dir*t.v*dt/hypot(1,dx(t.s));
 }

}
newWorld();if(cfg.cam===3)orbit=-.79;
