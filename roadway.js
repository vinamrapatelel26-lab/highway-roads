'use strict';
// Four-lane sections have a raised central reservation. Traffic follows the selected world.
function hasTolls(){return !!(cfg.world!==4&&cfg.lanes&&cfg.tolls)}
const tollFirst=384,tollSpacing=1536;
const mod=(x,n)=>((x%n)+n)%n;
function trafficSide(){return cfg.world===4?1:-1}
function lanePos(dir,lane){return trafficSide()*dir*(cfg.lanes?(2.32+3.76*(cfg.lanes-lane)):width*.5)}
function nearestLane(dir,d){return clamp(Math.round((lanePos(dir,0)-d)*trafficSide()*dir/3.76),0,cfg.lanes)}
function roadOptions(){return ['Two lanes','Four lanes','Six lanes','Eight lanes'].slice(0,cfg.world===0?4:cfg.world===5?1:2)}
function laneSelector(el){
 if(!el)return;
 el.innerHTML=roadOptions().map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('');
 el.value=cfg.lanes;el.disabled=cfg.world===5
}
function islands(){return Array.from({length:cfg.lanes+1},(_,i)=>i===cfg.lanes?width+.03:4.2+i*3.76)}
function nextPlaza(s){return mod(tollFirst-s,tollSpacing)}
function nearPlaza(s){return s+nextPlaza(s+tollSpacing/2)-tollSpacing/2}
function tollSpeed(delta){
 const d=abs(delta);
 return d>130?Infinity:sqrt(4.2**2+2*3.45*max(0,d-10))
}
function applyToll(acc,dt){
 let delta=nearPlaza(car.s)-car.s,d=abs(delta);
 let cap=tollSpeed(delta);
 if(cfg.world===0){
  const lane=nearestLane(1,car.d),aligned=abs(car.d-lanePos(1,lane))<1.85;
  if(d<19&&aligned&&car.scan!==nearPlaza(car.s)){
   car.scan=nearPlaza(car.s);tap(960,.09,.14)
  }else if(d>48)car.scan=null;
  if(car.v*delta>0)cap=min(cap,sqrt(17.64+2*5.35*max(0,d-16)))
 }
 if(abs(car.v)>cap){let braking=-Math.sign(car.v)*min(24,(abs(car.v)-cap)/dt);return car.v>0?min(braking,acc):max(braking,acc)}
 if(abs(car.v)>=cap-.2&&car.v*acc>0)return 0;
 return acc
}
function divider(m,s,pt,strip){
 let end=s+4,zone=hasTolls()?abs(nearPlaza(s)-s):Infinity;
 for(let d of [-1,1]){
  strip(d*.64,d*.755,0xe9bd55);
  if(s%12===0||zone<36)for(let i=0;i<cfg.lanes;i++)strip(d*(4.13+i*3.76),d*(4.26+i*3.76),0xf9f4e7);
  m.quad(pt(s,d*.47),pt(end,d*.47),pt(end,d*.33,.56),pt(s,d*.33,.56),s%8?0x444c50:0xdcd9c8);
  if(s%12===0){
   let o=new Frame(m,roadX(s,d*.37),rise(s),s,Math.atan(dx(s)));
   o.box(0,.4,0,.12,.098,.16,0xf5ae25,4)
  }
  if(zone<35)strip(d*4.31,d*4.39,0xeab637)
 }
 strip(-.33,.33,0xb5b5aa,.56,0);
 if(zone>42&&s%8===0){
  let v=new Frame(m,center(s),rise(s),s,Math.atan(dx(s)));
  v.box(0,.53,0,.075,.74,.1,0x515b5a);
  v.box(0,.72,0,.114,.62,.35,0x3e6358)
 }
 if(zone>=42&&zone<=66&&s%8===0){
  for(let d of [-1,1])for(let k=0;k<3;k++){
   let a=s+k*.87,b=a+.18;
   m.quad(pt(a,d*.8,.022),pt(a,d*(width-.42),.022),pt(b,d*(width-.42),.022),pt(b,d*.8,.022),0xe7ddc5)
  }
 }
}
const signFont={T:'11111001000010000100001000010000100',O:'01110100011000110001100011000101110',L:'10000100001000010000100001000011111',P:'11110100011000111110100001000010000',A:'01110100011000111111100011000110001',Z:'11111000010001000100010001000011111',' ':'00000000000000000000000000000000000'};
function signText(f,text,x,y,z,size){
 let left=x-(text.length*6-2)*size*.5;
 for(let i=0;i<text.length;i++){
  let glyph=signFont[text[i]];
  for(let j=0;j<35;j++)if(glyph[j]==='1')f.box(left+(6*i+j%5)*size,y+(6-floor(j/5))*size,z,size*1.04,size*1.04,.036,0xf3fff4,4)
 }
}
function plazaTile(mesh,z){
 if(nextPlaza(z)!==0)return;
 let f=new Frame(mesh,center(z),rise(z),z,Math.atan(dx(z)),grade(z));
 f.box(0,5.32,0,2*width+3.1,.62,9.6,0xe8eaee);
 f.box(0,5.68,0,2*width+3.26,.26,9.71,0x176458);
 f.box(0,5.94,0,2*width+3.42,.102,9.82,0xf2ad31);
 f.box(0,5.19,-4.92,8.24,1.31,.26,0x075548);
 f.box(0,5.23,-5.08,8.12,.046,.07,0xd7eee9,4);
 f.box(0,6.4,-5.08,8.12,.046,.07,0xd7eee9,4);
 if(cfg.world===0)letters(f,'FASTAG',0,5.42,-5.1,.81,0xfffce0);
 else signText(f,'TOLL PLAZA',0,5.42,-5.08,.115);
 for(let d of [-1,1]){
  for(let lane=0;lane<=cfg.lanes;lane++){
   let x=lanePos(d,lane);
   f.box(x,4.41,-3.97*d,1.34,.91,.26,0x122324);
   for(let k=-2;k<=2;k++)f.box(x+k*.129,4.54+abs(k)*.103,-4.131*d,.14,.155,.072,0x3aff8f,4);
   f.box(x,4.68,-4.13*d,.14,.49,.07,0x3aff8f,4);
   for(let l of [-2,1.3])f.box(x,5.22,l,1.9,.11,.29,0xffffe0,4)
  }
  for(let x of islands().map(o=>o*d)){
   f.box(x,-.43,0,.62,.76,12.4,0xe4ae31);
   for(let t=-5;t<=5;t+=2)f.box(x,-.32,t,.635,.66,.95,0x222b30);
   for(let t of [-3.76,3.76])f.box(x,.28,t,.43,5.09,.52,0xc7d3d1);
   f.box(x,.3,0,.82,2.58,3.41,0x14746e);
   f.box(x,1.1,0,.87,1.24,3.49,0x102b38,6);
   f.box(x,2.76,0,1.17,.19,3.83,0xf8c150);
   f.box(x,.91,0,.92,.15,3.61,0xf8f5eb)
  }
 }
}
function gateArms(m){
 const z=nearPlaza(car.s);
 if(abs(z-car.s)>380)return;
 const f=new Frame(m,center(z),rise(z),z,Math.atan(dx(z)),grade(z));
 for(let dir of [1,-1])for(let lane=0;lane<=cfg.lanes;lane++){
  let x=lanePos(dir,lane),h=trafficSide()*dir,base=x+1.63*h;
  let dist=dir===1&&abs(x-car.d)<2.3?abs(z-car.s):Infinity;
  for(let t of traffic)if(t.dir===dir&&abs(t.d-x)<2.1)dist=min(dist,abs(z-t.s)-t.l*.5);
  let a=clamp((20-dist)/9)*1.49;
  f.box(base,1.32,-dir*.22,.22,.24,.09,dist<20?0x55ff83:0xff4526,4);

  f.box(base,.08,0,.23,1.13,.26,0xf4be47);
  let p=(t,v)=>[base-h*t*cos(a),1.1+t*sin(a)+v,0];
  for(let i=0;i<9;i++){let l=i*.316,r=l+.316;f.quad(p(l,0),p(r,0),p(r,.14),p(l,.14),i%2?0xe73728:0xf4efdf,4)}
 }
}
