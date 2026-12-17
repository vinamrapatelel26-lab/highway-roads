'use strict';
// Forward-control goods carrier. Truck dimensions use the same eye-relative
// metres as the shared cabin. The shell and dial faces stay on the GPU.
const truckCab=(()=>{
 const red=0x8e3026,ox=0x421b18,teal=0x117e7c,cream=0xffdf9f,gold=0xd39a49;
 const rubber=0x17191b,steel=0xa59d8d,black=0x090f11,slate=0x293336;
 function brackets(f){
  const [x,y,z]=viewMount(0);
  f.box(x,y+.035,z+.016,.03,.122,.034,rubber,13);
  if(cfg.mirrors!==2)return;
  for(const d of [-1,1]){
   const [u,v,w]=viewMount(d);
   for(const s of [-1,1]){
    f.box(u-d*.086,v+s*.196,w,.218,.017,.025,steel,14);
    f.box(u-d*.165,v+s*.196-.014,w+.026,.046,.035,.105,rubber,13);
   }
   f.box(u,v-.196,w+.035,.021,.41,.027,coal,13)
  }
 }
 function flower(f,x,y,z,r){
  for(let i=0;i<8;i++){
   const a=i*PI/4;
   const p=(t,b)=>[x+cos(t)*r*b,y+sin(t)*r*b,z];
   f.quad(p(a,.12),p(a+.37,.58),p(a,1),p(a-.37,.58),i%2?0xf3bc41:0xede1b1,15)
  }
  ring3(f,x,y,z-.001,r*.24,r*.24,red,15,0,TAU,14)
 }
 function braid(f){
  // Two hanging scallops of marigolds above the windscreen.
  for(const side of [-1,1])for(let i=0;i<35;i++){
   const u=i/34,x=side*(.044+u*1.044),y=.254-.052*sin(PI*u);
   const color=[0xf28414,0xffbd24,0xf89a12,0xffb119,0xcb3721,0xc22417,0x318151][i%7];
   const p=(a,r,z)=>[x+r*cos(a),y+r*sin(a),z];
   for(let j=0;j<10;j++){
    const a=j*TAU/10,b=(j+1)*TAU/10,r=j%2?.017:.021;
    f.m.tri(f.p(x,y,.898),f.p(...p(a,r,.914)),f.p(...p(b,.038-r,.914)),tone(color,.88+.19*sin(a)),15)
   }
  }
 }
 function dial(f,x,y,r,rpm){
  const z=.747;
  ring3(f,x,y,z,r,r,black,15);
  ring3(f,x,y,z-.002,r,.006,steel,14);
  ring3(f,x,y,z-.003,r-.007,.0015,gold,15);
  const count=rpm?8:cfg.units?8:7;
  for(let i=0;i<=count*5;i++){
   const a=angle(i/(count*5)),major=i%5===0;
   const l=r*(major?.73:.806),h=r*.88;
   cabinLine(f,x+l*cos(a),y+l*sin(a),x+h*cos(a),y+h*sin(a),z-.004,major?.0027:.0014,rpm&&i>=30?0xff5031:cream,15);
   if(major)readout(f,String(i/5*(rpm?1:cfg.units?10:20)),x+r*.568*cos(a),y+r*.568*sin(a),z-.005,.00235,cream)
  }
  readout(f,rpm?'RPM X1K':cfg.units?'MPH':'KM/H',x,y-.021,z-.006,.00185,0xe9b479)
 }
 const angle=v=>PI*(1.25-clamp(v)*1.5);
 function shell(f){
  const seat=driverSeat(),trim=cfg.ambient?ambientTint():gold;
  f.box(0,.276,-.162,2.42,.08,2.35,ox,13);
  f.box(0,.231,.942,2.396,.109,.092,red,13);
  f.box(0,.231,.89,2.31,.009,.013,teal,15);
  f.box(0,.251,.89,2.31,.004,.013,gold,15);
  f.box(0,-1.23,-1.023,2.36,1.55,.1,slate,13);
  f.box(0,-1.18,-.014,2.4,.08,2.2,rubber,13);
  // Split screen, upright window surrounds and painted steel door cards.
  for(const d of [-1,1]){
   f.box(d*1.143,-.38,.996,.114,.68,.105,rubber,13);
   f.box(d*1.149,-.38,.943,.066,.68,.054,red,13);
   f.box(d*1.17,-1.13,-.02,.086,.82,2.11,red,13);
   f.box(d*1.152,-.329,-.026,.128,.039,2.081,rubber,13);
   f.box(d*1.106,-.373,-.026,.031,.037,2.073,teal,13);
   f.box(d*1.12,-.423,.315,.077,.023,.217,steel,14);
   f.box(d*1.12,-.57,.115,.185,.063,.665,ox,13);
   f.box(d*1.12,-1.039,.048,.06,.394,1.26,ox,13);
   for(let i=-5;i<=5;i++)f.box(d*1.09,-1.021,.048+.11*i,.032,.353,.069,red,13);
   f.box(d*1.11,-.622,.045,.05,.008,1.24,gold,14);
   f.box(d*1.164,-.33,-.45,.116,.644,.136,red,13);
   f.box(d*1.164,.197,-.04,.138,.099,2.075,rubber,13);
   pad(f,d*.53,-.941,-.496,.609,.994,.174,.091,ox);
   for(let i=-4;i<=4;i++)pad(f,d*.53+i*.059,-.86,-.408,.056,.843,.048,.022,red);
   f.box(d*.556,-.36,1.02,1.12,.062,.081,rubber,13)
  }
  f.box(0,-.31,.999,.048,.58,.071,rubber,13);
  f.box(0,-.31,.96,.023,.58,.018,steel,14);
  braid(f);
  // Enamel dashboard, rolled upper lip, pinstriping and storage tray.
  f.box(0,-1.14,.942,2.28,.78,.258,ox,13);
  pad(f,0,-.668,.9,2.287,.361,.163,.048,red);
  pad(f,0,-.335,.919,2.284,.051,.234,.024,slate);
  for(const [y,h,c] of [[-.353,.014,teal],[-.367,.004,cream],[-.514,.009,trim],[-.539,.015,teal],[-.546,.003,cream]])
   face(f,0,y,.811,2.28,h,c,15);
  const hand=Math.sign(seat);
  for(const side of [-1,1]){
   const x=side*.942;
   ring3(f,x,-.44,.806,.064,.064,steel,14);
   ring3(f,x,-.44,.804,.056,.056,black,15);
   for(let i=-3;i<=3;i++)face(f,x,-.44+i*.013,.801,.1-i*i*.003,.005,steel,14);
   flower(f,side*.812,-.441,.805,.048)
  }
  pad(f,-seat,-.5,.802,.49,.122,.032,.021,teal);
  pad(f,-seat,-.49,.782,.466,.104,.019,.013,ox);
  readout(f,'ALL INDIA',-seat,-.435,.77,.0055,cream);
  for(let d of [-1,1])flower(f,-seat+.156*d,-.437,.767,.039);
  // Chrome latch and cream double rule on the glovebox.
  for(const y of [-.576,-.659])face(f,-seat,y,.805,.509,.005,gold,14);
  pad(f,-seat,-.635,.791,.131,.044,.036,.012,steel,14);
  face(f,-seat,-.611,.771,.088,.009,rubber,13);
  // Side console. Reuse the functional navigator in a steel surround.
  const x=-hand*.046;
  pad(f,x,-.48,.766,.34,.209,.127,.028,coal);
  pad(f,x,-.466,.699,.311,.179,.018,.018,steel,14);
  pad(f,x,-.459,.688,.297,.165,.011,.014,0x0a1820,15);
  for(let i=-3;i<=3;i++){
   pad(f,x+i*.041,-.553,.774,.033,.057,.119,.006,coal);
   face(f,x+i*.041,-.511,.713,.017,.004,i===0?0xf74729:gold,15)
  }
  // A hooded instrument binnacle, with four corner mounting screws.
  pad(f,seat,-.465,.824,.586,.269,.12,.044,rubber);
  pad(f,seat,-.457,.766,.563,.246,.021,.034,steel,14);
  pad(f,seat,-.452,.754,.55,.234,.01,.027,0x111a1b,15);
  pad(f,seat,-.224,.762,.581,.036,.156,.017,slate);
  for(let d of [-1,1]){
   dial(f,seat+d*.116,-.351,.095,d>0);
   for(let t of [-1,1]){
    const x=seat+d*.248,y=-.335+t*.089;
    ring3(f,x,y,.745,.007,.007,steel,14,0,TAU,12);
    cabinLine(f,x-.003,y-.003,x+.003,y+.003,.744,.002,black,13)
   }
  }
  pad(f,seat,-.205,.808,.191,.094,.104,.021,rubber);
  face(f,seat,-.144,.754,.167,.039,0x0c1616,15);
  f.box(seat,-.717,.695,.12,.253,.131,coal,13)
 }
 function instruments(f){
  const seat=driverSeat(),v=travelSpeed()*3.6,scale=cfg.units?.621371:1;
  for(const d of [-1,1]){
   const x=seat+d*.116,y=-.351;
   const n=travel.engine?car.rpm:0;
   const a=angle(d<0?v*scale/(cfg.units?80:140):n/8000);
   indicatorLamp(f,d,seat,.753,-.144);
   cabinLine(f,x-.014*cos(a),y-.014*sin(a),x+.077*cos(a),y+.077*sin(a),.737,.0044,0xff4927,15);
   ring3(f,x,y,.735,.01,.01,steel,14,0,TAU,18);
   ring3(f,x,y,.734,.006,.006,rubber,13,0,TAU,16);
   readout(f,d<0?Math.round(v*scale):Math.round(n/10)*10,x,y-.045,.736,d<0?.0046:.0034,cream);
   const g=d*player().w*.45;
   f.box(g,.125-travel.window*.446,.028,.009,.009,.864,steel,14)
  }
  readout(f,gearName(),seat,-.322,.741,.0045,cream);
  readout(f,car.absActive?'ABS':car.auto?'AUTO':car.cruise?'CRUISE':travel.engine?'RUN':'OFF',seat,-.4,.741,.00286,car.absActive?0xff6837:cream);
  face(f,seat,-.265,.745,.107,.006,cfg.ambient?ambientTint():steel,15);
  const end=seat+trafficSide()*.277,yy=-.405+travel.stalk*.044;
  cabinLine(f,seat,-.454,end,yy,.607,.014,steel,14);
  f.box(end,yy-.018,.606,.068,.039,.038,rubber,13);
  const nav=new Frame(f.m,-Math.sign(seat)*.046,-.074,.07);
  driverDisplay(nav,cfg.ambient?ambientTint():cream,scale,v)
 }
 function wheel(m){
  const seat=driverSeat(),turn=car.lock*19,c=cos(turn),s=sin(turn);
  const f=new Frame(m,0,0,0);
  // 510 mm wheel, inclined column, the horn boss and all spokes turn as one.
  f.p=(x,y,z)=>{
   const a=x*c+y*s,b=y*c-x*s;
   return [seat+a,-.366+b*.690-z*.724,.519+b*.724+z*.690]
  };
  const rim=(u,v,extra=0)=>{
   const tube=.017+.0011*cos(42*u)+extra,r=.255+tube*cos(v);
   return [cos(u)*r,sin(u)*r,tube*sin(v)]
  };
  for(let i=0;i<120;i++){
   const a=i*TAU/120,b=(i+1)*TAU/120;
   const grip=abs(cos(a))>.82,band=i%60===14||i%60===16||i%60===44||i%60===46;
   for(let j=0;j<10;j++){
    const l=TAU*j/10,h=TAU*(j+1)/10;
    f.quad(rim(a,l),rim(b,l),rim(b,h),rim(a,h),band?gold:grip?(i%2?0x69291e:0x813225):0x201f1b,band?14:13)
   }
   if(grip)f.quad(rim(a,4,.001),rim(a+.034,4,.001),rim(a+.052,4.22,.001),rim(a+.018,4.22,.001),gold,15)
  }
  for(const theta of [.14,PI-.14,1.5*PI]){
   const arm=new Frame(m,0,0,0);
   arm.p=(x,y,z)=>f.p(x*cos(theta)-y*sin(theta),x*sin(theta)+y*cos(theta),z+.29*(.255-x));
   for(const side of [-1,1]){
    const p=(x,y,z)=>[x,y*side,z];
    arm.quad(p(.04,0,-.012),p(.244,0,-.012),p(.244,.016,-.012),p(.04,.047,-.012),0x393931,13);
    arm.quad(p(.04,.047,-.012),p(.244,.016,-.012),p(.244,.016,.014),p(.04,.047,.014),rubber,13);
    cabinLine(arm,.046,.041*side,.244,.013*side,-.013,.004,steel,14)
   }
   for(let j=0;j<3;j++){
    const r=.016-j*.003;
    ring3(arm,.099+j*.046,0,-.014,r,r,steel,14,0,TAU,20);
    ring3(arm,.099+j*.046,0,-.015,r-.003,r-.003,black,15,0,TAU,20)
   }
  }
  const push=keys.horn?.006:0;
  for(let i=0;i<48;i++){
   const a=i*TAU/48,b=(i+1)*TAU/48,p=(u,r,z)=>[r*cos(u),r*sin(u),z];
   f.quad(p(a,.051,.119),p(b,.051,.119),p(b,.083,.028),p(a,.083,.028),slate,13);
   f.quad(p(a,.083,.028),p(b,.083,.028),p(b,.074,.013),p(a,.074,.013),rubber,13)
  }
  ring3(f,0,0,.012,.074,.074,rubber,13);
  ring3(f,0,0,.01,.069,.006,steel,14);
  ring3(f,0,0,.001+push,.058,.058,keys.horn?red:ox,13);
  ring3(f,0,0,push,.056,.003,gold,15);
  for(const d of [-1,1])for(let i=0;i<3;i++)
   cabinLine(f,d*.021,.008-i*.008,d*(.046-i*.006),.013-i*.009,push-.002,.003,cream,15);
  readout(f,'HR',0,0,push-.003,.0048,cream)
 }
 return {shell,wheel,instruments,brackets}
})();
