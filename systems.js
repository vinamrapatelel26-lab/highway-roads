'use strict';
Object.assign(cfg,{simulation:false,abs:true,tc:true,performance:0,dynamicWeather:false,autoDip:true,
 fogLamps:false,highBeam:false,hornStyle:0,seatY:0,seatZ:0,ambient:true,windowOpen:false,
 drawRange:0,shadows:0,reflections:0,mirrorDetail:0,aa:0,blur:false,showFps:false,frameCap:0,environment:65});
weather.push('Thunderstorm');
const qualityNames=['Low','Balanced','High','Ultra'];
let photo=null,photoKeys={},fps=0;
const travel={};
function resetSystems(){
 Object.assign(travel,{fuel:1,damage:0,wear:0,fines:0,engine:!cfg.simulation,service:0,
  lift:0,rate:0,stalk:0,slip:0,water:0,launch:0,puffs:[],smokeAt:0,window:+cfg.windowOpen,
  wx:cfg.weather,from:cfg.weather,blend:1,next:clock+65,lightning:0,storm:clock+6,thunder:Infinity,
  lastFine:null,info:0,air:false,camFlash:0,rumble:0});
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
 return !!keys.passBeam||cfg.highBeam&&!(cfg.autoDip&&traffic.some(t=>t.dir<0&&t.s>car.s&&t.s<176+car.s))
}
function atPump(){
 return service(car.s)&&abs(mod(car.s,96)-48)<21&&car.d< -width-.45&&abs(car.v)<.45
}
function systemsStep(dt){
 const a=travel,v=abs(car.v),d=abs(car.d);
 updateWeather(dt);
 a.window+=clamp(+cfg.windowOpen-a.window,-dt,dt);
 a.stalk=mix(a.stalk,car.signal===2?0:car.signal,dt*14);
 const dirt=cfg.world===4?0:clamp(d-width+.32);
 const strips=cfg.world!==4&&d<width&&mod(car.s,1536)>548&&mod(car.s,1536)<557;
 const bump=(strips?.036*sin(car.s*TAU/4):0)+dirt*.037*sin(car.s*1.8)+.004*sin(car.s*.82);
 const spring=cfg.model===5?90:player().h>1.6?105:163;
 a.rate+=(spring*(bump-a.lift)-sqrt(spring)*1.44*a.rate)*dt;a.lift+=a.rate*dt;
 if(strips&&clock>a.rumble&&v>2){noiseBurst(163,.08,.3);a.rumble=clock+4/v}
 if(cfg.model===truckId&&car.brakePressure>.55&&v>3)a.air=true;
 if(a.air&&car.brakePressure<.12){noiseBurst(2400,.49,.18);a.air=false}
 a.water=clamp((rainfall()-.58)*2.5)*clamp((v-24)/20)*(.45+.55*sin(car.s*.093)**2);
 a.slip=clamp((keys.hand&&keys.gas&&a.engine?1:0)+(keys.hand?v/20:0)+abs(car.sideV)*.16+
  (cfg.simulation&&!cfg.tc&&keys.gas?clamp((player().acc-4)/5)*(1-clamp(v/18)):0));
 a.launch=max(0,a.launch-dt);
 if(cfg.model===11&&a.engine&&keys.brake&&keys.gas&&v<.55&&cfg.performance>0)a.launch=1.9;
 a.camFlash=max(0,a.camFlash-dt*4);
 if(cfg.simulation){
  if(a.engine){
   a.fuel=max(0,a.fuel-dt*(.00007+v*(.000021+.000058*car.load)*(cfg.model===truckId?1.7:1)));
   if(!a.fuel){a.engine=false;msg('Out of fuel')}
  }
  a.wear=clamp(a.wear+dt*(v*.000008+.0037*a.slip));
  if(!a.engine){car.auto=car.cruise=false}
  const number=floor((car.s-568)/1536);
  if(cfg.world!==4&&cameraPost(car.s)<3&&number!==a.lastFine&&car.v>0){
   a.lastFine=number;
   if(v*3.6>speedLimit(car.s)+3){
    a.fines+=500;a.camFlash=.42;msg('Speed camera  /  +500 credits  /  '+speedLimit(car.s)+' km/h')
   }
  }
 }
 if((cfg.simulation&&keys.service&&atPump())||keys.service&&!a.engine&&!a.fuel&&v<.5){
  a.engine=false;a.service+=dt;
  if(a.service>=2.4){
   const full=atPump();
   if(full){a.damage=a.wear=0;a.fuel=1}else a.fuel=.16;
   a.service=0;keys.service=false;a.engine=!cfg.simulation;
   msg(full?'Tank full  /  Tyres and body serviced':'Reserve fuel added')
  }
 }else a.service=0;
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
  if(!a.fuel)return msg('Hold '+keyName(binding.service)+' while stopped for reserve fuel');
  a.engine=!a.engine;if(!a.engine)car.auto=car.cruise=false;
  tap(a.engine?125:77,.34,.32);msg(a.engine?'Engine started':'Ignition off')
 }
 if(k==='passBeam')car.hornStart=clock;
 if(k==='beams'||k==='windows'||k==='fog'){
  const [key,name]=({beams:['highBeam','High beams'],windows:['windowOpen','Windows'],fog:['fogLamps','Fog lamps']})[k];
  cfg[key]=!cfg[key];save();msg(name+(k==='windows'?cfg[key]?' open':' closed':cfg[key]?' on':' off'))
 }
 if(k==='mode'){cfg.performance=(cfg.performance+1)%3;save();msg(['Comfort','Sport','Track'][cfg.performance])}
 if(k==='info'){a.info=(a.info+1)%3;msg(['Navigation','Vehicle condition','Driving data'][a.info])}
 if(k==='photo')enterPhoto();
}
function extraOptions(){
 return '<h3>Simulation</h3>'+toggle('simulation','Simulation mode')+
 '<p>Use '+keyName(binding.ignition)+' to start. Pull into a fuel bay and hold '+keyName(binding.service)+' to refill and repair. Speed cameras issue game fines. Restart to reset your vehicle.</p>'+
 toggle('abs','Anti-lock brakes')+toggle('tc','Traction control')+'<p>Both aids stay on in Free Drive.</p>'+
 select('performance','Performance',['Comfort','Sport','Track'])+
 '<h3>Lighting and cabin</h3>'+toggle('highBeam','High beams')+toggle('autoDip','Dip for oncoming cars')+toggle('fogLamps','Fog lights')+toggle('ambient','Ambient lighting')+toggle('windowOpen','Open windows')+
 slider('seatY','Seat height',-7,9,1,' cm')+slider('seatZ','Seat forward',-12,8,1,' cm')+
 '<h3>Display</h3>'+select('quality','Preset',qualityNames)+slider('fov','Field of view',45,90,1,' deg')+
 select('drawRange','View distance',['Preset','400 m','700 m','950 m','1200 m'])+
 select('shadows','Shadows',['Preset','Low','Medium','High','Ultra'])+
 select('reflections','Wet reflections',['Preset','Off','Low','High'])+select('aa','Anti-aliasing',['Preset','Native','1.5x supersample','2x supersample'])+
 select('mirrorDetail','Mirror quality',['Preset','Low','Medium','High'])+toggle('blur','Motion blur')+
 select('frameCap','Frame limit',['Display','30 FPS','45 FPS','60 FPS','90 FPS','120 FPS'])+toggle('showFps','FPS counter')
}
function systemHud(){
 const a=travel,t=[],s=cfg.simulation;
 if(s)t.push('SIM',Math.ceil(a.fuel*100)+'% FUEL',Math.floor(a.damage*100)+'% DMG',Math.ceil((1-a.wear)*100)+'% TYRES',a.fines+' FINE');
 if(!a.engine)t.push(a.fuel?keyName(binding.ignition)+'  START ENGINE':keyName(binding.service)+'  RESERVE');
 if(a.service)t.push('SERVICE  '+floor(100*a.service/2.4)+'%');
 else if(atPump())t.push('HOLD '+keyName(binding.service)+' TO SERVICE');
 if(cfg.highBeam||keys.passBeam)t.push(beamUp()?'HIGH BEAM':'DIPPED');
 if(cfg.fogLamps)t.push('FOG');
 if(cfg.windowOpen)t.push('WINDOWS OPEN');
 if(a.water>.34)t.push('AQUAPLANING');
 if(a.launch>0)t.push(keys.brake?'RELEASE BRAKE':'LAUNCH');
 if(cfg.showFps)t.push(Math.round(fps)+' FPS');
 const label=t.join('   /   '),el=$('systems');
 el.hidden=!label||photo!==null;
 if(el.textContent!==label)el.textContent=label
}
