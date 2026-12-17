'use strict';
// The camera owns a copy of the lighting settings. Simulation clocks stay frozen.
function enterPhoto(){
 const yaw=car.heading-.68,r=cfg.model===truckId?14:8;
 photo={x:roadX(car.s,car.d)-sin(yaw)*r,y:rideHeight()+r*.32,z:car.s-cos(yaw)*r,
  yaw,pitch:-.19,fov:51,time:skyTime(),weather:localWeather(),help:true,hud:$('hud').hidden};
 $('hud').hidden=$('touch').hidden=$('msg').hidden=true;
 clearControls();photoKeys={};drag=null
}
function photoKey(e){
 e.preventDefault();
 const p=photo,k=e.code;photoKeys[k]=true;
 if(e.repeat)return;
 if(k==='Escape'||k===binding.photo){
  $('hud').hidden=p.hud;$('touch').hidden=!touchDrive;photo=null;drag=null;photoKeys={};clearControls();clearTiles()
 }else if(k==='KeyU')p.help=!p.help;
 else if(k==='KeyB'){p.weather=(p.weather+1)%weather.length;clearTiles()}
 else if(k==='Enter')p.capture=true
}
function fly(dt){
 const p=photo,axis=(a,b)=>Number(!!photoKeys[a])-Number(!!photoKeys[b]);
 const speed=(photoKeys.ShiftLeft?21:5)*dt;
 const f=axis('KeyW','KeyS')*speed,r=axis('KeyD','KeyA')*speed;
 p.yaw+=axis('ArrowRight','ArrowLeft')*dt;p.pitch=clamp(p.pitch+axis('ArrowUp','ArrowDown')*dt,-1.52,1.52);
 p.x+=sin(p.yaw)*f*cos(p.pitch)+cos(p.yaw)*r;
 p.z+=cos(p.yaw)*f*cos(p.pitch)-sin(p.yaw)*r;
 p.y+=f*sin(p.pitch)+axis('KeyE','KeyQ')*speed;
 const x=roadX(car.s,car.d),y=rideHeight();
 p.x=clamp(p.x,x-46,x+46);p.z=clamp(p.z,car.s-92,car.s+92);
 p.y=clamp(p.y,ground(p.z,(p.x-center(p.z))/hypot(1,dx(p.z)))+.23,y+55);
 p.time=mod(p.time+axis('BracketRight','BracketLeft')*dt*.4,4);
 p.fov=clamp(p.fov+axis('Minus','Equal')*dt*38,20,100)
}
function photoOverlay(){
 const p=photo;
 if(p.capture){
  p.capture=false;
  const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;
  const c=out.getContext('2d');c.drawImage(canvas,0,0);c.drawImage(fx,0,0,out.width,out.height);
  out.toBlob(blob=>{
   if(!blob)return msg('Capture failed');
   const url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download='Highway-Roads-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
  })
 }
 if(!p.help)return;
 const m=floor((p.time+1)*360)%1440,hh=String(floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 ctx.save();ctx.fillStyle='#05131dea';ctx.fillRect(0,H-71,W,71);
 ctx.textAlign='center';ctx.fillStyle='#ffc16a';ctx.font='bold 14px system-ui';
 ctx.fillText('PHOTO MODE     /     '+hh+'     /     '+weather[p.weather]+'     /     '+Math.round(p.fov)+' deg     /     Enter to save PNG',W/2,H-43,W-32);
 ctx.fillStyle='#ebf4ff';ctx.font='13px system-ui';
 ctx.fillText('WASD move    Q/E height    Shift fast    Drag to aim    +/- lens    [ ] time    B weather    U hide    Esc exit',W/2,H-18,W-32);ctx.restore()
}
function roadEffects(env,cab){
 const c=ctx;c.save();
 if(cfg.blur&&!cab&&!photo&&abs(car.v)>20){
  c.globalAlpha=clamp((abs(car.v)-20)*.003,0,.13);
  for(const z of [.006,.012])c.drawImage(canvas,-W*z,-H*z,W*(1+2*z),H*(1+2*z));
  c.globalAlpha=1
 }
 for(const [x,y,z,time,dirt] of travel.puffs){
  const age=clock-time,vec=[x-env.eye[0],y+age*.88-env.eye[1],z-origin-env.eye[2]];
  const dot=v=>vec[0]*v[0]+vec[1]*v[1]+vec[2]*v[2],depth=dot(env.front);
  if(depth<.45)continue;
  const q=H*.5*env.zoom/depth,u=W*.5+dot(env.rightV)*q,v=H*.5-dot(env.upV)*q,r=q*(.19+age*1.08);
  const g=c.createRadialGradient(u,v,0,u,v,r);
  g.addColorStop(0,dirt?'#ccab82':'#eff3fe');g.addColorStop(1,'transparent');
  c.fillStyle=g;c.globalAlpha=clamp(.88-age)*.37;c.fillRect(u-r,v-r,2*r,2*r)
 }
 c.globalAlpha=max(localWeather()===5&&!inTunnel(car.s)?travel.lightning*.62:0,travel.camFlash);
 if(c.globalAlpha){c.fillStyle='#e1eaff';c.fillRect(0,0,W,H)}
 c.restore()
}
