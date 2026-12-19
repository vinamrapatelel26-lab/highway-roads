'use strict';
let W,H,pixel,last=performance.now(),page=0,waiting=null,prevText='';
let mobileDrop=0,slowFrames=0,fastFrames=0,resizePending=false,lastQuality=-1;
const rates=[0,30,45,60,90,120,144,165,240],fpsLabels=rates.map(v=>v?v+' FPS':'Display');
let adaptive=1,sampleTime=0,frames=0,steady=0;
function adaptResolution(ms){
 if(!cfg.targetFps||photo||paused||panelOpen||ms>150){frames=sampleTime=steady=0;return}
 const target=min(rates[cfg.targetFps],rates[cfg.frameCap]||Infinity);
 frames++;sampleTime+=ms;
 if(sampleTime<850)return;
 const ratio=1000*frames/(sampleTime*target);
 frames=sampleTime=0;
 steady=ratio>.978?steady+1:0;
 const scale=clamp(adaptive+(ratio<.89?-.08:ratio>1.08||steady>=3?.04:0),.6,1);
 if(scale!==adaptive){steady=0;adaptive=scale;sizeScene()}
}
function sizeScene(){
 pixel=min(devicePixelRatio,[.79,1.25,2,2.25][cfg.quality]);
 if(!touchDrive)pixel=min(sqrt(12000000/(W*H)),[pixel,1,1.5,2][cfg.aa]||pixel);
 if(touchDrive){
  pixel=min(pixel,[.85,1.2,1.65,1.7][cfg.quality],sqrt([700000,1250000,2050000,2150000][cfg.quality]/(W*H)));
  pixel*=1-mobileDrop*.12
 }
 if(!touchDrive&&cfg.targetFps&&!photo)pixel*=adaptive;
 const w=floor(W*pixel),h=floor(H*pixel);
 if(canvas.width!==w)canvas.width=w;
 if(canvas.height!==h)canvas.height=h
}
function resize(){
 const vv=touchDrive&&window.visualViewport,fit=vv&&abs(vv.scale-1)<.01;
 const w=Math.round(fit?vv.width:innerWidth),h=Math.round(fit?vv.height:innerHeight);
 if(w<1||h<1)return;
 if(touchDrive){
  if(W&&(W>H)!==(w>h))clearTouch();
  if(w!==W||h!==H||cfg.quality!==lastQuality){
   mobileDrop=slowFrames=fastFrames=0;
   document.documentElement.style.setProperty('--gameH',h+'px');
   document.documentElement.style.setProperty('--gameW',w+'px')
  }
 }
 W=w;H=h;lastQuality=cfg.quality;sizeScene();
 const scale=touchDrive?min(devicePixelRatio,[1,1.25,1.75,1.75][cfg.quality]):devicePixelRatio;
 if(fx.width!==floor(W*scale))fx.width=floor(W*scale);
 if(fx.height!==floor(H*scale))fx.height=floor(H*scale);
 ctx.setTransform(scale,0,0,scale,0,0);
 farD=(touchDrive?[390,545,735,750]:[425,670,880,1100])[cfg.quality];
 if(cfg.drawRange)farD=[0,400,700,950,1200][cfg.drawRange];
 invalidateViews();lastBackdrop=''
}
function clearTouch(){clearControls();drag=spinDrag=null}
function queueResize(){
 if(resizePending)return;
 resizePending=true;requestAnimationFrame(()=>{resizePending=false;resize()})
}
if(touchDrive){
 let settle;
 window.onresize=queueResize;
 window.visualViewport?.addEventListener('resize',queueResize);
 window.addEventListener('pageshow',queueResize);
 window.addEventListener('pagehide',clearTouch);
 const rotate=()=>{
  clearTouch();queueResize();clearTimeout(settle);
  settle=setTimeout(queueResize,450)
 };
 window.addEventListener('orientationchange',rotate);
 window.screen?.orientation?.addEventListener?.('change',rotate)
}else window.onresize=resize;
resize();
// Change the 3D buffer only after sustained load. Keep the HUD at full size.
function tuneMobile(ms){
 if(ms>150||paused||panelOpen){slowFrames=fastFrames=0;return}
 slowFrames=ms>28?slowFrames+1:max(0,slowFrames-2);
 fastFrames=ms<21?fastFrames+1:max(0,fastFrames-4);
 if(slowFrames>=40&&mobileDrop<2)mobileDrop++;
 else if(fastFrames>=180&&mobileDrop>0)mobileDrop--;
 else return;
 slowFrames=fastFrames=0;sizeScene()
}
function render(){
 let cam=photo?3:keys.behind||cfg.cam===6&&!car.auto?0:cfg.cam,s=car.s,x=roadX(s,car.d),y=rideHeight()+travel.lift,look=car.heading,k=car.pitch,cab=cam===2;
 const u=keys.behind?1:car.backView,swivel=PI*u*u*(3-2*u);
 const chase=cam<2?car.follow+swivel:look,ang=chase+orbit;
 let aim=ang+(cam<2?clamp(wrapAngle(look-car.follow),-.24,.24)*.18*(1-u):0);
 const truck=cfg.model===truckId;
 const speed=clamp(abs(car.v)/57),shake=cfg.shake*.01;
 const length=([8.25+speed*1.9,11.6+speed,0,7.5,0,0,10][cam]+(truck&&cam!==2?4:0))*(cam<2?cfg.chaseDist*.01:1);
 let height=[3.21,5.4,1.31,2.63,0,0,4][cam]+tilt+(cam<2?cfg.chaseHeight*.01+.31*speed:0)+(player().h-1.46)*.94,eye=[x-sin(ang)*length,y+height-k*length*cos(ang-look),s-cos(ang)*length];
 const seatView=cab?cabinCamera(x,y,s):null;
 if(cab)eye=seatView.eye;
 else eye[1]=max(eye[1],ground(eye[2],(eye[0]-center(eye[2]))/hypot(1,dx(eye[2])))+1.1);
 if(hasTolls()&&cam===1){
 const offset=abs(nearPlaza(s)-s),factor=clamp(1-max(0,offset-22)/30);
 eye[1]-=factor*2.1
 }
 let pitch=cab?k-.062-tilt*.22:Math.atan2(y+.97+(player().h-1.46)*.7-eye[1],length)+.079;
 if(cam===4||cam===5){
  const z=cam===5?player().l*.5+.28:player().l*(truck?.51:.237);
  eye=[x+sin(look)*z,y+(cam===5?(truck?.73:.39):player().h*.93)+z*k,s+cos(look)*z];
  pitch=k+(cam===5?-.004:-.139)-tilt*.17;
  aim=look+clamp(orbit,-1.28,1.28)
 }
 if(cam===6){
  const t=elapsed*.21,arc=look+.78*sin(t),r=(truck?13:9.4)+1.65*cos(t*1.5);
  const off=clamp(sin(arc-look)*r,-4.9,4.9),back=sqrt(r*r-off*off);
  eye=[x-cos(look)*off-sin(look)*back,y+player().h+.42+2.45*(.5+.5*sin(t*.78))-k*back,s+sin(look)*off-cos(look)*back];
  aim=atan2(x-eye[0],s-eye[2]);pitch=atan2(y+player().h*.54-eye[1],r)+.044
 }
 if(!cab&&!photo){
  const kick=shake*(.008*speed+.074*car.jolt+.015*abs(travel.gust)+abs(travel.rate)*.026);
  eye[1]+=kick*sin(clock*49);
  if(inTunnel(eye[2]))eye[0]=clamp(eye[0],center(eye[2])-width-2.91,center(eye[2])+width+2.91);
  if(inTunnel(eye[2])||hasTolls()&&abs(nearPlaza(eye[2])-eye[2])<23)eye[1]=min(eye[1],rise(eye[2])+6.44);
  aim+=kick*sin(clock*29)*.042;pitch+=kick*cos(clock*37)*.05
 }
 if(photo){eye=[photo.x,photo.y,photo.z];aim=photo.yaw;pitch=photo.pitch}
 let front=[sin(aim)*cos(pitch),sin(pitch),cos(aim)*cos(pitch)],upV=[-sin(aim)*sin(pitch),cos(pitch),-cos(aim)*sin(pitch)],rightV=[cos(aim),0,-sin(aim)];
 if(cab)({front,upV,rightV}=seatView);
 const phase=skyTime(),t=floor(phase),next=(t+1)%4,frac=phase-t,kSun=frac*frac*(3-2*frac);
 const w=localWeather(),wet=atmosphereValue([0,.04,1,.16,.22,1]),shade=atmosphereValue([0,.67,.83,.74,.68,.96]);
 const inside=inTunnel(photo?photo.z:s),adapt=photo?+inside:travel.adapt;
 const tween=v=>mix(v[t],v[next],kSun),dark=max(inside?.63+.16*adapt:adapt*.2,tween([.11,0,.15,1]));
 const tint=(v,day,night)=>blend(blend(v[t],v[next],kSun),blend(day,night,dark),shade);
 const sky=tint([0x948abb,0x418bc1,0x656b9f,0x05122c],0x81929e,0x1d2b39),
 horizon=tint([0xffcfaa,0xfff0d1,0xff994f,0x203451],0xdbe0e3,0x455366),
 light=tone(tint([0xf0c5af,0xfffdf5,0xffb47f,0x334563],0xb3bfc8,0x323c54),inside?.22+.32*adapt:(w===5?.69+travel.lightning:1)*(1+.42*adapt));
 const sy=tween([.09,.59,.07,.39]),sx=tween([.44,-.36,-.77,.08]);
 const mount=cfg.world===5?passPlan(s,x):null;
 const worldZ=mount?mount.z:s,worldX=mount?mount.x:x;
 if(mount){
  eye=passVector(mount,[eye[0]-x,eye[1],eye[2]-s]);eye[0]+=worldX;eye[2]+=worldZ;
  if(photo||cam===3)eye[1]=max(eye[1],passGround(eye[0],eye[2])[0]+1.1);
  front=passVector(mount,front);upV=passVector(mount,upV);rightV=passVector(mount,rightV);look+=mount.yaw
 }
 if(abs(worldZ-origin)>4096){origin=section*floor(worldZ/section);clearTiles()}
 eye[2]-=origin;
 const meshes=drawRoad(s,front);
 drawCars();
 const sun=[sx,sy,sqrt(1-sx*sx-sy*sy)];
 if(dark<=.5||!shadowResolution)renderShadows([...meshes.filter(m=>abs((m.sectionId+.5)*section-s-front[2]*33)<154),moving],[worldX,y,worldZ-origin],front,sun);
 const mouth=s-origin-tunnelAt(s)+(tunnelAt(s)>(tunnelPeriod+tunnelLength)*.5?tunnelPeriod:0);
 const env={bore:[mouth,mouth+tunnelLength,+(cfg.world<4)],eye,front,upV,rightV,zoom:1/Math.tan((photo?photo.fov:cab?clamp(cfg.fov+6,63,88):cfg.fov+min(7,abs(car.v)*.14))*PI/360),aspect:W/H,sky,horizon,light,sun,fog:atmosphereValue([mount?.00126:.00225,.003,.007,.021,.009,.011])+tween([.003,0,0,0]),wet:inTunnel(s)?0:wet,dark,
  rangeWet:cfg.reflectRange,brakes:+!!car.braking,gloss:cfg.reflections?cfg.reflections-1:min(2,cfg.quality),
  head:playerHeadlights()?(cretaHeld()||beamUp()?2:1):0,farD,car:[worldX,y,worldZ-origin],beam:[sin(look),k,cos(look)]};
 if(cab&&cfg.mirrors)reflectRoad(env,seatView.local);
 else invalidateViews();
 projectScene(env);
 for(const mesh of meshes)mesh.draw(abs(mesh.sectionId-floor(s/section))>2);moving.draw();drawImported();lightEffects(env);
 ctx.clearRect(0,0,W,H);
 roadEffects(env,cab);
 if(!cab&&!inTunnel(s)&&(rainfall()>.02||w===4)){
  ctx.save();ctx.globalAlpha=w===4?1:clamp(rainfall()*1.36);precip(w===4);ctx.restore()
 }
 if(photo){photoOverlay();return}
 if(cab){cockpit(seatView.local);if(cfg.mirrors)drawGlass(seatView.local)}
 if(!car.auto&&!cab&&!panelOpen&&!$('hud').hidden&&cfg.preview)previewRoad();

 hud(true);
}
function precip(snow){
 let r=randomAt(879),c=ctx;c.save();c.strokeStyle='#dfedff87';c.fillStyle='#ffffffbf';c.lineWidth=.9;c.beginPath();
 for(let j=0;j<420;j++){
 let speed=r()*.8+.3,y=(r()*H+clock*(snow?90:805)*speed)%(H+50)-25,x=(r()*W+clock*33*speed+sin(j+clock)*9)%W;
 if(snow){c.moveTo(x,y);c.arc(x,y,speed*2.3,0,TAU)}else{c.moveTo(x,y);c.lineTo(x+2,y+speed*19)}
 }
 snow?c.fill():c.stroke();c.restore()
}
function previewRoad(){
 let c=ctx,scale=min(H/850,W/860),s=car.s,base=dx(s),dir=(car.reverse?-1:1)*cos(car.angle)<0?-1:1;
 c.save();c.translate(touchDrive?W*.5:W-87,touchDrive?H*.82:H-95);c.scale(scale,scale);c.lineCap='round';c.lineJoin='round';c.beginPath();
 for(let i=0;i<=120;i+=3){let x=dir*(center(s+dir*i)-center(s)-dir*i*base)*.62;if(cfg.world===5){
  const a=passPlan(s),b=passPlan(s+dir*i),v=passVector({yaw:-a.yaw},[b.x-a.x,0,b.z-a.z]);
  c.lineTo(dir*v[0]*.69,-dir*v[2]*.69)
 }else c.lineTo(x,-i*.69)}
 c.lineWidth=7;c.strokeStyle='#05141e77';c.stroke();c.lineWidth=3;c.strokeStyle='#fff';c.stroke();c.beginPath();c.arc(dir*car.d*1.3,0,5,0,TAU);c.fillStyle='#ffc16a';c.fill();c.restore()
}
let signalMark;
function touchStatus(){
 const hide=!cfg.transmission||car.auto;
 if($('shiftPad').hidden!==hide)$('shiftPad').hidden=hide;
 const mark=car.signal*2+Number(flash());
 if(mark===signalMark)return;
 signalMark=mark;
 for(const [id,side] of [['signalL',-1],['signalR',1],['hazards',2]]){
  const b=$(id),lit=car.signal===side||car.signal===2;
  b.setAttribute('aria-pressed',String(car.signal===side));
  b.classList.toggle('lit',lit&&flash())
 }
}
let lastHud=-Infinity;
function hud(throttle=false){
 // Slow-changing DOM readouts don't need the frame rate of the renderer.
 if(throttle&&!paused&&clock>=lastHud&&clock-lastHud<.033&&lastHud!==clock&&!touchDrive)return;
 lastHud=clock;
 systemHud();
 $('hud').classList.toggle('cabin',cfg.cam===2);
 $('rpmText').textContent=Math.round(car.rpm/10)*10+' RPM';
 $('revBand').style.width=clamp(car.rpm/7200)*100+'%';
 const toll=(car.reverse?-1:1)*cos(car.angle)<0?mod(car.s-tollFirst,tollSpacing):nextPlaza(car.s);
 $('approach').hidden=!hasTolls()||toll>210;
 if(!$('approach').hidden)$('approach').textContent=toll>42?'TOLL PLAZA  ·  '+Math.round(toll)+' m':toll>4?'TOLL  ·  AUTO SLOWDOWN':cfg.world===0?(abs(car.scan-car.s)<21?'FASTag accepted':'FASTag reader'):'PASS ACCEPTED';
 let ratio=cfg.units?.621371:1;
 $('speed').textContent=Math.round(travelSpeed()*3.6*ratio);$('odo').textContent=(car.trip*.001*ratio).toFixed(2);
 $('unit').textContent=cfg.units?'mph':'km/h';$('distUnit').textContent=cfg.units?'mi':'km';
 $('place').textContent=(cfg.world===4?'NYC / '+districts[district(floor(car.s/section))]:worlds[cfg.world])+' · '+solarLabel();$('pct').textContent=cfg.density+'%';
 if(touchDrive)touchStatus();
 syncCretaMode();
 $('auto').classList.toggle('active',car.auto);
 $('auto').setAttribute('aria-pressed',String(car.auto));
 $('autoStatus').hidden=!car.auto;
 if(car.auto&&pilot){
  const note=(pilot.blink<0?'← ':pilot.blink>0?'→ ':'')+pilot.status+'  ·  '+Math.round(autoKmh()*ratio)+(cfg.units?' mph':' km/h');
  if($('autoStatus').textContent!==note)$('autoStatus').textContent=note
 }
 $('hint').style.opacity=car.trip>18||cfg.cam===2?'0':'1';
 let arrows=side=>'<b style="color:'+(flash()&&(car.signal===2||car.signal===side)?'#ffc044':'#ffffff62')+'">'+(side<0?'◀':'▶')+'</b>';
 let text=arrows(-1)+'<span>'+gearName()+' &nbsp; '+modes[cfg.drive]+(playerHeadlights()?' · ☀':'')+(car.cruise?' · CRUISE':'')+'</span>'+arrows(1);
 if(prevText!==text){$('lights').innerHTML=text;prevText=text}
}
function keyName(code){return code.replace(/^Key|^Digit/,'').replace('ShiftLeft','L Shift').replace('ShiftRight','R Shift')}
function instructions(){
 $('hint').textContent=['gas','left','brake','right'].map(k=>keyName(binding[k])).join(' ')+'   Drive   ·   '+keyName(binding.leftSignal)+' / '+keyName(binding.rightSignal)+'   Indicators   ·   '+keyName(binding.hazard)+'   Hazards   ·   Drag to look around';
 $('auto').querySelector('kbd').textContent=keyName(binding.auto);
 $('pause').title='Pause / resume ('+keyName(binding.pause)+')';$('cam').title='Change camera ('+keyName(binding.camera)+')'
}
function select(k,title,arr){return '<label class="line">'+title+'<select id="c_'+k+'">'+arr.map((n,i)=>'<option value="'+i+'" '+(i===cfg[k]?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'}
function slider(k,label,a=0,b=100,step=1,unit='%',value=cfg[k]){return '<label class="line">'+label+'<input type="range" id="c_'+k+'" min="'+a+'" max="'+b+'" step="'+step+'" value="'+value+'"><output data-unit="'+unit+'">'+value+unit+'</output></label>'}
function toggle(k,label){return '<label class="line">'+label+'<input id="c_'+k+'" type="checkbox" '+(cfg[k]?'checked':'')+'></label>'}
function roadRule(){return cfg.world===5?'Keep left. Brake before the hairpins.':cfg.world===4?'Keep right in New York. Pass on the left.':'Keep left in India. Pass on the right.'}
function updateRouteOptions(){
 laneSelector($('c_lanes'));
 $('roadRule').textContent=roadRule();
 for(const [id,value] of [['tollsYes',true],['tollsNo',false]]){
  const b=$(id);b.disabled=!cfg.lanes||cfg.world===4;
  b.setAttribute('aria-pressed',String(hasTolls()===value));
 }
 $('tollHelp').textContent=cfg.world===4?'New York City streets have no toll booths.':!cfg.lanes?'Choose a divided road to enable toll booths.':hasTolls()?'The car slows automatically at each plaza.':'No booths or automatic toll slowdown.'
}
function menu(p){
 stopWarmup();$('carLoad').hidden=true;
 $('screen').hidden=true;$('go').textContent=stage==='road'?'Back to road':stage==='pause'?'Back to pause':'Back to menu';
 page=p;panelOpen=true;waiting=null;clearControls();drag=null;$('panel').hidden=false;$('hud').hidden=true;$('touch').hidden=true;$('pauseTag').hidden=true;$('panel').scrollTop=0;
 $('tabs').innerHTML=['Route','Driving','Controls','Audio','Graphics'].map((n,i)=>'<button data-page="'+i+'" class="'+(p===i?'active':'')+'">'+n+'</button>').join('');
 let h='';
 if(p===0)h='<h3>Traffic</h3>'+slider('density','Density')+'<p id="roadRule">'+roadRule()+'</p><p>Set density to zero for an empty road.</p><h3>Landscape</h3>'+select('world','Location',worlds)+select('lanes','Road layout',roadOptions())+'<div class="line"><span id="tollLabel">Toll booths</span><div class="tollSwitch" role="group" aria-labelledby="tollLabel"><button type="button" id="tollsYes" data-tolls="yes">Yes</button><button type="button" id="tollsNo" data-tolls="no">No</button></div></div><p id="tollHelp"></p>'+select('shape','Road style',['Gentle','Touring','Winding'])+'<label class="line">Route seed<input id="seed" type="text" maxlength="32"></label><div class="line"><button id="random">Random seed</button><button id="generate">New drive ↗</button></div><p>Changing location, layout or road style restarts your trip. Use New drive to apply a seed.</p><h3>Atmosphere</h3>'+select('season','Season',seasons)+select('time','Starting time',times)+toggle('cycle','Day / night cycle')+slider('cycleMinutes','Full day',2,60,1,' min')+select('weather','Weather',weather)+toggle('dynamicWeather','Dynamic weather');
 if(p===1)h='<h3>Autodrive</h3><div id="autoStyles" role="group" aria-label="Autodrive style">'+autoProfiles.map((v,i)=>'<button data-style="'+i+'" aria-pressed="'+(i===cfg.autoMode)+'">'+v.name+'</button>').join('')+'</div><p id="autoDetails">'+autoProfile().description+'</p>'+slider('autoSpeed','Target speed',20,autoMax(),5,' km/h',autoKmh())+'<h3>Vehicle</h3>'+select('drive','Drivetrain',modes)+select('performance','Performance',['Comfort','Sport','Track'])+select('transmission','Transmission',['Automatic','Manual'])+select('wipers','Wipers',wiperNames)+slider('cruise','Cruise speed',20,180,5,' km/h')+slider('sensitivity','Sensitivity',30,180)+slider('grip','Grip',45,150)+'<p>Only Autodrive steers. Hold the opposite pedal to stop, then change direction. Cruise controls speed only.</p><h3>View</h3>'+select('cam','Camera',cameraNames)+cabinOptions()+select('units','Display units',['Kilometres','Miles'])+toggle('preview','Show bends')+toggle('warmGarage','Preload cars while driving')+'<p>Download other cars one at a time during a drive. Switch off to save data.</p>';
 if(p===2)h=padOptions()+'<h3>Keyboard</h3><p>Select a key, then press its replacement. Esc closes settings. Drag the view to look around.</p>'+Object.keys(binding).map((k,i)=>'<div class="line">'+labels[i]+'<button class="bind" data-bind="'+k+'">'+keyName(binding[k])+'</button></div>').join('')+'<button class="full" id="restore">Reset key bindings</button>';
 if(p===3)h='<h3>Sound levels</h3>'+toggle('mute','Mute')+slider('volume','Master')+slider('engine','Engine')+slider('exhaust','Exhaust')+slider('road','Road and wind')+slider('horn','Horn')+slider('clicks','Indicators / impact');
 if(p===3)h+=slider('environment','Environment')+select('hornStyle','Horn except Creta / truck',['Factory','Single','Twin','Air horn']);
 if(p===4)h=graphicsOptions()+select('mirrors','Cockpit mirrors',['Off','Centre only','All three']);
 $('opts').innerHTML=h;
 if(!p){
 updateRouteOptions();$('seed').value=cfg.seed;$('random').onclick=()=>$('seed').value=Math.random().toString(36).slice(2,10).toUpperCase();
 $('generate').onclick=()=>{cfg.seed=$('seed').value.trim()||'SURAT';startDrive()}
 }
 if(p===2)$('restore').onclick=()=>{Object.assign(binding,defaults);instructions();save();menu(2)}
}
function closeMenu(){panelOpen=false;waiting=null;$('panel').hidden=true;save();if(stage==='pause'&&!inTrip)goScreen('home');else goScreen(stage)}
$('panel').onclick=e=>{
 let k=e.target.dataset;
 if(k.style!=null){
  setAutoMode(+k.style);$('quickMode').value=String(cfg.autoMode);
  for(const b of document.querySelectorAll('[data-style]'))b.setAttribute('aria-pressed',String(+b.dataset.style===cfg.autoMode));
  $('autoDetails').textContent=autoProfile().description;
  const slider=$('c_autoSpeed');slider.max=autoMax();slider.value=autoKmh();slider.nextElementSibling.textContent=autoKmh()+' km/h'
 }
 if(k.page!=null)menu(+k.page);
 if(k.tolls&&cfg.lanes&&cfg.world!==4){
  const value=k.tolls==='yes';
  if(value!==cfg.tolls){
   cfg.tolls=value;clearTiles();lastBackdrop='';
   if(value)for(let t of traffic)t.v=min(t.v,tollSpeed(nearPlaza(t.s)-t.s));
   updateRouteOptions();save()
  }
 }
 if(k.bind){if(waiting)document.querySelector('[data-bind="'+waiting+'"]').textContent=keyName(binding[waiting]);waiting=k.bind;e.target.textContent='Press key…'}
};
$('opts').oninput=e=>{
 let t=e.target;if(!t.id.startsWith('c_'))return;let k=t.id.slice(2);
 if(k==='autoSpeed')cfg.autoSpeeds[cfg.autoMode]=+t.value;
 else cfg[k]=t.type==='checkbox'?t.checked:+t.value;
 if(t.type==='range')t.nextElementSibling.textContent=t.value+t.nextElementSibling.dataset.unit;
 if(k==='shape'||k==='world'||k==='lanes'){newWorld();elapsed=0;inTrip=false;updateRouteOptions()}
 if(k==='season'||k==='weather'||k==='quality'){clearTiles();resize()}
 if(k==='weather'||k==='dynamicWeather'){travel.wx=travel.from=cfg.weather;travel.blend=1;travel.next=clock+65}
 if(['drawRange','aa','shadows','mirrorDetail'].includes(k))resize();
 if(k==='targetFps'||k==='frameCap'||k==='quality'||k==='aa'){adaptive=1;frames=sampleTime=steady=0;sizeScene()}
 if(k==='density'){resetTraffic();if(car.auto)startPilot()}

 if(k==='time'||k==='cycle')resetSky();
 if(k==='cam')camera(cfg.cam);
 if(k==='autoLights')cfg.lights=cfg.autoLights?0:headlights()?1:2;
 save()
};
function syncCretaMode(){
 const b=$('cretaMode');
 b.hidden=cfg.model!==cretaId;
 if(b.hidden)return;
 const label='Creta mode '+(cfg.cretaMode?'ON':'OFF');
 if(b.textContent!==label)b.textContent=label;
 b.setAttribute('aria-pressed',String(cfg.cretaMode))
}
$('cretaMode').onclick=()=>{
 if(cfg.model!==cretaId||paused||panelOpen)return;
 releaseHorn();cfg.cretaMode=!cfg.cretaMode;save();syncCretaMode();
 msg(cfg.cretaMode?'Hold '+(touchDrive?'Horn':keyName(binding.horn))+' to honk and flash':'Single horn, regular headlights');
 $('cretaMode').blur()
};
function releaseHorn(){keys.horn=false;stopHorn();stopCretaHorn(true)}
$('quickMode').value=String(cfg.autoMode);
$('quickMode').onchange=e=>{setAutoMode(+e.target.value);e.target.blur();msg(autoProfile().name+' · '+autoKmh()+' km/h')};
$('menu').onclick=()=>menu(page);$('traffic').onclick=()=>menu(0);$('close').onclick=$('go').onclick=closeMenu;
$('cam').onclick=()=>action('camera');$('auto').onclick=()=>action('auto');$('pause').onclick=$('pauseTag').onclick=()=>action('pause');
window.addEventListener('keydown',e=>{if(photo){photoKey(e);return}if($('models').open||e.target===$('quickMode'))return;
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 audioStart();
 if(waiting){
 e.preventDefault();if(e.code!=='Escape'){let other=Object.keys(binding).find(k=>binding[k]===e.code);
 if(other)binding[other]=binding[waiting];binding[waiting]=e.code;instructions();save()}
 let pos=$('panel').scrollTop;menu(2);$('panel').scrollTop=pos;return
 }
 if(stage!=='road'&&!panelOpen){handleScreenKey(e);return}
 if(e.code==='Escape'){if(e.repeat)return;panelOpen?closeMenu():goScreen('pause');return}
 if(panelOpen)return;
 const k=Object.keys(binding).find(k=>binding[k]===e.code)||({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'gas',ArrowDown:'brake'})[e.code];
 if(!k)return;e.preventDefault();if(e.repeat)return;keys[k]=true;action(k)
});
window.addEventListener('keyup',e=>{if(photo){photoKeys[e.code]=false;return}if(e.code===binding.horn)releaseHorn();for(let k in binding)if(e.code===binding[k])keys[k]=false;let a=({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'gas',ArrowDown:'brake'})[e.code];if(a)keys[a]=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearControls()});
window.addEventListener('blur',()=>{clearControls();drag=null;photoKeys={};if(!photo&&!paused&&!panelOpen)action('pause')});
window.addEventListener('pointerdown',audioStart);
const driveButtons=document.querySelectorAll('[data-key]');
for(const b of driveButtons){
 const k=b.dataset.key;
 b.oncontextmenu=e=>e.preventDefault();
 b.onpointerdown=e=>{
  if(paused||panelOpen||b.pointerOwner!=null)return;
  if(e.cancelable)e.preventDefault();
  try{b.setPointerCapture(e.pointerId)}catch{}
  b.pointerOwner=e.pointerId;
  b.classList.toggle('held',true);keys[k]=true;
  if(k==='horn')audioStart();
  action(k)
 };
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{
  if(b.pointerOwner==null||e&&e.pointerId!==b.pointerOwner)return;
  b.pointerOwner=null;b.classList.toggle('held',false);
  if(k==='horn')releaseHorn();else keys[k]=false
 }
}
if(touchDrive){
 // Native callouts can interrupt pointer capture. Track release at the window too.
 function releasePointer(e){
  for(const b of driveButtons)if(b.pointerOwner===e.pointerId)b.onpointerup(e)
 }
 window.addEventListener('pointerup',releasePointer,true);
 window.addEventListener('pointercancel',releasePointer,true);
 const prevent=e=>{if(e.cancelable)e.preventDefault()};
 for(const b of driveButtons){
  b.addEventListener('touchstart',prevent,{passive:false});
  b.onselectstart=prevent;
  const end=e=>{if(!e.targetTouches.length)b.onpointerup()};
  b.addEventListener('touchend',end);
  b.addEventListener('touchcancel',end)
 }
 for(const el of [canvas,$('touch'),$('hud')]){
  el.addEventListener('dblclick',prevent);
  el.addEventListener('gesturestart',prevent,{passive:false});
  el.addEventListener('selectstart',prevent)
 }
 canvas.addEventListener('touchstart',prevent,{passive:false});
 document.addEventListener('touchend',e=>{
  if(!e.touches.length)for(const b of driveButtons)if(b.pointerOwner!=null)b.onpointerup()
 },true)
}
canvas.onpointerdown=e=>{if(panelOpen||stage!=='road')return;canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,photo?photo.yaw:orbit,photo?photo.pitch:tilt]};
canvas.onpointermove=e=>{if(drag&&photo){photo.yaw=drag[2]+(e.clientX-drag[0])*.005;photo.pitch=clamp(drag[3]-(e.clientY-drag[1])*.005,-1.52,1.52);return}if(drag){orbit=drag[2]-(e.clientX-drag[0])*(cfg.cam===2?.0048:.008);if(cfg.cam===2)orbit=clamp(orbit,-2.53,2.53);tilt=clamp(drag[3]+(e.clientY-drag[1])*.013,cfg.cam===2?-2.6:-1.25,5)}};
canvas.onlostpointercapture=()=>drag=null;
instructions();
let nextFrame=0;
function tick(now){
 const interval=cfg.frameCap?1000/rates[cfg.frameCap]:0;
 // A fixed minimum interval halves the refresh rate on 144 and 165 Hz panels.
 if(now<=last||interval&&now+.45<nextFrame)return requestAnimationFrame(tick);
 nextFrame=interval?(nextFrame&&now-nextFrame<interval?nextFrame:now)+interval:0;
 fps=mix(fps,1000/(now-last),.08);
 if(touchDrive)tuneMobile(now-last);else adaptResolution(now-last);
 let dt=min(.105,(now-last)*.001);last=now;
 pollPad();if(photo)fly(dt);
 if(!photo&&!paused&&!panelOpen)elapsed+=dt;
 if(!photo&&!paused&&!panelOpen)driveWithPad(dt)
 volume();renderScreen(now);requestAnimationFrame(tick)
}
goScreen("welcome");requestAnimationFrame(tick);
