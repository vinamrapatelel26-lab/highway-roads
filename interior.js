'use strict';
// The cabin uses metres in the car's local frame, with the neutral eye at y=0.
// Its second pass keeps close surfaces precise even after thousands of road sections.
class CabinMesh extends Mesh{
 put(p,c,m){this.v.push(p[0],p[1],p[2],c[0],c[1],c[2],m)}
}
const cabinShell=new CabinMesh(),controls3D=new CabinMesh();
let shellKey='';
function truckView(){return cfg.model===truckId&&typeof truckCab!=='undefined'}
function driverSeat(){return -trafficSide()*(player().w*.192)}
function eyeHeight(){return cfg.model===truckId?2.34:player().h-([5,6,7,8].includes(cfg.model)?.255:.184)}
function cabinCamera(x,y,s){
 const a=car.heading,cp=cos(car.pitch),sp=sin(car.pitch),cb=cos(car.bank),sb=sin(car.bank);
 const X=[cos(a),0,-sin(a)],Z=[sin(a)*cp,sp,cos(a)*cp],Y=[-sin(a)*sp,cp,-cos(a)*sp];
 const basis=(u,v,w)=>Z.map((z,i)=>X[i]*(u*cb-v*sb)+Y[i]*(u*sb+v*cb)+z*w);
 const yaw=clamp(orbit,-2.53,2.53),pitch=clamp((truckView()?-.225:-.153)-tilt*.23,-.94,.47);
 const rightV=[cos(yaw),0,-sin(yaw)],front=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)],upV=[-sin(yaw)*sin(pitch),cos(pitch),-cos(yaw)*sin(pitch)];
 const eye=[driverSeat()+.072*sin(yaw)+clamp(car.bank*.36,-.036,.036),-.012*(1-cos(yaw))+cfg.shake*.01*car.jolt*.019*sin(clock*44),.042*(cos(yaw)-1)-car.noseDive*.61+cfg.shake*.01*car.jolt*.018*cos(clock*35)];
 eye[1]+=cfg.seatY*.01;eye[2]+=cfg.seatZ*.01;
 const offset=basis(eye[0],eye[1],eye[2]+(cfg.model===truckId?2.78:0));
 return {local:{eye,front,rightV,upV},eye:[x+offset[0],y+eyeHeight()+offset[1],s+offset[2]],front:basis(...front),rightV:basis(...rightV),upV:basis(...upV)}
}
const leather=0x222835,coal=0x0d121b,metal=0x9daab8,midGray=0x464f5a,ink=0x050911,ivory=0xebf5ff;
const cabinAccent=()=>parseInt(player().trim.slice(1),16);
const ambientTint=()=>[cabinAccent(),0x42ecdc,0x65a4ff,0xbd80ff,0xff5296,0xff5740,0xffbf56,0xf5f7ff][cfg.ambientColor]||cabinAccent();
function face(f,x,y,z,w,h,c,m=13){
 f.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],c,m)
}
function ring3(f,x,y,z,r,w,c,m=13,from=0,to=TAU,n=64){
 let p=(a,b)=>[x+b*cos(a),y+b*sin(a),z];
 for(let i=0;i<n;i++){let a=mix(from,to,i/n),b=mix(from,to,(i+1)/n);f.quad(p(a,r),p(b,r),p(b,r-w),p(a,r-w),c,m)}
}
function cabinLine(f,x,y,x2,y2,z,w,c,m=4){
 const a=atan2(y2-y,x2-x),dx=sin(a)*w/2,dy=-cos(a)*w/2;
 f.quad([x+dx,y+dy,z],[x2+dx,y2+dy,z],[x2-dx,y2-dy,z],[x-dx,y-dy,z],c,m)
}
const panelGlyphs={'+':'02720','0':'75557','1':'26227','2':'71747','3':'71717','4':'55711','5':'74717','6':'74757','7':'71111','8':'75757','9':'75717',A:'25755',B:'65656',C:'74447',D:'65556',E:'74647',F:'74644',G:'74557',H:'55755',I:'72227',K:'55655',L:'44447',M:'57755',N:'67555',O:'75557',P:'75744',R:'75655',S:'74717',T:'72222',U:'55557',V:'55552',W:'55775',X:'55255',Y:'55222','-':'00700','.':'00002','/':'11244'};
function readout(f,label,x,y,z,k,c=ivory){
 const str=String(label);
 for(let i=0;i<str.length;i++){
  let glyph=panelGlyphs[str[i]];if(!glyph)continue;
  const wide={M:[17,27,21,17,17],W:[17,17,21,27,17],N:[17,25,21,19,17]}[str[i]];
  if(wide)glyph=wide;
  const width=wide?5:3,dx=3*k/width;
  for(let j=0;j<5;j++){
   for(let b=0;b<width;){
    if(!(Number(glyph[j])&(1<<(width-1-b)))){b++;continue}
    let first=b;while(b<width&&(Number(glyph[j])&(1<<(width-1-b))))b++;
    face(f,x+4*(i-(str.length-1)/2)*k+(first+b-width)*.5*dx,y+(2-j)*k,z,(b-first+.055)*dx,k*1.08,c,4)
   }
  }
 }
}
// Rounded extrusions use a rolled perimeter, a narrow bevel and a recessed centre.
function pad(f,x,y,z,w,h,depth,r,col,mat=13){
 r=min(r,w*.49,h*.49);
 const bevel=min(depth*.25,r*.42,.009),n=6;
 function corner(i,edge,d){
  const j=floor(i/(n+1))%4,a=PI*.5*(j+i%(n+1)/n);
  return [x+(j===0||j===3?1:-1)*(w/2-r)+(r-edge)*cos(a),
          y+h/2+(j<2?1:-1)*(h/2-r)+(r-edge)*sin(a),z+d]
 }
 const outer=-depth*.5,back=depth*.5;
 for(let i=0;i<4*(n+1);i++){
  const a=corner(i,0,outer+bevel),b=corner(i+1,0,outer+bevel);
  f.quad(a,b,corner(i+1,0,back),corner(i,0,back),tone(col,.75),mat);
  const c=corner(i,bevel,outer),d=corner(i+1,bevel,outer);
  f.quad(a,b,d,c,tone(col,1.03+.26*cos((i-4)*TAU/28)),mat);
  f.m.tri(f.p(x,y+h*.5,z+outer),f.p(...c),f.p(...d),col,mat);
  f.m.tri(f.p(x,y+h*.5,z+back),f.p(...corner(i,0,back)),f.p(...corner(i+1,0,back)),col,mat)
 }
}
function makeShell(f){
 if(truckView())return truckCab.shell(f);
 const id=cfg.model,seat=driverSeat(),suv=[5,6,7,8,truckId].includes(id),sport=id===1||id===4;
 const w=player().w*.464,top=suv?.221:.164,a=suv?.54:.397,base=suv?.965:1.107;
 const trim=cfg.ambient?ambientTint():metal,dash=[0x2b2d30,0x252934,0x282831,0x32353e,0x262831,0x353531,0x372e29,0x2a383c,0x27313b,0x404145,0x383830,0x1c202a,0x23242a][id];
 const nose=id===truckId?1.17:player().l*.5+.08,paint=bodyColor();
 // Sculpted bonnet with stamped ridges and a recessed cowl.
 if(id!==truckId)for(let i=0;i<28;i++){
  const p=(j,t)=>{
   const u=j/14-1;
   return [u*(w-.023*t),-.282-.073*t*t-.047*u*u+.023*Math.exp(-((abs(u)-.68)**2)*160),mix(base-.1,nose-.11*u*u,t)]
  };
  for(let j=0;j<4;j++)f.quad(p(i,j/4),p(i+1,j/4),p(i+1,(j+1)/4),p(i,(j+1)/4),tone(paint,.79+.16*cos(i*.29)),5)
 }
 f.box(0,-.39,base-.034,w*1.91,.11,.112,coal,13);
 // Headlining, windscreen pillars, seals, door cards and rear bulkhead.
 f.box(0,top,-.598,w*2.03,.058,2*(a+.598),dash,13);
 f.box(0,top-.019,a,w*1.68,.056,.077,coal,13);
 for(const side of [-1,1]){
  const pillar=(t,offset,depth)=>[side*(mix(w*.81,w,t)+offset),mix(top+.012,-.341,t),mix(a,base,t)+depth];
  const bands=[[-.061,-.025,0x080d12],[-.05,-.045,0x252a32],[-.021,-.061,0x454850],[.023,-.045,0x373b41],[.037,.018,0x161d24]];
  for(let j=1;j<bands.length;j++){
   let [x,z]=bands[j-1],[x1,z1,c]=bands[j];
   f.quad(pillar(0,x,z),pillar(1,x,z),pillar(1,x1,z1),pillar(0,x1,z1),c,13)
  }

  f.box(side*w,-.9,-.34,.115,.622,2.68,dash,13);
  f.box(side*(w-.017),-.318,-.35,.12,.031,2.68,coal,13);
  f.box(side*(w-.064),-.369,-.26,.023,.009,2.44,trim,cfg.ambient?4:13);
  f.box(side*(w-.081),-.428,.223,.046,.039,.222,metal,14);
  f.box(side*(w-.089),-.568,.11,.173,.067,.708,leather,13);
  f.box(side*w,-.39,-.32,.108,.591,.151,coal,13);
  f.box(side*(w-.003),top-.064,-.515,.162,.099,2.08,dash,13);
  f.box(side*w*.53,top-.017,.176,w*.73,.023,.25,leather,13);
  pad(f,side*.375,-.93,-.48,.495,.705,.195,.115,leather,13);
  pad(f,side*.375,-.254,-.472,.279,.269,.145,.07,dash,13);
  f.box(side*.375,-.13,-.474,.282,.013,.15,trim,13);
 }
 f.box(0,-1.2,-.2,2*w,.23,3.1,coal,13);
 f.box(0,-.94,-1.33,2*w,.693,.169,leather,13);
 f.box(0,.121,-1.366,2*w,.095,.13,coal,13);
 // Swept dashboard constructed from transverse sections, including rolled edge and stitch line.
 const profile=[[base,-.28],[.92,-.25],[.838,-.251],[.76,-.267],[.71,-.301],[.695,-.341],[.691,-.368],[.691,-.376],[.699,-.386],[.71,-.407],[.73,-.515],[.72,-.561],[.72,-1.05]];
 for(let i=0;i<36;i++){
  const p=(j,k)=>{let u=j/18-1,[z,y]=profile[k];return [u*w,y-.02*u*u,z-.113*u*u]};
  for(let j=0;j<profile.length-1;j++)f.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),j===6?metal:j===8?trim:tone(dash,[.85,1.21,1.14,.93,.78,.52,1,.61,1,.5,.72,.46][j]),j===6?14:j===8&&cfg.ambient?4:13);
  if(i%2===0)f.quad(p(i,4),p(i+1,4),p(i+1,4).map((x,k)=>k===1?x+.0016:x-.0001),p(i,4).map((x,k)=>k===1?x+.0016:x-.0001),0x87909e,13)
 }
 for(let x of [-w*.763,-.106,.106,w*.763]){
  const z=.678-.116*(x/w)**2;
  pad(f,x,-.508,z,.162,.091,.037,.043,metal,14);
  pad(f,x,-.502,z-.021,.15,.08,.006,.038,ink);
  for(let i=-2;i<=2;i++)f.box(x,-.464+i*.014,z-.027,.13-.009*i*i,.003,.006,midGray,14);
  pad(f,x,-.468,z-.034,.044,.011,.009,.005,metal,14)
 }
 f.box(0,-.94,.24,.333,.309,.89,leather,13);
 pad(f,0,-.714,.392,.266,.125,.37,.083,coal,13);
 pad(f,0,-.752,.619,.385,.231,.15,.06,coal,13);
 for(let d of [-1,1]){
  ring3(f,d*.123,-.588,.535,.052,.052,black);
  ring3(f,d*.123,-.588,.532,.046,.006,metal,14);
  ring3(f,d*.123,-.588,.53,.042,.002,d<0?trim:0xff6539,4)
 }
 // Padded instrument hood with a brushed lip following the arc of the cluster.
 for(let j=0;j<48;j++){
  function edge(i,d,h){
   const a=PI*i/48;
   return [seat+.212*cos(a),-.331+.116*sin(a)+h,.676-.099*d-.013*sin(a)]
  }
  f.quad(edge(j,0,0),edge(j+1,0,0),edge(j+1,1,0),edge(j,1,0),tone(dash,1.2),13);
  f.quad(edge(j,1,0),edge(j+1,1,0),edge(j+1,1,-.006),edge(j,1,-.006),midGray,14)
 }
 // Raised telltale pod, above the rim and completely outside the dial faces.
 pad(f,seat,-.238,.692,.162,.078,.081,.031,leather,13);
 pad(f,seat,-.202,.652,.148,.04,.006,.018,metal,14);
 pad(f,seat,-.2,.648,.145,.036,.002,.017,ink,15);
 face(f,seat,-.182,.647,.0015,.017,midGray,13);
 // Recessed instrument binnacle and centre navigation unit.
 pad(f,seat,-.449,.661,.411,.242,.106,.095,coal,13);
 pad(f,seat,-.451,.606,.394,.224,.012,.089,midGray,14);
 pad(f,seat,-.443,.598,.383,.209,.012,.084,ink,15);
 pad(f,seat,-.241,.657,.42,.022,.16,.011,dash,13);
 pad(f,0,-.393,.654,.306,.182,.077,.026,coal,13);
 pad(f,0,-.3825,.613,.291,.161,.003,.019,0x0b1928,15);
 for(let j=-3;j<=3;j++)cabinLine(f,.05+j*.026,-.372,.082+j*.026,-.23,.612,.0016,0x263c51);
 for(let j=0;j<6;j++)face(f,.069,-.371+j*.027,.611,.148,.0014,0x253b50,4);
 for(let d of [-1,1]){
  const x=seat+d*.093,y=-.323;
  ring3(f,x,y,.588,.073,.073,0x0b121c,15);
  ring3(f,x,y,.587,.074,.003,0x728296,14);
  ring3(f,x,y,.586,.067,.004,0x283e53,4,-.24*PI,1.24*PI);
  for(let j=0;j<=32;j++){
   const a=(1.24-j*1.48/32)*PI,r=j%4?.06:.055;
   cabinLine(f,x+r*cos(a),y+r*sin(a),x+.066*cos(a),y+.066*sin(a),.585,j%4?.0012:.0021,d===1&&j>26?0xff4933:0xb5ccda)
  }
  readout(f,d<0?(cfg.units?'MPH':'KM/H'):'RPM',x,y-.025,.58,.00268,0xadbdca)
 }
}
function wheelAssembly(m){
 if(truckView())return truckCab.wheel(m);
 const seat=driverSeat(),ang=clamp(car.lock*(cfg.model===truckId?19:[4,11,12].includes(cfg.model)?11.8:14.4),-3*PI,3*PI),c=cos(ang),s=sin(ang),style=cfg.model,suv=[5,6,7,8,truckId].includes(style);
 const f=new Frame(m,0,0,0),accent=cabinAccent(),r=suv?.188:.177;
 f.p=(x,y,z)=>{
  const a=x*c+y*s,b=y*c-x*s;
  return [a+seat,-.362+b*.975-z*.222,.446+b*.222+z*.975]
 };
 // Leather torus with a flat bottom on the coupes, thumb pads and centre stripe.
 const rimPoint=(a,b,thick=0)=>{
  let rad=.018+.004*Math.pow(abs(cos(a)),8)+thick;
  return [(r+rad*cos(b))*cos(a),max(suv?-r:-.874*r,r*sin(a))+rad*cos(b)*sin(a),rad*sin(b)]
 };
 for(let i=0;i<80;i++){
  let a=TAU*i/80,b=TAU*(i+1)/80;
  const stripe=(i===19||i===20)&&[1,2,4].includes(style);
  for(let j=0;j<12;j++){
   const u=j*TAU/12,v=(j+1)*TAU/12;
   f.quad(rimPoint(a,u),rimPoint(b,u),rimPoint(b,v),rimPoint(a,v),stripe?accent:j===7?0x191f28:0x23252b,stripe?4:13)
  }
  f.quad(rimPoint(a,3.75,.001),rimPoint(a+.047,3.75,.001),rimPoint(a+.047,3.86,.001),rimPoint(a,3.86,.001),style===1?accent:metal,13)
 }
 for(let d of [-1,1]){
  f.box(d*.148,-.014,.054,.022,.077,.012,metal,14);
  readout(f,d<0?'-':'+',d*.148,.048,.049,.0033,coal);
  const points=[[.035,.025],[.168,.044],[.17,-.006],[.098,-.021],[.04,-.058]];
  for(let i=1;i<4;i++)m.tri(f.p(d*.035,.025,0),f.p(d*points[i][0],points[i][1],0),f.p(d*points[i+1][0],points[i+1][1],0),metal,14);
  pad(f,d*.108,-.006,-.008,.086,.032,.015,.015,coal,13);
  for(let j=0;j<3;j++){
   pad(f,d*(.079+j*.028),-.002,-.018,.023,.024,.006,.008,0x333842,13);
   face(f,d*(.079+j*.028),.011,-.022,.011,.002,ivory,4)
  }
  f.quad([d*.047,-.018,0],[d*.019,-.155,0],[d*.003,-.155,0],[d*.008,-.035,0],metal,14)
 }
 for(let j=0;j<56;j++){
  let a=j*TAU/56,b=(j+1)*TAU/56;
  const pt=(a,r,z)=>[r*cos(a),r*sin(a)*.869,z];
  f.quad(pt(a,.068,.027),pt(b,.068,.027),pt(b,.065,-.031),pt(a,.065,-.031),0x1e232a,13);
  f.quad(pt(a,.065,-.031),pt(b,.065,-.031),pt(b,.055,-.039),pt(a,.055,-.039),leather,13)
 }
 ring3(f,0,0,-.039,.055,.055,leather,13);
 ring3(f,0,0,-.04,.026,.002,metal,14);
 ring3(f,0,0,-.041,.024,.024,0x0c1118,13);
 readout(f,['S','M4','RS','H','GT','4X','SC','P','CR','N','GJ','M5','V10'][style],0,0,-.042,.0037,accent)
}
function indicatorLamp(f,d,seat,z,yc=-.182){
  const enabled=flash()&&(car.signal===d||car.signal===2);
  const arrow=enabled?0x4aff94:0x39565b;
  const xc=seat+d*.039;
  face(f,xc-d*.006,yc,z,.026,.007,arrow,4);
  f.m.tri(f.p(xc+d*.022,yc,z-.001),f.p(xc+d*.005,yc+.012,z-.001),f.p(xc+d*.005,yc-.012,z-.001),arrow,4)
}
function livePanel(f){
 if(truckView())return truckCab.instruments(f);
 const seat=driverSeat(),accent=cabinAccent(),v=travelSpeed()*3.6,scale=cfg.units?.621371:1;
 for(const d of [-1,1]){
  const x=seat+d*.093,y=-.323,value=d<0?v/300:car.rpm/8000,hot=d===1&&car.rpm>6300;
  const a=(1.24-clamp(value)*1.48)*PI;
  ring3(f,x,y,.582,.069,.004,hot?0xff5146:accent,4,a,1.24*PI,36);
  cabinLine(f,x+.044*cos(a),y+.044*sin(a),x+.064*cos(a),y+.064*sin(a),.58,.0037,0xff793b);
  readout(f,d<0?Math.round(v*scale):Math.round(car.rpm/10)*10,x,y+.006,.579,d<0?.0067:.0043);
  indicatorLamp(f,d,seat,.645)
 }
 readout(f,gearName(),seat,-.3,.581,.0053,ivory);
 readout(f,car.absActive?'ABS':car.auto?'AUTO':car.cruise?'CRUISE':modes[cfg.drive],seat,-.332,.581,.0025,car.absActive?0xffb347:accent);
 const rev=clamp(car.rpm/7100);
 face(f,seat,-.355,.576,.086,.006,0x213b52,15);
 if(rev)face(f,seat-.043*(1-rev),-.355,.574,.086*rev,.005,rev>.89?0xfa4b28:accent,15);
 readout(f,travel.engine?['COMFORT','SPORT','TRACK'][cfg.performance]:'OFF',seat,-.369,.571,.0021,ivory);
 const end=seat+trafficSide()*.218,yy=-.35+travel.stalk*.039;
 cabinLine(f,seat,-.376,end,yy,.443,.014,coal,13);
 f.box(end,yy-.015,.425,.049,.033,.034,midGray,13);
 for(const d of [-1,1]){
  const x=d*player().w*.45,h=.126-travel.window*.446;
  f.box(x,h,.028,.009,.009,.714,0x869ba8,14);
  if(cfg.ambient&&sceneEnv.dark>.28)f.box(x-d*.059,-.331,.019,.011,.006,.849,ambientTint(),15)
 }
 driverDisplay(f,accent,scale,v)
}
function driverDisplay(f,accent,scale,v){
 if(travel.info){
  pad(f,0,-.382,.606,.286,.16,.003,.014,0x091724,15);
  const lines=travel.info===1?['DRIVER',modes[cfg.drive],car.auto?autoProfile().name.toUpperCase():'MANUAL',cfg.windowOpen?'WINDOW OPEN':'WINDOW SHUT']:
   [['COMFORT','SPORT','TRACK'][cfg.performance],Math.round(v*scale)+(cfg.units?' MPH':' KMH'),Math.round(car.rpm)+' RPM',beamUp()?'HIGH BEAM':headlights()?'LOW BEAM':'LIGHTS OFF'];
  lines.forEach((label,i)=>readout(f,label,0,-.249-i*.034,.602,i?.00365:.0045,i?ivory:accent));
  return
 }
 const routeDir=(car.reverse?-1:1)*cos(car.angle)<0?-1:1;
 let old=[.069,-.371];
 for(let i=3;i<=174;i+=3){
  const s=car.s+routeDir*i;
  const p=[.069+clamp((center(s)-center(car.s)-dx(car.s)*routeDir*i)*routeDir*.00075,-.061,.061),-.371+i*.0008];
  cabinLine(f,...old,...p,.609,.0037,accent);old=p
 }
 f.m.tri(f.p(.06,-.358,.607),f.p(.078,-.358,.607),f.p(.069,-.334,.607),ivory,4);
 pad(f,-.073,-.3795,.606,.142,.157,.001,.015,0x0a131e,15);
 readout(f,['INDIA','GHATS','THAR','KONKAN','NYC','LADAKH'][cfg.world],-.073,-.262,.605,.0039,accent);
 readout(f,(car.trip*.001*scale).toFixed(1)+(cfg.units?' MI':' KM'),-.073,-.301,.605,.0033);
 readout(f,times[Math.round(skyTime())%4].toUpperCase(),-.073,-.34,.605,.0027,0xa6bfce)
}
function cockpit(local){
 const key=[cfg.model,bodyColor(),truckView(),trafficSide(),cfg.units,cfg.mirrors,cfg.ambient,cfg.ambientColor].join('/');
 if(shellKey!==key){shellKey=key;makeShell(new Frame(cabinShell,0,0,0));mirrorStems(new Frame(cabinShell,0,0,0));cabinShell.upload()}
 const f=new Frame(controls3D,0,0,0);
 livePanel(f);wheelAssembly(controls3D);glassWeather(f);sideRain(f);
 controls3D.upload(true);
 const e=sceneEnv,y=car.heading,c=cos(y),s=sin(y),sun=[c*e.sun[0]-s*e.sun[2],e.sun[1],s*e.sun[0]+c*e.sun[2]];
 // Local camera and global scene share axes, lens and horizon.
 uniforms(sceneP,{...e,...local,sun,cabin:1,head:0,city:0,car:[0,0,0],shadowFocus:[0,10000,0],fog:0});
 gl.clear(gl.DEPTH_BUFFER_BIT);
 cabinShell.draw();controls3D.draw()
}
