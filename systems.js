'use strict';
Object.assign(cfg,{performance:0,dynamicWeather:false,autoDip:true,
 autoLights:true,glare:42,reflectRange:140,ambientColor:0,hornStyle:0,seatY:0,seatZ:0,ambient:true,windowOpen:false,
 chaseDist:100,chaseHeight:0,shake:30,targetFps:0,drawRange:0,shadows:0,reflections:0,mirrorDetail:0,aa:0,blur:false,showFps:false,frameCap:0,environment:65});
weather.push('Thunderstorm');
const qualityNames=['Low','Balanced','High','Ultra'];
let photo=null,photoKeys={},fps=0;
const travel={};
function resetSystems(){
 Object.assign(travel,{engine:true,
  lift:0,rate:0,bounce:0,rock:0,axles:[0,0,0],turned:false,turnD:0,adapt:0,cold:1,vapour:0,nextCall:0,gust:0,wash:0,shower:0,emit:0,loadPitch:0,stalk:0,slip:0,water:0,launch:0,puffs:[],smokeAt:0,window:+cfg.windowOpen,
  wx:cfg.weather,from:cfg.weather,blend:1,next:clock+65,lightning:0,storm:clock+6,thunder:Infinity,
  info:0,air:false,rumble:0});
 beads=[];sweep=prevBlade=0;lastWipe=clock
}
function localWeather(){return photo?photo.weather:cfg.dynamicWeather?travel.wx:cfg.weather}
function atmosphereValue(values){
 const i=localWeather();
 return photo||!cfg.dynamicWeather?values[i]:mix(values[travel.from],values[i],travel.blend)
}
const rainfall=()=>inTunnel(car.s)?0:atmosphereValue([0,0,.69,0,0,1]);
function updateWeather(dt){
 const a=travel;
 if(!cfg.dynamicWeather){a.wx=cfg.weather;a.blend=1;a.next=clock+65}
 else if(clock>a.next){
  a.from=a.wx;a.wx=[1,2,5,0,1,3][a.wx];a.next=clock+68;a.blend=0;
  if(a.from===4)clearTiles();
  msg('Weather changing to '+weather[a.wx])
 }
 a.blend=min(1,a.blend+dt/14);
 a.lightning=max(0,a.lightning-3.9*dt);
 if(localWeather()===5&&clock>a.storm&&a.blend>.5){
  let distance=350+Math.random()*1150;
  a.lightning=.64;a.thunder=clock+distance/343;a.storm=clock+9+Math.random()*17
 }
 if(clock>a.thunder){noiseBurst(128,2.3,.6);a.thunder=Infinity}
}
function beamUp(){
 return cretaHeld()||cfg.lights===3&&!(cfg.autoDip&&traffic.some(t=>t.dir<0&&t.s>car.s&&t.s<176+car.s))
}
function systemsStep(dt){
 const a=travel,v=abs(car.v),d=abs(car.d);
 updateWeather(dt);
 a.adapt=mix(a.adapt,+inTunnel(car.s),1-Math.exp(-dt*(inTunnel(car.s)?1.66:2.8)));
 a.window+=clamp(+cfg.windowOpen-a.window,-dt,dt);
 a.stalk=mix(a.stalk,car.signal===2?0:car.signal,dt*14);
 const dirt=cfg.world===4?0:clamp(d-width+.32);
 const strips=cfg.world<4&&!inTunnel(car.s)&&d<width&&mod(car.s,1536)>548&&mod(car.s,1536)<557;
 // Each axle samples the same road profile at its own contact patch.
 const ax=player().ax*cos(car.heading),front=profile(car.s+ax,dirt),rear=profile(car.s-ax,dirt);
 const cross=(.005+.017*dirt)*sin(car.s*1.37+car.d);
 const bump=(front+rear)*.5;
 const spring=cfg.model===5?90:player().h>1.6?105:163;
 a.rate+=(spring*(bump-a.bounce)-sqrt(spring)*1.44*a.rate)*dt;a.bounce+=a.rate*dt;
 const idle=a.engine?clamp(1-v/3)*(cfg.model===truckId?.004:.00145)*sin(clock*TAU*car.rpm/60):0;
 a.lift=a.bounce+idle;
 a.axles=[front-a.lift,rear-a.lift,cross];
 a.rock=mix(a.rock,cross/player().w,dt*5);
 a.loadPitch=mix(a.loadPitch,(front-rear)*.33/player().ax,dt*7);
 if(!car.auto&&abs(car.signal)===1&&v>1){
  const dir=car.signal;
  if(car.lock*dir>.115||(car.d-a.turnD)*dir>1.9)a.turned=true;
  if(a.turned&&clock-turnStart>.42&&abs(car.lock)<.026&&abs(car.yawRate)<.125&&!keys.left&&!keys.right){
   car.signal=0;a.turned=false
  }
 }
 let gust=0;
 for(const t of traffic)if(t.type===1&&abs(t.s-car.s)<19&&abs(t.d-car.d)<8){
  const g=clamp((19-abs(t.s-car.s))/13)*clamp((8-abs(t.d-car.d))/4)*clamp(abs(car.v-t.v*t.dir)/30);
  if(g>abs(gust))gust=Math.sign(t.d-car.d)*g
 }
 a.gust=mix(a.gust,gust,dt*8);
 if(a.engine){
  a.cold=max(0,a.cold-dt*.083);
  if(a.cold&&clock>=a.vapour&&v<15){
   a.vapour=clock+.067;
   const z=-player().l*.51,x=-player().w*.29,h=car.heading;
   a.puffs.push([roadX(car.s,car.d)+cos(h)*x+sin(h)*z,rideHeight()+.18,car.s+cos(h)*z-sin(h)*x,clock,0,a.cold])
  }
 }
 sprayStep(dt,v);
 if(strips&&clock>a.rumble&&v>2){noiseBurst(163,.08,.3);a.rumble=clock+4/v}
 if(cfg.model===truckId&&car.brakePressure>.55&&v>3)a.air=true;
 if(a.air&&car.brakePressure<.12){noiseBurst(2400,.49,.18);a.air=false}
 a.water=clamp((rainfall()-.58)*2.5)*clamp((v-24)/20)*(.45+.55*sin(car.s*.093)**2);
 a.slip=clamp((keys.hand&&keys.gas&&a.engine?1:0)+(keys.hand?v/20:0)+abs(car.sideV)*.16);
 a.launch=max(0,a.launch-dt);
 if(!keys.gas||car.reverse||!a.engine||keys.hand||!cfg.performance)a.launch=0;
 else if(keys.brake)a.launch=[1,2,4,11,12].includes(cfg.model)&&v<.55&&car.gear===1?1.9:0;
 if(clock>a.smokeAt&&(dirt&&v>4||a.slip>.56)){
  a.smokeAt=clock+.043;
  for(let side of [-1,1]){
   let h=car.heading,z=-player().ax,x=side*player().w*.45;
   a.puffs.push([roadX(car.s,car.d)+cos(h)*x+sin(h)*z,rideHeight()+.2,car.s+cos(h)*z-sin(h)*x,clock,dirt])
  }
 }
 while(a.puffs.length&&clock-a.puffs[0][3]>.88)a.puffs.shift()
}
function systemAction(k){
 const a=travel;
 if(k==='ignition'){
  a.engine=!a.engine;if(!a.engine)car.auto=car.cruise=false;
  tap(a.engine?125:77,.34,.32);msg(a.engine?'Engine started':'Ignition off')
 }
 if(k==='windows'){cfg.windowOpen=!cfg.windowOpen;save();msg(cfg.windowOpen?'Windows open':'Windows closed')}
 if(k==='mode'){cfg.performance=(cfg.performance+1)%3;save();msg(['Comfort','Sport','Track'][cfg.performance])}
 if(k==='info'){a.info=(a.info+1)%3;msg(['Navigation','Driver settings','Driving data'][a.info])}
 if(k==='photo')enterPhoto();
}
function cabinOptions(){
 return slider('chaseDist','Chase distance',75,145,5)+slider('chaseHeight','Chase height',-80,130,5,' cm')+slider('shake','Camera shake')+
 '<h3>Lighting</h3>'+toggle('autoLights','Automatic headlights')+toggle('autoDip','Dip for oncoming cars')+slider('glare','Oncoming glare')+'<p>Using the headlight key switches to manual lighting. Turn automatic headlights back on here.</p>'+
 '<h3>Cabin</h3>'+toggle('ambient','Ambient lighting')+toggle('windowOpen','Open windows')+
 select('ambientColor','Ambient colour',['Factory','Mint','Ocean blue','Violet','Pink','Red','Amber','Ice white'])+
 slider('seatY','Seat height',-7,9,1,' cm')+slider('seatZ','Seat forward',-12,8,1,' cm')
}
function graphicsOptions(){
 return  '<h3>Display</h3>'+select('quality','Preset',qualityNames)+slider('fov','Field of view',45,90,1,' deg')+
 select('drawRange','View distance',['Preset','400 m','700 m','950 m','1200 m'])+
 select('shadows','Shadows',['Preset','Low','Medium','High','Ultra'])+
 slider('reflectRange','Reflection distance',30,240,10,' m')+select('reflections','Wet reflections',['Preset','Off','Low','High'])+select('aa','Anti-aliasing',['Preset','Native','1.5x supersample','2x supersample'])+
 select('mirrorDetail','Mirror quality',['Preset','Low','Medium','High'])+toggle('blur','Motion blur')+
 select('frameCap','Frame limit',fpsLabels)+
 select('targetFps','Adaptive resolution',fpsLabels.map((v,i)=>i?'Target '+v:'Off'))+toggle('showFps','FPS counter')
}
function systemHud(){
 const a=travel,t=[];
 if(!a.engine)t.push(keyName(binding.ignition)+'  Start engine');
 if(cfg.lights===3)t.push(beamUp()?'HIGH BEAM':'DIPPED');
 if(cfg.windowOpen)t.push('WINDOWS OPEN');
 if(a.water>.34)t.push('AQUAPLANING');
 if(a.launch>0)t.push(keys.brake?'RELEASE BRAKE':'LAUNCH');
 if(cfg.showFps)t.push(Math.round(fps)+' FPS');
 const label=t.join('  \u00b7  '),el=$('systems');
 el.hidden=!label||photo!==null;
 if(el.textContent!==label)el.textContent=label
}

