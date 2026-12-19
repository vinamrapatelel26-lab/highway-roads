'use strict';
const touchDrive=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
cfg.wipers=0;cfg.warmGarage=true;
if(touchDrive)cfg.mirrors=1;
const car={rollWheel:0,s:0,d:0,v:0,angle:0,steer:0,signal:0,braking:false,auto:false,cruise:false,trip:0};
let approachingGroup=0;
let traffic=[],keys={},paused=true,panelOpen=false,collision=0,clock=0,orbit=0,tilt=0,drag=null,sound=null,blinker=false,turnStart=0,trafficRandom;
const cameraNames=['Chase','Far chase','Cockpit','Orbit','Bonnet','Bumper','Cinematic (Autodrive)'],modes=['AWD','FWD','RWD'];
const binding={gas:'KeyW',brake:'KeyS',left:'KeyA',right:'KeyD',hand:'Space',leftSignal:'KeyZ',rightSignal:'KeyX',hazard:'KeyV',auto:'KeyF',cruise:'KeyJ',faster:'KeyI',slower:'KeyK',camera:'KeyC',lights:'KeyH',reset:'KeyR',pause:'KeyP',mute:'KeyM',hide:'KeyU',down:'KeyQ',up:'KeyE',gearMode:'KeyG',wipers:'KeyB',horn:'KeyN',ignition:'KeyY',windows:'KeyO',behind:'Backspace',photo:'F8',mode:'Digit3',info:'Digit4'};
const labels=['Accelerate','Brake / reverse','Steer left','Steer right','Handbrake','Left indicator','Right indicator','Hazards','Autodrive','Cruise control','Speed +5','Speed −5','Change camera','Headlights','Return to lane','Pause','Mute','Toggle HUD','Shift down','Shift up','Transmission','Wipers','Horn','Ignition','Windows','Look behind','Photo mode','Performance','Infotainment'];
const defaults={...binding};
function save(){try{localStorage.setItem('hr.settings.v14',JSON.stringify({cfg,binding}))}catch{}}
try{let data=JSON.parse(localStorage.getItem('hr.settings.v14')||localStorage.getItem('hr.settings.v13')||localStorage.getItem('hr.settings.v12.1')||localStorage.getItem('hr.settings.v12')||localStorage.getItem('hr.settings.v11')||localStorage.getItem('hr.settings.v10')||localStorage.getItem('hr.settings.v9')||localStorage.getItem('hr.settings.v8')||localStorage.getItem('hr.settings.v7')||localStorage.getItem('hr.settings.v6')||localStorage.getItem('hr.settings.v5'));if(data){Object.assign(cfg,data.cfg);
 if(!localStorage.getItem('hr.settings.v14')&&!localStorage.getItem('hr.settings.v13')&&!localStorage.getItem('hr.settings.v12.1')){
  if(localStorage.getItem('hr.settings.v12')){
   if(cfg.model===9)cfg.model=1;
   else if(cfg.model===10||cfg.model===11)cfg.model--;
   if(Array.isArray(data.cfg?.paint))cfg.paint.splice(9,1)
  }else{
   cfg.tolls=false;
   if(cfg.model===6)cfg.model=1;
   if(cfg.paint)cfg.paint[6]=fleet[6].color
  }
 }
 if(!localStorage.getItem('hr.settings.v14')&&!localStorage.getItem('hr.settings.v13')&&!localStorage.getItem('hr.settings.v12.1')&&!localStorage.getItem('hr.settings.v12')&&!localStorage.getItem('hr.settings.v11')){
  cfg.paint=Array.from(cfg.paint||[]);
  for(const id of [0,3])cfg.paint[id]=fleet[id].color;
  if([0,3].includes(cfg.model))cfg.model=1
 }
 if(!localStorage.getItem('hr.settings.v14')&&!localStorage.getItem('hr.settings.v13')&&cfg.autoSpeeds?.[2]===165)cfg.autoSpeeds[2]=autoProfiles[2].speed;
 for(const key of Object.keys(binding))if(data.binding?.[key])binding[key]=data.binding[key];
 if(cfg.highBeam)cfg.lights=3;cfg.autoLights=cfg.lights===0;
 for(const key of ['simulation','abs','tc','highBeam','fogLamps'])delete cfg[key];
 if(!data.binding?.horn&&Object.keys(binding).some(k=>k!=='horn'&&binding[k]===binding.horn))
  binding.horn=['KeyY','KeyT','KeyL','KeyO','KeyD','Digit9'].find(x=>!Object.values(binding).includes(x))||'KeyN'
 }}catch{}
