'use strict';
// A repeating chain of built-up sections. Only traffic and weather change in real time.
const sector=s=>mod(floor(s/section),16);
// Keep both portals between optional toll plazas. A bore spans eleven tiles.
const tunnelStart=8*section,tunnelLength=11*section,tunnelPeriod=48*section;
const tunnelAt=s=>mod(s-tunnelStart,tunnelPeriod);
const inTunnel=s=>cfg.world<4&&tunnelAt(s)<tunnelLength;
const service=s=>cfg.world<4&&sector(s)===2&&!inTunnel(s);
const bay=s=>service(s)?clamp((36-abs(mod(s,96)-48))/18):0;
const lined=s=>inTunnel(s)||cfg.world===0&&[0,3,7,11,12,13].includes(sector(s))||[1,2,5,6,8,10,14].includes(sector(s));
const glyphs={
 A:'e11111f111111',B:'1e11111e11111e',C:'f1010101010f',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',
 G:'0f10101711110f',H:'1111111f111111',I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
 M:'111b1515111111',N:'11191515131111',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',
 S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',W:'11111115151b11',X:'11110a040a1111',
 Y:'11110a04040404',Z:'1f01020408101f',0:'0e11131519110e',1:'040c040404040e',2:'0e11010204081f',3:'1e01010e01011e',
 4:'02060a121f0202',5:'1f10101e01011e',6:'0e10101e11110e',7:'1f010204080808',8:'0e11110e11110e',9:'0e11110f01010e'
};
glyphs.C='0f10101010100f';
function letters(f,text,x,y,z,h,c=0xf5fff6){
 const u=h/7;
 for(let i=0;i<text.length;i++){
  let a=glyphs[text[i]];if(!a)continue;a=a.padStart(14,'0');
  for(let j=0;j<7;j++){
   const row=parseInt(a.slice(2*j,2*j+2),16);
   for(let k=0;k<5;k++)if(row&(16>>k)){
    let l=x+(6*i-3*text.length+k+.5)*u,r=l+u*1.04,b=y+(6-j)*u;
    f.quad([l,b,z],[l,b+u*1.03,z],[r,b+u*1.03,z],[r,b,z],c,4)
   }
  }
 }
}
function board(f,label,x,y,z,w,h,c){
 f.box(x,y,z,w,h,.1,c);
 f.box(x,y+.045,z-.06,w-.09,.035,.02,0xf4edcf);
 letters(f,label,x,y+h*.24,z-.072,min(h*.57,(w-.24)*1.14/label.length))
}
function localRoad(m,s,d=0){return new Frame(m,roadX(s,d),rise(s),s,Math.atan(dx(s)),grade(s))}
function indianTile(m,start){
 const i=sector(start),w=width,z=start+48,r=randomAt(start+70);
 const saffron=0xef7725,leaf=0x036148,stone=0xdfd1aa,iron=0x283e43;
 let f=localRoad(m,z);
 if(mod(start,10*section)===0&&!service(z)){
  let k=localRoad(m,start+32,-w-2.7);
  k.box(0,-.19,0,.73,1.16,.4,0xf4f1dc);k.box(0,.95,0,.74,.27,.41,0xffbf16);
  letters(k,'NH',0,.982,-.21,.18,iron);letters(k,String(mod(floor(start/1000)+48,999)),0,.55,-.21,.23,iron)
 }
 if(cfg.world===0)gujaratTile(m,start);
 if(cfg.world!==0&&mod(start,16*section)===0){
  let g=localRoad(m,start+68);
  for(let x of [-w-1.7,w+1.7])g.box(x,-.2,0,.22,7.56,.22,iron);
  g.box(0,6.91,0,2*w+3.62,.29,.28,iron);
  const route=['SURAT','PUNE','JAISALMER','RATNAGIRI'][cfg.world];
  board(g,mod(start,32*section)===0?'FUEL  170 M':route,-w*.48,5.65,-.3,6.46,1.69,leaf);
  board(g,'NH '+[48,48,11,66][cfg.world],w*.54,5.97,-.3,3,1.12,0x174170)
 }
 if(i===2){
  // Pump island on the left, with a drive-through lane inside the shoulder.
  for(let j=-16;j<=16;j+=4){
   const p=localRoad(m,z+j,-w-5.66);
   p.box(0,4.69,0,9.2,.42,4.52,0xfcf0da);p.box(0,5.1,0,9.26,.23,4.55,saffron);
   p.box(0,4.66,0,9.32,.08,4.57,0xffdd95,4);
   if(j%12===0){
    p.box(-.4,-.2,0,.36,5,.45,iron);p.box(1.5,4.6,0,2,.06,.42,0xffffef,4);
    p.box(0,-.02,0,1.28,.18,3.6,0xede1af);p.box(0,.15,0,.83,1.65,1.24,0xfcfaf7);
    p.box(0,.17,0,.87,.63,1.28,saffron);p.box(0,1.12,0,.85,.46,1.26,iron);
    p.box(.456,.67,.3,.06,.92,.085,black);p.box(.46,1.02,.21,.086,.21,.16,leaf)
   }
  }
  let q=localRoad(m,z-20,-w-5.9);
  board(q,'FUEL',0,4.01,-.6,3.76,1.12,0x176052);
  q.box(-.31,-.2,0,.26,4.45,.26,iron);
  market(localRoad(m,z+28,-w-13),'CHAI',saffron)
 }
 if(i===1||i===6||i===14){
  for(let j=-24;j<=24;j+=16){
   const k=localRoad(m,z+j,-w-11);
   market(k,['DHABA','CHAI','FRESH FRUIT','HOTEL'][(j+24)/16],[0xb74325,0x176e61,0x885026,0x355880][(j+24)/16]);
   for(let n=0;n<5;n++){
    k.box(4,.06,n*.86-2,.87,.57,.78,0x88532b);
    for(let a=0;a<3;a++)k.box(4,.63,n*.86-2+a*.21,.67,.19,.17,[0xfeb431,0x529631,0xd44532][n%3])
   }
  }
  for(let j=0;j<7;j++){
   let a=localRoad(m,start+10+j*12,w+13+r()*8),h=3+floor(r()*3)*3;
   a.box(0,-2,0,9,h+2,9,[stone,0xbd7852,0x87c1bf,0xedaf78][j%4]);a.box(0,h,0,9.45,.3,9.6,0xd2b78b);
   for(let b=1;b<h;b+=3)for(let d of [-3,0,3]){a.box(-4.53,b,d,.19,1.29,1.56,iron);a.box(-4.77,b+1.29,d,.8,.1,1.86,stone)}
   a.box(1,h+.3,2,1.55,1.63,1.55,iron)
  }
  if(i===6){
   let a=localRoad(m,z,w+8);
   a.box(0,-.5,0,6,5,7,stone);
   for(let j=0;j<13;j++)a.box(0,4.45+j*.49,0,5.9-j*.43,.52,5.9-j*.43,j%2?0xfdb960:0xe87232);
   a.box(0,10.8,0,.09,2.4,.09,iron);a.m.tri(a.p(0,13,0),a.p(1.6,12.63,0),a.p(0,12.1,0),saffron);
   for(let k of [-2,0,2])a.box(-3.04,0,k,.15,3.43,1.35,0x732a18)
  }
 }
 if(i===8||i===14){
  let k=localRoad(m,z,-w-6.7);largeVehicle(k,{type:1,w:2.55,l:8.2,c:0x922714,style:i%3},false);
  let a=localRoad(m,z+17,-w-6.4);
  saloon(a,0xc2c3b2,true,false,true,2);
  a.quad([-.8,.8,1],[.8,.8,1],[.8,1.87,1.8],[-.8,1.87,1.8],iron);
  let q=localRoad(m,z+8,-w-6);for(let d of [-1,1])for(let n=0;n<6;n++)q.box(d*(6-n)*.06,n*.1,0,.115,.12,.06,0xff4215,4)
 }
 if(i===10||i===5){
  const rail=i===10;
  f.box(0,6,0,99,1.21,rail?6:12,0x969384);
  for(let d of [-1,1]){
   f.box((w+5)*d,-1,0,2.5,7.2,5.6,0xa5a79e);
   f.box(0,7.18,d*(rail?3:6),99,.91,.23,0xdcd5bd);
   if(rail)f.box(0,7.22,d*1.02,99,.18,.14,iron)
  }
  // Carry the deck away from the road in both directions on graded approaches.
  const half=rail?3:6;
  for(const side of [-1,1]){
   for(const x of [28,45]) {
    f.box(x*side,-25,0,2.1,31,half*1.48,0x949993);
    f.box(x*side,5,0,3.86,1.1,half*1.94,0xbbbcb4)
   }
   const at=(i,k,h)=>f.p(side*(49.5+12*i),7.21-i*.91+h,k*half);
   for(let i=0;i<16;i++){
    const ribbon=(k,h,l,j,color)=>f.quad(
     [side*(49.5+12*i),7.21-i*.91+h,k*half],[side*(49.5+12*i),7.21-i*.91+j,l*half],
     [side*(61.5+12*i),6.3-i*.91+j,l*half],[side*(61.5+12*i),6.3-i*.91+h,k*half],color);
    ribbon(-1,0,1,0,0x717574);
    for(const k of [-1,1]){
     ribbon(k,0,k,.89,0xd4d6cd);
     ribbon(k,-1.24,k,0,0x969384);
     ribbon(k,-1.21,3.4*k,-12,0x797c61);
     ribbon(3.4*k,-12,3.4*k,-56,0x656a55);
     if(rail)ribbon(k*.34,0,k*.34,.18,iron)
    }
   }
   for(const k of [-1,1])m.quad(at(0,k,-1.21),at(0,k*3.4,-12),at(0,k*3.4,-56),at(0,0,-56),0x777967);
   f.box(side*49,-32,0,1.12,38.1,2*half,0x929690)
  }
  if(cfg.world!==0)for(let x=-42;x<=42;x+=14){
   if(rail){
    f.box(x,7.77,0,13.76,3.11,3.5,0x346298);f.box(x,10.84,0,13.82,.32,3.61,stone);
    for(let a=-5;a<=5;a+=2)f.box(x+a,9,0,1.19,1.03,3.55,0x142731)
   }else saloon(new Frame(m,...f.p(x,7.22,2),PI*.5),colors[abs(x/14)],false,false,false,0)
  }
 }
}
function market(f,name,c){
 f.box(0,-1,0,6,4.6,10,0xf2c990);f.box(3.05,0,0,.13,2.8,8.2,0x3a302b);
 f.box(.81,3.58,0,8.32,.26,10.61,c);
 for(let i=-5;i<=5;i++)f.box(4.41,3.21,i*.93,2.63,.22,.94,i%2?c:0xffefcf);
 for(let z of [-4.8,4.8])f.box(5,-.3,z,.13,3.6,.13,c);
 board(f,name,1.22,2.18,-5.14,6.22,1.41,c);
 for(let z of [-3,0,3]){f.box(4.32,2.91,z,.34,.24,.34,0xffcf73,4);f.box(4.39,.05,z,.17,.88,.17,0x473729)}
}

