'use strict';
Object.assign(cfg,{pad:1,padSlot:0,axisSteer:0,axisGas:0,axisBrake:0,flipSteer:false,flipGas:false,flipBrake:false,padDead:8,combined:false});
let padDown={},padInput={};
function inputPad(){
 try{
  const list=Array.from(navigator.getGamepads?.()||[]);
  return cfg.padSlot?list[cfg.padSlot-1]:list.find(Boolean)
 }catch{return null}
}
function padOptions(){
 const axes=Array.from({length:16},(_,i)=>'Axis '+i);
 return '<h3>Gamepad &amp; wheel</h3>'+select('pad','Controller',['Off','Gamepad','Wheel'])+
 select('padSlot','Device',['First connected','Slot 1','Slot 2','Slot 3','Slot 4'])+
 '<p id="controllerName"></p>'+select('axisSteer','Steering',axes)+toggle('flipSteer','Reverse steering')+
 slider('padDead','Dead zone',0,30)+select('axisGas','Throttle',['Right trigger',...axes])+
 toggle('flipGas','Reverse throttle')+select('axisBrake','Brake',['Left trigger',...axes])+
 toggle('flipBrake','Reverse brake')+toggle('combined','Shared pedal axis')+
 '<p>Press a button to connect. Wheel pedals use the full axis range. For a shared axis, select the throttle axis and leave both pedals centred. The throttle direction sets the brake direction.</p><p>A handbrake / B horn / Y camera / X lights / shoulders shift / D-pad signals</p>'
}
function padValues(p){
 const b=i=>Number(p.buttons[i]?.value||p.buttons[i]?.pressed||0);
 const axis=(i,flip)=>clamp((p.axes[i]||0)*(flip?-1:1),-1,1);
 const dead=cfg.padDead*.01,trim=x=>clamp((x-dead)/(1-dead));
 const steer=axis(cfg.axisSteer,cfg.flipSteer);
 const pedal=(i,f,trigger)=>!i?b(trigger):p.axes[i-1]==null?0:trim((axis(i-1,f)+(cfg.pad===2?1:0))/(cfg.pad===2?2:1));
 const shared=cfg.combined&&cfg.axisGas?axis(cfg.axisGas-1,cfg.flipGas):null;
 return {left:trim(-steer),right:trim(steer),gas:shared===null?pedal(cfg.axisGas,cfg.flipGas,7):trim(shared),
 brake:shared===null?pedal(cfg.axisBrake,cfg.flipBrake,6):trim(-shared),hand:b(0)>.5,horn:b(1)>.5,
 lights:b(2)>.5,camera:b(3)>.5,down:b(4)>.5,up:b(5)>.5,leftSignal:b(14)>.5,rightSignal:b(15)>.5}
}
function pollPad(){
 const p=cfg.pad&&inputPad();
 if(panelOpen){
  const status=$('controllerName');
  if(status)status.textContent=p?p.id+' / '+Array.from(p.axes,(v,i)=>i+' = '+v.toFixed(2)).join('   '):'No active controller'
 }
 const active=!paused&&!panelOpen&&!photo&&!document.hidden;
 const state=p&&active?padValues(p):{};
 if(padDown.horn&&!state.horn&&!keys.horn){stopHorn();stopCretaHorn(true)}
 padInput=state;
 for(const k of ['lights','camera','up','down','leftSignal','rightSignal','horn']){
  if(state[k]&&!padDown[k]){
   if(k==='horn'){audioStart();const held=keys.horn;keys.horn=true;action(k);keys.horn=held}
   else action(k)
  }
 }
 padDown=state
}
function driveWithPad(dt){
 const keyboard=keys;
 if(Object.keys(padInput).length){
  keys={...keyboard};
  for(const k of ['left','right','gas','brake','horn','hand'])if(padInput[k]&&!keys[k])keys[k]=padInput[k]
 }
 try{while(dt>0){let n=min(dt,1/90);step(n);dt-=n}}finally{keys=keyboard}
}