// Older phones saved Economy automatically, even before the first drive.
if(touchDrive&&!cfg.mobileQualitySet){
 if(cfg.quality===0)cfg.quality=1;
 cfg.mobileQualitySet=true
}
if(!Number.isInteger(cfg.model)||!fleet[cfg.model])cfg.model=1;
cfg.paint=fleet.map((v,i)=>Number.isInteger(cfg.paint?.[i])&&paints[cfg.paint[i]]?cfg.paint[i]:v.color);
if(![0,1,2].includes(cfg.autoMode))cfg.autoMode=1;
cfg.autoSpeeds=autoProfiles.map((p,i)=>Number.isFinite(cfg.autoSpeeds?.[i])?clamp(cfg.autoSpeeds[i],20,p.attack?330:180):p.speed);
// Four six-hour anchors. Keep the saved start time separate from the live sky.
let solarPhase=cfg.time;
function resetSky(){solarPhase=cfg.time}
function advanceSky(dt){
 if(cfg.cycle)solarPhase=(solarPhase+dt/(cfg.cycleMinutes*15))%4
}
function skyTime(){return photo?photo.time:cfg.cycle?solarPhase:cfg.time}
function solarLabel(){
 if(!cfg.cycle)return times[cfg.time];
 const minute=floor((skyTime()+1)*360)%1440;
 return String(floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0')
}
function cretaHeld(){return cfg.model===cretaId&&cfg.cretaMode&&(keys.horn||padInput.horn)&&!paused&&!panelOpen}
// A full Creta flash takes 360 ms, with equal light and dark intervals.
function playerHeadlights(){return cretaHeld()?(clock-car.hornStart)%.36<.18:headlights()}
function nightLights(s){const t=skyTime();return t>=1.92||t<.15||localWeather()>=2||inTunnel(s)}
function headlights(){return cfg.lights===3||cfg.lights===1||cfg.lights===0&&nightLights(car.s)}
function trafficFlash(t){const left=t.flashUntil-clock;return left>0&&(left<.16||left>.32)}
function trafficLights(t){return nightLights(t.s)||trafficFlash(t)}
function flash(){return !!car.signal&&(clock-turnStart)%.76<.38}
function msg(s){let el=$('msg');el.textContent=s;el.hidden=false;clearTimeout(msg.id);msg.id=setTimeout(()=>el.hidden=true,1950)}
const colors=[0xedede6,0xbb3430,0x4d7c9f,0x243444,0xe7b344,0x599184,0x939fa8];
function addTraffic(z,dir,lane=0){
 let r=trafficRandom,u=r(),type=u<.63?0:u<.80?1:u<.9?2:3;
 if(lane&&type!==0&&r()<.77)type=0;
 const city=cfg.world===4;
 if((city||lane)&&type===3)type=0;
 const taxi=city&&type===0&&r()<.37;
 const choices=city?[1,2,3,3,8,1,3,4]:[0,0,3,3,5,6,6,7,7,8,8,9,9];
 const model=type===0?(taxi?3:choices[floor(r()*choices.length)]):type===1&&!city?truckId:0;
 const style=floor(r()*4),patience=.85+r()*.38;
 const paint=taxi?0xffb514:city&&type===2?0xf0f4f6:colors[floor(r()*colors.length)];
 let top=([25,14,17,9][type]+r()*8)+(lane?4:0);if(city)top*=.88;
 if(cfg.world===5)top=min(top,bendLimit(z,dir,1,4.1,3.7)+9);
 if(type===0)top=min(fleet[model].top*.83,top*(.86+.18/patience));
 if(model===truckId)top=min(top,22);
 const special=!city&&cfg.density&&type===0?(u<.021?'ambulance':u<.099?'bike':u<.151?'scooter':''):'';
 const personality=special==='ambulance'?'emergency':patience<.947?'impatient':patience>1.134?'cautious':'steady';
 if(special)top=special==='ambulance'?36:special==='bike'?22:15;
 traffic.push({s:z,dir,type,special,personality,top,model,taxi,style,patience,acc:0,roll:0,brakeLamp:0,v:min(top,cfg.world===5?bendLimit(z,dir,1,3.3,3.25):hasTolls()?tollSpeed(nearPlaza(z)-z):Infinity),w:special?special==='ambulance'?2.08:.77:type?[0,2.55,2.52,1.43][type]:fleet[model].w,l:special?special==='ambulance'?5.28:2:type?[0,8.2,9.5,2.66][type]:fleet[model].l,c:paint,lane,d:lanePos(dir,lane),yaw:0,target:lane,hold:0,blink:0})
}
function fillTraffic(initial=false){
 if(!cfg.density){traffic=[];return}
 const gap=cfg.lanes?3950/cfg.density:2900/cfg.density;
 for(const dir of [1,-1])for(let lane=0;lane<=cfg.lanes;lane++){
 let lo=Infinity,hi=-Infinity;
 for(let t of traffic)if(t.dir===dir&&(t.lane===lane||t.target===lane)){lo=min(lo,t.s);hi=max(hi,t.s)}
 const spacing=gap*(lane?1.52:1);
 if(hi===-Infinity){
  hi=car.s+max(initial?39:395,spacing*(.46+trafficRandom()*.65));lo=car.s-max(initial?0:395,spacing*.72+22);
  if(hi-car.s<620||spacing>450)addTraffic(hi,dir,lane);
  if(car.s-lo<620)addTraffic(lo,dir,lane)
 }
 // The edges stay out of sight and never spawn beside an existing vehicle.
 const put=z=>{if((initial||abs(z-car.s)>390)&&!traffic.some(t=>dir===t.dir&&abs(t.s-z)<14&&abs(t.d-lanePos(dir,lane))<2.8))addTraffic(z,dir,lane)};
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
function resetTraffic(){approachingGroup=0;trafficRandom=randomAt(24680+floor(car.s));traffic=[];fillTraffic(true)}
function clearControls(){
 stopCretaHorn();stopHorn();keys={};padDown=padInput={};
 for(const b of document.querySelectorAll('[data-key]')){
  b.pointerOwner=null;b.classList.toggle('held',false)
 }
 $('touchTools').open=false
}
function resetLane(){resetPilot();invalidateViews();
 Object.assign(car,{d:lanePos(1,0),gear:1,rpm:850,shift:0,load:0,limiter:false,v:0,angle:0,steer:0,signal:0,auto:false,cruise:false,braking:false});collision=0;clearControls();orbit=tilt=0;resetMotion();resetTraffic()
}
function newWorld(){resetSystems();resetSky();seedWorld();car.s=car.trip=0;resetLane();save()}
function signal(n){if(car.auto){car.auto=false;resetPilot()}car.signal=car.signal===n?0:n;turnStart=clock;travel.turnD=car.d;travel.turned=false}
function camera(which){cfg.cam=which;orbit=which===3?-.79:0;tilt=0;save();msg(which===6&&!car.auto?'Press '+keyName(binding.auto)+' for cinematic Autodrive':cameraNames[which])}
function action(k){if(k==='wipers'){cfg.wipers=(cfg.wipers+1)%4;save();msg('Wipers / '+wiperNames[cfg.wipers]);return}
 if(k==='pause'){if(stage==='road')goScreen('pause');else if(stage==='pause')goScreen('road');return}
 if(paused)return;
 systemAction(k);
 if((k==='auto'||k==='cruise')&&!travel.engine){msg('Start the engine first');return}
 if(k==='horn'){soundHorn();return}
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
  const value=clamp((car.auto?autoKmh():cfg.cruise)+(k==='faster'?5:-5),20,car.auto?autoMax():180);
  if(car.auto)cfg.autoSpeeds[cfg.autoMode]=value;else cfg.cruise=value;
  msg((car.auto?autoProfile().name:'Cruise')+' · '+value+' km/h');save()
 }
 if(k==='camera')camera((cfg.cam+1)%cameraNames.length);
 if(k==='lights'){
  cfg.autoLights=false;cfg.lights=cfg.lights===3?2:headlights()?3:1;
  msg(['','Dipped beam','Lights off','High beam'][cfg.lights]);save()
 }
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
// A horn asks the nearest car ahead to make room. It never overrides a gap check.
function soundHorn(){
 if(!keys.horn&&(sound?.heldHorn||clock<(car.nextHorn||0)))return;
 car.nextHorn=clock+.45;car.hornStart=clock;
 if(cfg.model!==truckId||keys.horn||padInput.horn)hornNote();requestPass()
}
function requestPass(){
 car.nextPass=clock+1.03;
 if(car.reverse||abs(car.angle)>.55)return;
 let front=null;
 for(const t of traffic){
  const dz=t.s-car.s;
  if(t.motion||t.dir!==1||dz<0||dz>68||abs(t.d-car.d)>1.68||front&&front.s<t.s)continue;
  front=t
 }
 if(!front||front.lane!==front.target||clock<(front.ackUntil||0))return;
 front.ackUntil=clock+4.5;front.yieldUntil=clock+3.4;front.hold=.18*front.patience;
 front.reactAt=clock+front.hold
}
function movingTraffic(dt){
 const rain=atmosphereValue([0,0,.69,0,0,1]);
 if(cretaHeld()&&clock>=car.nextPass)requestPass();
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
  let zone=hasTolls()?abs(nearPlaza(t.s)-t.s):Infinity,desired=min(t.top,tollSpeed(zone)),ahead=Infinity,pace=0,leader=null;
  t.hold=max(0,t.hold-dt);
  const emergency=t.special==='ambulance',impatient=t.personality==='impatient'||emergency;
  const wet=inTunnel(t.s)?0:rain,care=t.personality==='cautious'?1.21:impatient?.87:1;
  const climb=t.type===1?clamp(grade(t.s)*dir*7.8,0,.53):0;
  desired*= (1-climb)*(1-wet*(care*.13));
  if(cfg.world===5)desired=min(desired,bendLimit(t.s,dir,1-wet*.31,3.3/care,3.25));
  if(cfg.world<4&&!emergency){
   const road=mod(t.s,1536);
   if(cfg.density>=55&&!inTunnel(t.s)){
    const jam=clamp((93-abs(road-629))/58)*clamp((cfg.density-53)/39);
    desired=mix(desired,min(desired,6+t.style*1.3),jam)
   }
  }
  for(let j=i+dir;j>=0&&j<traffic.length;j+=dir){
   let b=traffic[j];if(b.dir!==dir)continue;
   let dz=abs(b.s-t.s);if(dz>125)break;
   if(b.lane!==t.lane&&b.target!==t.lane&&b.lane!==t.target&&b.target!==t.target)continue;
   ahead=dz-(t.l+b.l)/2;pace=b.v;leader=b;break
  }
  if(dir===1&&dist<0&&-dist-range<ahead&&(car.auto&&pilot?.to===t.lane&&cfg.lanes||abs(car.d-t.d)<(player().w+.04+t.w)*.5||abs(car.d-lanePos(dir,t.target))<2.49)){
   leader=null;ahead=-dist-range;pace=max(0,car.v*cos(car.angle))
  }
  const boxed=ahead<max(15,t.v*1.8)&&pace<t.top-3&&zone>115&&t.v>3;
  t.waited=boxed?(t.waited||0)+dt:0;
  if(t.waited>(impatient?.42:care*2.1)&&clock>(t.callAt||0)){
   t.flashUntil=clock+.49;t.callAt=clock+7*care;
   if(leader&&abs(dist)<54&&!emergency&&clock>travel.nextCall&&(impatient||t.style===1)){
    travel.nextCall=clock+4.8;
    const hz=t.type===1?185:386+t.style*15,level=.081*(1-abs(dist)/54);
    outsideTone(hz,hz*.98,.32,level,t);outsideTone(hz*1.24,hz*1.24,.27,level*.66,t)
   }
  }
  const rescue=!emergency&&t.type!==3&&traffic.some(b=>b.special==='ambulance'&&b.dir===dir&&b.lane===t.lane&&(t.s-b.s)*dir>0&&(t.s-b.s)*dir<64);
  const yielding=rescue||t.yieldUntil>clock&&clock>=t.reactAt&&dist>0&&dist<82&&abs(t.d-car.d)<1.85;
  if(cfg.lanes&&t.hold===0&&t.lane===t.target&&zone>157&&t.v>1){
   const pass=t.type!==3&&(t.lane<cfg.lanes||impatient)&&ahead<max(44,t.v*(impatient?3.3:2.9)/care)&&pace<t.top-1.9&&ahead>3;
   // A genuine overtake can happen independently. An open road never triggers a yield.
   const target=(pass||yielding)?[t.lane+1,t.lane-1].find(i=>i>=0&&i<=cfg.lanes&&changeClear(t,i)):undefined;
   if(target!==undefined){
    t.givingWay=yielding;
    t.target=target;t.blink=trafficSide()*Math.sign(t.lane-target);t.delay=(yielding?.51:.79)*t.patience;t.progress=0;t.hold=6.5*t.patience
   }else t.hold=.37
  }
  if(t.target!==t.lane){
   t.delay-=dt;
   if(t.delay<=0&&t.progress===0&&(t.v<1||!changeClear(t,t.target)||t.givingWay&&!yielding)){t.target=t.lane;t.blink=0;t.hold=1.3}
   else if(t.delay<=0){
    let u=t.progress=clamp(t.progress+dt*min(1,t.v/5)/(t.patience*(t.type===0?2.65:3.6))),before=t.d;
    t.d=mix(lanePos(dir,t.lane),lanePos(dir,t.target),u*u*(3-2*u));
    t.yaw=clamp(atan2((t.d-before)*dir,dt*max(t.v,8)),-.15,.15);
    if(u>=1){t.lane=t.target;t.blink=0;t.yaw=0;t.yieldUntil=0;t.givingWay=false}
   }
  }
  // On undivided roads, ease towards the outer edge inside the lane.
  if(!t.motion&&t.dir===1&&t.lane===t.target&&!cfg.lanes&&(t.ackUntil||t.courtesy)){
   const prev=t.d,edge=yielding&&zone>75?.44:0;
   t.courtesy=mix(t.courtesy||0,edge,1-Math.exp(-dt*2.6));
   t.d=lanePos(t.dir,t.lane)+trafficSide()*t.courtesy;
   t.yaw=clamp(atan2(t.d-prev,dt*max(t.v,10)),-.09,.09);
   t.blink=0;if(t.courtesy<.001&&clock>=t.ackUntil){t.d=lanePos(t.dir,t.lane);t.courtesy=t.ackUntil=t.yaw=0}
  }
  const headway=([1.1,1.48,1.37,1.05][t.type])*t.patience*care*(1+.62*wet);
  if(ahead<125){
   const safe=sqrt(pace*pace+2*(4.7-wet*1.35)*max(0,ahead-3));
   desired=min(desired,safe,max(0,pace+(ahead-3.2-t.v*headway)*.72));
  }
  const urgent=ahead<max(3,(t.v-pace)*1.36);
  const accel=clamp((desired-t.v)*(yielding?2.1:1.6),-6.8,[2.95,1.42,1.73,1.98][t.type]*(1-climb)/t.patience/care);
  t.acc=urgent?-10.7:t.acc+clamp(accel-t.acc,-dt*9,dt*4.8);
  if(urgent&&pace>=t.v)t.acc=min(0,accel);
  const old=t.v;
  t.v=clamp(t.v+t.acc*dt,0,t.top);
  if(ahead<1.6)t.v=min(t.v,max(0,pace));
  t.brakeLamp=old-t.v>.64*dt||t.v<.3?.42:max(0,t.brakeLamp-dt);
  t.slow=t.brakeLamp>0;
  t.roll=(t.roll+t.v*dt/(t.type===0?fleet[t.model].r:t.type===3?.266:t.model===truckId?.421:.427))%TAU;
  t.s+=dir*t.v*dt/(cfg.world===5?1-passPlan(t.s).bend*t.d:hypot(1,dx(t.s)));
 }

}
newWorld();if(cfg.cam===3)orbit=-.79;
