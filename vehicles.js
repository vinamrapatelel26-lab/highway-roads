'use strict';
const moving=new Mesh(),black=0x10171d,glass=0x152632,rim=0x9ca7ab;
function wheel(f,x,y,z,r,detail){
 f=f.axle||f;
 if(f.driver)y+=travel.axles[z>0?0:1]+Math.sign(x)*travel.axles[2];
 let side=Math.sign(x),m=f.m,t=.12*side,prev,outer,hub=f.p(x+t*1.1,y,z);
 const n=detail?24:10;
 for(let i=0;i<=n;i++){
 let a=TAU*i/n,dy=cos(a)*r,dz=sin(a)*r,edge=f.p(x+t,y+dy,z+dz),inside=f.p(x-t,y+dy,z+dz);
 if(i){m.quad(prev,outer,inside,edge,tone(0x1a2025,.8+.25*cos(a)));m.tri(hub,prev,edge,0x101216)}
 prev=edge;outer=inside
 }
 if(!detail)return;
 let at=(a,rk,off=1.12)=>f.p(x+t*off,y+r*rk*cos(a),z+r*rk*sin(a));
 for(let i=0;i<24;i++){
 let a=i*TAU/24+car.trip/.36,b=a+TAU/24;
 m.quad(at(a,.67),at(a,.74),at(b,.74),at(b,.67),rim);
 if(i%2===0)m.quad(at(a,.1),at(a,.7),at(a+.13,.7),at(a+.37,.1),0x859092)
 }
}
function shadow(f,w,l){
 f=f.axle||f;
 let m=f.m,prev;
 for(let i=0;i<=16;i++){let a=i*TAU/16,p=f.p(w*cos(a),.036,l*sin(a));if(i)m.tri(prev,p,f.p(0,.036,0),0x232528);prev=p}
}
function saloon(f,paint,detail,lit,stopping,signal){
 const m=f.m;
 shadow(f,1.15,2.42);
 // Cross sections run from the diffuser to the nose.
 const rings=[
 [-2.32,.81,.37,.88,1.00,.70,1.02],[-2.16,.95,.25,.92,1.04,.76,1.06],
 [-1.55,.97,.24,.97,1.04,.8,1.079],[-.84,.96,.23,.99,1.045,.684,1.476],
 [-.48,.96,.23,.99,1.045,.664,1.515],[.34,.96,.23,.98,1.044,.654,1.49],
 [1.17,.966,.24,.94,1.00,.8,1.032],[1.88,.94,.24,.84,.924,.739,.942],[2.31,.83,.28,.78,.834,.639,.862]];
 let prev;
 rings.forEach(([z,w,y,b,t,q,top],i)=>{
 let pts=[[-w*.9,y],[-w,y+.19],[-w,b],[-w*.92,t],[-q,top],[0,top+.025],[q,top],[w*.92,t],[w,b],[w,y+.19],[w*.9,y]].map(([x,h])=>f.p(x,h,z));
 if(prev)for(let j=0;j<10;j++){
 let windowed=((j===3||j===6)&&i>=3&&i<=6)||((j===4||j===5)&&(i===3||i===6));
 m.quad(prev[j],prev[j+1],pts[j+1],pts[j],windowed?glass:tone(paint,[.48,.77,.97,.89,1.05,1.03,.88,.88,.67,.42][j]),windowed?6:5)
 }
 if(i===0||i===8)for(let j=0;j<5;j++)m.quad(pts[j],pts[j+1],pts[9-j],pts[10-j],tone(paint,.81),5);
 if(i>0)m.quad(prev[0],prev[10],pts[10],pts[0],black);
 prev=pts
 });
 for(let d of [-1,1]){
 const blink=signal===d||signal===2;
 for(let z of [-1.49,1.46])wheel(f,d*.882,.361,z,.36,detail);
 const panel=(z,points,color,mat=0)=>f.quad(...points.map(([x,y])=>[d*x,y,z]),color,mat);
 panel(-2.358,[[.225,.89],[.837,.92],[.826,.727],[.292,.734]],0x271221);
 panel(-2.367,[[.247,.873],[.812,.899],[.814,.854],[.277,.823]],stopping?0xff3026:lit?0xe8060a:0xab0711,4);
 panel(-2.369,[[.74,.865],[.817,.883],[.79,.773],[.716,.768]],stopping?0xff3026:0xc50813,4);
 panel(-2.37,[[.414,.796],[.792,.816],[.783,.764],[.464,.762]],blink?0xffac00:stopping?0xff3026:0xb00d1a,4);
 panel(2.359,[[.398,.85],[.843,.824],[.824,.711],[.439,.709]],black);
 panel(2.365,[[.45,.788],[.815,.782],[.801,.741],[.488,.733]],blink?0xffad00:lit?0xfffbea:0xe2edff,4);
 for(let x of [.478,.682])panel(2.366,[[x,.742],[x+.048,.742],[x+.093,.824],[x+.057,.826]],lit?0xfffbea:0xcdd8ef,4);


 f.box(d*.834,.732,2.176,.105,.084,.307,blink?0xffa017:lit?0xfff9dd:0xb6d0d8,blink||lit?4:0);
 panel(2.364,[[.017,.811],[.382,.796],[.337,.544],[.025,.506]],rim);
 panel(2.369,[[.036,.795],[.36,.776],[.316,.56],[.04,.526]],black);
 if(detail){

 for(let k=0;k<5;k++)f.box(d*(.074+.056*k),.554+k*.006,2.379,.013,.228-k*.008,.012,0x434952);
 f.box(d*.945,.26,0,.05,.08,2.15,black);
 f.box(d*.84,.759,-2.20,.098,.091,.326,blink?0xffa000:0x881420,blink||stopping?4:0);
 panel(-2.341,[[.34,.692],[.825,.704],[.818,.652],[.35,.664]],tone(paint,.61));
 panel(-2.347,[[.40,.421],[.847,.465],[.81,.291],[.24,.315]],black);
 panel(2.381,[[.353,.367],[.794,.572],[.821,.407],[.72,.309]],0x11191e);
 for(let z of [-1.49,1.46])for(let a=0;a<12;a++){
 let p=(i,r)=>[d*.994,.354+sin(i*PI/12)*r,z+cos(i*PI/12)*r];
 f.quad(p(a,.355),p(a,.39),p(a+1,.39),p(a+1,.355),0x252a30)
 }
 f.quad([d*.974,.784,-1.71],[d*.974,.78,1.73],[d*.974,.794,1.73],[d*.974,.811,-1.71],tone(paint,.59));
 for(let z of [-.255,.937,-1.102])f.box(d*.964,.339,z,.014,.599,.011,tone(paint,.49));
 f.box(d*.91,1.026,.795,.27,.056,.108,black);f.box(d*1.055,1.07,.766,.21,.126,.24,paint,5);
 f.box(d*1.059,1.082,.626,.158,.079,.023,0x3a5259,6);
 f.box(d*1.068,1.09,.89,.19,.024,.02,blink?0xffaa00:rim,blink?4:0);
 f.quad([d*.897,1.036,-.32],[d*.897,1.036,-.21],[d*.677,1.501,-.21],[d*.677,1.501,-.32],black);
 for(let z of [-.94,.03])f.box(d*.956,.926,z,.04,.036,.189,tone(paint,.68));
 f.box(d*.614,.292,-2.34,.26,.13,.11,rim);f.box(d*.614,.309,-2.404,.206,.092,.03,black);
 f.box(d*.612,.44,-2.332,.28,.035,.025,0x991010);
 f.box(d*.59,.39,2.282,.375,.195,.11,black)
 }
 }
 f.box(0,.257,-2.278,1.64,.16,.141,black);
 f.box(0,.484,-2.338,.613,.171,.023,0x222934);f.box(0,.498,-2.356,.571,.144,.023,0xecead9);
 f.box(0,.359,2.303,.73,.109,.05,black);
 if(detail){
 f.box(0,1.013,-2.257,1.598,.036,.144,tone(paint,.76),5);
 f.box(0,.787,-2.343,.087,.086,.018,0x434f57);
 f.box(0,.815,-2.359,.06,.016,.018,0xd4e7ee);
 const glyphs=['111100101101111','111001001101111','000000000000000','110001010001110','101101111001001','111101101101111','010000010010010'];
 glyphs.forEach((g,i)=>{for(let j=0;j<15;j++)if(g[j]==='1')f.box(-.21+i*.064+(j%3)*.016,.6-.019*floor(j/3),-2.374,.016,.019,.008,black)});
 f.box(0,.266,-2.386,.74,.048,.077,0x141a22);
 for(let t=-2;t<=2;t++)f.box(t*.13,.239,-2.389,.026,.098,.092,0x15191e)
 if(stopping)f.box(0,1.093,-1.568,.64,.047,.047,0xff1414,4)
 }
}
function largeVehicle(f,t,lit){
 let bus=t.type===2,small=t.type===3,w=t.w,l=t.l,c=t.c;
 shadow(f,w*.74,l*.62);
 f.box(0,.35,0,w,.39,l,small?0x287547:0x263039);
 if(small){
 f.box(0,.67,-.3,w,1.015,l-.63,0x196944);f.box(0,1.12,-.03,w+.03,.76,l-.04,0xf2bc32);f.box(0,1.22,0,w+.064,.48,l+.02,glass);f.box(0,1.865,-.03,w+.078,.117,l,black);
 wheel(f,0,.26,l*.43,.267,false)
 }else if(bus){
 f.box(0,.7,0,w,2.36,l,c);f.box(0,1.54,0,w+.02,1.19,l+.04,glass);f.box(0,1.21,0,w+.05,.17,l+.08,cfg.world===4?0x1969b2:0xf8dec2);
 for(let z=-l/2;z<=l/2;z+=1.27)f.box(0,1.48,z,w+.057,1.34,.098,0x263643);
 f.box(0,3.065,0,w+.04,.123,l,0xe9ebe6)
 }else{
 f.box(0,.72,l*.5-1.03,w,1.82,2.09,c);f.box(0,1.55,l*.5-.98,w+.02,.789,2.09,glass);
 f.box(0,.74,-1.16,w+.1,2.68,l-2.28,[0xa85740,0x8a989e,0x42617a,0xb18257][t.style]);
 for(let j=0;j<7;j++)f.box(0,.79+j*.32,-1.16,w+.144,.07,l-2.21,[0x814131,0x65767d,0x273e52,0x925828][t.style]);
 f.box(0,3.1,-1.16,w+.16,.52,l-2.16,[0x246e81,0x4a5459,0x889393,0x363f47][t.style]);f.box(0,.92,l*.5,1.2,.46,.09,black)
 }
 for(let d of [-1,1]){
 f.box(w*.36*d,.626,-l/2-.045,w*.12,.14,.105,trafficSignal(t)===d?0xffb101:t.slow?0xff3832:0xbd1421,4);
 f.box(w*.35*d,.79,l/2+.056,w*.19,.165,.083,lit?0xfffbd7:0xcddde7,lit?4:0);
 for(let z of small?[-.75]:[-l*.34,l*.33])wheel(f,d*(w*.5-.047),small?.26:.427,z,small?.26:.427,false)
 }
 f.box(0,.53,-l/2-.06,.44,.12,.07,0xf9be22)
}
function onRoad(m,s,d,h,k,y=rise(s)){
 if(cfg.world===5){
  const p=passPlan(s,d);return new Frame(m,p.x,y,p.z,h+p.yaw,k)
 }
 return new Frame(m,roadX(s,d),y,s,h,k)
}
function drawCars(){pendingModel=null;freightDraws.length=0;
 moving.v=[];
 const f=onRoad(moving,car.s,car.d,car.heading,car.pitch,rideHeight());f.driver=true;
 f.k+=travel.loadPitch;f.suspend(car.bank+travel.rock,player().r,...roadAttitude());
 f.y+=travel.lift;
 if(photo||keys.behind||cfg.cam!==2&&cfg.cam!==5)chosenMesh(f,cfg.model,bodyColor(),playerHeadlights(),car.braking,flash()?car.signal:0);
 for(const t of traffic){
 if(abs(t.s-car.s)>min(370,farD*.77))continue;
 let z=t.s,d=t.d;
 const o=onRoad(moving,z,d,Math.atan(dx(z))+(t.dir===1?0:PI)+t.yaw,grade(z)*t.dir);
 o.npc=t;t.lock=clamp((cfg.world===5?6*passPlan(z).bend:Math.atan(dx(z+3))-Math.atan(dx(z-3)))*.48*t.dir+t.yaw*.47,-.21,.21);
 o.suspend(clamp(t.lock*t.v*t.v*.0012,-.03,.03),t.type?.4:fleet[t.model].r,o.k,0);
 if(abs(z-car.s)>(cfg.quality<2?96:156)&&!t.special&&t.type===0){
  const h=fleet[t.model].h,l=t.l,w=t.w;
  o.box(0,.21,0,w,.59,l,t.c,5);
  o.box(0,.8,-.12,w*.84,h-.83,l*.57,glass,6);
  o.box(0,h-.08,-.12,w*.8,.073,l*.45,t.c);
  const lit=trafficLights(t);
  if(lit||t.slow)for(const d of [-1,1]){
   o.box(d*w*.35,.54,-l*.5,.33,.126,.043,t.slow?0xff3e24:0xb31118,4);
   if(lit)o.box(d*w*.35,.54,l*.5,.33,.126,.043,0xfff5d9,4)
  }
  continue
 }
 if(t.special){extraTraffic(o,t);continue}
 const lit=trafficLights(t);
 if(t.type===0){
 const near=abs(z-car.s)<(cfg.quality===0?40:66);
 if(near){shadow(o,1.12,t.l*.53);bodyShape(t.model,o,t.c,lit,t.slow,trafficSignal(t),true)}
 else saloon(o,t.c,false,lit,t.slow,trafficSignal(t))
 if(t.taxi)taxiTrim(o,t,near);
 if(lit||t.slow){
  const suv=near&&[6,7,8].includes(t.model),rear=near?-t.l*.5-.092:-2.39;
  for(const side of [-1,1]){
   let blink=trafficSignal(t)===side;
   o.box(.629*side,suv?1.015:.82,rear,.32,t.slow?.085:.049,.023,blink?0xffae11:t.slow?0xff4735:0xeb1326,4)
  }
 }
 }else if(t.type===1&&cfg.world!==4&&builtCars.has(truckId)){
  const distance=abs(z-car.s);
  shadow(o,1.53,4.3);
  freightDraws.push({m:builtCars.get(truckId),f:o,paint:t.c,lit,braking:t.slow,signal:trafficSignal(t),lod:distance>(cfg.quality===0?28:48)})
 }else{largeVehicle(o,t,lit);if(abs(z-car.s)<75){trafficDetail(o,t);commercialTrim(o,t)}}
 }
 if(cfg.world!==4&&skyTime()<2.25&&rainfall()<.35&&!inTunnel(car.s)){
  const i=floor(car.s/510);
  for(let k=i;k<=i+1;k++)for(let j=0;j<6;j++){
   const z=k*510+343+j*3.7+8*sin(clock*.21),x=center(z)+95*sin(clock*.112+k)+j*2.4;
   if(inTunnel(z)||abs(z-car.s)>360)continue;
   const h=rise(z)+14+2*sin(clock*.6+j)+j*.6;
   for(const d of [-1,1])moving.tri([x-.19,h,z],[x+.31,h,z],[x,h+.42*sin(clock*9+j),z+d*.74],0x1f282d)
  }
 }
 if(cfg.world===0)bridgeTraffic(moving);drawTracks(moving);if(hasTolls())gateArms(moving);moving.upload(true)
}
function taxiTrim(f,t,near){
 f.box(0,1.485,-.17,.73,.066,.265,black);
 f.box(0,1.55,-.17,.62,.173,.193,0xffe8a9,4);
 if(!near)return;
 for(const d of [-1,1]){
  f.box(d*.961,.747,-.13,.015,.079,1.73,black);
  for(let j=-5;j<=5;j++)f.box(d*.973,.756,-.13+j*.133,.014,.049,.064,0xffecb4);
  oval(f,0,d*.971,.626,.214,.108,.108,0x151a21,0,12);
  f.box(d*.977,.656,.214,.008,.023,.132,0xffcd37);f.box(d*.977,.563,.214,.01,.111,.026,0xffcd37)
 }
}
function commercialTrim(f,t){
 const z=t.l*.5,w=t.w*.5,city=cfg.world===4;
 if(t.type===1){
  // Cab brow and roof fairing, reflective door hardware and rear underride bar.
  f.box(0,2.56,z-1.45,2.38,.39,1.04,t.c,5);
  f.box(0,2.94,z-1.69,2.22,.25,.64,t.c,5);
  f.box(0,.265,-z-.083,2.17,.143,.153,0x596068);
  for(let d of [-1,1]){
   f.box(.76*d,.277,-z-.162,.52,.115,.013,0xe04a31,4);
   f.box(d*(w+.043),1.409,z-.94,.051,.058,.27,black);
   f.box(d*(w+.032),.401,z-1.44,.14,.099,.78,polished);
   f.box(d*.837,1.46,-z-.164,.084,.072,.29,polished);
   for(let j=0;j<4;j++)f.box(d*(w+.091),.816,-z+.23+j*1.62,.02,.069,.2,0xffaa1d,4)
  }
 }else if(t.type===2){
  f.box(0,2.84,-z-.051,1.02,.215,.038,black);
  f.box(0,2.854,-z-.075,.69,.032,.02,t.slow?0xff3025:0x561515,4);
  for(let d of [-1,1]){
   const x=d*(w+.039);
   f.box(x,1.336,0,.033,.108,t.l-.006,city?0x142c47:0x324557);
   f.box(x,2.837,0,.034,.101,t.l-.034,city?0x228ad2:0xffd789);
   for(let j=0;j<7;j++)f.box(x,1.594,-z+.57+1.27*j,.024,.045,1.1,0x607381);
   for(let j=0;j<4;j++)f.box(x,.934,-z+.38+j*.11,.04,.223,.042,black)
  }
  for(let a of [z-1.04,-.52]){
   const d=city?1:-1;
   f.box(d*(w+.073),.55,a,.026,2.21,1.055,black);
   for(let j of [-1,1])f.box(d*(w+.09),.87,a+.244*j,.017,1.73,.415,0x244253,6)
  }
 }else{
  f.box(0,1.976,-.11,1.39,.096,2.27,0x202224);
  f.box(0,1.12,-z-.054,1.36,.641,.102,0x1b2625);
  f.box(0,1.236,-z-.113,.891,.409,.044,0x273943,6);
  for(let d of [-1,1])f.box(d*.678,.85,-z-.08,.076,.182,.042,t.slow?0xff3934:0x932515,4)
 }
}

