'use strict';
// Original vehicle profiles. Power and grip are game tuning, not manufacturer data.
const cretaId=8,truckId=10;
const fleet=[
 {name:'Suzuki Swift',ref:'Maruti Suzuki Swift',kind:'City hatchback',engine:'Petrol 4',l:3.85,w:1.75,h:1.52,r:.305,ax:1.207,acc:3.38,top:45,turn:1.12,pitch:.91,color:3,trim:'#ff7056'},
 {name:'BMW M4',ref:'BMW M4 Competition',kind:'Performance coupé',engine:'Twin-turbo 6',l:4.8,w:1.96,h:1.38,r:.36,ax:1.44,acc:7.6,top:72,turn:1.08,pitch:1.12,color:4,trim:'#ffdd44'},
 {name:'Audi RS7',ref:'Audi RS7',kind:'Sportback',engine:'V8',l:4.99,w:2,h:1.43,r:.378,ax:1.47,acc:7.3,top:74,turn:.96,pitch:.79,color:2,trim:'#ff6e55'},
 {name:'Honda City',ref:'Honda City 2017',kind:'Family sedan',engine:'Petrol 4',l:4.44,w:1.7,h:1.47,r:.319,ax:1.314,acc:3.95,top:51,turn:1.01,pitch:.96,color:0,trim:'#86cfff'},
 {name:'911 GT3',ref:'Porsche 911 GT3',kind:'Track coupé',engine:'Flat 6',l:4.55,w:1.94,h:1.288,r:.35,ax:1.28,acc:8.3,top:79,turn:1.17,pitch:1.29,color:3,trim:'#ff9d48'},
 {name:'Mahindra Thar',ref:'Mahindra Thar',kind:'Short-wheelbase 4×4',engine:'Turbo 4',l:3.91,w:1.89,h:1.87,r:.419,ax:1.24,acc:3.88,top:43,turn:.88,pitch:.66,color:5,trim:'#f9c36a'},
 {name:'Mahindra Scorpio',ref:'Mahindra Scorpio',kind:'Touring SUV',engine:'Turbo diesel 4',l:4.46,w:1.84,h:1.84,r:.36,ax:1.36,acc:4.12,top:46,turn:.84,pitch:.63,color:6,trim:'#e39d72'},
 {name:'Tata Punch',ref:'Tata Punch',kind:'Compact crossover',engine:'Petrol 3',l:3.83,w:1.74,h:1.59,r:.335,ax:1.23,acc:3.47,top:43,turn:1.07,pitch:.84,color:2,trim:'#80decf'},
 {name:'Hyundai Creta',ref:'Hyundai Creta',kind:'Compact SUV',engine:'Turbo 4',l:4.3,w:1.79,h:1.66,r:.352,ax:1.30,acc:4.85,top:52,turn:.95,pitch:.86,color:0,trim:'#83b5ff'},
 {name:'Tata Nano',ref:'Tata Nano',kind:'City hatchback',engine:'Petrol twin',l:3.16,w:1.51,h:1.69,r:.246,ax:1.15,acc:2.78,top:34,turn:1.05,pitch:1.03,color:7,trim:'#ffdc64'},
 {name:'Indian Truck',ref:'Indian Truck',kind:'Five-axle goods carrier',engine:'Heavy diesel 6',l:8.2,w:2.55,h:3.41,r:.421,ax:2.29,acc:2.28,top:30,turn:.88,pitch:.5,color:3,trim:'#ffb557'},
 {name:'BMW M5 CS',ref:'BMW M5 CS',kind:'Performance sedan',engine:'Twin-turbo V8',l:4.98,w:1.93,h:1.46,r:.363,ax:1.49,acc:8.1,top:84,turn:1.07,pitch:.95,color:0,trim:'#ff5c44'},
 {name:'Lamborghini Hurac\u00e1n',ref:'Lamborghini Hurac\u00e1n',kind:'Mid-engine supercar',engine:'V10',l:4.46,w:1.925,h:1.165,r:.343,ax:1.31,acc:9.12,top:90,turn:1.2,pitch:1.38,color:7,trim:'#ffad40'}
];
const paints=[['Alpine white',0xeaf0f4],['Titanium',0x969fa7],['Lagoon blue',0x1266bd],['Rosso',0xe42e23],['Solar yellow',0xf7c329],['Evergreen',0x206750],['Graphite',0x313944],['Tangerine',0xef6620]];
Object.assign(cfg,{model:1,paint:fleet.map(v=>v.color)});
function player(){return fleet[cfg.model]}
function bodyColor(id=cfg.model){return paints[cfg.paint[id]][1]}
const trimBlack=0x111820,polished=0xabb8be;
function poly(f,points,col,mat=0){
 const a=f.p(...points[0]);for(let j=2;j<points.length;j++)f.m.tri(a,f.p(...points[j-1]),f.p(...points[j]),col,mat)
}
function oval(f,axis,x,y,z,w,h,color,mat=0,n=28,inner=0){
 const p=(i,k)=>{let a=i*TAU/n,u=w*k*cos(a),v=h*k*sin(a);return axis===0?f.p(x,y+v,z+u):f.p(x+u,y+v,z)};
 for(let i=0;i<n;i++)f.m.quad(p(i,inner),p(i,1),p(i+1,1),p(i+1,inner),color,mat)
}
function alloy(f,d,x,y,z,r,style,lite=false){
 f=f.axle||f;
 if(f.driver)y+=travel.axles[z>0?0:1]+d*travel.axles[2];
 if((f.driver||f.npc)&&z>0){
  const old=f,hub=d*(x-.114),lock=f.driver?car.lock:f.npc.lock,c=cos(lock),s=sin(lock);
  f=Object.create(old);f.p=(a,b,t)=>old.p(hub+(a-hub)*c+(t-z)*s,b,z+(t-z)*c-(a-hub)*s)
 }
 let n=lite?14:36,m=f.m;
 const p=(a,k,o)=>f.p(d*(x+o),y+r*k*cos(a),z+r*k*sin(a));
 const band=(a,b,u,v,c,mat=0)=>{for(let j=0;j<n;j++){
  let s=TAU*j/n,t=TAU*(j+1)/n;
  m.quad(p(s,a,u),p(t,a,u),p(t,b,v),p(s,b,v),tone(c,.93+.11*cos(s)),mat)
 }};
 band(.94,1,-.245,-.207,0x15181b);band(1,1,-.207,-.047,0x17191c);band(1,.91,-.047,-.006,0x22252a);band(.91,.68,-.006,0,0x171a20);
 let R=style===5?.57:.745;
 band(.71,R+.012,0,.009,0x14181c);band(R,R-.045,.013,.012,polished);
 oval(f,0,d*(x+.003),y,z,r*(R-.035),r*(R-.035),0x202630,0,n);
 if(!lite){
  oval(f,0,d*(x+.005),y,z,r*.515,r*.515,0x575c5d,0,n,.36);
  for(let j=0;j<12;j++){let a=j*TAU/12;oval(f,0,d*(x+.007),y+r*.43*cos(a),z+r*.43*sin(a),.011,.011,0x202328,0,6)}
  f.box(d*(x+.008),y-.084,z-.138,.007,.17,.078,style===4?0xffb80e:0xc52520)
 }
 let spokes=[5,7,5,8,10,5,6,5,5,4,8,10,6][style],start=f.driver?car.rollWheel:f.npc?f.npc.roll:0;
 for(let j=0;j<spokes;j++){
  let a=j*TAU/spokes+start;
  for(let b of style===4||lite?[1]:[-1,1]){
   let out=a+b*(.166);
   m.quad(p(a-.15,.115,.022),p(a+.16,.115,.022),p(out+.065,R-.034,.014),p(out-.067,R-.034,.014),style===5?0x616972:0xb0bac2);
   if(!lite)m.quad(p(a-.08,.164,.023),p(a+.04,.164,.023),p(out+.027,R-.057,.015),p(out-.058,R-.057,.015),0x48525a)
  }
 }
 oval(f,0,d*(x+.024),y,z,r*.173,r*.173,0x141a20,0,16);
 oval(f,0,d*(x+.026),y,z,r*.162,r*.162,polished,0,16,.86)
}
function spare(f,L,y,r,col){
 for(let i=0;i<32;i++){
  let pt=(j,z)=>[r*cos(j*TAU/32),y+r*sin(j*TAU/32),z-L];
  f.quad(pt(i,-.34),pt(i+1,-.34),pt(i+1,-.06),pt(i,-.06),i%2?0x15191b:0x272e32)
 }
 oval(f,1,0,y,-L-.342,r,r,0x13171b);
 oval(f,1,0,y,-L-.345,r*.88,r*.88,col,5);
 oval(f,1,0,y,-L-.349,r*.81,r*.81,polished,0,32,.954);
 oval(f,1,0,y,-L-.352,r*.38,r*.38,trimBlack)
}
function bodyShape(id,f,color,lit,braking,sig,lite=false){
 const v=fleet[id],L=v.l/2,W=v.w/2,H=v.h,r=v.r,ax=v.ax;
 const boxy=id===5,tall=boxy||id>=6&&id<=10,coupe=id===1||id===4||id===12,track=id===4||id===12;
 const base=tall?.325:.185,belt=boxy?1.21:id===12?.827:tall?min(1.18,H*.65):track?.878:1.015;
 const roofA=[-1.42,-.82,-.81,-.87,-.45,-1.68,-1.6,-1.23,-1.44,-1.07,0,-.97,-.65][id],roofB=[.37,.27,.32,.33,.27,.46,.38,.32,.34,.27,0,.38,.21][id],
 rear=[-1.8,-1.69,-2.12,-1.56,-1.74,-1.85,-2.08,-1.76,-1.97,-1.47,0,-1.95,-1.79][id],nose=id===12?1.49:boxy?.986:track?1.19:1.18,topW=boxy?.895:tall?.805:track?.654:.724;
 const body=[];let N=lite?15:58;
 for(let i=0;i<=N;i++)body.push(-L+v.l*i/N);
 for(let z of [-ax,ax])for(let i=0;i<=(lite?6:16);i++)body.push(z+cos(PI*i/(lite?6:16))*(r+.043));
 body.sort((a,b)=>a-b);
 const arc=z=>max(0,1-(abs(z)-ax)**2/(r+.043)**2);
 const widthAt=z=>W*(.982+.021*arc(z)-(boxy?.048:.123)*Math.pow(abs(z/L),9));
 const high=z=>belt-(z>0?(boxy?.037:track?.212:.158):boxy?.01:.054)*Math.pow(abs(z/L),3);
 const low=z=>arc(z)>.00001?r+sqrt(arc(z))*(r+.046):base;
 let prev,profiles=[];
 for(let z of body){
  let w=widthAt(z),h=high(z),b=low(z),dz=clamp((z-nose)/(L-nose)),crown=track?.095*arc(z):.023;
  let side=[[.912,b],[.984,b+.052],[.998,mix(b,h,.37)],[1,mix(b,h,.79)],[.991,h-.031],[.962,h],[.896,h+.043+crown],[.72,h+.057+crown*.48],[.37,h+.067],[0,h+.07]];
  let section=side.map(([x,y])=>f.p(x*w,y,z));
  for(let j=side.length-2;j>=0;j--)section.push(f.p(-side[j][0]*w,side[j][1],z));
  if(prev)for(let j=0;j<section.length-1;j++){
   let k=min(j,section.length-2-j),shade=[.38,.62,.84,.75,.96,1.03,1,.99,1][k];
   f.m.quad(prev[j],prev[j+1],section[j+1],section[j],tone(color,shade),5)
  }
  profiles.push(section);prev=section
 }
 for(let e of [profiles[0],profiles.at(-1)])for(let j=0;j<9;j++)f.m.quad(e[j],e[j+1],e[17-j],e[18-j],tone(color,.83),5);
 f.box(0,base,-.02,W*1.72,.087,L*1.84,0x111821);
 // A swept glasshouse with trim, pillars and a convex roof.
 let stations=[rear,roofA,roofB,nose];
 function cabinPoint(j,d,t){
  let z=stations[j],up=j===1||j===2;
  return [d*W*mix(.903,up?topW:.885,t),mix(high(z)+.047,up?H-.047:high(z)+.058,t),z]
 }
 for(let j=0;j<3;j++){
  let a=j===1?0:.043;
  for(let i=0;i<12;i++){
   let edge=(station,k)=>{let u=k/6-1,p=cabinPoint(station,u,1);p[1]+=(1-u*u)*.054;return p};
   f.quad(edge(j,i),edge(j+1,i),edge(j+1,i+1),edge(j,i+1),j===1?(id===1||id===5?0x22272c:color):glass,j===1?5:6)
  }
 }
 const tail=braking?0xff3326:0xb60e1e,white=lit?0xffffe3:0xd3e8f4;
 for(let d of [-1,1]){
  const blink=sig===2||sig===d;
  const q=(j,t)=>cabinPoint(j,d,t);
  for(let j=0;j<3;j++)f.quad(q(j,0),q(j,1),q(j+1,1),q(j+1,0),glass,6);
   for(let j=0;j<3;j++){
    const A=q(j,1),B=q(j+1,1);
    let up=p=>[p[0]+d*.012,p[1]+.018,p[2]];
    f.quad(A,B,up(B),up(A),boxy||id===1?black:polished,5)
   }
  const edge=(a,b,c,w)=>{const off=p=>[p[0]+d*.006,p[1],p[2]];let k=(p,z)=>[p[0]+d*.012,p[1],p[2]+z];f.quad(off(a),off(b),k(b,w),k(a,w),c)};
  edge(q(0,0),q(1,1),id===5?black:color,boxy?.155:.128);
  edge(q(3,0),q(2,1),color,-.069);
  for(let z of id===0||id===3||id>=6&&id!==12?[-1.12,-.133]:[coupe?-.62:-.22]){
   const x=z<roofA?roofA+.029:z;
   edge([W*.905*d,high(x)+.04,x],[W*topW*d,H-.047,x],black,.068)
  }
  for(let i=0;i<16;i++){
    let p=(t,dy)=>{let z=mix(rear,nose,t/16);return [d*(W*.908),high(z)+.045+dy,z]};
    f.quad(p(i,0),p(i+1,0),p(i+1,.021),p(i,.021),id===1||id===5?black:polished)
   }
  f.box(d*(W+.045),belt+.087,nose-.27,.261,.107,.186,id===1?black:color,5);
  f.box(d*(W+.045),belt+.098,nose-.366,.194,.072,.021,0x243a42,6);
  f.box(d*(W+.086),belt+.116,nose-.172,.156,.021,.022,blink?0xff9b0c:polished,blink?4:0);
  if(!lite){
   for(let z of (coupe||id===5)?[-.71,.862]:[-1.04,-.17,.92]){
    let x=widthAt(z)*d;
    f.box(x*.996,base+.06,z,.009,max(.05,high(z)-base-.086),.009,tone(color,.48));
    if(z<.4)f.box(x,high(z)-.104,z+.13,.034,.035,.182,tone(color,.67),5)
   }
   f.box(d*W*.965,base-.043,0,.104,.088,(ax-r)*2,black);
   if(id>=6&&id<=8)f.box(d*W*.74,H+.004,-.56,.047,.054,1.97,polished)
  }
  if(!lite){
   let dz=boxy?.73:.56;
   for(let u=0;u<14;u++){
    let p=(i,k)=>{let z=mix(-ax-dz,ax+dz,i/14);return [d*(widthAt(z)+.003),high(z)-.134+k,z]};
    f.quad(p(u,.0),p(u+1,.0),p(u+1,.014),p(u,.014),tone(color,.5),5)
   }
   if(boxy){
    f.box(d*W*.994,.344,0,.157,.08,2*(ax-r),0x252d33);
    for(let z of (id===5?[.73]:[-.26,.753]))for(let h of [.65,1.04])f.box(d*(W-.006),h,z,.052,.055,.166,0x303c40)
   }
  }
  for(let z of [-ax,ax]){
   alloy(f,d,W+.014,r,z,r,id,lite);
   const n=lite?8:24;
   for(let j=0;j<n;j++){
    function lip(i,k){let a=PI*i/n;return [d*(W+.009),r+k*sin(a),z+k*cos(a)]}
    let R=r+.046;
    f.quad(lip(j,r*.973),lip(j,R),lip(j+1,R),lip(j+1,r*.973),tall?0x24292e:0x15191e);
    if(!lite)f.quad(lip(j,R),lip(j,R+.018),lip(j+1,R+.018),lip(j+1,R),tone(color,.9),5)
   }
  }
 }
 if(id>10)return signature(f,id,color,lit,braking,sig,L,W,high(L),high(-L),base);
 fascia(f,id,color,lit,braking,sig,L,W,high(L),high(-L),base,lite);
 if(track){for(let d of [-1,1])f.box(.43*d,.924,-1.92,.047,.395,.24,black);
 f.box(0,1.316,-1.943,1.91,.047,.32,black);for(let d of [-1,1])f.box(.934*d,1.26,-1.95,.036,.179,.36,black)}
 if(boxy)spare(f,L,.986,r*.93,id===5?0x272e32:color);
 if(!lite)f.box(0,H+.002,roofA+.19,.051,.048,.149,black)
}
function fascia(f,id,color,lit,brake,sig,L,W,H,B,b,lite){
 const suv=id===5,gt=id===4,rs=id===2,fort=id>=6&&id<9;
 const brakeCol=brake?0xff392d:lit?0xef1021:0xb30714;
 let Z=L+.015;
 const rect=(x,y,z,w,h,col,mat=0)=>f.box(x,y,z,w,h,.017,col,mat);
 const lampH=H-(suv?.225:gt?.073:.092);
 const gridH=suv?.476:fort?.35:id===1?.486:.257,gridW=suv?.94:gt?.64:id===1?.656:rs?1.04:fort?.984:.7;
 let gy=suv?H-.46:H-gridH-.037;
 if(!gt){
  rect(0,gy-.012,Z,gridW+.046,gridH+.027,polished);
  rect(0,gy,Z+.012,gridW,gridH,black);
  if(!lite)for(let j=-5;j<=5;j++){
   if(rs||fort){if(j%2===0)rect(0,gy+gridH*(j+5.25)/11,Z+.034,gridW,.012,fort?polished:0x455057)}
   else rect(j*gridW/11,gy+.012,Z+.034,id===5?.046:.012,gridH-.025,id===5?color:0x78878e)
  }
  if(id===1)rect(0,gy-.017,Z+.042,.046,gridH+.039,color)
 }
 rect(0,b-.034,Z-.049,W*1.71,.086,black);
 rect(0,b+.068,Z+.001,gt?1.51:.865,.128,black);
 rect(0,b-.021,-Z,W*1.68,.134,black);
 if(rs||gt)rect(0,B-.065,-Z-.039,1.48,.031,brakeCol,4);
 for(let d of [-1,1]){
  let turn=sig===d||sig===2,led=turn?0xffaa09:lit?0xffffed:0xe2edff;
  const strip=(z,y,x1,x2,y2,t,c,m=0)=>f.quad([d*x1,y,z],[d*x2,y2,z],[d*x2,y2+t,z],[d*x1,y+t,z],c,m);
  if(suv||gt){
   let rad=gt?.119:.147;
   oval(f,1,d*.694,lampH,Z+.011,rad+.024,rad+.023,black);
   oval(f,1,d*.694,lampH,Z+.02,rad,rad,led,4,30,.81);
   oval(f,1,d*.694,lampH,Z+.028,rad*.61,rad*.52,lit?0xfffaec:0x667884,lit?4:6);
   if(gt)rect(d*.68,lampH-.052,Z+.046,.168,.018,led,4)
  }else{
   let k=gridW*.5+.024;
   strip(Z+.021,lampH-.067,k,.848,lampH-.015,.126,black);
   strip(Z+.028,lampH-.034,k+.043,.822,lampH+.005,.027,led,4);
   for(let x of [.614,.736])strip(Z+.034,lampH-.024,x,x+.042,lampH+.06,.023,led,4)
  }
  const y=suv?.541:B-.136;
  strip(-Z-.013,y,.31,.857,y+.034,.139,0x29161e);
  strip(-Z-.052,y+.082,.335,.828,y+.108,.031,brakeCol,4);
  strip(-Z-.053,y+.026,.486,.829,y+.049,.025,turn?0xffae10:brakeCol,4);
  strip(-Z-.054,y+.05,.78,.83,y+.079,.036,turn?0xffa411:brakeCol,4);
  if(!lite){
   f.box(d*.855,y+.049,-Z+.105,.032,.046,.254,turn?0xff9707:brakeCol,4);
   rect(d*.641,b+.058,Z+.018,.294,.159,0x111820);
   for(let h of [.084,.123,.162])rect(d*.641,b+h,Z+.039,.254,.012,0x445259);
   if(!suv&&!gt)strip(Z+.04,b+.218,.484,.79,b+.259,.019,tone(color,.48),5);
   rect(d*.641,b+.081,Z+.046,.259,.021,0x697178);
   for(let k=0;k<(id===1||rs?2:1);k++){
    let x=d*((gt?.091:.664)-k*.128);
    oval(f,1,x,b+.041,-Z-.044,.073,.059,0x0d1116);
    oval(f,1,x,b+.041,-Z-.047,.073,.059,polished,0,22,.81)
   }
  }
 }
 if(!suv){
  rect(0,B+.032,-Z+.004,1.57,.038,id===1||rs?black:tone(color,.73));
  rect(0,B-.043,-Z-.054,.067,.048,polished)
 }
 // Sculpt the rear valance and boot lip, with a separate plate recess.
 if(!suv){
  const lip=B+.034;
  for(let d of [-1,1]){
   const shape=(x1,y1,x2,y2,x3,y3,x4,y4,z,c,m=0)=>f.quad([x1*d,y1,z],[x2*d,y2,z],[x3*d,y3,z],[x4*d,y4,z],c,m);
   shape(0,lip+.034,.775,lip+.034,.82,lip+.002,0,lip-.005,-Z-.063,gt||id===1?black:tone(color,.76),5);
   shape(0,b+.06,.79,b+.104,.81,b+.014,0,b-.027,-Z-.036,0x151b22);
   shape(.43,b+.164,.775,b+.193,.77,b+.164,.486,b+.138,-Z-.029,brake?0xff2821:0x8a0c15,brake?4:0);
   shape(.374,b+.204,.817,b+.242,.817,b+.235,.385,b+.193,-Z-.018,tone(color,.38));
   shape(.33,B-.161,.747,B-.135,.762,B-.148,.346,B-.178,-Z-.032,tone(color,.56));
   shape(.112,b+.34,.318,b+.34,.333,b+.126,.112,b+.126,-Z-.024,tone(color,.8));
   for(let i=0;i<3;i++)f.box(d*(.14+.11*i),b-.032,-L-.044,.024,.104,.112,black)
  }
  rect(0,b+.136,-Z-.032,.63,.203,tone(color,.56));
  rect(0,b+.145,-Z-.037,.611,.179,tone(color,.77));
  rect(0,B-.158,-Z-.043,.125,.024,polished);
  if(!gt)f.box(0,B+.115,[-1.79,-1.674,-2.102,-1.545,0,0,-2.08,-1.76,-1.97,-1.47,0,-1.95,-1.79][id],.51,.028,.041,brake?0xff2c25:0x4d191a,brake?4:0)
 }
 const y=suv?.356:b+.168;
 rect(0,y-.012,-Z-.049,.556,.158,black);
 rect(0,y,-Z-.062,.515,.132,0xf5eedb);
 if(!lite){
  let chars=['111100101101111','111001001101111','000000000000000','111101101101111',['001011001001111','110001010100111','110001110001110','101101111001001','111100111001111','111100111101111','111001010010010'][id%7]];
  chars.forEach((g,i)=>{for(let j=0;j<15;j++)if(g[j]==='1')rect(-.17+i*.074+(j%3)*.017,y+.092-.017*floor(j/3),-Z-.079,.017,.018,black)})
 }
}
function chosenMesh(f,id,paint,lit,braking,signal){
 pendingModel=null;
 if(id===truckId&&!replacements.has(id)&&!builtCars.has(id)){
  largeVehicle(f,{type:1,w:2.55,l:8.2,style:0,c:paint,slow:braking,blink:signal},lit);return
 }
 shadow(f,id===truckId?1.53:1.13,fleet[id].l*.528);
 if(queueImported(f,id,paint,lit,braking,signal)){
  return
 }
 bodyShape(id,f,paint,lit,braking,signal);
}
function trafficDetail(f,t){
 let bus=t.type===2,auto=t.type===3,x=t.w*.5,z=t.l*.5;
 let face=auto?z+.04:bus?z+.068:z+.12;
 for(let d of [-1,1]){
  let side=d*x;
  f.box(side,auto?1.18:1.65,z-.44,.294,.056,.061,black);
  f.box(d*(x+.134),auto?1.14:1.54,z-.44,.114,auto?.18:.35,.134,0x253039);
  f.box(d*x*.86,.52,-z-.072,.073,.235,.036,0xf24e28,4);
  if(!auto){
   f.box(side,1.03,-.15,.098,.078,t.l-.4,0xffc456);
   f.box(d*(x-.038),.574,z+.072,.36,.078,.053,0xd6e5ee,4);
   for(let axle of [-t.l*.34,t.l*.33])alloy(f,d,x+.081,.427,axle,.428,5,true);
   if(!bus)alloy(f,d,x+.086,.427,-t.l*.34+1.003,.428,5,true)
  }else{
   f.box(side,1.13,-.159,.07,.718,.069,black);
   f.box(side,1.05,z-.218,.068,.825,.082,black);
   alloy(f,d,x+.06,.267,-.75,.266,5,true)
  }
 }
 if(auto){
  f.box(0,.58,z-.2,1.36,.577,.47,0x18754c,5);
  f.box(0,1.108,z+.06,1.33,.066,.07,black);
  f.box(0,1.738,z+.038,1.433,.169,.076,0xeba925);
  f.box(0,1.202,z+.07,.043,.531,.064,black);
  oval(f,1,0,.835,z+.074,.144,.144,0xfce4b6,4);
  for(let k=0;k<4;k++)f.box(0,.708+.068*k,-z-.043,.527,.029,.058,black)
 }else{
  f.box(0,.433,face,t.w+.052,.132,.127,0x3a4146);
  f.box(0,1.52,face,.069,bus?1.2:.82,.073,black);
  f.box(0,.603,face+.1,.471,.132,.045,0xffc533);
  for(let i=0;i<4;i++)f.box(0,.863+i*.074,face+.04,1.19,.034,.061,0x809096);
  if(bus){
   f.box(0,3.155,0,1.5,.158,3.25,0xd9d9ca);
   f.box(0,2.419,face,1.59,.274,.039,black);
   for(let j=0;j<19;j++)f.box((j-9)*.067,2.485,face+.036,.034,.076+sin(j)*.029,.02,0xffb32e,4);
   f.box(0,.918,-z-.04,1.15,.286,.068,0x3b4545);
   for(let i=0;i<4;i++)f.box(0,.961+i*.055,-z-.08,1.16,.013,.017,rim)
  }else{
   f.box(0,2.452,face,t.w+.095,.134,.32,0x216578);
   f.box(0,.87,-z-.049,2.36,2.155,.097,[0x9c5232,0x87969b,0x42617a,0xac7748][t.style]);
   for(let j=-2;j<=2;j++)f.box(j*.51,.87,-z-.115,.066,2.18,.069,j===0?polished:0xde9751);
   for(let k=0;k<4;k++)f.box(0,.99+k*.59,-z-.105,2.52,.06,.044,k===0?0xffc439:0x4f4c45)
  }
 }
}