function profile(s,dirt){
 const p=mod(s,1536)-548;
 const ridged=cfg.world<4&&!inTunnel(s)&&p>0&&p<9;
 return (ridged?.051*sin(PI*p/3)**6:0)+dirt*.044*sin(s*1.8)+.009*sin(s*.82)+.004*sin(s*2.25)
}
function sprayStep(dt,v){
 const a=travel,wet=rainfall(),s=car.s;
 const pool=wet>.42&&v>5&&mod(s,137)>131&&abs(car.d)<width;
 if(pool&&!a.wash)noiseBurst(1650,.36,clamp(v/43)*.27);
 a.wash=pool?1:max(0,a.wash-dt*4);
 if(wet<.15||clock<a.emit)return;
 a.emit=clock+(cfg.quality?.047:.095);
 function spray(s,d,h,speed,w,l,y){
  if(speed<5||inTunnel(s))return;
  const x=roadX(s,d),z=-l*.39,blast=mod(s,137)>131;
  for(const side of [-1,1]){
   const k=side*w*.46;
   a.puffs.push([x+cos(h)*k+sin(h)*z,y+.09,s+cos(h)*z-sin(h)*k,clock,0,0,wet*clamp(speed/27),blast?side:0])
  }
 }
 spray(s,car.d,car.heading,v,player().w,player().l,rideHeight());
 for(const t of traffic)if(abs(t.s-s)<42)spray(t.s,t.d,Math.atan(dx(t.s))+(t.dir<0?PI:0),t.v,t.w,t.l,rise(t.s))
}