function motorwayStrip(m,s,pt){
 const w=width;
 if(cfg.world===0&&slipRoad(s))rampStrip(m,s,pt);
 if(service(s)){
  const land=(z,k)=>pt(z,-w-k,.033);
  m.quad(land(s,0),land(s,12),land(s+4,12),land(s+4,0),0x726f69,1);
  if(s%8===0)m.quad(land(s,1),land(s,1.14),land(s+4,1.14),land(s+4,1),0xffd078)
 }
 if(inTunnel(s)){
  for(const d of [-1,1])m.quad(pt(s,d*w,.013),pt(s,d*(w+3.91),.013),pt(s+4,d*(w+3.91),.013),pt(s+4,d*w,.013),0x555858);
  const v=(z,d,h)=>pt(z,(w+3.9)*d,h);
  const run=(a,b,y,h,c,mat=0)=>m.quad(v(s,a,y),v(s,b,h),v(s+4,b,h),v(s+4,a,y),c,mat);
  for(const d of [-1,1]){
   run(d,d,-.35,5.4,s%24?0x969995:0x747d80);
   run(d,d*.94,5.4,6.98,0x757a7b);
   run(d*.94,d*.72,6.98,8.07,0x535962);
   run(d*.72,d*.43,8.07,8.52,0x3e464e);
   run(d*.998,d*.998,.86,1.14,0xd89043,4);
   run(d*.998,d*.998,1.19,1.27,0xffedcc,4);
   run(d*.575,d*.575,7.92,8.15,0x1d282f);
   if(s%16===0){
    const lamp=localRoad(m,s+2,d*(w+3.9)*.575);
    lamp.box(0,7.88,0,.44,.13,3.8,0xffebb6,4);
    lamp.box(0,7.85,0,.73,.06,4.23,0xc6b585,4)
   }
   if(s%32===0)localRoad(m,s+1,d*(w+3.82)).box(0,.2,0,.13,3.83,.23,0x45525c)
  }
  run(-.43,.43,8.52,8.52,0x313640);
  if(s%192===48){
   const f=localRoad(m,s,-w-3.62);
   f.box(0,0,0,.32,3.06,2.4,0x263338);
   f.box(.17,0,0,.08,2.85,2.13,0x1b785a);
   f.box(.23,1.25,.65,.06,.09,.44,0xe7e8dc,4);
   f.box(.07,3.18,0,.36,.56,2.8,0x12cb81,4);
   f.box(.27,3.42,0,.06,.094,1.73,0xf5fff4,4);
   for(const j of [-1,1])f.box(.27,3.27,j*.8,.06,.34,.09,0xffffff,4)
  }
  if(s%96===24)for(const d of [-1,1]){
   const f=localRoad(m,s,d*2.3);
   f.box(0,7.9,0,.22,.65,2.7,0x484f56);
   for(let j=0;j<16;j++){
    const a=j*TAU/16,b=(j+1)*TAU/16;
    const p=(t,z,r=.61)=>[cos(t)*r,7.48+sin(t)*r,z];
    f.quad(p(a,-1.68),p(a,1.68),p(b,1.68),p(b,-1.68),j%2?0x949a9a:0x767f84);
    for(const z of [-1.68,1.68]){
     f.m.tri(f.p(0,7.48,z),f.p(...p(a,z)),f.p(...p(b,z)),0x111a22);
     f.quad(p(a,z*1.002,.15),p(a+.23,z*1.002,.54),p(b+.23,z*1.002,.54),p(b,z*1.002,.15),j%2?0x566066:0x202c33)
    }
   }
  }
  if(tunnelAt(s)===0||tunnelAt(s+4)===tunnelLength){
   const gate=localRoad(m,tunnelAt(s)===0?s:s+4);
   for(const d of [-1,1]){
    gate.box(d*(w+6.55),-3.5,0,5.38,13.52,4,0x888e8c);
    gate.box(d*(w+4.19),-.18,0,.61,6,4.12,0xbec4be);
    gate.box(d*(w+14),-4,0,10,11.8,4,0x707977);
   }
   gate.box(0,8.5,0,2*w+19,2.26,4,0x878e8c);
   gate.box(0,10.57,0,2*w+19.4,.4,4.43,0x424d52)
  }
 }
 if(s%48===0&&!inTunnel(s)&&!service(s)&&!slipRoad(s)&&(!hasTolls()||abs(nearPlaza(s)-s)>14)){
  const v=localRoad(m,s,-w-3.9);
  v.box(0,-.2,0,.14,8.2,.14,0x535f67);v.box(1.26,7.94,0,2.6,.1,.13,0x586167);v.box(2.46,7.82,0,.98,.14,.36,0xffedb6,16)
 }

}