// Original fascias and trim for the three native meshes.
function signature(f,id,paint,lit,brake,sig,L,W,H,B,b){
 const m=id===11,exotic=id===12;
 const red=brake?0xff3822:lit?0xf41416:0xa30912,led=lit?0xfffbdc:0xc1dae9;
 const F=L+.014,R=-F;
 const bar=(x,y,z,w,h,c,g=0)=>f.box(x,y,z,w,h,.024,c,g);
 const line=(x,y,z,u,v,w,c,g=0)=>{
  let a=atan2(v-y,u-x),p=-sin(a)*w/2,q=cos(a)*w/2;
  f.quad([x+p,y+q,z],[u+p,v+q,z],[u-p,v-q,z],[x-p,y-q,z],c,g)
 };
 for(let z of [F,R]){
  bar(0,b-.031,z,1.77,.109,black);
  bar(0,b+.046,z,1.48,.105,0x1c2329)
 }
 bar(0,B-.213,R,1.61,.227,exotic?black:tone(paint,.74));
 bar(0,B-.35,R-.026,.51,.129,0xf2f3e8);
 bar(-.227,B-.35,R-.043,.041,.129,0x004287);
 for(let i=0;i<9;i++)bar(-.162+i*.044,B-.327,R-.043,.02,.055,black);
 bar(0,H-.288,F,1.64,.28,black);
 if(exotic){
  for(let i=0;i<8;i++)f.box(0,.917+i*.031,-1.63+i*.118,1.31-i*.035,.046,.10,0x172027);
  f.box(0,.819,-2.16,1.73,.038,.144,black);
  for(let i=-4;i<=4;i++)f.box(.162*i,b-.044,R,.027,.144,.28,black)
 }
 if(m)f.box(0,1.023,-2.44,1.48,.034,.125,black);
 for(let d of [-1,1]){
  const amber=sig===2||sig===d;
  if(m){
   bar(d*.204,H-.282,F+.016,.398,.255,polished);
   bar(d*.204,H-.268,F+.032,.365,.224,black);
   for(let j=1;j<=7;j++)bar(d*.048*j,H-.26,F+.052,.012,.197,0x434a51)
  }
  for(let z of [R,F]){
   const front=z===F,h=(front?H:B)-.126,k=front?1:-1;
   const lamp=front?led:red,glow=front?lit:brake||lit;
   bar(d*.625,h-.06,z+k*.02,.432,.154,0x171922);
   const strip=(a,y,b,v)=>line(d*a,h+y,z+k*.05,d*b,h+v,.033,lamp,glow?4:0);
   if(m){
    for(let x of [.438,.627]){strip(x,.038,x+.056,-.03);strip(x+.056,-.03,x+.185,-.03)}
    if(!front)strip(.38,.056,.822,.056)
   }else{
    strip(.425,-.016,.626,-.016);strip(.626,-.016,.822,.053);strip(.626,-.016,.79,-.076)
   }
   bar(d*.643,h-.057,z+k*.062,.321,.025,amber?0xffa417:0x62381b,amber?4:0);
   if(front&&cfg.fogLamps)bar(.617*d,b+.038,F+.055,.174,.042,0xffe4ab,4)
  }
  for(let x of [.495,.627]){
   oval(f,1,x*d,b+.088,R-.044,.062,.059,polished);
   oval(f,1,x*d,b+.088,R-.048,.05,.049,black)
  }
  if(exotic)poly(f,[[d*W,.186,.27],[d*(W+.016),.216,-.862],[d*(W+.016),.73,-.881]],black);
  else f.box(d*(W-.009),b+.01,0,.051,.055,1.98,polished);
  line(0,B-.185,R-.056,d*.09,B-.123,.027,polished)
 }
}
