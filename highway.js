'use strict';
// A repeating chain of built-up sections. Only traffic and weather change in real time.
const sector=s=>mod(floor(s/section),16);
const service=s=>cfg.world!==4&&sector(s)===2;
const inTunnel=s=>cfg.world!==4&&sector(s)===12;
const workOffset=s=>works(s)?.67*clamp((48-abs(mod(s,96)-48))/32):0;
const works=s=>cfg.world!==4&&sector(s)===9;
const bay=s=>service(s)?clamp((36-abs(mod(s,96)-48))/18):0;
const cameraPost=s=>mod(s-568,1536);
const lined=s=>[1,2,5,6,8,9,10,12,14].includes(sector(s));
const speedLimit=s=>cfg.world===4?60:works(s)?40:cfg.lanes?100:70;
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
 if(i%2===0&&!service(z)&&i!==12){
  let k=localRoad(m,start+32,-w-2.7);
  k.box(0,-.19,0,.73,1.16,.4,0xf4f1dc);k.box(0,.95,0,.74,.27,.41,0xffbf16);
  letters(k,'NH',0,.982,-.21,.18,iron);letters(k,String(mod(floor(start/1000)+48,999)),0,.55,-.21,.23,iron)
 }
 if([0,7,11,15].includes(i)){
  let g=localRoad(m,start+68);
  for(let x of [-w-1.7,w+1.7])g.box(x,-.2,0,.22,7.56,.22,iron);
  g.box(0,6.91,0,2*w+3.62,.29,.28,iron);
  const route=['SURAT','PUNE','JAISALMER','RATNAGIRI'][cfg.world];
  board(g,i===0?'FUEL  170 M':i===7?'DIVERSION':i===11?'TUNNEL':route,-w*.48,5.65,-.3,6.46,1.69,i===7?0x9a4815:leaf);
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
 if(i===5){
  let a=localRoad(m,start+84,-w-1.42);
  a.box(0,-.1,0,.15,4.35,.15,iron);a.box(0,3.66,0,.52,.51,.66,stone);a.box(0,3.74,-.35,.34,.31,.09,black);
  board(a,String(speedLimit(z)),0,1.66,-.2,1.44,1.11,0xba402c)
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
  for(let x=-42;x<=42;x+=14){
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
 if(service(s)){
  const land=(z,k)=>pt(z,-w-k,.033);
  m.quad(land(s,0),land(s,12),land(s+4,12),land(s+4,0),0x726f69,1);
  if(s%8===0)m.quad(land(s,1),land(s,1.14),land(s+4,1.14),land(s+4,1),0xffd078)
 }
 if(works(s)){
  const k=clamp((44-abs(mod(s,96)-48))/22),a=localRoad(m,s,-w+.24+k*.72);
  a.box(0,0,0,.44,.1,.44,black);
  for(let j=0;j<6;j++)a.box(0,.1+j*.107,0,.35-.051*j,.11,.35-.051*j,j===3?0xffffff:0xee5315,4);
  if(s%12===0){
   const b=localRoad(m,s,-w-1.85);
   b.box(0,0,0,1.87,.82,.42,0xffb329);
   for(let x of [-.67,-.22,.23,.68])b.box(x,.1,-.23,.19,.65,.04,black);
   b.box(0,.88,0,.18,.22,.18,0xff8c1c,4)
  }
  if(mod(s,96)===8)board(a,'40',-.97,1,-.38,1.25,1,0x9f311c)
 }
 if(inTunnel(s)){
  const v=(z,d,h)=>pt(z,(w+3.9)*d,h);
  for(let d of [-1,1]){
   m.quad(v(s,d,0),v(s,d,6.9),v(s+4,d,6.9),v(s+4,d,0),s%12?0x595750:0x424446);
   m.quad(v(s,d,6.9),v(s,d*.65,8),v(s+4,d*.65,8),v(s+4,d,6.9),0x363736);
   if(s%12===0)localRoad(m,s,d*w*.66).box(0,7.73,0,.48,.21,2.25,0xffd38c,4)
  }
  m.quad(v(s,-.65,8),v(s,.65,8),v(s+4,.65,8),v(s+4,-.65,8),0x27262a)
 }
 if(s%48===0&&!inTunnel(s)&&!service(s)&&(!hasTolls()||abs(nearPlaza(s)-s)>14)){
  const v=localRoad(m,s,-w-3.9);
  v.box(0,-.2,0,.14,8.2,.14,0x535f67);v.box(1.26,7.94,0,2.6,.1,.13,0x586167);v.box(2.46,7.82,0,.98,.14,.36,0xffedb6,16)
 }
 if([548,552,556].includes(mod(s,1536)))m.quad(pt(s,-w,.028),pt(s,0,.028),pt(s+.28,0,.028),pt(s+.28,-w,.028),0xf3ebcb)
}