// Render Indic scripts with the browser's font shaper and cache the runs, not a texture per sign.
const signRuns=new Map();
function routeText(f,text,x,y,z,w,h){
 if(!signRuns.has(text)){
  const cv=document.createElement('canvas');cv.width=240;cv.height=34;
  const ctx=cv.getContext('2d',{willReadFrequently:true});
  ctx.font='bold 22px "Nirmala UI", sans-serif';ctx.textBaseline='middle';ctx.fillText(text,1,16,236);
  const data=ctx.getImageData(0,0,240,34)?.data;
  const runs=[];let l=240,r=0,t=34,b=0;
  if(data)for(let j=0;j<34;j++)for(let i=0;i<240;i++){
   if(data[(j*240+i)*4+3]<100)continue;
   const a=i;while(i<240&&data[(j*240+i)*4+3]>=100)i++;
   runs.push([a,i,j]);l=min(l,a);r=max(r,i);t=min(t,j);b=max(b,j+1)
  }
  signRuns.set(text,{runs,l,r,t,b})
 }
 const {runs,l,r,t,b}=signRuns.get(text),k=min(w/(r-l),h/(b-t));
 for(const [a,end,j] of runs){
  const left=x+(a-(l+r)/2)*k,right=left+(end-a)*k,top=y+((b+t)*.5-j)*k;
  f.quad([left,top,z],[right,top,z],[right,top-k*1.04,z],[left,top-k*1.04,z],0xf8ffeb,4)
 }
}
function gantry(f,exit,index){
 const names=[['સુરત','सूरत','SURAT'],['વડોદરા','वडोदरा','VADODARA'],['ભરૂચ','भरूच','BHARUCH'],['નવસારી','नवसारी','NAVSARI']];
 const labels=names[mod(index,4)],x=-width*.53;
 for(const side of [-1,1])f.box(side*(width+2),-.42,0,.27,8.96,.27,0x555b60);
 f.box(0,8.02,0,width*2+4.4,.34,.26,0x5c6262);
 f.box(x,5.54,-.25,7.5,3.23,.24,0xf2eacf);f.box(x,5.61,-.39,7.36,3.09,.08,0x00664f);
 routeText(f,labels[0],x+.46,8.12,-.45,5.76,.72);
 routeText(f,labels[1],x+.46,7.16,-.45,5.76,.72);
 letters(f,labels[2],x+.46,5.95,-.45,.54);
 for(let i=0;i<=10;i++)f.box(x-2.88-(exit?i*.061:0),6.48+i*.105,-.45,.15,.14,.04,0xffffff,4);
 for(const d of [-1,1])for(let i=0;i<5;i++)f.box(x-2.88-(exit?.61:0)+i*.09*d,7.53-i*(exit?(d>0?.015:.12):.086),-.46,.14,.14,.04,0xffffff,4);
 board(f,exit?'EXIT':'NH 48',width*.54,6.68,-.28,3.3,1.49,exit?0x156546:0x164070)
}
const slipRoad=s=>cfg.world===0&&sector(s)>=11&&sector(s)<=13&&!inTunnel(s);
function rampOffset(s){
 const t=clamp((min(mod(s,1536)-1056,1344-mod(s,1536)))/125);
 return 3.58+21*t*t*(3-2*t)
}
function rampStrip(m,s,pt){
 // An access lane beyond the continuous safety rail. No crossing traffic on the main line.
 const p=(z,d,h=0)=>pt(z,-width-rampOffset(z)-d,h);
 const band=(a,b,c,h,mat)=>m.quad(p(s,a,h),p(s,b,h),p(s+4,b,h),p(s+4,a,h),c,mat);
 band(-2.14,2.14,0x4b5156,-.012,1);
 for(let d of [-1,1])band(d*1.89,d*1.98,0xffedc3,.018,17);
 if(s%8===0)localRoad(m,s,-width-rampOffset(s)-2.52).box(0,-.28,0,.16,1.16,.17,0xfce0a6);
 if(rampOffset(s)>7&&rampOffset(s)<15){
  const z=s+2;m.quad(pt(s,-width-3.81,.03),pt(s+.45,-width-3.81,.03),p(z+.45,-2.2,.03),p(z,-2.2,.03),0xe6dfc8)
 }
}
function gujaratTile(m,start){
 const i=sector(start),w=width;
 if(i===0||i===10)gantry(localRoad(m,start+(i===10?88:74)),i===10,2*floor(start/1536)+(i===10?1:0));
 if(i===12){
  const f=localRoad(m,start+48,-w-32);
  market(f,'DHABA',0x963a1c);
  for(let j=-1;j<=1;j++){
   const z=start+48+21*j;
   saloon(localRoad(m,z,-w-rampOffset(z)),colors[j+2],true,false,false,0)
  }
 }
 if(i===3||i===7||i===13){
  for(const side of [-1,1]){
   if(side<0&&i===13)continue;
   for(let j=0;j<24;j++){
    const z=start+j*4;
    const p=(s,d)=>[roadX(s,side*(w+d)),ground(s,side*(w+d))+.095,s];
    for(let k=0;k<11;k++){
     const a=6+k*2.85;
     m.quad(p(z,a),p(z,a+2.69),p(z+4,a+2.69),p(z+4,a),[0xa4ad46,0x808c36,0xc6a355,0x779132][(i+(k%2)+(j>11?1:0))%4],2)
    }
   }
   const q=localRoad(m,start+46,side*(w+18));
   q.box(0,-1,0,.7,7.3,.7,0x956647);
   q.box(0,6.1,0,3.8,2.7,3.8,0xdcc6a4);q.box(0,8.75,0,4,.3,4,0x8d6350);
   for(let j=-1;j<=1;j+=2)for(let k=-1;k<=1;k+=2)q.box(j*1.42,-1,k*1.42,.31,7.32,.31,0xbca47b)
  }
 }
}
function bridgeTraffic(m){
 const tile=floor(car.s/section);
 for(let id=tile-3;id<=tile+3;id++){
  const z=id*section+48,i=sector(z);
  if((i!==5&&i!==10)||inTunnel(z))continue;
  const f=localRoad(m,z),yaw=Math.atan(dx(z));
  if(i===5){
   for(const side of [-1,1])for(let j=0;j<7;j++){
    const x=side*(mod(clock*(13+side*2)+j*33+id,231)-115);
    const y=7.24-max(0,abs(x)-49.5)*.91/12;
    const carFrame=new Frame(m,...f.p(x,y,side*2.66),yaw+side*PI/2,abs(x)>49.5?-Math.sign(x)*side*.076:0);
    saloon(carFrame,colors[j],false,false,true,0)
   }
  }else{
   const head=mod(clock*21+id*27,412)-132;
   for(let j=0;j<10;j++){
    const x=head-14*j;if(abs(x)>135)continue;
    const o=new Frame(m,...f.p(x,7.28-max(0,abs(x)-49.5)*.91/12,0),yaw+PI/2,abs(x)>49.5?-Math.sign(x)*.076:0);
    o.box(0,.42,0,3.46,3.24,13.82,j?0x336c9e:0xdc742e);
    o.box(0,3.66,0,3.51,.24,13.87,0xded6bf);o.box(0,1.29,0,3.51,.22,13.82,0xffdb7d);
    for(let a=-5;a<=5;a+=2)o.box(0,1.79,a,3.52,1.03,1.31,0x182635);
    for(const a of [-4.4,4.4])o.box(0,0,a,2.29,.51,2.48,0x272523);
    if(!j)o.box(0,2.18,6.93,2.91,.98,.08,0x213639)
   }
  }
 }
}
