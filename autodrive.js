'use strict';
// Speeds in km/h in the UI, metres and seconds in the controller.
const autoProfiles=[
 {name:'Calm',speed:70,accel:2.05,head:1.95,lead:1.25,move:3.45,loss:6.5,patience:4.2,corner:3.35,look:3.1,description:'Keeps a generous gap. Passes only if traffic stays much slower.'},
 {name:'Normal',speed:110,accel:3.8,head:1.35,lead:.92,move:2.85,loss:2.0,patience:.55,corner:4.65,look:4.1,description:'Passes slower traffic and moves back when there’s room.'},
 {name:'Aggressive',speed:165,accel:5.9,head:.89,lead:.55,move:2.35,loss:.12,patience:0,corner:5.85,look:5.2,description:'Looks for every clear pass and stays out to pass a queue.'}
];
cfg.autoMode=1;
cfg.autoSpeeds=autoProfiles.map(p=>p.speed);
const autoProfile=()=>autoProfiles[cfg.autoMode];
const autoKmh=()=>cfg.autoSpeeds[cfg.autoMode];
const autoLane=lane=>cfg.lanes?lanePos(1,lane):lanePos(lane?-1:1,0);
let pilot=null;
function resetPilot(){
 if(pilot?.blink&&car.signal===pilot.blink)car.signal=0;
 pilot=null
}
function startPilot(){
 resetPilot();
 const lane=cfg.lanes&&abs(car.d-autoLane(1))<abs(car.d-autoLane(0))?1:0;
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
 const lanes=[0,1].map(()=>({front:null,gap:Infinity,v:0,back:Infinity,rearV:0}));
 let oncoming=Infinity;
 for(const t of traffic){
  const dz=t.s-car.s,margin=(player().l+t.l)*.5;
  if(t.dir<0&&!t.motion){
   if(!cfg.lanes&&dz>=-margin)oncoming=min(oncoming,(dz-margin)/max(1,max(t.v,t.top)+max(car.v,autoKmh()/3.6)));
   continue
  }
  if(abs(dz)>340)continue;
  for(let i=0;i<2;i++){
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
 const back=4+l.rearV*(returning?.45:.61)+rear*(p.move+p.lead+.55);
 const front=4+v*p.head*.72+closing*(p.lead+1.15)+closing*closing/13;
 return l.gap>front&&l.back>back
}
function autoRoadLimit(grip,p){
 const speed=car.v;
 let limit=min(player().top,autoKmh()/3.6);
 if(!cfg.lanes&&pilot.lane===1&&pilot.passCar&&car.s<pilot.passCar.s+15)limit=max(limit,pilot.passSpeed);
 // Brake for bends and tolls before the old fixed-distance slowdown starts.
 const brake=min(4.8,grip*5.1);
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
 if(!home.front||grip<.76||cfg.weather===3||home.front.motion)return false;
 const t=home.front,pace=min(limit,player().top),closing=pace-t.v;
 if(closing<4||car.v<t.v-1.5||car.v<7&&t.v>3)return false;
 const gain=home.gap+t.l+player().l+6+t.v*.5;
 // Reserve both signal periods, time alongside and the return. During acceleration
 // the closing rate is lower in both directions, so project the distance gained.
 const leadTime=pilot.blink?pilot.wait:p.lead;
 const run=max(p.move,gain/closing+max(0,pace-car.v)/p.accel*.62);
 const time=run+leadTime+p.lead+p.move+1.25;
 if(oncoming<time||time*(pace+33)>1050)return false;
 for(const other of traffic)if(other!==t&&other.dir===1&&other.s>t.s&&other.s-t.s-(t.l+other.l)*.5<24+pace*p.head+max(0,t.v-other.v)*time)return false;
 return true
}
function planDrive(dt,grip){
 if(!pilot)startPilot();
 const a=pilot,p=autoProfile(),v=car.v;
 const {lanes,oncoming}=scanLanes(),here=lanes[a.lane],other=lanes[1-a.lane];
 const limit=autoRoadLimit(grip,p);
 const toll=hasTolls()&&(nextPlaza(car.s)<max(120,(v+6)*(p.lead+p.move+1.3))||abs(nearPlaza(car.s)-car.s)<35);
 // Plan around a real closing gap, not just the desired speed or a distant car.
 const closing=max(0,v-here.v);
 const range=min(155,14+max(v,limit*.63)*p.head+closing*(p.lead+p.move)+closing*closing/10);
 const slow=here.front&&limit>here.v+p.loss&&here.gap<range&&
   (v>=here.v-.5||here.gap<12+v*p.head);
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
 if(!single&&a.passCar&&(!traffic.includes(a.passCar)||a.passCar.target!==0||a.passCar.motion))a.passCar=null;
 const queue=other.front&&other.gap<max(26,v*(p.look+.55))&&other.v<limit-p.loss;
 const passed=a.passCar&&car.s-a.passCar.s>(player().l+a.passCar.l)*.5+4;
 const returnReady=needReturn?
   !a.passCar||!traffic.includes(a.passCar)||car.s>a.passCar.s||oncoming<5||!slow&&other.v>=limit:
   a.lane===1&&passed&&!queue;
 const useful=other.gap>here.gap+12||other.v>here.v+1.5;
 const passReady=slow&&useful&&open&&(!single||!a.lane&&singleRoadClear(here,oncoming,limit,p,grip));
 if(a.lane===a.to&&a.cool===0&&!toll&&abs(car.d-autoLane(a.lane))<.63){
  if(returnReady&&canMerge)requestLane(0,p,'return');
  else if(passReady&&a.slow>=p.patience)requestLane(1-a.lane,p,'pass')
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
    a.passCar=a.to===1?a.target:null;a.target=null;
    a.lane=a.to;a.cool=single?0:cfg.autoMode===2?.58:1.45;a.slow=0;autoSignal(0)
   }
  }
 }
 let target=limit;
 if(returning&&other.front){
  const cap=other.v+max(0,(other.gap-6-.9*v)/3.8);
  target=min(target,cap)
 }
 // Only brake for the lane being used. While straddling, protect both clearances.
 for(let i=0;i<2;i++){
  const l=lanes[i];
  if(!l.front||i!==a.to&&abs(car.d-autoLane(i))>(l.front.w+player().w)*.5+.27)continue;
  const gap=l.gap,pace=l.v,closing=max(0,v-pace);
  const buffer=pace<3?14-3.4*pace:3.8;
  let follow=max(0,pace+(gap-buffer-v*p.head)*.63);
  if(a.lane!==a.to&&a.wait===0&&i===a.lane){
   follow=max(follow,pace+clamp((gap-2.4)/max(.8,a.duration*(1-a.progress)),0,12))
  }
  const stop=sqrt(pace*pace+2*min(6,grip*5.3)*max(0,gap-(a.wait===0&&a.to!==a.lane?2:buffer)-closing*.3));
  target=min(target,follow,stop)
 }
 a.status=a.to!==a.lane?(a.wait>0?'Signalling':a.reason==='pass'?'Passing':'Merging back'):toll?'Toll plaza':target<limit-.35?'Following':a.lane?'Passing lane':'Cruising';
 a.limit=target;
 return target
}
