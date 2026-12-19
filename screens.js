'use strict';
let stage='welcome',inTrip=false,previewId=0,paintId=0,garageBack='home',spin=2.44,spinDrag=null,stopUntil=0,loadedFrame=false,loadStart=0,loadPhase=-1,elapsed=0;
const ui=$('screen'),previewMesh=new Mesh(),floorMesh=new Mesh();
const iconPaths={
 garage:'M2 10 12 3l10 7v11H2z M6 21V11h12v10M6 15h12M6 18h12',
 tune:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11 M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M10 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 restart:'M4 11a8 8 0 1 1 1 5M4 4v7h7',
 home:'M2 11 12 3l10 8M5 10v11h5v-7h4v7h5V10',
};
const ico3=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+iconPaths[k]+'"/></svg>';
const logo3='<div class="brand3">'+document.querySelector('.brand svg').outerHTML+'Highway Roads</div>';
const number3=i=>String(i).padStart(2,'0');
const btn3=(action,text,icon,cl='soft3')=>'<button type="button" class="'+cl+'" data-do="'+action+'">'+(icon?ico3(icon):'')+text+(cl==='action3'?'<span class="arrow3">→</span>':'')+'</button>';
const gold3=(act,label)=>btn3(act,label,null,'action3');
const mast3=(label,back=false)=>'<div class="mast">'+logo3+(back?btn3('back','← &nbsp; Back',null,'back3'):'<div class="tag3"><i></i>'+label+'</div>')+'</div>';
const caption3=(small,large,right=false)=>'<div class="'+(right?'right3':'')+'"><div class="mini3">'+small+'</div><strong>'+large+'</strong></div>';
const base3=()=>'<div class="base">'+caption3('Selected car',player().name)+caption3('Route',worlds[cfg.world]+' · '+roadOptions()[cfg.lanes],true)+'</div>';
const fact3=(title,val)=>'<div class="metric"><small>'+title+'</small><strong>'+val+'</strong></div>';
function welcomeUI(){
 return mast3((cfg.world===4?'New York':'India')+'  /  Free drive')+'<div class="hero"><div class="eyebrow">Endless driving</div><h1>Highway<br><em>Roads</em></h1>'+gold3('enter','Set up drive')+'</div><div class="base"><div class="mini3">Free drive &nbsp; / &nbsp; 05 worlds</div><span>'+(touchDrive?'Landscape recommended':'<kbd>Enter</kbd> &nbsp; Vehicles, settings and controls')+'</span></div>'
}
function quickStart(){
 const field=(k,name,arr)=>'<label class="option12">'+name+'<select data-pick="'+k+'">'+arr.map((v,i)=>k==='cycleMinutes'&&i<2?'':'<option value="'+i+'" '+(i===cfg[k]?'selected':'')+'>'+v+'</option>').join('')+'</select></label>';
 const check=(k,label)=>'<label class="switch12"><input type="checkbox" data-pick="'+k+'" '+(cfg[k]?'checked':'')+'><i></i>'+label+'</label>';
 const key=k=>'<kbd>'+keyName(binding[k]).replace(/[^\w ]/g,'')+'</kbd>';
 const pair=(label,...keys)=>'<div class="shortcut12"><span>'+label+'</span><span>'+keys.map(key).join('')+'</span></div>';
 const keys=pair('Drive','gas','left','brake','right')+pair('Reverse · hold','brake')+pair('Handbrake','hand')+pair('Camera','camera')+pair('Horn','horn')+pair('Indicators','leftSignal','rightSignal')+pair('Hazards','hazard')+pair('Lights','lights')+pair('Wipers','wipers')+pair('Autodrive','auto')+pair('Cruise','cruise')+pair('Speed − / +','slower','faster')+pair('Gearbox','gearMode')+pair('Shift down / up','down','up')+pair('Reset','reset')+pair('Mute','mute')+pair('Hide HUD','hide')+pair('Pause','pause')+Object.keys(binding).slice(Object.keys(binding).indexOf('ignition')).map(k=>pair(labels[Object.keys(binding).indexOf(k)],k)).join('')+'<div class="shortcut12"><span>Look around</span><span>Drag mouse</span></div>';
 const touchGuide='<div class="keys12">'+[
  ['Steer','Hold the arrows'],['Accelerate','Hold Gas'],['Reverse','Hold Brake through a stop'],
  ['Pass request','Press Horn'],['Look around','Drag the road'],['Manual gears','Tap + or \u2212'],
  ['Indicators','Tap the turn arrows'],['Hazards','Tap the triangle'],['Lights','Tap the three dots'],['Handbrake','Hold E-brake']
 ].map(([title,hint])=>'<div class="shortcut12"><span>'+title+'</span><span>'+hint+'</span></div>').join('')+'</div><div class="help12">Turn your phone sideways for a wider view. Steer or brake to take over from Autodrive.</div>';
 const opts=field('world','Route',worlds)+field('lanes','Road', roadOptions())+
 '<label class="density12">Traffic <output id="amount12">'+cfg.density+'%</output><input data-pick="density" type="range" min="0" max="100" value="'+cfg.density+'"></label>'+
 field('time','Time of day',times)+field('weather','Weather',weather)+check('cycle','Day / night')+check('dynamicWeather','Dynamic weather')+
 field('cam','Camera',cameraNames)+field('autoMode','Autodrive',autoProfiles.map(p=>p.name))+check('startAuto','Start on auto')+check('tolls','Toll booths')+
 '<details class="moreDrive"><summary>More options</summary><div class="grid12">'+field('shape','Bends',['Gentle','Touring','Winding'])+
 field('season','Season',seasons)+field('transmission','Gearbox',['Automatic','Manual'])+field('quality','Graphics',qualityNames)+
 field('cycleMinutes','Full day (min)',Array.from({length:61},(_,i)=>i))+'</div></details>';
 const cards=fleet.map((v,i)=>{
  const art=i>10&&!replacements.has(i)?newPreview(i):replacements.has(i)?'<span class="custom12">Custom GLB</span>':'<span class="vehiclePic" style="background-position:'+i%4*100/3+'% '+floor(i/4)*50+'%"></span>';
  return '<button type="button" class="ride" data-ride="'+i+'" aria-pressed="'+(cfg.model===i)+'">'+art+'<span>'+v.name+'</span></button>'
 }).join('');
 return '<div class="mast">'+logo3+'<div class="topActions">'+btn3('controls','Controls')+btn3('settings','Settings','tune')+'</div></div>'+
 '<div class="prep12"><div class="plan12"><div class="body12"><section class="garageGrid"><div class="selectTitle"><h1>Set up your drive</h1><span>'+fleet.length+' vehicles</span></div>'+
 '<div class="lineup" role="group" aria-label="Vehicles">'+cards+'<button class="ride inspect" data-do="garage">'+ico3('garage')+'Garage<small>Paint &amp; models</small></button></div>'+
 '<div class="selection"><div aria-live="polite"><strong id="chosen12"></strong><small id="spec12"></small></div>'+btn3('garage','View in 3D','garage')+'</div></section>'+
 '<section class="tripCard"><h2>On the road</h2><div class="grid12">'+opts+'</div><div id="note12"></div></section></div></div></div>'+
 '<div class="start12"><div class="summary12"><b id="driveCar12"></b><span id="driveMap12"></span></div>'+gold3('drive','Start drive')+'</div>'+
 '<dialog id="guide12"><div class="spaceRow"><h2>Driving controls</h2>'+btn3('done','Close')+'</div>'+
 (touchDrive?touchGuide:'<div class="keys12">'+keys+'</div><p>Headlights cycle through off, dipped and high. Hold the accelerator for full boost. Steer or brake to take over from Autodrive.</p>')+
 '<div class="links12">'+(touchDrive?'':btn3('keys','Change keys'))+btn3('audio','Sound')+'</div></dialog>'
}
function selectRide(id){
 if(stage!=='home'||inTrip||!fleet[id])return;
 if(cfg.model===id)return;
 cfg.model=id;syncCar();refreshStart();save()
}
function refreshStart(){
 const v=player();
 for(const b of ui.querySelectorAll('[data-ride]'))b.setAttribute('aria-pressed',String(+b.dataset.ride===cfg.model));
 $('chosen12').textContent=$('driveCar12').textContent=v.name;
 $('spec12').textContent=(replacements.has(cfg.model)?'Custom GLB':v.kind)+' / '+v.engine;
 if(cfg.model===cretaId)$('spec12').textContent+=' / Creta mode: hold '+(touchDrive?'Horn':keyName(binding.horn))+' to honk and flash';
 $('driveMap12').textContent=worlds[cfg.world];
 laneSelector(ui.querySelector('[data-pick=lanes]'));
 const allowed=!!cfg.lanes&&cfg.world!==4;
 const toll=ui.querySelector('[data-pick=tolls]'),length=ui.querySelector('[data-pick=cycleMinutes]');
 toll.disabled=!allowed;toll.checked=allowed&&cfg.tolls;
 length.disabled=!cfg.cycle;
 $('note12').textContent=roadRule()+(allowed?'':cfg.world===4?' No tolls in New York.':' Tolls need a divided road.');
}
ui.oninput=e=>{
 const t=e.target,k=t.dataset.pick;
 if(stage!=='home'||inTrip||!k||!Object.hasOwn(cfg,k))return;
 cfg[k]=t.type==='checkbox'?t.checked:+t.value;
 if(k==='density')$('amount12').textContent=cfg.density+'%';
 if(k==='world'||k==='lanes'||k==='shape'){newWorld();elapsed=0}
 if(k==='season'||k==='quality'||k==='weather'){clearTiles();resize()}
 if(k==='autoMode')$('quickMode').value=String(cfg.autoMode);
 if(k==='time'||k==='cycle')resetSky();
 refreshStart();save()
};

