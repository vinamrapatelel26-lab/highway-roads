const fs=require('fs'),vm=require('vm'),assert=require('assert');
const nodes={},shaders=[],calls={};
let empty=()=>{},el=()=>new Proxy({open:false,dataset:{},classList:{toggle:empty,add:empty,remove:empty},style:{},parentElement:{style:{}},showModal(){this.open=true},close(){this.open=false},getContext(){return g},querySelector(){return el()},querySelectorAll(){return []}},{get:(o,k)=>k in o?o[k]:empty});
const g=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,checkFramebufferStatus:()=>1,FRAMEBUFFER_COMPLETE:1,shaderSource:(h,src)=>shaders.push(src),createLinearGradient:()=>el(),createRadialGradient:()=>el(),uniform1f:(k,v)=>assert(Number.isFinite(v)),uniform3fv:(k,v)=>assert(v.length===3&&Array.from(v).every(Number.isFinite)),bufferData:(t,d)=>{if(!d.every(Number.isFinite))throw Error("bad geometry")}}, {get:(o,k)=>k in o?o[k]:(...a)=>{calls[k]=(calls[k]||0)+1}});
Object.assign(global,{window:global,innerWidth:1440,innerHeight:900,devicePixelRatio:1,HTMLElement:class{},matchMedia:()=>({matches:false}),document:{addEventListener:empty,baseURI:"https://example.org/highway-roads/",createElement:el,getElementById:id=>nodes[id]??=el(),querySelector:el,querySelectorAll:()=>[]},addEventListener:empty,requestAnimationFrame:empty,createImageBitmap:async()=>({width:1,height:1,close:empty}),assert,fs,calls});
const requests=[],dataCache=new Map();
global.location={protocol:"https:"};
global.caches={open:async()=>({match:async k=>dataCache.get(k)?.clone(),put:async(k,v)=>dataCache.set(k,v),delete:k=>dataCache.delete(k)})};
global.fetch=async(url,options)=>{
 const file=new URL(url).pathname.split('/').pop();
 requests.push(file);
 if(global.brokenDownload)return new Response("unavailable",{status:503});
 return new Response(fs.readFileSync(__dirname+'/'+file));
};
Object.assign(global,{requests,dataCache});
global.localStorage={
 data:new Map([['hr.settings.v11',JSON.stringify({cfg:{model:6,tolls:true}})]]),
 setItem(k,v){this.data.set(k,v)},getItem(k){return this.data.get(k)||null}
};
let dir=__dirname+'/',src=fs.readFileSync(dir+'index.html','utf8').replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>'<script>'+fs.readFileSync(dir+f.split('?')[0],'utf8')+'</script>');
// Keep the starter images, saved selections, paints and runtime slots in sync.
const pictures=fs.readFileSync(dir+'vehicles.webp');
assert.equal(pictures.toString('ascii',8,12),'WEBP');
assert(pictures.length<200000&&src.includes('url("vehicles.webp")'));
const gameConfig=fs.readFileSync(dir+'game.js','utf8').split('// Four six-hour anchors')[0];
const vehicles=fs.readFileSync(dir+'fleet.js','utf8').split('function player()')[0];
for(const [version,prev,next] of [['12',9,1],['12',10,9],['12',11,10],['12.1',9,9],['12.1',10,10],['12.1',0,0]]){
 const color=Array.from({length:version==='12'?12:11},(_,i)=>i%8);
 const data=JSON.stringify({cfg:{model:prev,paint:color,tolls:true}});
 const env={cfg:{},localStorage:{getItem:k=>k==='hr.settings.v'+version?data:null},autoProfiles:[],clamp:v=>v};
 vm.runInNewContext(vehicles+'\n'+gameConfig,env);
 assert.equal(env.cfg.model,next);assert.equal(env.cfg.paint.length,11);
 assert.equal(env.cfg.paint[next],prev===9&&version==='12'?color[1]:color[prev]);
 assert(env.cfg.tolls)
}
console.log('v12 model and paint migration, restart and selector asset PASS');
for(let m of src.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInThisContext(m[1],{filename:'script.js'});

vm.runInThisContext(`(async()=>{
renderScreen(100);assert(!pendingModel);
assert.deepStrictEqual(fleet.map(v=>v.name),['Suzuki Swift','BMW M4','Audi RS7','Honda City','911 GT3','Mahindra Thar','Mahindra Scorpio','Tata Punch','Hyundai Creta','Tata Nano','Indian Truck']);
assert.equal(carTasks.size,1);await requestCar(1);
assert.equal(requests.length,1);assert.equal(requests[0],carFiles[1].file);
assert.equal(builtCars.get(1).tris,206593);
renderScreen(150);assert(pendingModel);console.log("welcome",calls.drawElements);
doScreen("enter");renderScreen(200);
assert(!cfg.tolls&&cfg.model===1&&cfg.cycle&&cfg.cycleMinutes===12);
assert(ui.innerHTML.includes('Set up your drive')&&ui.innerHTML.includes('Horn'));
assert.equal((ui.innerHTML.match(/data-pick=/g)||[]).length,15);
assert.equal((ui.innerHTML.match(/data-ride=/g)||[]).length,11);
assert(ui.innerHTML.includes('View in 3D')&&ui.innerHTML.includes('Driving controls'));
const choose=(pick,value)=>ui.oninput({target:{dataset:{pick},type:typeof value==='boolean'?'checkbox':'select-one',checked:value,value}});
choose('startAuto',true);choose('cycle',false);assert(!cfg.cycle);choose('cycle',true);
choose('world',4);assert(!hasTolls());choose('world',1);
doScreen("garage");
assert.equal(requests.length,1);assert.equal(dataCache.size,1);
assert(!warmEnabled());
console.log('One startup model, nonblocking preview and garage reuse PASS');
for(let i=0;i<fleet.length;i++){previewCar(i);await requestCar(i);showroom(300+i*50);assert(pendingModel);assert.equal(pendingModel.m.tris,[86675,206593,13212,27285,239088,200598,76205,201880,308997,169976,207757][i]);assert.equal(pendingModel.m.parts.reduce((n,p)=>n+p.count,0),pendingModel.m.tris*3);assert(pendingModel.m.parts.some(p=>p.kind===2)||i===5||i===truckId);console.log(i,pendingModel.m.tris,pendingModel.m.parts.length)}
previewCar(6);doScreen("models");assert($("models").open);
let file=$('glbFile'),buf=Buffer.from(await unpackCar(await downloadCar(1,new AbortController().signal,()=>{})));assert.equal(requests.length,fleet.length);
file.files=[{name:'invalid.glb',size:48,arrayBuffer:async()=>new ArrayBuffer(48)}];
await file.onchange();assert(!replacements.has(6));assert($('glbNote').textContent.includes('Could not load'));
file.files=[{name:'local.glb',size:buf.length,arrayBuffer:async()=>buf.buffer}];await file.onchange();assert(replacements.has(6));
showroom(720);doScreen("models");$('flipModel').onclick();assert.equal(replacements.get(6).flip,-1);doScreen("models");$('resetModel').onclick();assert(!replacements.has(6));console.log('garage / import / flip / restore OK');
previewCar(1);doScreen("apply");doScreen('drive');
for(let i=0;i<7;i++)renderScreen(loadStart+2500+i*20);
assert.equal(stage,'road');assert(car.auto);cfg.startAuto=false;action('auto');
for(let p=0;p<4;p++){menu(p);closeMenu()}
cfg.density=100;cfg.lanes=1;newWorld();car.auto=true;
for(let i=0;i<6000;i++){step(1/90);if(i%750===0){cfg.cam=(i/750)%4;cfg.weather=2;render();assert.equal(!!pendingModel,cfg.cam!==2)}}
console.log('traffic',traffic.length,'trip',car.trip,'km/h',car.v*3.6,'beads',beads.length);
assert(car.trip>200);assert(beads.length);action('wipers');assert.equal(cfg.wipers,1);
cfg.density=0;cfg.lanes=0;let distances=[];
for(let weather of [0,2,4]){cfg.weather=weather;newWorld();car.v=27;keys.brake=true;while(car.v>0.1&&car.trip<300)step(1/90);distances.push(car.trip)}
console.log('braking from 97 km/h',distances);assert(distances[0]<distances[1]&&distances[1]<distances[2]);// Highway Roads regression checks, run from the game's JS context.
function testHandling(){
 const rad=180/PI,dt=1/90;
 const heading=()=>Math.atan(dx(car.s))+car.angle;
 const gap=(a,b)=>Math.atan2(sin(a-b),cos(a-b));
 const run=(n)=>{for(let i=0;i<n;i++)step(dt)};
 const start=(lanes=0)=>{Object.assign(cfg,{density:0,lanes,weather:0,shape:2,world:1,drive:0,seed:'SURAT'});newWorld()};
 let errors=[];
 function check(label,val,maxError){console.log(label,val);if(!(abs(val)<=maxError))errors.push(label)}
 start();let h=heading();keys.right=true;run(125);check('stationary rotation (deg)',gap(heading(),h)*rad,.00001);
 start(1);car.s=370;car.d=-3;h=heading();run(110);check('toll correction (m)',car.d+3,.0001);
 start();car.d=0;car.v=12;h=heading();run(140);check('uncommanded angle change (deg)',gap(heading(),h)*rad,.0001);
 start();car.v=4;keys.right=true;run(38);let angle=gap(heading(),h);console.log('right forward',angle*rad);if(angle<=0)errors.push('forward');
 start();keys.brake=true;keys.right=true;run(130);angle=gap(heading(),h);console.log('right reverse',angle*rad,car.v);if(angle>=0||car.v>=0)errors.push('reverse');
 start();car.v=13;keys.brake=true;let zeros=0;
 for(let i=0;i<300;i++){step(dt);if(car.v<0)break;if(abs(car.v)<.00001)zeros++}
 console.log('stationary before reverse (s)',zeros*dt);if(!zeros)errors.push('stop');
 assert.deepStrictEqual(errors,[]);
}
testHandling()
;
for(let i=0;i<fleet.length;i++){
 // Allow space and maintain crawl speed for a five-axle U-turn.
 cfg.model=i;if(i===truckId)cfg.world=0;newWorld();car.d=i===truckId?-6:-4.8;car.v=i===truckId?3:4;keys.right=true;let start=car.heading;
 for(let j=0;j<600&&abs(wrapAngle(car.heading-start))<3.09;j++){keys.gas=i===truckId&&car.v<3;step(1/90)}
 assert(abs(wrapAngle(car.heading-start))>=3.09,[i,car.d,car.v,car.angle]);
}
newWorld();keys.brake=true;for(let i=0;i<190;i++)step(1/90);assert(car.reverse&&car.backView===1&&car.v<0);
keys.brake=false;keys.gas=true;for(let i=0;i<200;i++)step(1/90);assert(!car.reverse&&car.backView===0&&car.v>0);console.log('11 U-turns, reverse and forward shifts PASS');
assert.equal(typeof reflectRoad,'function');assert.equal(typeof drawGlass,'function');
for(const world of [0,1,2,3,4]){
 Object.assign(cfg,{world,lanes:1,density:60,tolls:true,model:0,time:3,cam:2});newWorld();menu(0);
 const side=world===4?1:-1;
 assert.equal(Math.sign(car.d),side);
 assert(traffic.every(t=>Math.sign(t.d)===t.dir*side));
 if(world===4){assert(!traffic.some(t=>t.type===3));assert(traffic.some(t=>t.taxi))}
 assert($('opts').innerHTML.includes('Toll booths'));
 for(const choice of ['no','yes','no']){
  $('panel').onclick({target:{dataset:{tolls:choice}}});
  assert.equal(hasTolls(),world!==4&&choice==='yes');
  car.s=378;resetLane();car.v=24;step(1/90);
  assert.equal(car.v<23.9,world!==4&&choice==='yes');
  hud();assert.equal($('approach').hidden,world===4||choice==='no')
 }
 $('opts').oninput({target:{type:'select-one',id:'c_lanes',value:0}});
 assert(!hasTolls());assert($('tollsYes').disabled);
 $('opts').oninput({target:{type:'select-one',id:'c_lanes',value:1}});
 assert(!hasTolls());assert.equal($('tollsYes').disabled,world===4);
 closeMenu()
}
console.log('All five worlds / traffic side / toll controls PASS');
for(const tolls of [false,true]){
 Object.assign(cfg,{world:4,lanes:1,density:30,model:1,cruise:120,tolls});newWorld();car.auto=true;
 for(let j=0;j<13500;j++){step(1/90);assert(car.d>0);assert(Number.isFinite(car.v))}
 assert(car.s>1550);
 for(let pos of [0,730,1380,4250,-1930]){
  car.s=pos;resetLane();render();assert(tiles.size<23);
  assert(traffic.every(t=>Number.isFinite(t.v)&&Number.isFinite(t.d)))
 }
}
console.log('NYC city streets, origin reset and traffic with either saved toll preference PASS')
{
Object.assign(cfg,{lanes:0,world:4,density:0,tolls:false,model:1,weather:0});const tick7=()=>step(1/90);
function setup(z,d,v,dir,type){
 newWorld();movingTraffic.next=1e9;car.d=0;car.v=25;addTraffic(z,dir,0);
 const t=traffic[0];Object.assign(t,{type,w:type===1?2.54:1.96,l:type===1?7.8:4.8,model:1,dir,v,d,top:max(v,.01)});
 return t
}

 const rear=setup(4.73,0,0,1,0);tick7();
 assert(rear.motion && rear.motion.z>9 && abs(car.spin)<.45 && car.v>5 && car.v<16);
 const impact=setup(4.73,1.35,0,1,0);tick7();
 assert(abs(car.spin)>1 && abs(impact.motion.spin)>1);
 for(let j=0;j<450;j++)tick7();
 assert(Number.isFinite(impact.yaw)&&Number.isFinite(car.angle));
 const truck=setup(6.2,0,18,-1,1);tick7();
 assert(car.kickZ<-8 && truck.motion.z>-16);
 resetLane();assert(!car.spin&&!car.kickZ&&!car.jolt);
 newWorld();car.d=width+3.73-1.05;car.heading+=.1;car.angle=.1;car.v=26;
 for(let i=0;i<50;i++)tick7();assert(car.v>19&&car.d<width+3.73-.88);
 newWorld();car.d=width+3.73-2.45;car.heading+=PI/2;car.angle=PI/2;car.v=23;
 for(let i=0;i<4;i++)tick7();assert(car.kickX<-2&&car.v<1);
 console.log('Rear impact, spin, truck recoil, reset, glancing and direct rail impacts PASS');
 newWorld();keys.brake=true;car.v=27;tick7();let first=car.brakePressure;
 assert(first>0 && first<.3);
 for(let i=0;i<30;i++)tick7();
 assert(car.brakePressure>.98 && car.absActive && car.noseDive<-.01);
 keys.brake=false;for(let i=0;i<20;i++)tick7();
 assert(car.brakePressure<.005&&!car.absActive);
 console.log('Progressive brake pressure, grip limit, dive and release PASS');
 for(let model=0;model<fleet.length;model++){
  Object.assign(cfg,{model,cam:2,world:model%2?4:1,weather:model%3===0?2:0});
  newWorld();render();let cam=cabinCamera(0,0,0);
  assert(cam.local.eye[0]*trafficSide()<0&&cam.local.front[2]>.95);
  orbit=.82;tilt=.83;car.lock=.12;render();const pan=cabinCamera(0,0,0);
  assert(pan.local.front[0]>.5&&pan.local.eye[0]>cam.local.eye[0]);
  assert(shellKey.startsWith(model+'/')&&controls3D!==cabinShell);
 }
 console.log('Eleven cabins, wet weather, both seating positions and mouse look PASS');
}
{
 assert.equal(builtCars.get(2).tris,13212);assert.equal(builtCars.get(5).tris,200598);
 for(const model of fleet.keys()){
  Object.assign(cfg,{world:model===2?1:4,model,cam:0,density:27,weather:0,quality:1,lanes:1});
  newWorld();car.v=20;car.signal=1;turnStart=clock;render();
  assert.strictEqual(pendingModel.m,builtCars.get(model));assert.equal(pendingModel.signal,1);
  cfg.cam=2;const oldProjection=projectScene,views=[];
  projectScene=env=>{if(env.vw)views.push(env);oldProjection(env)};
  for(const mode of [0,1,2]){
   cfg.mirrors=mode;views.length=0;render();
   assert.equal(views.length,[0,1,3][mode]);assert(!pendingModel);
   if(mode===2){
    const [centre,left,right]=views;
    const lateral=v=>v[0]*cos(car.heading)-v[2]*sin(car.heading);
    assert(lateral(left.front)<-.2&&lateral(right.front)>.2&&lateral(centre.rightV)>.99);
    assert(centre.front[2]*cos(car.heading)+centre.front[0]*sin(car.heading)<-.9);
    views.length=0;render();assert.equal(views.length,0);
    for(let n=0;n<12;n++)step(1/90);
    render();assert.equal(views.length,3);assert(views[0].eye[2]!==centre.eye[2]);
    assert(mirrorViews.get(1).geometry.count===6);
   }
  }
  projectScene=oldProjection;
  for(let side of [-1,1,2]){
   car.signal=side;turnStart=clock;
   const mesh=new CabinMesh();livePanel(new Frame(mesh,0,0,0));
   let lit=[];
   for(let i=0;i<mesh.v.length;i+=7)if(mesh.v[i+3]===74/255&&mesh.v[i+4]===1&&mesh.v[i+5]===148/255){
    assert(mesh.v[i+1]>-.20);lit.push(Math.sign(mesh.v[i]-driverSeat()))
   }
   assert.equal(lit.length,side===2?18:9);assert(side===2||lit.every(s=>s===side))
  }
 }
 console.log('All eleven road models, mirror orientation, refresh, modes and dashboard arrows PASS')
}
{
 goScreen('road');keys={};
 assert.deepStrictEqual(cfg.autoSpeeds,[70,110,165]);
 $('c_autoSpeed').nextElementSibling={dataset:{unit:' km/h'}};
 $('panel').onclick({target:{dataset:{style:'2'}}});
 assert.equal(autoKmh(),165);assert.equal($('quickMode').value,'2');
 $('opts').oninput({target:{id:'c_autoSpeed',type:'range',value:'155',nextElementSibling:$('c_autoSpeed').nextElementSibling}});
 assert.equal(autoKmh(),155);
 $('quickMode').onchange({target:{value:'1',blur(){}}});assert.equal(autoKmh(),110);
 setAutoMode(2);assert.equal(autoKmh(),155);cfg.autoSpeeds[2]=165;
 function drive(world,mode,lanes=1){
  Object.assign(cfg,{world,shape:0,density:0,lanes,tolls:false,weather:0,autoMode:mode,model:1,grip:100,cam:0,drive:0,transmission:0});
  newWorld();movingTraffic.next=Infinity;car.v=16;action('auto');assert(car.auto)
 }
 function npc(s,v,lane=0,dir=1){
  addTraffic(s,dir,lane);return Object.assign(traffic.at(-1),{v,top:v,hold:100,l:4.5,w:1.9,type:0})
 }
 drive(0,1);const cruise=cfg.cruise;
 action('faster');assert.equal(autoKmh(),115);action('slower');assert.equal(autoKmh(),110);assert.equal(cfg.cruise,cruise);
 const distances=[];
 for(let mode=0;mode<3;mode++){
  drive(4,mode);for(let i=0;i<1350;i++)step(1/90);distances.push(car.s)
 }
 assert(distances[0]<distances[1]&&distances[1]<distances[2]);
 for(const [world,lanes] of [[4,1],[0,1],[0,0]])for(let mode=0;mode<3;mode++){
  drive(world,mode,lanes);
  if(world===4)car.v=12;
  const lead=world===4?npc(32,0):npc(55,12);
  const sequence=[],dir=world===4?-1:1;
  for(let i=0;i<1980;i++){
   const prev=car.signal;step(1/90);assert(car.auto);
   if(prev!==car.signal)sequence.push(car.signal);
   if(pilot.to!==pilot.lane)assert.equal(car.signal,pilot.to?dir:-dir);
   if(sequence.length===1&&pilot.wait>0)assert.equal(pilot.d,autoLane(0))
  }
  assert.deepStrictEqual(sequence,[dir,0,-dir,0]);assert(car.s>lead.s);assert.equal(pilot.lane,0)
 }
 drive(4,0);npc(55,16);for(let i=0;i<1080;i++){step(1/90);assert.equal(car.signal,0)}
 drive(4,2);npc(55,12);npc(-2,17,1);step(1/90);assert.equal(car.signal,0);
 drive(0,2,0);npc(55,12);npc(140,26,0,-1);step(1/90);assert.equal(car.signal,0);
 drive(4,2);npc(55,12);step(1/90);assert.equal(car.signal,-1);
 npc(-2,17,1);step(1/90);assert.equal(car.signal,0);assert.equal(pilot.to,0);
 drive(4,2);npc(55,12);step(1/90);assert.equal(car.signal,-1);
 keys.brake=true;step(1/90);keys={};assert(!car.auto&&!pilot&&!car.signal);
 console.log('Autodrive styles, speed, overtakes, merge signals, blocked gaps and takeover PASS')
}


{
function steeringTrial(model,kph,weather,hand,direction,hold,other=0,tail=0,brake=false){
 const dir=direction>0;
 Object.assign(cfg,{world:dir?0:4,shape:0,density:0,tolls:false,lanes:1,model,weather,drive:0,sensitivity:100,grip:100,transmission:0});
 keys={};newWorld();car.v=kph/3.6;car.gear=6;let h=car.heading,off=car.d;
 let yaw=0;
 const record=()=>[+(direction*(car.d-off)).toFixed(3),+(direction*wrapAngle(car.heading-h)*180/Math.PI).toFixed(3),+(direction*car.yawRate*180/Math.PI).toFixed(3),+car.lock.toFixed(4)];
 for(let n=0;n<hold+other+tail;n++){
  keys={right:n<hold?dir:n<hold+other?!dir:false,left:n<hold?!dir:n<hold+other?dir:false,hand,brake};
  step(1/90);yaw=Math.max(yaw,Math.abs(car.yawRate));
 }
 keys={};return [...record(),+yaw.toFixed(4)]
}

for(let i=0;i<fleet.length;i++){
 const speed=Math.min(180,fleet[i].top*3.6);
 const right=steeringTrial(i,speed,0,false,1,54),left=steeringTrial(i,speed,0,false,-1,54);
 assert(right[1]>7&&left[1]>7,[i,right,left]);
 const tapAngle=steeringTrial(i,speed,0,false,1,6,0,29)[1];
 assert(tapAngle<1.5,[i,tapAngle]);
 assert(steeringTrial(i,speed,0,false,1,25,16)[2]<0);
 assert(steeringTrial(i,speed,4,false,1,54)[1]<right[1]);
 console.log(fleet[i].name,speed,'km/h turn in 0.6s',right[1]);
}
console.log('High speed steering, tap, countersteer and wet grip PASS');
}

{
 Object.assign(cfg,{model:1,world:0,weather:0,lights:0,time:0,cycle:true,cycleMinutes:12,lanes:1,tolls:false,density:0,cam:0});
 newWorld();assert.equal(solarLabel(),'06:00');
 advanceSky(180);assert(!headlights());assert.equal(solarLabel(),'12:00');
 advanceSky(360);assert(headlights());assert.equal(solarLabel(),'00:00');
 advanceSky(180);assert.equal(skyTime(),0);
 cfg.time=2;cfg.cycle=false;advanceSky(55);assert.equal(skyTime(),2);
 selectRide(9);assert.equal(cfg.model,1);
 inTrip=false;goScreen('home');selectRide(9);assert.equal(cfg.model,9);
 selectRide(truckId);goScreen('road');newWorld();
 addTraffic(23,1,0);Object.assign(traffic[0],{type:1,model:truckId});
 addTraffic(86,-1,0);Object.assign(traffic[1],{type:1,model:truckId});
 drawCars();assert.equal(freightDraws.length,2);
 assert(freightDraws.every(t=>t.m===pendingModel.m&&t.m===builtCars.get(truckId)));
 assert(!freightDraws[0].lod&&freightDraws[1].lod);
 console.log('v11 migration, drive setup, automatic start, day cycle, headlights and truck sharing PASS');
 cfg.model=0;
 function yieldTrial(lanes,blocked){
  cfg.lanes=lanes;newWorld();movingTraffic.next=1e9;
  car.d=lanePos(1,lanes);car.v=16;car.nextHorn=0;
  addTraffic(30,1,lanes);
  const t=traffic[0];Object.assign(t,{type:0,model:3,hold:4,patience:1,v:16,top:16});
  if(blocked){addTraffic(27,1,0);Object.assign(traffic[1],{hold:5,v:16,top:16})}
  action('horn');assert(t.yieldUntil>clock);
  for(let i=0;i<45;i++)step(1/90);
  if(!lanes){assert(t.courtesy>.12&&t.d<lanePos(1,0));return}
  if(blocked){assert.equal(t.target,1);return}
  assert(t.blink&&t.target===0);
  for(let i=0;i<310;i++)step(1/90);
  assert.equal(t.lane,0);assert.equal(t.blink,0)
 }
 yieldTrial(1,false);yieldTrial(1,true);yieldTrial(0,false);
 console.log('Horn, indicator, clear and blocked merges, two-lane response PASS');
 const pitches=[],waves=[];
 const set=v=>assert(Number.isFinite(v)),param=()=>({setTargetAtTime(v){set(v);this.target=v},linearRampToValueAtTime:set,exponentialRampToValueAtTime:set,setValueAtTime:set});
 const node=()=>({playbackRate:param(),gain:param(),frequency:param(),threshold:param(),ratio:param(),Q:param(),connect(){},disconnect(){},start(){},stop(){pitches.push(this.frequency.value)},setPeriodicWave(w){this.wave=w}});
 window.AudioContext=class{
  currentTime=0;sampleRate=8000;createGain=node;createOscillator=node;createDynamicsCompressor=node;createBiquadFilter=node;createBufferSource=node;
  createPeriodicWave(a,b){return b.join(',')}
  createBuffer(ch,n){const data=new Float32Array(n);return {getChannelData:()=>data}}
 };
 audioStart();
 for(const id of fleet.keys()){
  cfg.model=id;sound.a.currentTime++;volume();waves.push(sound.engine.wave);assert.equal(sound.voice,id)
 }
 assert.equal(new Set(waves).size,11);hornNote();assert.deepStrictEqual(pitches,[146,184,220]);
 cfg.mute=true;hornNote();assert.equal(pitches.length,3);
 const {engine,tail}=sound.diesel;
 for(const part of [engine,tail]){
  const pcm=part.source.buffer.getChannelData(0);
  assert(pcm.every(x=>Number.isFinite(x)&&abs(x)<=1)&&pcm.some(x=>abs(x)>.8));
  assert(part.source.loop&&part.amp.gain.target>0);
 }
 assert.equal(sound.motor.gain.target,0);assert.equal(sound.pipe.gain.target,0);
 car.rpm=810;car.load=0;sound.a.currentTime++;volume();
 const idle=tail.source.playbackRate.target,low=tail.amp.gain.target;
 car.rpm=5100;car.load=.45;sound.a.currentTime++;volume();
 assert(tail.source.playbackRate.target>2*idle&&tail.amp.gain.target>low);
 cfg.model=0;sound.a.currentTime++;volume();
 assert.equal(engine.amp.gain.target,0);assert.equal(tail.amp.gain.target,0);assert(sound.motor.gain.target>0);
 console.log('Eleven engine profiles, air horn, mute, diesel loops, load, revs and return to car PASS');
}
})()`).catch(e=>{console.log(e.stack);process.exitCode=1});
