'use strict';
// An endless Manhattan-inspired avenue. Each 96 m tile runs from one intersection to the next.
const districts=['SoHo','Flatiron','Midtown','Theater District','Upper West Side'];
function district(id){return mod(floor(id/6),districts.length)}
function cityEdge(m,s,d,pt,strip){
 const off=mod(s,section),x=width+3.75,cross=off<8||off>=88;
 strip(d*width,d*x,0x40454b,.005,1);
 if(cross){
  strip(d*x,d*85,0x41454b,.004,1);
  if(off===0||off===92){
   const t=off===0?s+.08:s+3.81;
   m.quad(pt(t,d*x,.019),pt(t,d*80,.019),pt(t+.11,d*80,.019),pt(t+.11,d*x,.019),0xe6c477)
  }
  return
 }
 const curb=(k,y,z)=>pt(z,d*(x+k),y);
 m.quad(curb(0,0,s),curb(0,.19,s),curb(0,.19,s+4),curb(0,0,s+4),0x868c90);
 strip(d*x,d*(x+.32),0xc6c3bc,.19);
 strip(d*(x+.32),d*(x+10),cfg.weather===4?0xd4d5cd:0xaba9a4,.177,2);
 m.quad(curb(.32,.185,s),curb(6,.185,s),curb(6,.185,s+.032),curb(.32,.185,s+.032),0x64676a);
 if(off===8||off===84){
  const z=off===8?s:s+4;
  m.quad(curb(0,0,z),curb(0,.19,z),curb(8,.19,z),curb(8,0,z),0x8d8b84);
  // Broad ladder markings, with a stop line on the approaching side.
  for(let a=.31;a<x-.43;a+=1.02)strip(d*a,d*(a+.5),0xe7e4d9,.027);
  const line=off===8?s+4.6:s-.98;
  if(d===(off===8?-1:1))m.quad(pt(line,d*.6,.028),pt(line,d*x,.028),pt(line+.4,d*x,.028),pt(line+.4,d*.6,.028),0xeceadf);
  return
 }
 strip(d*(x-.22),d*(x-.11),0xefb741,.018);
 if(off===16||off===48||off===80){
  let f=new Frame(m,roadX(s,d*(x+.47)),rise(s),s,Math.atan(dx(s)));
  f.box(0,.18,0,.165,8.64,.165,0x46535a);
  f.box(0,.18,0,.38,.64,.38,0x333f43);
  f.box(-d*1.57,8.72,0,3.24,.14,.13,0x627079);
  f.box(-d*3.12,8.6,0,1.03,.19,.44,0x293b45);
  f.box(-d*3.12,8.56,0,.95,.06,.39,0xffe4a7,12)
 }
}
function cityMedian(m,s,pt,strip){
 const u=mod(s,section);
 if(u<12||u>=84)return;
 for(let d of [-1,1]){
  strip(.48*d,.59*d,0xf3c248);
  m.quad(pt(s,.46*d),pt(s,.46*d,.22),pt(s+4,.46*d,.22),pt(s+4,.46*d),0x929595);
  if(u%12===0)strip(4.13*d,4.26*d,0xf4f1e7)
 }
 strip(-.46,.46,0xadaeaa,.22);
 if(u===12||u===80){
  const z=u===12?s:s+4;
  m.quad(pt(z,-.46),pt(z,.46),pt(z,.46,.22),pt(z,-.46,.22),0x87888b);
  let f=new Frame(m,center(z),rise(z),z,Math.atan(dx(z)));
  f.box(0,.2,0,.118,1.04,.118,0x343b40);f.box(0,1.03,0,.46,.36,.095,0xffb922,12)
 }
}
function tower(m,x,z,w,l,h,style,r,base=-5.1){
 let f=new Frame(m,x,base,z),concrete=[0x8e614e,0xb79374,0x875e54,0xb7a798],cool=[0x284760,0x4e7386,0x647987,0x324557,0x8798ab];
 const color=style===0?concrete[floor(r()*4)]:cool[floor(r()*5)];
 const mat=style===0?10:9;
 let tiers=style===2?3:style===0?1:2,y=0;
 for(let i=0;i<tiers;i++){
  let height=tiers===1?h:i===0?h*.73:tiers===2?h*.27:i===1?h*.18:h*.09;
  f.box(0,y,0,w,height,l,color,mat);
  y+=height;
  f.box(0,y-.37,0,w+.42,.52,l+.42,style===0?0xbea99a:0x435263);
  if(style===2)f.box(0,y+.16,0,w+.17,.26,l+.17,0xfdce81,12);
  w*=.74;l*=.74
 }
 if(style===2){
  f.box(0,y,0,w*.46,4,l*.46,0xabbec6);
  f.box(0,y+4,0,1.52,5,1.52,0xc2a674,12);
  f.box(0,y+9,0,.43,13,.43,0xcbd6df);
  f.box(0,y+22,0,.64,.79,.64,0xff5446,4)
 }else if(style===0){
  f.box(0,y,0,4.5,1.72,5.4,0x676362);
  if(r()<.57){
   let x=w*.27;
   for(let i=0;i<10;i++){
    let p=(j,t)=>[x+1.59*cos(j*TAU/10),y+t,1.59*sin(j*TAU/10)];
    f.quad(p(i,2),p(i,5.3),p(i+1,5.3),p(i+1,2),tone(0x795445,.83+.19*sin(i)));
    m.tri(f.p(...p(i,5.3)),f.p(...p(i+1,5.3)),f.p(x,y+6.8,0),0x303844)
   }
   for(let d of [-1,1])f.box(x+d, y,0,.25,2,.25,0x26262a)
  }
 }else f.box(0,y,0,w*.61,2,l*.63,0x444957)
}
// Lit blade signs use merged horizontal strokes instead of separate bulbs.
const cityFont={
 '0':'0e11131519110e','1':'040c040404040e','2':'0e11010204081f','3':'1e01010e01011e','4':'02060a121f0202',
 '5':'1f10101e01011e','6':'0e10101e11110e','7':'1f010204080808','8':'0e11110e11110e','9':'0e11110f01010e',
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',
 E:'1f10101e10101f',F:'1f10101e101010',H:'1111111f111111',I:'1f04040404041f',
 J:'0702020212120c',K:'11121418141211',L:'1010101010101f',M:'111b1515111111',
 N:'11191513111111',O:'0e11111111110e',P:'1e11111e101010',R:'1e11111e141211',
 S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',
 W:'11111115151b11',Y:'11110a04040404',Z:'1f01020408101f'
};
function cityWord(f,word,x,y,z,k,col,vertical=false){
 for(let i=0;i<word.length;i++){
  const glyph=cityFont[word[i]];
  if(!glyph)continue;
  for(let row=0;row<7;row++){
   let bits=parseInt(glyph.slice(row*2,row*2+2),16);
   for(let j=0;j<5;){
    if(!(bits&(16>>j))){j++;continue}
    let a=j;while(j<5&&(bits&(16>>j)))j++;
    let l=x+(a-2.5+(vertical?0:6*(i-(word.length-1)*.5)))*k,
        h=y+(3-row+(vertical?8*((word.length-1)*.5-i):0))*k;
    f.quad([l,h,z],[l+(j-a)*k,h,z],[l+(j-a)*k,h+k,z],[l,h+k,z],col,4)
   }
  }
 }
}
function intersection(m,z,id){
 const f=new Frame(m,center(z),rise(z),z,Math.atan(dx(z)));
 for(let side of [-1,1]){
  const x=side*(width+4.49);
  f.box(x,.16,0,.194,6.67,.194,0x525b5d);
  f.box(x,.16,0,.41,.68,.41,0x283138);
  f.box(x*.57,6.69,0,abs(x)*.89,.145,.14,0x535e64);
  for(let lane=0;lane<=cfg.lanes;lane++){
   const a=abs(lanePos(1,lane))*side;
   f.box(a,5.2,0,.55,1.47,.43,0xf1a316);
   f.box(a,5.25,-.23,.47,1.35,.05,0x23262b);
   for(let i=0;i<3;i++){
    const y=5.49+i*.425;
    f.box(a,y+.15,-.33,.38,.05,.29,0x171e24);
    oval(f,1,a,y,-.266,.164,.164,i===0?0x49ffbe:i===1?0x4e391e:0x521c12,i===0?4:0,12)
   }
  }
  f.box(x,2.52,0,.53,.65,.41,0xe59a20);
  f.box(x,2.58,-.216,.44,.52,.03,0x152027);
  for(let k=-1;k<=1;k++)f.box(x+k*.075,2.69,-.24,.049,.24,.02,0xff6f2f,4);
  // Pole-mounted street blades and a hydrant on opposite corners.
  let street='W '+(16+mod(id,58))+' ST',sx=x-side*1.27;
  f.box(sx,3.81,0,2.72,.62,.11,0x095643);
  cityWord(f,street,sx,4.073,-.066,.056,0xf9fff0);
  f.box(x+.72*side,.18,1.3,.32,.69,.32,0xa63829);
  f.box(x+.72*side,.59,1.3,.55,.16,.18,0xc6c4b9);
  f.box(x+.72*side,.86,1.3,.37,.095,.37,0x292f34)
 }
}
function shopfront(f,side,j,zone,id,r){
 const color=[0x153f38,0x702833,0x1b3247,0x743d24,0x223738,0x34323c][floor(r()*6)];
 const gold=r()<.6?0xffda9f:0xc6e6e9;
 const neon=[0xff477b,0x6ee5ee,0xffae47,0xc29bff,0x54e4c3,0xff5740][mod(id+j*2+side,6)];
 const x=-side;
 f.box(.08*x,0,0,.42,4.68,18.87,0x232930);
 for(let i=-3;i<=3;i++){
  const h=i===0?.19:.55;
  f.box(.34*x,h,i*2.62,.1,3.49-h,2.43,i===0?0x192c37:0x4a6571,6);
  f.box(.45*x,3.28,i*2.62,.12,.073,2.3,gold,12);
  if(i)f.box(.43*x,.58,i*2.62,.12,.23,2.32,0x424349)
 }
 f.box(.84*x,3.73,0,1.95,.65,19,color);
 f.box(1.82*x,3.69,0,.064,.085,19,zone===3?neon:gold,12);
 f.box(.28*x,4.56,0,.78,.26,19.1,0xb4b2ac);
 if(zone===3||j===1||j===3&&zone!==4){
  const words=[['CAFE','DELI','BAKERY','PIZZA'],['PARK','BOOKS','DINER','HOTEL'],['HOTEL','CAFE','DELI','NYC'],['LIVE','JAZZ','SHOW','NYC'],['DELI','CAFE','BOOKS','PIZZA']];
  let word=words[zone][mod(id+j+(side<0?1:0),4)],k=zone===3?.269:.168,h=word.length*8*k+.68;
  f.box(2.01*x,4.93,-8.18,2.07,h,.52,0x171e2c);
  for(let a of [-1,1])f.box(2.01*x+a,4.99,-8.18,.07,h-.12,.58,neon,4);
  cityWord(f,word,2.01*x,4.93+h*.5,-8.46,k,neon,true);
  for(let y of [5.12,4.7+h])f.box(.61*x,y,-8.18,1.4,.14,.21,0x444346)
 }
 if(zone===3){
  // Light boxes on the theatre facades.
  f.box(.27*x,7,1,.59,10.1,14.6,0x101c2a);
  for(let i=-6;i<=6;i++){
   const h=1.58+6.33*(.5+.5*sin(i*.55+id));
   f.box(.61*x,7.7,i+1,.11,h,.73,i%3?neon:0xffeeac,4)
  }
  f.box(.64*x,16.48,1,.14,.2,14.6,neon,4)
 }
}
function fireEscape(f,d){
 for(let j=0;j<4;j++){
  const y=7.1+3.55*j;
  f.box(-d*.74,y,0,1.49,.13,5.1,0x252a2d);
  f.box(-d*1.46,y+1,0,.075,.085,5.1,0x292829);
  for(let i=-3;i<=3;i++)f.box(-d*1.46,y,i*.823,.052,1.03,.055,0x2b3032);
  if(j===3)break;
  const a=j%2?1:-1;
  for(let i=0;i<9;i++)f.box(-d*.7,y+i*.394,a*(1.86-i*.43),.85,.094,.46,0x30363a);
  f.quad([-d*1.14,y,2*a],[-d*1.14,y+.2,2*a],[-d*1.14,y+3.75,-1.87*a],[-d*1.14,y+3.55,-1.87*a],0x252728)
 }
}
function cityBlock(m,start,id){
 const zone=district(id),edge=width+3.75,r=randomAt(id+58531);
 m.quad([-650,-3,start],[650,-3,start],[650,-3,start+96],[-650,-3,start+96],0x42464c);
 intersection(m,start+8.9,id);
 for(const d of [-1,1]){
  for(let j=0;j<4;j++){
   const z=start+19.5+j*19,base=rise(z),front=roadX(z,d*(edge+6.55)),f=new Frame(m,front,base,z);
   const brick=zone===0||zone===4||zone===1&&j!==1;
   const style=brick?0:mod(id*3+j+2*d,7)===0?2:1;
   const h=brick?23+floor(r()*6)*3.55:style===2?126+r()*62:47+r()**1.5*86;
   tower(m,front+10*d,z,20,18.96,h,style,r,base-.28);
   shopfront(f,d,j,zone,id,r);
   if(brick&&cfg.quality&&j%2===0)fireEscape(f,d);
   if(cfg.quality&&j%2===1)tower(m,front+d*(46+r()*9),z-9,31,34,56+r()*113,1,r,-3.1);
   if(cfg.quality&&j%2===(d>0?0:1)){
    let q=new Frame(m,roadX(z,d*(edge+1.39)),base,z);
    q.box(0,.19,0,1.57,.24,2.13,0x5e5953);
    if(zone!==3){
     tree(new Frame(m,q.x,base+.32,z),5.65+r(),r,cfg.weather===4?0xc9d8d9:cfg.season===2?0xaf5830:0x456f43,0)
    }else{
     q.box(0,.4,0,1.58,2.35,2.19,0x2c3746);
     q.box(0,2.7,0,1.81,.29,2.4,0x23624e);
     q.box(0,1,-1.1,1.37,1.41,.05,0xf5d49e,12)
    }
   }
   if(j===2){
    const q=new Frame(m,roadX(z+4,d*(edge+2.46)),rise(z+4),z+4);
    for(let x of [-1.12,1.12]){
     q.box(x,.18,0,.1,1.22,4.13,0x163f35);
     q.box(x,.17,-2,.129,2.38,.13,0x15392f);
     oval(q,1,x,2.57,-2.12,.23,.23,0x56da99,4,14)
    }
    q.box(0,1.63,-2,2.63,.72,.16,0x101b22);
    cityWord(q,'SUBWAY',0,1.94,-2.1,.061,0xf5f6ee)
   }
  }
 }
}
