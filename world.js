'use strict';
const worlds=['Indian Highway','Western Ghats','Thar Desert','Konkan Coast','New York City','Ladakh'],seasons=['Spring','Summer','Autumn','Winter'],times=['Dawn','Day','Sunset','Night'],weather=['Clear','Overcast','Rain','Fog','Snow'];
const cfg={mirrors:2,tolls:false,cycle:true,cycleMinutes:12,horn:72,cretaMode:false,startAuto:false,lanes:1,transmission:0,exhaust:70,world:1,seed:'SURAT',shape:1,season:1,time:1,weather:0,density:34,cam:0,drive:0,lights:0,sensitivity:100,grip:100,cruise:80,quality:1,fov:61,units:0,preview:true,volume:42,engine:65,road:48,clicks:70,mute:false};
const tiles=new Map(), section=96;
let origin=0,seed=0,phase=[],width=4.15,farD=680;
function seedWorld(){
 seed=217303;for(const c of cfg.seed+cfg.world)seed=Math.imul(seed^c.charCodeAt(0),16777619);
 let r=randomAt(13);phase=Array.from({length:10},()=>r()*TAU);
 cfg.lanes=clamp(cfg.lanes|0,0,roadOptions().length-1);
 width=cfg.lanes?8.35+(cfg.lanes-1)*3.76:[4.65,4.05,4.3,4.05,4.55,4.1][cfg.world];clearTiles()
}
function randomAt(i){let n=Math.imul(i+119,2654435761)^seed;return ()=>{n=(n+0x6D2B79F5)|0;let t=Math.imul(n^n>>>15,1|n);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296}}
function clearTiles(){backdrop?.dispose();backdrop=null;for(let t of tiles.values())t.dispose();tiles.clear()}
// Grade and bend transitions are eased near the fixed toll canopy.
function alignPlaza(s,fn){
 if(!hasTolls())return fn(s);
 const z=nearPlaza(s),gap=s-z;
 if(abs(gap)>=48)return fn(s);
 const u=clamp((abs(gap)-13)/35);
 return mix(fn(z)+(fn(z+.5)-fn(z-.5))*gap,fn(s),u*u*(3-2*u))
}
function center(s){return cfg.world===5?0:alignPlaza(s,rawCenter)}
function rise(s){return cfg.world===5?passGrade(s):alignPlaza(s,rawRise)}
function rawCenter(s){
 const k=[.49,1,1.37][cfg.shape]*[.72,1,.88,1,.135][cfg.world];
 return k*(43*sin(s*.008431773+phase[0])+14*sin(s*.01792277+phase[1])+5*sin(s*.0294+phase[2])+74*sin(s*.003125914+phase[3]))
}
function rawRise(s){return [0.32,1,.56,.48,.055][cfg.world]*(6.4*sin(s*.009217373+phase[4])+2.7*sin(s*.023+phase[5])+14*sin(s*.004+phase[2]))}
function dx(s){return (center(s+.5)-center(s-.5))}
function grade(s){return (rise(s+1)-rise(s-1))*.5/hypot(dx(s),1)}
function roadX(s,d){return center(s)+d*hypot(dx(s),1)}
function ground(s,d){
 if(cfg.world>=4)return rise(s);
 if(cfg.world===0&&(slipRoad(s)||[5,10].includes(sector(s)))&&abs(d)>width+.6&&abs(d)<width+40)return rise(s)-min(.207,(abs(d)-width-.6)*.046);
 if(abs(d)>width+.6&&abs(d)<25&&lined(s))return rise(s)-min(.207,(abs(d)-width-.6)*.046);
 const a=max(0,abs(d)-width-.6);
 if(a<=4.5)return rise(s)-a*.046;
 if(cfg.world===3&&d<0)return max(-22,rise(s)-.207-(a-4.5)*.94);
 const ramp=clamp((a-4.5)/5);
 let k=[.19,1,.53,.87,0][cfg.world],v=.54+.29*sin(s*.021+d*.022+phase[2])+.20*sin(s*.037+d*.04+phase[5])+.29*cos(d*.033+phase[6]);
 return rise(s)-.207+ramp*k*min(a,100)*(v+(d>0?.18:-.21))*.69+max(0,min(1,(a-90)/130))*(cfg.world===2?14:33)*(1+.7*sin(s*.014+d*.01))
}
function tree(f,h,r,col,style){
 const m=f.m;
 f.box(0,0,0,h*.037,style===2?h*.91:h*.69,h*.042,0x584331);
 if(style===2){
  for(let i=0;i<13;i++){
   const a=i*2.4,k=h*(.26+r()*.21),dip=.13+r()*.23;
   const p=(l,t)=>f.p(k*l*cos(a)+t*sin(a),h*(.9+.13*sin(l*PI)-dip*l*l),k*l*sin(a)-t*cos(a));
   let c=tone(col,.79+r()*.5);
   for(let j=0;j<7;j++){
    let u=j/7,v=(j+1)/7,w=h*.051*sin(PI*(.1+u*.91));
    m.tri(p(u,-w*.21),p(v,0),p(u,w*.21),c,7);
    for(let d of [-1,1])m.tri(p(u,0),p(v+.058,w*d),p(v,0),tone(c,.86+r()*.22),7);
   }
  }
  return
 }
 if(style===1){
  for(let i=0;i<5;i++){
   let y=h*(.3+.125*i),w=h*(.226-.028*i),peak=f.p(0,y+w*1.79,0),last;
   for(let j=0;j<=12;j++){
    const a=j*TAU/12,rad=w*(j%2?.84:1.05);
    let p=f.p(cos(a)*rad,y+sin(a*3)*.14,sin(a)*rad);
    if(last)m.tri(last,p,peak,tone(col,.8+.19*cos(a)+r()*.13),7);last=p
   }
  }
  return
 }
 // Overlapping crowns with a central canopy and branches underneath.
 const near=abs(f.x-center(f.z))<45;
 const parts=near?9:4;
 for(let i=0;i<parts;i++){
  const a=i*2.4,dist=i===0?0:h*(.115+r()*.082),
  x=cos(a)*dist,z=sin(a)*dist,y=h*(i===0?.737:.548+r()*.235),
  w=h*(i===0?.237:.132+r()*.076),n=near?8:5;
  let lo=[],hi=[],top=f.p(x,y+w*1.06,z),base=f.p(x,y-.69*w,z);
  for(let j=0;j<n;j++){
   const ang=j*TAU/n,rad=w*(.83+.31*r());
   lo.push(f.p(x+cos(ang)*rad,y-w*(.15+.21*r()),z+sin(ang)*rad));
   hi.push(f.p(x+cos(ang+.18)*rad*.82,y+w*(.36+.29*r()),z+sin(ang+.18)*rad*.82));
  }
  for(let j=0;j<n;j++){
   let k=(j+1)%n,c=tone(col,.9+.1*cos(j*TAU/n)+r()*.19);
   m.tri(lo[j],lo[k],base,tone(c,.7),7);
   m.quad(lo[j],lo[k],hi[k],hi[j],c,7);
   m.tri(hi[j],hi[k],top,tone(c,1.12),7)
  }
 }
}
function hillColor(){
 return localWeather()===4?0xdfe7eb:cfg.world===2?0xd8aa72:[0x8aa855,0x7f994e,0xb29650,0x9fa898][cfg.season]
}
function makeTile(id){
 if(cfg.world===5)return passTile(id);
 let m=new Mesh(),start=id*section,r=randomAt(id),w=width,biome=cfg.world,grass=hillColor(),snow=localWeather()===4,asphalt=snow?0x8b9298:0x494a4c;
 const samples=[w,w+.65,w+2,w+4.5,w+5,max(15,w+6),24,40,62,90,130,175,230,310,430,620,860];
 // Interpolate the same surface used by the mesh, so trees follow steep slopes.
 function surface(s,d){
  let u=start+4*floor((s-start)/4),v=u+4,k=(s-u)*.25,side=Math.sign(d);
  let a=abs(d),j=samples.findIndex(n=>n>a),lo=samples[j-1],hi=samples[j];
  const at=z=>mix(ground(z,side*lo),ground(z,side*hi),(a-lo)/(hi-lo));
  return mix(at(u),at(v),k)
 }
 for(let s=start;s<start+section;s+=4){
 let end=s+4;
 const pt=(s,d,y=0)=>[roadX(s,d),rise(s)+y,s],
 strip=(a,b,c,y=.016,mat=17)=>m.quad(pt(s,a,y),pt(s,b,y),pt(end,b,y),pt(end,a,y),c,mat);
 strip(-w,w,biome===4&&!snow?0x3a4149:asphalt,0,1);
 if(biome!==4)motorwayStrip(m,s,pt);
 if(s%12===0)for(let d of (cfg.lanes?islands().slice(0,-1).flatMap(x=>[-x,x]):[0])){
  const p=localRoad(m,s,d);p.box(0,.018,0,.155,.036,.2,0xffefb8,17)
 }
 if(biome!==4&&mod(s,1536)===548)for(let j=1.5;j<9;j+=3){
  const ridge=localRoad(m,s+j);ridge.box(0,.004,0,w*2,.049,.29,0x939489,17)
 }
 if(cfg.lanes){if(biome===4)cityMedian(m,s,pt,strip);else divider(m,s,pt,strip)}
 else if(biome!==4||mod(s,section)>=12&&mod(s,section)<84){
  if(biome===4||biome===1||cfg.shape===2){strip(-.13,-.04,0xffe6af);strip(.04,.13,0xffe6af)}
  else if(s%12===0)strip(-.078,.078,0xf4f0e6)
 }
 for(let side of [-1,1]){
 if(biome===4){cityEdge(m,s,side,pt,strip);continue}
 strip(side*(w-.35),side*(w-.22),0xeee9d9);
 strip(side*w,side*(w+.63),snow?0xc4c9cd:0x968877,.004,2);
 const land=(s,d)=>[center(s)+side*(d+min(d,w+4.5)*(hypot(dx(s),1)-1)),ground(s,d*side),s];
 for(let j=1;j<samples.length;j++){
 let a=samples[j-1],b=samples[j],c=tone(grass,1+.09*sin(s*.04+a*.2)+.08*cos(a*.24+s*.025));
 if(a>90)c=blend(c,biome===2?0xb67a51:0x345b52,clamp((a-90)/170)*.8);
 if(biome===1&&side>0&&a>8&&a<60&&sin(.021*s+.13*a)>.12)c=blend(c,0x575648,(sin(.021*s+.13*a)-.12)*.45);
 m.quad(land(s,a),land(s,b),land(end,b),land(end,a),c,2)
 }
 if(biome===3&&side<0)m.quad([center(s)-5,-15,s],[center(s)-1100,-15,s],[center(end)-1100,-15,end],[center(end)-5,-15,end],0x219ba5,3);
 if(side===-1&&service(s))continue;
 let edge=w+3.75;
 {
 let q=(z,y)=>pt(z,side*edge,y);
 m.quad(q(s,.5),q(end,.5),q(end,.78),q(s,.78),0xb3bdba);
 m.quad(q(s,.78),q(end,.78),pt(end,side*(edge+.15),.78),pt(s,side*(edge+.15),.78),0xe2e2dd);
 let v=new Frame(m,roadX(s,side*edge),rise(s),s,Math.atan(dx(s)));v.box(0,-.2,0,.11,1,.12,0x616868);
 if(s%12===0)v.box(-side*.04,.53,0,.14,.19,.16,0xffc13a,17)
 }

 }
 }
 if(inTunnel(start)){m.sectionId=id;return m.upload()}
 if(biome!==4)indianTile(m,start);
 if(hasTolls())plazaTile(m,start);
 if(biome===4){cityBlock(m,start,id);m.sectionId=id;return m.upload()}
 const trees=([27,52,5,30][biome])*[.52,1,1.55,1.74][cfg.quality];
 for(let i=0;i<trees;i++){
 let side=biome===3?(i%6===0?-1:1):r()<.5?-1:1,s=start+r()*section,d=side*(w+5.7+(biome===3&&side<0?r()*3:r()**1.6*87));
 if(lined(s)&&abs(d)<(biome===0?w+40:29))continue;
 if(hasTolls()&&abs(nearPlaza(s)-s)<12&&abs(d)<w+7)continue;
 let h=4.9+r()*7.4,y=surface(s,d),x=center(s)+d+side*(w+4.5)*(hypot(dx(s),1)-1);
 const col=snow?0xafc6c3:biome===2?0x84793e:cfg.season===2?[0xba5924,0xda8d30,0x728039][i%3]:[0x537932,0x496d30,0x315c38,0x6a853e,0x345d31][i%5];
 if(abs(d)<36){
 let prev;let rad=min(abs(d)-w-.5,h*.33);
 for(let q=0;q<=8;q++){
 let ang=q*TAU/8,d2=d+cos(ang)*rad,s2=s+rad*sin(ang);
 let p=[center(s2)+d2+side*min(abs(d2),w+4.5)*(hypot(dx(s2),1)-1),ground(s2,d2)+.045,s2];
 if(prev)m.tri([x,y+.044,s],p,prev,tone(grass,.62),2);
 prev=p
 }
 }
 tree(new Frame(m,x,y-1.55,s),biome===2?h*.5+1:h+1,r,tone(col,.72+r()*.53),biome===3?2:biome===1&&i%4===0?1:0)
 }
 if(!lined(start)&&(biome===0||biome===3)){
 for(let j=0;j<(biome===0?4:1);j++){
 let s=start+r()*section,d=(biome===3?1:j%2?1:-1)*(w+10+r()*44),h=3+floor(r()*3)*3,f=new Frame(m,center(s)+d,surface(s,d)-2,s);
 f.box(0,0,0,8,h+2,6,[0xeee4c6,0xdfb781,0x95c6bd,0xf4d5a5][j]);f.box(0,h+2,0,8.5,.37,6.5,0xa6593c);for(let p=0;p<h;p+=3)for(let k of [-2,0,2])f.box(k,2.9+p,0,1.2,1.42,6.06,0x344957)
 }}
 // The final vertex range contains only grass blades. Omit it for distant tiles, mirrors and shadows.
 m.remoteCount=m.v.length/7;
 if(!lined(start))for(let j=0;j<([120,410,760,980][cfg.quality]);j++){
 const side=j%2?1:-1,s=start+r()*section,d=side*(w+.69+r()**2*10),x=center(s)+d+side*min(abs(d),w+4.5)*(hypot(dx(s),1)-1),y=surface(s,d)-.075,h=.18+r()*.52;

 let c=tone(grass,.69+r()*.59);
 for(let j=0;j<4;j++)m.tri([x-.046,y,s],[x+.052,y,s+.04],[x+(j-1.45)*.14,y+h*(j%2?.79:1),s+.13*sin(j)],c,2);
 if(j%13===0&&!snow&&biome!==2)m.tri([x-.1,y+h*.75,s],[x+.1,y+h*.77,s],[x+.12,y+h,s],j%3===0?0xffce52:0xffeacf)
 }
 m.sectionId=id;return m.upload()
}
function drawRoad(s,front){
 const list=cfg.world===5?[valleyView(s)]:[];
 const i=floor(s/section),range=cfg.world===5?max(17,Math.ceil(farD/35)):Math.ceil(farD/section);
 for(const [id,mesh] of tiles)if(abs(i-id)>range+1){mesh.dispose();tiles.delete(id)}
 for(let id=i-range;id<=i+range;id++){
 if(cfg.world!==5&&(id-i)*front[2]<-1.3&&abs(front[2])>.74)continue;
 if(!tiles.has(id))tiles.set(id,makeTile(id));list.push(tiles.get(id))
 }
 return list
}
