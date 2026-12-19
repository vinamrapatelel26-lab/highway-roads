const fs=require('fs'),vm=require('vm'),assert=require('assert');
const nodes={},shaders=[],calls={};
const handlers={},touchButtons=['horn','gas','left','leftSignal','up','hand','brake','rightSignal','hazard'].map(key=>({dataset:{key},setPointerCapture(){},classList:{toggle(){}}})),touchHorn=touchButtons[0];
let empty=()=>{},el=()=>new Proxy({open:false,dataset:{},classList:{toggle:empty,add:empty,remove:empty},style:{},parentElement:{style:{}},showModal(){this.open=true},close(){this.open=false},getContext(){return g},querySelector(){return el()},querySelectorAll(){return []}},{get:(o,k)=>k in o?o[k]:empty});
const g=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,checkFramebufferStatus:()=>1,FRAMEBUFFER_COMPLETE:1,shaderSource:(h,src)=>shaders.push(src),createLinearGradient:()=>el(),createRadialGradient:()=>el(),uniform1f:(k,v)=>assert(Number.isFinite(v)),uniform3fv:(k,v)=>assert(v.length===3&&Array.from(v).every(Number.isFinite)),bufferData:(t,d)=>{if(!d.every(Number.isFinite))throw Error("bad geometry")}}, {get:(o,k)=>k in o?o[k]:(...a)=>{calls[k]=(calls[k]||0)+1}});
Object.assign(global,{window:global,innerWidth:1440,innerHeight:900,devicePixelRatio:1,HTMLElement:class{},matchMedia:()=>({matches:false}),document:{addEventListener:empty,baseURI:"https://example.org/highway-roads/",createElement:el,getElementById:id=>nodes[id]??=el(),querySelector:el,querySelectorAll:q=>q==='[data-key]'?touchButtons:[]},handlers,touchHorn,touchButtons,addEventListener:(k,fn)=>handlers[k]=fn,requestAnimationFrame:empty,createImageBitmap:async()=>({width:1,height:1,close:empty}),assert,fs,calls});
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
 assert.equal(env.cfg.model,next);assert.equal(env.cfg.paint.length,13);
 assert.equal(env.cfg.paint[next],prev===9&&version==='12'?color[1]:color[prev]);
 assert(env.cfg.tolls)
}
console.log('v12 model and paint migration, restart and selector asset PASS');
// Mobile defaults only migrate the automatic Economy setting once.
for(const [touch,quality,saved,want] of [[false,0,false,0],[true,0,false,1],[true,0,true,0],[true,2,false,2]]){
 const data=JSON.stringify({cfg:{model:1,quality,mobileQualitySet:saved}});
 const env={cfg:{},matchMedia:()=>({matches:touch}),localStorage:{getItem:()=>data},autoProfiles:[],clamp:v=>v};
 vm.runInNewContext(vehicles+'\n'+gameConfig,env);
 assert.equal(env.cfg.quality,want)
}
const mobileCheck=process.argv.includes('--mobile'),frames=[],styleSize={},docEvents={};
if(mobileCheck){
 global.matchMedia=()=>({matches:true});global.devicePixelRatio=3;
 global.visualViewport={scale:1,width:390,height:844,addEventListener:(k,fn)=>handlers['viewport'+k]=fn};
 document.documentElement={style:{setProperty:(k,v)=>styleSize[k]=v}};
 document.addEventListener=(k,fn)=>docEvents[k]=fn;
 global.requestAnimationFrame=fn=>frames.push(fn);
 for(const b of touchButtons)b.addEventListener=(k,fn)=>b[k]=fn;
 localStorage.data.clear()
}
for(let m of src.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInThisContext(m[1],{filename:'script.js'});

// Simulate the script tags delivered on vehicle selection.
for(const file of ['creta-horn.js','truck-horn.js'])vm.runInThisContext(fs.readFileSync(dir+file,'utf8'));
if(mobileCheck){
 const run=s=>vm.runInThisContext(s);
 run("goScreen('road')");
 assert.equal(run('cfg.quality'),1);
 assert.equal(run('canvas.width'),468);assert.equal(styleSize['--gameH'],'844px');
 const [,gas,left,indicator,,,,right,hazard]=touchButtons;
 let prevented=0;
 const finger={pointerId:1,cancelable:true,preventDefault(){prevented++}};
 gas.setPointerCapture=()=>{throw Error('capture unavailable')};
 gas.touchstart(finger);gas.onselectstart(finger);gas.onpointerdown(finger);assert.equal(prevented,3);
 left.onpointerdown({pointerId:2});assert(run('keys.gas&&keys.left'));
 handlers.pointerup(finger);assert(run('!keys.gas&&keys.left'));
 left.touchcancel({targetTouches:[]});assert(!run('keys.left'));
 gas.onpointerdown(finger);gas.touchend({targetTouches:[]});assert(!run('keys.gas'));
 gas.onpointerdown(finger);docEvents.touchend({touches:[]});assert(!run('keys.gas'));
 gas.onpointerdown(finger);handlers.pagehide();assert(!run('keys.gas'));
 gas.onpointerdown(finger);
 const lamps={signalL:-1,signalR:1,hazards:2};
 for(const id of Object.keys(lamps)){
  const b=document.getElementById(id);
  b.setAttribute=(k,v)=>b[k]=v;b.classList.toggle=(k,v)=>b[k]=v
 }
 for(const [button,state] of [[indicator,-1],[right,1],[hazard,2],[hazard,0]]){
  button.onpointerdown({pointerId:2});handlers.pointercancel({pointerId:2});
  run('touchStatus()');assert.equal(run('car.signal'),state);assert(run('keys.gas'));
  for(const [id,side] of Object.entries(lamps)){
   assert.strictEqual(nodes[id].lit,side===state||state===2);
   assert.strictEqual(nodes[id]['aria-pressed'],String(side===state))
  }
  run('clock+=.4;touchStatus()');assert(!nodes.signalL.lit&&!nodes.signalR.lit&&!nodes.hazards.lit)
 }
 handlers.orientationchange();assert(!run('keys.gas'));
 Object.assign(visualViewport,{width:844,height:390});handlers.viewportresize();frames.pop()();
 assert.equal(styleSize['--gameW'],'844px');assert.equal(run('canvas.height'),468);
 run('for(let i=0;i<82;i++)tuneMobile(36)');
 assert(run('mobileDrop===2&&canvas.width<800&&W===844&&cfg.quality===1'));
 run('for(let i=0;i<365;i++)tuneMobile(16)');
 assert(run('mobileDrop===0&&canvas.width===1012'));
 Object.assign(visualViewport,{width:390,height:844});handlers.viewportresize();frames.pop()();
 assert(run('W===390&&H===844&&canvas.height===1012&&fx.width===487'));
 console.log('Mobile settings, interrupted multi-touch, turn signals, rotation and adaptive resolution PASS');
 process.exit(0)
}

vm.runInThisContext(fs.readFileSync(dir+'truck-cab.js','utf8'),{filename:'truck-cab.js'});
vm.runInThisContext(`(async()=>{
renderScreen(100);assert(!pendingModel);
assert.deepStrictEqual(fleet.map(v=>v.name),['Suzuki Swift','BMW M4','Audi RS7','Honda City','911 GT3','Mahindra Thar','Mahindra Scorpio','Tata Punch','Hyundai Creta','Tata Nano','Indian Truck','BMW M5 CS','Lamborghini Hurac\u00e1n']);
assert.equal(carTasks.size,1);await requestCar(1);
assert.equal(requests.length,1);assert.equal(requests[0],carFiles[1].file);
assert.equal(builtCars.get(1).tris,206593);
renderScreen(150);assert(pendingModel);console.log("welcome",calls.drawElements);
doScreen("enter");renderScreen(200);
assert(!cfg.tolls&&cfg.model===1&&cfg.cycle&&cfg.cycleMinutes===12);
assert(ui.innerHTML.includes('Set up your drive')&&ui.innerHTML.includes('Horn'));
assert.equal((ui.innerHTML.match(/data-pick=/g)||[]).length,16);
assert.equal((ui.innerHTML.match(/data-ride=/g)||[]).length,13);
assert(ui.innerHTML.includes('View in 3D')&&ui.innerHTML.includes('Driving controls'));
const choose=(pick,value)=>ui.oninput({target:{dataset:{pick},type:typeof value==='boolean'?'checkbox':'select-one',checked:value,value}});
choose('startAuto',true);choose('cycle',false);assert(!cfg.cycle);choose('cycle',true);
choose('world',4);assert(!hasTolls());choose('world',1);
doScreen("garage");
assert.equal(requests.length,1);assert.equal(dataCache.size,1);
assert(!warmEnabled());
console.log('One startup model, nonblocking preview and garage reuse PASS');
for(let i=0;i<fleet.length;i++){previewCar(i);await requestCar(i);showroom(300+i*50);if(!carFiles[i]){assert(!pendingModel&&!carTasks.has(i));continue}assert(pendingModel);assert.equal(pendingModel.m.tris,[86675,206593,13212,27285,239088,200598,76205,201880,308997,169976,207757,355411,323749][i]);assert.equal(pendingModel.m.parts.reduce((n,p)=>n+p.count,0),pendingModel.m.tris*3);assert(pendingModel.m.parts.some(p=>p.kind===2)||i===5||i===truckId);console.log(i,pendingModel.m.tris,pendingModel.m.parts.length)}
previewCar(6);doScreen("models");assert($("models").open);
let file=$('glbFile'),buf=Buffer.from(await unpackCar(await downloadCar(1,new AbortController().signal,()=>{})));assert.equal(requests.length,carFiles.length);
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
keys.brake=false;keys.gas=true;for(let i=0;i<200;i++)step(1/90);assert(!car.reverse&&car.backView===0&&car.v>0);console.log('13 U-turns, reverse and forward shifts PASS');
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
  assert.equal(truckView(),model===truckId);
  const mount=viewMount(1);
  assert.equal(mount[4]>mount[3],model===truckId);
  if(truckView()){
   assert(mirrorViews.get(1).h>mirrorViews.get(1).w);
   const wheel=lock=>{car.lock=lock;const mesh=new CabinMesh();wheelAssembly(mesh);return mesh.v};
   const parked=wheel(0),turned=wheel(.06);
   assert(parked.length>20000&&turned.length===parked.length);
   assert(abs(parked[0]-turned[0])>.06);
   for(let i=0;i<parked.length;i+=7){
    const r=a=>hypot(a[i]-driverSeat(),a[i+1]+.366,a[i+2]-.519);
    assert(abs(r(turned)-r(parked))<.0001)
   }
   for(const info of [1,2,0]){travel.info=info;render()}
  }
  assert(cam.local.eye[0]*trafficSide()<0&&cam.local.front[2]>.95);
  orbit=.82;tilt=.83;car.lock=.12;render();const pan=cabinCamera(0,0,0);
  assert(pan.local.front[0]>.5&&pan.local.eye[0]>cam.local.eye[0]);
  assert(shellKey.startsWith(model+'/')&&controls3D!==cabinShell);
 }
 console.log('Thirteen cabins, wet weather, both seating positions and mouse look PASS');
}
{
 assert.equal(builtCars.get(2).tris,13212);assert.equal(builtCars.get(5).tris,200598);
 for(const model of fleet.keys()){
  Object.assign(cfg,{world:model===2?1:4,model,cam:0,density:27,weather:0,quality:1,lanes:1});
  newWorld();car.v=20;car.signal=1;turnStart=clock;render();
  if(carFiles[model]){assert.strictEqual(pendingModel.m,builtCars.get(model));assert.equal(pendingModel.signal,1)}else assert(!pendingModel);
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
 console.log('All thirteen road models, mirror orientation, refresh, modes and dashboard arrows PASS')
}
{
 goScreen('road');keys={};
 assert.deepStrictEqual(cfg.autoSpeeds,[70,110,260]);
 $('c_autoSpeed').nextElementSibling={dataset:{unit:' km/h'}};
 $('panel').onclick({target:{dataset:{style:'2'}}});
 assert.equal(autoKmh(),260);assert.equal($('quickMode').value,'2');
 $('opts').oninput({target:{id:'c_autoSpeed',type:'range',value:'155',nextElementSibling:$('c_autoSpeed').nextElementSibling}});
 assert.equal(autoKmh(),155);
 $('quickMode').onchange({target:{value:'1',blur(){}}});assert.equal(autoKmh(),110);
 setAutoMode(2);assert.equal(autoKmh(),155);cfg.autoSpeeds[2]=260;
 function drive(world,mode,lanes=1){
  Object.assign(cfg,{world,shape:0,density:0,lanes,tolls:false,weather:0,autoMode:mode,model:1,grip:100,cam:0,drive:0,transmission:0});
  newWorld();movingTraffic.next=Infinity;car.v=16;action('auto');assert(car.auto)
 }
 function npc(s,v,lane=0,dir=1){
  addTraffic(s,dir,lane);return Object.assign(traffic.at(-1),{v,top:v,hold:100,l:4.5,w:1.9,type:0})
 }
 // An empty road never calls for changing lanes, in either traffic direction.
 for(const world of [0,4])for(const mode of [0,1,2])for(const lane of [0,1]){
  drive(world,mode);car.d=autoLane(lane);startPilot();
  for(let i=0;i<900;i++){step(1/90);assert(car.auto);assert.equal(pilot.to,lane);assert.equal(car.signal,0)}
 }
 drive(0,2);npc(290,8);planDrive(1/90,1);assert.equal(car.signal,0);
 drive(0,2);npc(36,8);planDrive(1/90,1);assert.equal(car.signal,1);
 while(pilot.wait>0)planDrive(1/90,1);
 traffic=[];planDrive(1/90,1);assert.equal(car.signal,0);assert.equal(pilot.to,0);
 drive(0,2);car.d=autoLane(1);startPilot();npc(34,9,1);planDrive(1/90,1);assert.equal(car.signal,-1);
 console.log('Autodrive holds either clear lane, ignores distant traffic and cancels stale passes PASS');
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
 // Same staggered gap. Only Aggressive goes for it before the rear car falls away.
 for(let mode of [1,2]){
  drive(4,mode);car.v=21;npc(24,15);npc(-9,20,1);npc(27,20,1);
  for(let n=0;n<54;n++)planDrive(1/90,1);
  assert.equal(pilot.to,mode===2?1:0);
 }
 drive(4,2);car.v=20;car.d=autoLane(1);startPilot();npc(-18,28,0);planDrive(1/90,1);
 assert(pilot.defend);assert.equal(pilot.to,1);assert.equal(car.signal,0);
 drive(4,2);car.v=25;npc(29,19,0);npc(-2,21,1);
 step(1/90);assert.equal(pilot.to,0);assert(traffic.some(t=>t.yieldUntil>clock));
 drive(4,2);cfg.density=70;car.v=63;npc(-70,19);fillTraffic();
 assert(!traffic.some(t=>t.s>0&&t.s<380));
 console.log('Aggressive close passes, defending, boxed-in horn and traffic spawn distance PASS');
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
// Check that suspension travel preserves the rear diagonal on every body.
// The tyre contact patch and the shadow plane must not roll with the cabin.
{
 const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 for(const v of fleet)for(const turn of [-1,1]){
  const f=new Frame(moving,1,0,63,turn*.7,.079);
  f.suspend(turn*.043,v.r,0,0);
  const a=f.p(-v.w/2,.25,-v.l/2),b=f.p(v.w/2,v.h,-v.l/2);
  assert(abs(dist(a,b)-Math.hypot(v.w,v.h-.25))<1e-8);
  assert.equal(f.axle.p(v.w/2,0,-v.ax)[1],0);
  assert.equal(f.axle.p(-v.w/2,0,v.ax)[1],0)
 }
 Object.assign(cfg,{model:cretaId,cam:0,world:3,density:0,lanes:1,tolls:false,weather:0});
 for(const dir of [-1,1]){
  newWorld();car.v=35;car.d=-4.2;keys[dir<0?'left':'right']=true;
  for(let j=0;j<48;j++)step(1/90);
  const lag=wrapAngle(car.heading-car.follow)*dir;
  assert(lag>.03&&lag<.21);assert(abs(car.bank)<.06);
  render();assert(pendingModel.f.axle&&pendingModel.f.pose);
  keys={};car.v=0;
  for(let j=0;j<200;j++)step(1/90);
  assert(abs(wrapAngle(car.heading-car.follow))<.001)
 }
 console.log('Rigid rear dimensions on all 13 vehicles, tyre contact, chase motion and settling PASS');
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
 // Run a clear road long enough for any automatic lane return, then ask for a pass.
 for(const world of [0,4])for(const lane of [0,1])for(const blocked of [false,true]){
  Object.assign(cfg,{world,lanes:1});newWorld();movingTraffic.next=1e9;
  car.d=lanePos(1,lane);car.v=24;car.nextHorn=0;
  addTraffic(27,1,lane);
  const t=traffic[0];Object.assign(t,{type:0,model:3,patience:1,v:24,top:24});
  function runFor(n){for(let i=0;i<n;i++){clock+=1/90;movingTraffic(1/90);car.s=t.s-27}}
  runFor(810);
  assert.equal(t.target,lane);assert.equal(t.lane,lane);assert.equal(t.blink,0);
  if(blocked){addTraffic(t.s-4,1,1-lane);Object.assign(traffic[1],{v:24,top:24})}
  action('horn');runFor(39);
  if(blocked){
   assert.equal(t.target,lane);assert.equal(t.blink,0);assert.equal(t.d,car.d);
   traffic=[t];runFor(38)
  }
  assert.equal(t.target,1-lane);assert.equal(t.blink,Math.sign(lanePos(1,1-lane)-car.d));
  runFor(930);assert.equal(t.lane,1-lane);assert.equal(t.target,t.lane);
  assert.equal(t.blink,0);assert.equal(t.d,lanePos(1,t.lane));
 }
 // A car entering the gap after the indicator starts must cancel the merge.
 cfg.world=0;newWorld();movingTraffic.next=1e9;car.nextHorn=0;car.v=20;
 addTraffic(30,1,0);Object.assign(traffic[0],{patience:1,top:20,v:20});
 action('horn');for(let i=0;i<32;i++)step(1/90);
 const lead=traffic[0];assert.equal(lead.blink,1);
 addTraffic(lead.s-2,1,1);Object.assign(traffic[1],{v:20,top:20});
 for(let i=0;i<74;i++)step(1/90);
 assert.equal(lead.blink,0);assert.equal(lead.target,0);assert.equal(lead.d,lanePos(1,0));
 console.log('Both lanes, India and NYC, no unsolicited pass, blocked gaps, late blocker and completed merges PASS');
 const pitches=[],waves=[];
 const set=v=>assert(Number.isFinite(v)),param=()=>({setTargetAtTime(v){set(v);this.target=v},linearRampToValueAtTime:set,exponentialRampToValueAtTime:set,setValueAtTime:set});
 const node=()=>({playbackRate:param(),gain:param(),frequency:param(),threshold:param(),ratio:param(),Q:param(),connect(){},disconnect(){},start(){},stop(){pitches.push(this.frequency.value)},setPeriodicWave(w){this.wave=w}});
 window.AudioContext=class{
  currentTime=0;sampleRate=8000;createPanner=()=>({...node(),positionX:param(),positionY:param(),positionZ:param()});createStereoPanner=()=>({...node(),pan:param()});createDelay=()=>({...node(),delayTime:param()});createGain=node;createOscillator=node;createDynamicsCompressor=node;createBiquadFilter=node;createBufferSource=node;
  createPeriodicWave(a,b){return b.join(',')}
  createBuffer(ch,n){const data=new Float32Array(n);return {getChannelData:()=>data}}
 };
 audioStart();
 for(const id of fleet.keys()){
  cfg.model=id;sound.a.currentTime++;volume();waves.push(sound.engine.wave);assert.equal(sound.voice,id)
 }
 assert.equal(new Set(waves).size,13);cfg.model=truckId;sound.a.currentTime++;volume();keys.horn=true;hornNote();
 const blast=sound.heldHorn;
 assert(blast.big&&blast.sources.length===2&&blast.sources.every(n=>n.loop));
 assert(sound.reed.getChannelData(0).every(x=>Number.isFinite(x)&&abs(x)<1.2));
 assert(!pitches.length);sound.a.currentTime+=1;assert(sound.heldHorn===blast);
 releaseHorn();assert(!sound.heldHorn&&pitches.length===2);
 cfg.mute=true;hornNote();assert(!sound.heldHorn&&pitches.length===2);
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

 const clips=[];
 let decoded=0;
 sound.a.decodeAudioData=async data=>{decoded++;return data};
 sound.a.createBufferSource=()=>({...node(),start(){clips.push(this)},stop(){this.stopped=true}});
 Object.assign(cfg,{model:cretaId,lights:2,mute:false});newWorld();
 const press=()=>handlers.keydown({code:binding.horn,preventDefault(){}}),up=()=>handlers.keyup({code:binding.horn});
 syncCretaMode();assert(!$('cretaMode').hidden&&!cfg.cretaMode);
 press();up();await Promise.resolve();
 assert.equal(clips.length,1);assert(!clips[0].loop&&!clips[0].stopped);assert(!playerHeadlights());
 assert.equal(clips[0].buffer.byteLength,24768);
 $('cretaMode').onclick();assert(cfg.cretaMode);assert($('cretaMode').textContent.endsWith('ON'));
 press();await Promise.resolve();assert(clips[1].loop&&playerHeadlights()&&!headlights());
 clock+=.16;assert(playerHeadlights());clock+=.04;assert(!playerHeadlights());
 clock+=.17;assert(playerHeadlights());clock+=.20;assert(!playerHeadlights());
 up();assert(clips[1].stopped&&!playerHeadlights());
 press();up();await Promise.resolve();assert.equal(clips.length,2);
 cfg.lights=1;touchHorn.onpointerdown({pointerId:12});await Promise.resolve();
 clock+=.32;assert(!playerHeadlights()&&headlights()&&clips[2].loop);
 touchHorn.onpointercancel();assert(playerHeadlights()&&clips[2].stopped);
 press();await Promise.resolve();handlers.blur();assert(clips[3].stopped&&paused);
 goScreen('road');cfg.model=0;syncCretaMode();assert($('cretaMode').hidden);
 car.nextHorn=0;press();up();await Promise.resolve();
 assert.equal(decoded,1);assert.equal(clips.length,4);
 assert.deepStrictEqual(pitches.slice(-2),[392,494]);
 const [,gas,left,indicator]=touchButtons;
 gas.onpointerdown({pointerId:1});left.onpointerdown({pointerId:2});
 assert(keys.gas&&keys.left);left.onpointercancel({pointerId:2});assert(keys.gas&&!keys.left);
 indicator.onpointerdown({pointerId:3});indicator.onpointerup({pointerId:3});
 assert.equal(car.signal,-1);assert(keys.gas);gas.onlostpointercapture({pointerId:1});assert(!keys.gas);
 gas.onpointerdown({pointerId:4});goScreen('pause');assert(!keys.gas);goScreen('road');
 gas.onpointerdown({pointerId:5});gas.onlostpointercapture({pointerId:4});assert(keys.gas);
 gas.onpointerup({pointerId:5});assert(!keys.gas);
 console.log('Multi-touch throttle, steering, signals, pause and stale pointer cancellation PASS');
 console.log('Creta recording, single press, held horn and beams, release, cancelled touch, blur and non-Creta horn PASS');
 Object.assign(cfg,{world:0,model:11,performance:1,autoDip:true,lights:3,cam:2,density:0,lanes:1,weather:5,dynamicWeather:true,quality:3,aa:2});
 goScreen('road');newWorld();resize();assert.equal(farD,1100);
 assert(travel.engine&&!('simulation' in cfg)&&!('boost' in binding)&&!('service' in binding));
 assert(!inTunnel(767.9)&&inTunnel(768)&&inTunnel(1823.9)&&!inTunnel(1824));
 for(let s=768;s<1824;s+=4)assert(inTunnel(s)&&!service(s));
 assert.equal(tunnelLength,1056);assert.equal(tunnelAt(tunnelStart+tunnelPeriod),0);
 action('ignition');keys.gas=true;step(.01);assert.equal(car.v,0);
 action('ignition');keys.brake=true;step(.01);assert(travel.engine&&travel.launch>1);
 keys.brake=false;for(let i=0;i<70;i++)step(.01);
 assert(car.v>1);
 car.s=568;car.v=43;step(.01);assert(travel.water>0);
 car.s=240;resetLane();assert(travel.engine);
 const slowTime=clock;cfg.frameCap=0;tick(last+6.25);assert(clock>slowTime);
 travel.storm=clock-.05;step(.01);assert(travel.lightning>.36&&Number.isFinite(travel.thunder));
 travel.thunder=clock-.01;step(.01);assert.equal(travel.thunder,Infinity);
 travel.next=clock-.01;step(.01);assert.equal(localWeather(),3);assert(rainfall()>.9);
 updateWeather(14);assert.equal(rainfall(),0);
 traffic=[{dir:-1,s:car.s+72}];assert(!beamUp());traffic=[];assert(beamUp());
 action('lights');assert(!playerHeadlights());action('lights');assert(playerHeadlights()&&!beamUp());
 action('lights');assert(beamUp());assert(!binding.fog&&!binding.beams&&!binding.passBeam);
 cfg.density=90;traffic=[];for(let i=0;i<340;i++)addTraffic(20*i,1,0);
 for(let kind of ['bike','scooter','ambulance'])assert(traffic.some(t=>t.special===kind));
 traffic=['bike','scooter','ambulance'].map((kind,i)=>Object.assign(traffic.find(t=>t.special===kind),{s:car.s+(i+1)*14}));
 sound.a.currentTime++;volume();assert.equal(sound.outside.winds.length,2);
 assert(sound.outside.units.some(u=>u.car));assert(sound.outside.winds[0].pan.pan.target<0&&sound.outside.winds[1].pan.pan.target>0);
 assert(relativeAudio({d:car.d-3,s:car.s})[0]<0&&relativeAudio({d:car.d+3,s:car.s})[0]>0);
 render();action('info');render();action('info');render();
 const freeze=[car.s,clock,elapsed,cfg.time,cfg.weather],originalHud=$('hud').hidden;
 action('photo');assert(photo);photoKeys.KeyW=true;photoKeys.BracketRight=true;
 const startZ=photo.z;tick(last+45);assert.notEqual(startZ,photo.z);
 assert.deepEqual([car.s,clock,elapsed,cfg.time,cfg.weather],freeze);
 photoKey({code:'KeyB',preventDefault(){}});assert.equal(photo.weather,4);
 photoKey({code:'Escape',preventDefault(){}});assert(!photo&&$('hud').hidden===originalHud);
 cfg.dynamicWeather=false;newWorld();assert(travel.engine);
 console.log('V13.2 spatial sound, frame pacing, free drive, tunnels, launch, storms, dipping, traffic, instruments and photo freeze PASS');
 Object.assign(cfg,{model:11,world:0,cam:0,density:0,time:1,cycle:false,weather:0,autoLights:true,lights:0,quality:2,frameCap:0,targetFps:0});
 newWorld();resize();goScreen('road');car.v=16;
 signal(1);car.lock=.22;systemsStep(.01);assert(travel.turned);
 clock+=.6;car.lock=0;systemsStep(.01);assert.equal(car.signal,0);
 signal(2);systemsStep(.01);assert.equal(car.signal,2);signal(2);
 car.s=549.5-player().ax*cos(car.heading);systemsStep(.01);
 assert(abs(travel.axles[0]-travel.axles[1])>.018);
 car.s=877;systemsStep(.01);assert(travel.adapt>0&&travel.adapt<.1);
 for(let j=0;j<200;j++)systemsStep(.01);
 assert(travel.adapt>.94&&headlights());render();assert(sceneEnv.dark>.65);
 car.s=1830;systemsStep(.01);assert(travel.adapt>.88);
 for(let j=0;j<150;j++)systemsStep(.01);
 assert(travel.adapt<.03&&!headlights());
 newWorld();systemsStep(.01);assert(travel.puffs.some(p=>p[5]>0));
 cfg.weather=2;car.s=133;car.v=24;systemsStep(.01);
 assert(travel.wash&&travel.puffs.some(p=>p[6]&&p[7]));
 cfg.ambientColor=3;assert.equal(ambientTint(),0xbd80ff);
 const wetPane=new CabinMesh();travel.window=0;sideRain(new Frame(wetPane,0,0,0));assert(wetPane.v.length);
 const dryPane=new CabinMesh();travel.window=1;sideRain(new Frame(dryPane,0,0,0));assert(!dryPane.v.length);
 cfg.windowOpen=false;travel.window=0;
 for(const i of [0,1,2,3,4,5,6]){
  cfg.cam=i;car.auto=i===6;render();assert(sceneEnv.eye.every(Number.isFinite));
  if(i===5)assert(!pendingModel);
  if(i===4)assert(pendingModel)
 }
 car.auto=false;cfg.cam=0;cfg.weather=0;
 cfg.targetFps=5;for(let i=0;i<60;i++)adaptResolution(20);
 assert(adaptive<1);for(let i=0;i<460;i++)adaptResolution(4);assert.equal(adaptive,1);
 cfg.targetFps=0;assert.deepEqual(rates.slice(-3),[144,165,240]);
 const follow=(wet,personality)=>{
  cfg.weather=wet;newWorld();movingTraffic.next=clock+1;
  addTraffic(30,1);addTraffic(62,1);
  const [a,b]=traffic;
  for(const n of traffic)Object.assign(n,{special:'',type:0,l:4.5,v:20,top:30,hold:9,patience:1,personality});
  b.v=b.top=18;
  for(let i=0;i<40;i++)movingTraffic(.01);
  return a.v
 };
 assert(follow(2,'steady')<follow(0,'steady'));
 assert(follow(0,'cautious')<follow(0,'impatient'));
 traffic[0].waited=1;traffic[0].callAt=0;movingTraffic(.01);
 assert(trafficFlash(traffic[0])&&travel.nextCall>clock);
 traffic[0].type=1;traffic[0].s=car.s+2;traffic[0].d=car.d+3.5;
 car.v=55;systemsStep(.01);assert(travel.gust>0);
 console.log('V13.2 beams, turn cancellation, axles, weather, tunnel adaptation, cabin, views, adaptive resolution, driver behaviour and truck wake PASS');
 console.log('Thirteen engine profiles, air horn, mute, diesel loops, load, revs and return to car PASS');
}
{
 Object.assign(cfg,{model:1,world:0,density:0,tolls:true,weather:0,dynamicWeather:false,drive:0,autoMode:1,shape:1,cam:0});
 for(const layout of [2,3]){
  cfg.lanes=layout;newWorld();
  for(let i=0;i<=layout;i++){
   car.d=lanePos(1,i);startPilot();assert.equal(pilot.lane,i);
   assert.equal(nearestLane(-1,-car.d),i);assert.equal(scanLanes().lanes.length,layout+1)
  }
  resetLane();car.auto=true;
  for(let i=0;i<2350&&!car.scan;i++)step(1/90);
  assert.equal(car.scan,tollFirst);assert(car.auto);render()
 }
 cfg.lanes=3;newWorld();car.d=lanePos(1,2);car.v=26;
 addTraffic(44,1,2);Object.assign(traffic[0],{v:7,top:7});
 addTraffic(2,1,3);startPilot();planDrive(1,1);assert.equal(pilot.to,1);
 console.log('Six and eight lanes, adjacent passing, toll approach and FASTag scan PASS');
 cfg.world=5;cfg.model=truckId;cfg.tolls=true;
 for(const shape of [0,1,2]){
  cfg.shape=shape;newWorld();assert.equal(cfg.lanes,0);assert(!hasTolls()&&!inTunnel(900));
  // Sample directly above each triangle of the actual 3 m terrain grid.
  const cache=new Map();
  const groundVertex=(x,z)=>{
   const key=x*100000+z;
   if(!cache.has(key))cache.set(key,passGround(x,z)[0]);
   return cache.get(key)
  };
  for(let s=-4200;s<=4200;s+=2)for(const d of [-width,0,width]){
   const p=passPlan(s,d),x=3*floor(p.x/3),z=3*floor(p.z/3);
   const a=(p.x-x)/3,b=(p.z-z)/3;
   const l=groundVertex(x,z),r=groundVertex(x+3,z),u=groundVertex(x,z+3),v=groundVertex(x+3,z+3);
   const h=a+b<=1?l*(1-a-b)+r*a+u*b:v*(a+b-1)+r*(1-b)+u*(1-a);
   assert(h<rise(s)-.1,'Terrain above Ladakh road at '+s)
  }
  for(let j=-12;j<=12;j++){
   const z=2*traverses[shape].r*j,prev=passSamples(z-.01),next=passSamples(z+.01);
   for(let x=-244;x<=244;x+=4)assert(abs(passGround(x,z,prev)[0]-passGround(x,z,next)[0])<1e-5)
  }
  const first=passPlan(144),end=passPlan(144+PI*first.r+.001);
  assert(abs(wrapAngle(first.yaw-end.yaw))>3.14);
  car.auto=true;
  for(let i=0;i<8000;i++){
   step(1/90);assert(car.auto&&abs(car.d-lanePos(1,0))<1.15)
  }
  assert(car.s>1000);
  if(shape===1)for(let cam=0;cam<=6;cam++){cfg.cam=cam;render()}
 }
 console.log('Ladakh true switchbacks, all layouts, truck tracking and camera transforms PASS');
 Object.assign(cfg,{world:0,model:1,lanes:1,cam:0,tolls:false,drive:2,performance:1,transmission:0});
 newWorld();keys.right=keys.gas=true;car.v=14;
 for(let i=0;i<58;i++)step(1/90);
 assert(car.slide>.45&&car.tracks.length>3);
 resetLane();keys.gas=keys.brake=true;step(.01);assert(travel.launch>1);
 keys.brake=false;step(.1);assert(car.v>0);
 resetLane();cfg.transmission=1;
 const coast=g=>{car.gear=g;car.v=13;return pedals(.01,1,0)};
 assert(coast(2)<coast(6));
 keys.brake=true;car.brakePressure=1;car.v=60;
 const braking=pedals(.01,1,0);
 for(let i=0;i<1400;i++){
  car.v=60;assert(abs(pedals(.01,1,0)-braking)<1e-7)
 }
 keys.brake=false;
 console.log('Launch, RWD breakaway and tyre marks, overrun and consistent repeated braking PASS');
 const pad={axes:[-.6,0,1,-1],buttons:Array.from({length:16},(_,i)=>({value:i===7?.42:0}))};
 Object.assign(cfg,{pad:1,axisSteer:0,axisGas:0,axisBrake:0,padDead:8});
 assert(padValues(pad).left>.5&&padValues(pad).gas===.42);
 Object.assign(cfg,{pad:2,flipSteer:true,axisGas:3,axisBrake:4});
 const wheel=padValues(pad);assert(wheel.right>.5&&wheel.gas===1&&wheel.brake===0);
 cfg.combined=true;cfg.flipGas=true;assert(padValues(pad).brake===1);
 console.log('Analogue controller, split wheel pedals, axis reversal and shared pedal axis PASS');
 cfg.model=truckId;cfg.mute=false;cfg.horn=80;newWorld();paused=panelOpen=false;
 let stopCount=0,playCount=0,finish;
 const pcm=new Float32Array(4000);pcm.fill(.3,130,3900);
 sound.a.decodeAudioData=data=>new Promise(resolve=>{
  assert.equal(data.byteLength,161458);finish=()=>resolve({getChannelData:()=>pcm,duration:4,sampleRate:1000})
 });
 sound.truckClip=null;sound.a.createBufferSource=()=>({connect(){},start(){playCount++},stop(){stopCount++}});
 keys.horn=true;hornNote();releaseHorn();finish();await sound.truckClip;await Promise.resolve();assert.equal(playCount,0);
 keys.horn=true;hornNote();await Promise.resolve();
 assert.equal(playCount,1);assert(sound.heldHorn.sources[0].loop);
 releaseHorn();assert.equal(stopCount,1);assert(!sound.heldHorn);
 console.log('Truck MP3 length, release before decode, looping and key-up PASS');
}
})()`).catch(e=>{console.log(e.stack);process.exitCode=1});