function homeUI(){
 if(!inTrip)return quickStart();
 return mast3('Main menu')+'<div class="hero"><div class="eyebrow">Free drive</div><h1>'+worlds[cfg.world]+'</h1><p>'+times[cfg.time]+' &nbsp; / &nbsp; '+weather[cfg.weather]+' &nbsp; / &nbsp; '+cfg.density+'% traffic</p><div class="stack3">'+gold3(inTrip?'continue':'drive',inTrip?'Continue drive':'Start drive')+btn3('garage','Garage<span class="end3">'+number3(fleet.length)+' CARS</span>','garage')+btn3('settings','Drive settings','tune')+(inTrip?btn3('restart','Restart trip','restart'):'')+'</div></div>'+base3()
}
function garageUI(){
 const v=fleet[previewId],item=(k,x)=>'<div class="stat"><span>'+k+'</span><i><b style="width:'+Math.round(x*100)+'%"></b></i></div>';
 return mast3('',true)+'<div id="spin3" aria-label="Drag to rotate the car"></div><div class="carInfo"><div class="eyebrow">Garage &nbsp; / &nbsp; '+number3(previewId+1)+' of '+number3(fleet.length)+'</div><h1>'+v.name+'</h1><p>'+v.kind+' &nbsp; · &nbsp; '+v.engine+'<br>'+(replacements.has(previewId)?'Custom GLB installed':factoryInfo[previewId]||'Inspired by the '+v.ref)+'</p>'+
 item('Acceleration',v.acc/8.5)+item('Top speed',v.top/81)+item('Agility',v.turn/1.2)+
 '<div class="paintCaption">Paint &nbsp; / &nbsp; <b>'+paints[paintId][0]+'</b></div><div class="swatchRow">'+paints.map(([name,hex],j)=>'<button data-paint="'+j+'" style="--paint:#'+hex.toString(16).padStart(6,'0')+'" aria-label="'+name+'" title="'+name+'" aria-pressed="'+(paintId===j)+'"></button>').join('')+'</div>'+gold3('apply',previewId===cfg.model&&paintId===cfg.paint[previewId]?'Keep this car':'Select car')+'</div><button class="modelBtn" data-do="models">3D model &nbsp; / &nbsp; Import GLB</button><div class="mini3" id="dragNote">Drag to rotate</div><div class="base"><div class="tabs3">'+btn3('prev','←')+btn3('next','→')+'</div><div class="picks">'+fleet.map((v,id)=>'<button aria-pressed="'+(previewId===id)+'" data-car="'+id+'">'+v.name+'</button>').join('')+'</div></div>'
}
function pausedUI(){
 let t=floor(elapsed),distance=(car.trip*.001*(cfg.units?.621371:1)).toFixed(2)+(cfg.units?' mi':' km');
 return mast3('Drive paused')+'<div class="hero"><div class="eyebrow">'+worlds[cfg.world]+'</div><h1>Paused</h1><p>'+player().name+' &nbsp; / &nbsp; '+weather[localWeather()]+' &nbsp; / &nbsp; '+times[Math.round(skyTime())%4]+'</p><div class="metrics">'+fact3('Distance',distance)+fact3('Drive time',number3(floor(t/60))+':'+number3(t%60))+fact3('Traffic',cfg.density+'%')+'</div><div class="pauseGrid">'+gold3('continue','Resume drive')+btn3('garage','Garage','garage')+btn3('settings','Settings','tune')+btn3('restart','Restart trip','restart')+btn3('home','Main menu','home')+'</div></div><div class="base"><span><kbd>Esc</kbd> &nbsp; Resume drive</span><div class="mini3">'+(cfg.lanes?'Four lanes':'Two lanes')+' &nbsp; / &nbsp; '+['Gentle','Touring','Winding'][cfg.shape]+'</div></div>'
}
function loadingUI(){
 const path='M0 89 Q100 90 143 33 T314 51 T494 47 T700 18';
 return mast3('Loading')+'<div class="route3"><div class="roadMark"><svg viewBox="0 0 700 110" preserveAspectRatio="none"><path d="'+path+'" stroke="#ffffff22" stroke-width="25" fill="none"/><path class="trail" d="'+path+'" stroke="#ffcc7e" stroke-width="2.5" stroke-dasharray="13 7" fill="none"/></svg></div><div class="eyebrow">Preparing your drive</div><h1>'+worlds[cfg.world]+'</h1><div id="track3"><b id="progress3"></b></div><div class="spaceRow"><span id="task3">Preparing route</span><strong id="percent3">0%</strong></div></div>'+base3()
}
function goScreen(name){
 freightDraws.length=0;
 lastBackdrop="";stage=name;paused=name!=='road';clearControls();drag=spinDrag=null;
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
 $('msg').hidden=true;$('hud').hidden=$('touch').hidden=paused;
 ui.hidden=!paused;ui.dataset.page=name;ui.dataset.setup=name==='home'&&!inTrip?'yes':'no';ui.innerHTML=({home:homeUI,garage:garageUI,pause:pausedUI,welcome:welcomeUI,loading:loadingUI}[name]||(()=>''))();
 if(name==='garage')bindGarage();
 if(name==='home'&&!inTrip)refreshStart();
 syncCar();
 if(name==='road'){last=performance.now();inTrip=true;lastFrame=last}
}
function bindGarage(){
 const surface=$('spin3');
 surface.onpointerdown=e=>{surface.setPointerCapture(e.pointerId);spinDrag=[e.clientX,spin]};
 surface.onpointermove=e=>{if(spinDrag)spin=spinDrag[1]-(e.clientX-spinDrag[0])*.011};
 surface.onlostpointercapture=()=>{spinDrag=null;stopUntil=performance.now()+2400};
 ui.querySelector('.picks [aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'});
 ui.querySelector('[data-do=prev]').setAttribute('aria-label','Previous car');
 ui.querySelector('[data-do=next]').setAttribute('aria-label','Next car')
}
function previewCar(id){
 previewId=mod(id,fleet.length);paintId=cfg.paint[previewId];spin=2.38;stopUntil=performance.now()+1360;goScreen('garage')
}
function startDrive(){
 panelOpen=false;waiting=null;$('panel').hidden=true;loadedFrame=false;loadStart=performance.now();loadPhase=-1;
 goScreen('loading')
}
function doScreen(act){if(act==='models'){modelDialog();return}
 if(act==='enter'||act==='home')goScreen('home');
 if(act==='drive'||act==='restart')startDrive();
 if(act==='continue')goScreen('road');
 if(act==='settings')menu(0);
 if(act==='controls')$('guide12').showModal();
 if(['done','keys','audio'].includes(act)&&$('guide12')?.open)$('guide12').close();
 if(act==='keys')menu(2);
 if(act==='audio')menu(3);
 if(act==='garage'){garageBack=stage;previewCar(cfg.model)}
 if(act==='back')goScreen(garageBack);
 if(act==='prev'||act==='next')previewCar(previewId+(act==='prev'?-1:1));
 if(act==='apply'){
  const change=cfg.model!==previewId;cfg.model=previewId;cfg.paint[previewId]=paintId;
  if(change){car.v=clamp(car.v,-11,player().top*1.12);car.shift=0;car.rpm=clamp(rpmAt(car.gear),810,7100)}
  save();goScreen(garageBack)
 }
}
ui.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.ride!=null)selectRide(+b.dataset.ride);
 else if(b.dataset.paint!=null){paintId=+b.dataset.paint;goScreen('garage')}
 else if(b.dataset.car!=null)previewCar(+b.dataset.car);
 else doScreen(b.dataset.do)
};
function handleScreenKey(e){
 if($('guide12')?.open||e.repeat||stage==='loading'||['INPUT','SELECT'].includes(e.target.tagName))return;
 const k=e.code;
 if(k==='Escape'){e.preventDefault();if(stage==='garage')doScreen('back');else if(stage==='pause')doScreen('continue');return}
 if(stage==='pause'&&k===binding.pause){e.preventDefault();doScreen('continue');return}
 if(stage==='garage'&&(k==='ArrowLeft'||k==='ArrowRight')){e.preventDefault();doScreen(k==='ArrowLeft'?'prev':'next');return}
 if(stage==='home'&&!inTrip&&e.target.dataset?.ride!=null&&['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(k)){
  e.preventDefault();
  const cards=ui.querySelectorAll('[data-ride]'),cols=getComputedStyle(ui.querySelector('.lineup')).gridTemplateColumns.split(' ').length;
  const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[k];
  cards[mod(+e.target.dataset.ride+delta,cards.length)].focus();return
 }
 if(e.target.tagName==='BUTTON')return;
 if(k==='Enter'||k==='Space'){e.preventDefault();doScreen(({welcome:'enter',home:inTrip?'continue':'drive',pause:'continue',garage:'apply'})[stage])}
}
function drawLoading(now){
 let age=now-loadStart;
 let phase=age<140?0:age<390?1:age<650?2:age<930?3:age<1190?4:5;
 phase=min(phase,loadPhase+1);
 if(phase===loadPhase)return;
 loadPhase=phase;
 if(phase===0){elapsed=0;newWorld();if(cfg.cam===3)orbit=-.79;inTrip=true}
 if(phase===1)drawRoad(0,[0,0,1]);
 if(phase===2)drawCars();
 if(phase===3){render();loadedFrame=true}
 if(phase===5&&loadedFrame){goScreen('road');if(cfg.startAuto&&travel.engine)action('auto');return}
 let pct=[9,43,68,90,100][phase];
 $('progress3').style.width=pct+'%';$('percent3').textContent=pct+'%';
 $('task3').textContent=['Generating the road','Building the landscape','Preparing vehicles','Rendering the first frame','Ready to drive'][phase]
}
let lastBackdrop='',lastFrame=0;
function showroom(now){
 if(!spinDrag&&now>stopUntil&&!matchMedia('(prefers-reduced-motion: reduce)').matches)spin+=min(.05,(now-lastFrame)/1000)*.235;
 const v=fleet[previewId],portrait=W/H<.93;
 const x=0,y=v.h*.485,z=0,pitch=-.219;
 const dir=[sin(spin)*cos(pitch),sin(pitch),cos(spin)*cos(pitch)],u=[cos(spin),0,-sin(spin)],upV=[-sin(spin)*sin(pitch),cos(pitch),-cos(spin)*sin(pitch)];
 let aspect=W/H,zoom=2.28;
 let distance=max(6.75,zoom*3.29/(min(1.22,aspect*(portrait?.84:.519))))*max(1,v.l/4.95);
 let eye=[-dir[0]*distance,y-dir[1]*distance,-dir[2]*distance];
 previewMesh.v=[];let frame=new Frame(previewMesh,0,0,origin);
 chosenMesh(frame,previewId,paints[paintId][1],true,false,0);previewMesh.upload(true);
 if(!floorMesh.count){
  let t=origin;floorMesh.quad([-110,0,t-110],[110,0,t-110],[110,0,t+110],[-110,0,t+110],0x303438,8);floorMesh.upload()
 }
 let sun=[-.53,.807,.26];
 renderShadows([previewMesh],[0,0,0],[0,0,0],sun);
 projectScene({eye,front:dir,rightV:u,upV,zoom,aspect,offsetX:portrait?0:.33,offsetY:portrait?.435:.014,studio:1,sky:[.64,.76,.88],horizon:[.93,.97,1],light:[1.11,1.09,1.04],sun,fog:0,wet:0,dark:0,head:0,farD:135,car:[0,0,0],beam:[0,0,1]});
 floorMesh.draw();previewMesh.draw();drawImported();ctx.clearRect(0,0,W,H)
}
function scenic(now){
 const portrait=W/H<.93,hero=stage==='welcome',s=car.s;
 const pass=cfg.world===5?passPlan(s,car.d):null,z=pass?pass.z:s;
 const yaw=car.heading+(pass?.yaw||0),x=pass?pass.x:roadX(s,car.d),y=rideHeight(),k=car.pitch;
 let a=hero?-.43:.47;
 const pitch=hero?-.096:-.139,ang=yaw+a,aspect=W/H,zoom=hero?2.25:2.16;
 let distance=max(7.3,zoom*3.73/(aspect*(portrait?.82:.52)));
 if(portrait)distance=zoom*3.68/(aspect*.88);
 distance*=max(1,player().l/4.95);
 const front=[sin(ang)*cos(pitch),sin(pitch),cos(ang)*cos(pitch)],rightV=[cos(ang),0,-sin(ang)],upV=[-sin(ang)*sin(pitch),cos(pitch),-cos(ang)*sin(pitch)];
 if(abs(z-origin)>4096){origin=section*floor(z/section);clearTiles()}
 let eye=[x-front[0]*distance,y+player().h*.53-front[1]*distance-distance*k*cos(a),z-front[2]*distance-origin];
 let scene=drawRoad(s,front);
 previewMesh.v=[];chosenMesh(new Frame(previewMesh,x,y,z,yaw,k),cfg.model,bodyColor(),true,false,0);previewMesh.upload(true);
 const sun=[sin(ang+.233)*.989,.145,cos(ang+.233)*.989];
 renderShadows([...scene.filter(m=>abs(m.sectionId-floor(s/section))<=2),previewMesh],[x,y,z-origin],front,sun);
 projectScene({eye,front,rightV,upV,zoom,aspect,offsetX:portrait?0:.38,offsetY:portrait?.465:-.055,sky:[.21,.39,.55],horizon:[1,.67,.48],light:[1.29,1.11,.962],sun,fog:.004,wet:0,dark:0,head:0,farD,car:[x,y,z-origin],beam:[sin(yaw),k,cos(yaw)]});
 for(let mesh of scene)mesh.draw();previewMesh.draw();drawImported();ctx.clearRect(0,0,W,H)
}
function renderScreen(now){
 if(stage==='loading'){drawLoading(now);lastBackdrop='';return}
 if(stage==='road'&&!panelOpen){render();lastFrame=now;lastBackdrop='';return}
 if(stage==='garage'&&!panelOpen){
  if(now-lastFrame<(spinDrag?12:24))return;
  showroom(now);lastFrame=now;lastBackdrop='';return
 }
 let mark=JSON.stringify([stage,panelOpen,W,H,cfg,car.s,orbit]);
 if(mark!==lastBackdrop){
  if(panelOpen||stage==='pause')render();else scenic(now);
  lastBackdrop=mark
 }
 lastFrame=now
}

function newPreview(i){
 return '<span class="vehiclePic newVehicle"><img alt="" src="'+(i===11?'m5.png':'huracan.png')+'"></span>'
}
