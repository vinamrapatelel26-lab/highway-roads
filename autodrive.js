'use strict';
// Speeds in km/h in the UI, metres and seconds in the controller.
const autoProfiles=[
 {name:'Calm',speed:70,accel:2.05,head:1.95,lead:1.25,move:3.45,loss:6.5,patience:4.2,corner:3.35,look:3.1,description:'Keeps a generous gap. Passes only if traffic stays much slower.'},
 {name:'Normal',speed:110,accel:3.8,head:1.35,lead:.92,move:2.85,loss:2.0,patience:.55,corner:4.65,look:4.1,description:'Passes slower traffic and moves back when there’s room.'},
 {name:'Aggressive',speed:260,accel:10.6,head:.21,lead:.13,move:1.24,loss:0,patience:0,corner:7.85,look:3.2,attack:true,description:'Flat out. Takes tight gaps on either side, brakes late and honks when boxed in.'}
];
cfg.autoMode=1;
cfg.autoSpeeds=autoProfiles.map(p=>p.speed);
const autoProfile=()=>autoProfiles[cfg.autoMode];
const autoMax=()=>autoProfile().attack?330:180;
const autoKmh=()=>cfg.autoSpeeds[cfg.autoMode];
const autoLane=lane=>(cfg.lanes?lanePos(1,lane):lanePos(lane?-1:1,0));
let pilot=null;
function resetPilot(){
 if(pilot?.blink&&car.signal===pilot.blink)car.signal=0;
 pilot=null
}
function startPilot(){
 resetPilot();
 const lane=nearestLane(1,car.d);
 pilot={lane,to:lane,blink:0,wait:0,progress:0,d:autoLane(lane),cool:0,slow:0,blockedBy:null,status:'Cruising',limit:0};
 car.signal=0
}
function setAutoMode(i){
 if(!autoProfiles[i])return;
 cfg.autoMode=i;
 if(pilot){pilot.slow=0;pilot.blockedBy=null}
 save()
}
function autoSignal(dir){
 if(pilot.blink&&car.signal===pilot.blink)car.signal=0;
 pilot.blink=dir;
 if(dir){car.signal=dir;turnStart=clock}
}
// Count a merging vehicle in both lanes until its body has cleared the line.
function scanLanes(){
 const lanes=Array.from({length:max(2,cfg.lanes+1)},()=>({front:null,gap:Infinity,v:0,back:Infinity,rearV:0}));
 let oncoming=Infinity;
 for(const t of traffic){
  const dz=t.s-car.s,margin=(player().l+t.l)*.5;
  if(t.dir<0&&!t.motion){
   if(!cfg.lanes&&dz>=-margin)oncoming=min(oncoming,(dz-margin)/max(1,max(t.v,t.top)+max(car.v,autoKmh()/3.6)));
   continue
  }
  if(abs(dz)>340)continue;
  for(let i=0;i<lanes.length;i++){
   if(abs(t.d-autoLane(i))>(t.w+player().w)*.5+.22&&!(cfg.lanes&&t.dir===1&&t.target===i))continue;
   const info=lanes[i],speed=t.dir===1?t.v:0;
   if(dz>=0&&dz-margin<info.gap){info.front=t;info.gap=dz-margin;info.v=speed}
   if(dz<0&&-dz-margin<info.back){info.back=-dz-margin;info.rearV=speed}
  }
 }
 return {lanes,oncoming}
}
function clearMerge(l,p,returning=false){
 const v=car.v,closing=max(0,v-l.v),rear=max(0,l.rearV-v);
 if(p.attack){
  // Measure room at the point of crossing, including a car closing from behind.
  const cross=p.lead+p.move*.65;
  const front=1.05+v*.095+closing*cross+closing*closing/17;
  const back=.95+l.rearV*.07+rear*(cross+.38);
  return l.gap>front&&l.back>back
 }
 const back=4+l.rearV*(returning?.45:.61)+rear*(p.move+p.lead+.55);
 const front=4+v*p.head*.72+closing*(p.lead+1.15)+closing*closing/13;
 return l.gap>front&&l.back>back
}
function autoRoadLimit(grip,p){
 const speed=car.v;
 let limit=min(player().top,autoKmh()/3.6);
 if(!cfg.lanes&&pilot.lane===1&&pilot.passCar&&car.s<pilot.passCar.s+15)limit=max(limit,pilot.passSpeed);
 // Brake for bends and tolls before the old fixed-distance slowdown starts.
 const brake=p.attack?min(7.6,grip*7.9):min(4.8,grip*5.1);
 if(cfg.world===5)return min(limit,bendLimit(car.s,1,grip,p.corner*.8,brake*.78));
 if(hasTolls())limit=min(limit,sqrt(4.2**2+2*brake*max(0,nextPlaza(car.s)-13)));
 let angle=Math.atan(dx(car.s)),stride=max(8,speed*.39);
 for(let j=1;j<=9;j++){
  const next=Math.atan(dx(car.s+j*stride)),curve=abs(next-angle)/stride;
  const lateral=p.corner*min(1,grip)*(pilot.to!==pilot.lane?.77:1);
  limit=min(limit,sqrt(lateral/(curve+.00008)+2*brake*max(0,(j-1.65)*stride)));
  angle=next
 }
 return limit
}
function requestLane(to,p,reason){
 const a=pilot;
 a.reason=reason;a.target=reason==='pass'?a.blockedBy:a.passCar;
 a.to=to;a.wait=p.lead;a.progress=0;a.slow=0;
 a.duration=car.v<6?min(p.move,2.1):p.move;
 if(!cfg.lanes&&to===1)a.passSpeed=min(player().top,autoKmh()/3.6);
 a.blockedBy=null;
 autoSignal(Math.sign(autoLane(to)-autoLane(a.lane)))
}
function cancelLane(){
 const a=pilot;
 a.to=a.lane;a.wait=0;a.progress=0;a.cool=.65;a.target=null;a.slow=0;a.d=autoLane(a.lane);
 autoSignal(0)
}
// An undivided road needs space for the whole pass, including the merge back.
function singleRoadClear(home,oncoming,limit,p,grip){
 if(cfg.world===5&&(passPlan(car.s).bend||passPlan(car.s).run-passPlan(car.s).u<215))return false;
 if(!home.front||grip<(p.attack?.62:.76)||localWeather()===3||home.front.motion)return false;
 const t=home.front,pace=min(limit,player().top),closing=pace-t.v;
 if(closing<4||car.v<t.v-1.5||car.v<7&&t.v>3)return false;
 const gain=home.gap+t.l+player().l+(p.attack?2+t.v*.16:6+t.v*.5);
 // Reserve both signal periods, time alongside and the return. During acceleration
 // the closing rate is lower in both directions, so project the distance gained.
 const leadTime=pilot.blink?pilot.wait:p.lead;
 const run=max(p.move,gain/closing+max(0,pace-car.v)/p.accel*.62);
 const time=run+leadTime+p.lead+p.move+(p.attack?.47:1.25);
 if(oncoming<time||time*(pace+33)>1050)return false;
 for(const other of traffic)if(other!==t&&other.dir===1&&other.s>t.s&&other.s-t.s-(t.l+other.l)*.5<(p.attack?6:24)+pace*p.head+max(0,t.v-other.v)*time)return false;
 return true
}
function planDrive(dt,grip){
 if(!pilot)startPilot();
 const a=pilot,p=autoProfile(),v=car.v;
 const {lanes,oncoming}=scanLanes(),here=lanes[a.lane],adjacent=[a.lane+1,a.lane-1].filter(i=>lanes[i]);
 const score=i=>{const l=lanes[i];return (clearMerge(l,p)?1000:0)+min(240,l.gap)+3*l.v};
 const next=a.to!==a.lane?a.to:cfg.lanes>1&&a.passCar&&!here.front&&adjacent.includes(a.from)?a.from:adjacent.sort((i,j)=>score(j)-score(i))[0];
 const other=lanes[next];
 const limit=autoRoadLimit(grip,p);
 // Hold the passing lane when challenged. Use the same target speed and grip limits.
 a.defend=p.attack&&cfg.lanes&&lanes.some(l=>l.back<44&&l.rearV>v-.5);

 const toll=hasTolls()&&(nextPlaza(car.s)<max(120,(v+6)*(p.lead+p.move+1.3))||abs(nearPlaza(car.s)-car.s)<35);
 // Plan around a real closing gap, not just the desired speed or a distant car.
 const closing=max(0,v-here.v);
 const range=p.attack?min(245,53+v*.49+closing*1.65+closing*closing/16):min(155,14+max(v,limit*.63)*p.head+closing*(p.lead+p.move)+closing*closing/10);
 const slow=here.front&&limit>here.v+p.loss&&here.gap<range&&
   (v>=here.v-.5||here.gap<12+v*p.head||p.attack&&here.gap<max(29,v*1.7)&&limit>here.v+3);
 a.cool=max(0,a.cool-dt);
 if(!slow||a.blockedBy!==here.front){a.slow=0;a.blockedBy=here.front}
 if(slow)a.slow+=dt;
 const single=!cfg.lanes;
 const needReturn=single&&a.lane===1;
 const open=clearMerge(other,p,a.lane===1);
 // Keep a return gap ahead of the vehicle being passed on undivided roads.
 const returning=single&&a.lane===1&&a.passCar!==other.front;
 const space=returning&&other.back>3.5+other.rearV*.34&&other.rearV<=v+1&&
     other.gap>6+v*.75+max(0,v-other.v)*1.25+max(0,v-other.v)**2/14;
 const canMerge=open||space;
 // Only return from a divided-road pass that this controller actually made.
 // A driver enabling Autodrive in the inside lane keeps that lane on an empty road.
 if(!single&&a.passCar&&(!traffic.includes(a.passCar)||a.passCar.target!==a.from||a.passCar.motion))a.passCar=null;
 const queue=other.front&&other.gap<max(26,v*(p.look+.55))&&other.v<limit-p.loss;
 const passed=a.passCar&&car.s-a.passCar.s>(player().l+a.passCar.l)*.5+4;
 const returnReady=needReturn?
   !a.passCar||!traffic.includes(a.passCar)||car.s>a.passCar.s||oncoming<5||!slow&&other.v>=limit:
   next===a.from&&passed&&!queue&&!a.defend;
 const useful=other.gap>here.gap+(p.attack?2:12)||other.v>here.v+(p.attack?.35:1.5);
 const passReady=slow&&useful&&open&&(!single||!a.lane&&singleRoadClear(here,oncoming,limit,p,grip));
 // A held-up driver asks for a gap, but won't signal against an occupied lane.
 if(p.attack&&slow&&!passReady&&a.lane===a.to&&!toll&&here.gap<min(52,10+v*1.25)&&clock>=(a.honkAt||0)&&!keys.horn){
  a.honkAt=clock+2.8;soundHorn()
 }
 if(a.lane===a.to&&a.cool===0&&!toll&&abs(car.d-autoLane(a.lane))<.63){
  if(returnReady&&canMerge)requestLane(next,p,'return');
  else if(passReady&&a.slow>=p.patience)requestLane(next,p,'pass')
 }
 if(a.to!==a.lane){
  const valid=a.reason==='return'?returnReady:passReady&&a.target===here.front;
  if(a.progress===0&&(!canMerge||toll||!valid))cancelLane();
  else if(a.wait>0)a.wait=max(0,a.wait-dt);
  else{
   // Smooth lateral travel uses real steering. At low speed spread it over enough road.
   a.progress=min(1,a.progress+dt*min(1,max(5.5,v)/6)*min(1,sqrt(grip))/a.duration);
   const u=a.progress;
   a.d=mix(autoLane(a.lane),autoLane(a.to),u*u*(3-2*u));
   if(u===1&&abs(car.d-a.d)<.38){
    a.passCar=a.reason==='pass'?a.target:null;a.from=a.lane;a.target=null;
    a.lane=a.to;a.cool=single?0:p.attack?.08:1.45;a.slow=0;autoSignal(0)
   }
  }
 }
 let target=limit;
 if(returning&&other.front){
  const cap=other.v+max(0,(other.gap-6-.9*v)/3.8);
  target=min(target,cap)
 }
 // Only brake for the lane being used. While straddling, protect both clearances.
 for(let i=0;i<lanes.length;i++){
  const l=lanes[i];
  if(!l.front||i!==a.to&&abs(car.d-autoLane(i))>(l.front.w+player().w)*.5+.27)continue;
  const gap=l.gap,pace=l.v,closing=max(0,v-pace);
  if(p.attack){
   // A short cut-out should keep momentum until the front bumper clears.
   const leaving=a.lane!==a.to&&i===a.lane;
   const margin=.95+min(1.5,pace*.055);
   const decel=min(7.4,grip*8.05)*clamp(1+min(0,l.front.acc||0)*.076,.59,1);
   const available=max(0,gap-margin-.235*closing);
   const timeLeft=a.wait+a.duration*max(0,.79-a.progress)+.18;
   if(leaving&&available>closing*timeLeft+1.5)continue;
   const match=pace+max(-pace,(gap-margin-v*p.head)*1.32);
   const late=pace+sqrt(2*decel*available)-min(2.15,closing*.29);
   target=min(target,leaving?max(match,pace+available/max(.26,timeLeft)):match,late);
   continue
  }
  const buffer=pace<3?14-3.4*pace:3.8;
  let follow=max(0,pace+(gap-buffer-v*p.head)*.63);
  if(a.lane!==a.to&&a.wait===0&&i===a.lane){
   follow=max(follow,pace+clamp((gap-2.4)/max(.8,a.duration*(1-a.progress)),0,12))
  }
  const stop=sqrt(pace*pace+2*min(6,grip*5.3)*max(0,gap-(a.wait===0&&a.to!==a.lane?2:buffer)-closing*.3));
  target=min(target,follow,stop)
 }
 a.status=a.to!==a.lane?(a.wait>0?'Signalling':a.reason==='pass'?'Passing':'Merging back'):toll?'Toll plaza':target<limit-.35?p.attack?'Hunting gap':'Following':a.defend?'Defending':p.attack?'Attack':a.lane?'Passing lane':'Cruising';
 a.limit=target;
 return target
}