function extraTraffic(f,t){
 const lamp=trafficLights(t),stop=t.slow?0xff4328:0xbe1224,signal=trafficSignal(t);
 const dark=0x18222d,white=0xf1f3eb,blue=0x094b93;
 const box=(...args)=>f.box(...args);
 if(t.special==='ambulance'){
  shadow(f,1.26,2.88);
  box(0,.32,0,2.02,.88,5.24,white);
  box(0,1.17,-.46,2.04,1.36,4.29,white);
  box(0,1.2,1.87,1.92,.86,.93,glass,6);
  box(0,2.04,1.76,2.03,.135,1.26,white);
  box(0,.53,2.635,.92,.48,.055,dark);
  box(0,.39,-2.65,2.08,.17,.14,dark);
  for(const d of [-1,1]){
   for(const z of [-1.66,1.72])wheel(f,d*.964,.373,z,.37,false);
   box(d*1.033,1.08,-.09,.03,.17,4.91,blue);
   box(d*1.031,1.68,-.69,.035,.17,.85,blue);
   box(d*1.031,1.34,-.69,.035,.85,.17,blue);
   box(d*.49,1.41,-2.623,.84,.66,.052,glass);
   box(d*.54,2.53,1.24,.72,.165,.29,d<0?0xff2617:0x177fff,sin(clock*22)*d>0?4:0);
   box(d*.79,.87,2.64,.37,.225,.07,signal===d?0xff942a:lamp?0xfff9d9:metal,lamp||signal===d?4:0);
   box(d*.9,.67,-2.64,.189,.46,.07,signal===d?0xff942a:stop,4)
  }
  box(0,1.17,-2.63,2.04,.167,.072,blue);
  return
 }
 const scooter=t.special==='scooter',r=scooter?.216:.298;
 shadow(f,.43,1.08);
 for(const z of [-.66,.66])wheel(f,.001,r,z,r,false);
 box(0,r,-.14,.37,.16,1.15,dark);
 box(0,r+.15,-.38,.48,.221,.81,t.c,5);
 box(0,r+.37,-.28,.415,.092,.84,black);
 box(0,r+.087,.51,.24,.673,.14,metal);
 box(0,r+.61,.56,.38,.23,.286,t.c);
 box(0,r+.74,.48,.77,.058,.068,dark);
 box(0,r+.655,.714,.263,.13,.024,lamp?0xfff4c2:metal,lamp?4:0);
 box(0,r+.293,-.805,.231,.116,.04,stop,4);
 if(scooter)box(0,.4,.45,.495,.55,.175,t.c);
 else box(0,.599,.233,.466,.331,.416,t.c,5);
 const coat=[0x31415c,0xb4492e,0x2f646b,0x887356][t.style];
 box(0,r+.495,-.136,.418,.469,.322,coat);
 box(0,r+.94,-.087,.294,.31,.318,dark);
 box(0,r+1.01,.077,.3,.14,.05,0x384e63,6);
 for(const d of [-1,1]){
  box(.235*d,r+.752,.156,.106,.128,.531,coat);
  box(.244*d,r+.048,.053,.136,.527,.225,dark);
  box(.244*d,r+.413,-.105,.127,.157,.51,dark);
  box(.217*d,r+.291,-.721,.076,.08,.1,0xff9922,signal===d?4:0)
 }
}
