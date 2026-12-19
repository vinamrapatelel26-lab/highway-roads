'use strict';
// Chainage s follows the centreline. Signed offsets stay local to the road.
// Alternate clockwise and anticlockwise semicircles with straight traverses.
const traverses=[120,96,78].map(arc=>{
 const ends=[144,144,94,160,86,108,168,152,70,142,102,134];
 let period=0;
 const legs=ends.map((start,i)=>{
  const run=start+ends[(i+1)%ends.length],at=period;
  period+=run+arc;
  return {run,start,at}
 });
 return {legs,period,r:arc/PI}
});
function passPlan(s,d=0){
 const {legs,period,r}=traverses[cfg.shape],cycle=floor((s+144)/period),offset=s+144-period*cycle;
 let i=legs.length-1;
 while(i>0&&offset<legs[i].at)i--;
 const {run,start,at}=legs[i],n=cycle*legs.length+i,u=offset-at,sign=n%2?-1:1;
 const a=max(0,u-run)/r,yaw=sign*(PI*.5-a);
 const x=sign*(min(u,run)-start+r*sin(a)),z=r*(2*n+1-cos(a));
 const apex=cycle*period+at+run-144+r*PI*.5;
 return {x:x+d*cos(yaw),z:z-d*sin(yaw),yaw,bend:u>=run?-sign/r:0,r,n,u,sign,run,apex}
}
function passGrade(s){
 return 43*sin(s*.00179-1.22)+6.8*sin(s*.0047+phase[1])+1.2*cos(s*.011)
}
function passVector(p,v){
 const c=cos(p.yaw),b=sin(p.yaw);
 return [v[0]*c+v[2]*b,v[1],v[2]*c-v[0]*b]
}
function passPoint(v){
 const p=passPlan(v[2],v[0]);return [p.x,v[1],p.z]
}
function passAim(s,d,z,target){
 const a=passPlan(s,d),b=passPlan(z,target);
 return wrapAngle(atan2(b.x-a.x,b.z-a.z)-a.yaw)
}
function bendLimit(s,dir,grip,corner,brake){
 const p=passPlan(s),ahead=p.bend?0:dir>0?p.run-p.u:p.u;
 return min(26,sqrt((p.r-3)*min(1,grip)*corner+2*brake*max(0,ahead-13)))
}
function passTile(id){
 const m=new Mesh(),start=id*section,rng=randomAt(id+25),snow=localWeather()===4;
 const rock=snow?0xc7c4be:0x9d7960,gravel=snow?0xe6eeee:0xc69c70;
 const edge=(s,d,h=0)=>passPoint([d,rise(s)+h,s]);
 for(let s=start;s<start+section;s+=2){
  const n=s+2,p=passPlan(s),turn=p.bend;
  const strip=(a,b,c,h=0,mat=0)=>m.quad(edge(s,a,h),edge(s,b,h),edge(n,b,h),edge(n,a,h),c,mat);
  strip(-width,width,snow?0x92989e:0x48494b,0,1);
  for(const side of [-1,1]){
   strip(side*(width-.28),side*(width-.15),0xeee6d4,.017,17);
   if(turn||s%10===0)strip(.03*side,.118*side,0xffcd5b,.019,17);
   const outer=turn&&turn*side<0;
   // Bank the verge down to the rock cut. Sink the bottom edge into the terrain.
   const a=side*width,b=side*6.8;
   m.quad(edge(s,a),edge(s,b,-.13),edge(n,b,-.13),edge(n,a),gravel,2);
   m.quad(edge(s,b,-.13),edge(s,side*10,-3.6),edge(n,side*10,-3.6),edge(n,b,-.13),rock,2);
   if(s%8===0){
    const o=passPlan(s,side*(width+1.65)),f=new Frame(m,o.x,rise(s),o.z,o.yaw,grade(s));
    f.box(0,-.18,0,.28,.89,.29,0xf7f1dc);f.box(0,.29,0,.3,.19,.31,0x252b30);
    f.box(0,.56,0,.3,.113,.31,0xff9531,17);
    if(outer){
     f.box(0,-.21,0,.25,1.02,5.89,0xb8a894);
     for(let j=-2;j<=2;j++)f.box(0,.58,j,.28,.23,.96,j%2?0x242527:0xf6be2d);
     if(s%24===0){
      f.box(0,.7,0,.087,1.28,.09,0x343634);f.box(0,1.55,0,1.32,1.13,.1,0x212225);
      for(let j=-4;j<=4;j++)f.box((abs(j)-2)*side*.145,2.04+j*.113,0,.37,.123,.129,0xffc120,17)
     }
    }
   }
   if(s%6===0&&rng()<.65){
    const f=new Frame(m,...edge(s,side*(5.95+rng()*.74),-.15),p.yaw),h=.12+rng()**2*.52;
    let prev;
    for(let j=0;j<=6;j++){
     const a=j*PI/3,x=h*cos(a),z=.72*h*sin(a);
     const pair=[f.p(x,-.18,z),f.p(x*.67+.09,h*(.59+.14*sin(a)),z*.68)];
     if(prev){
      m.quad(prev[0],pair[0],pair[1],prev[1],tone(rock,.71),2);
      m.tri(prev[1],pair[1],f.p(.05,h*.77,0),tone(rock,.88),2)
     }
     prev=pair
    }
   }
  }
  if(p.u===p.run-42){
   const f=new Frame(m,p.x,rise(s),p.z,p.yaw);
   for(const side of [-1,1])f.box(side*5.8,-.24,0,.114,6.8,.114,0x48322c);
   for(let j=0;j<29;j++){
    const x=j*.4-5.8,y=5.66+.024*x*x;
    f.quad([x,y,0],[x+.39,y+.018*x,0],[x+.35,y-.54,.18],[x,y-.61,.2],[0x27568e,0xf7f4df,0xb83724,0x167c52,0xffc336][j%5])
   }
   board(f,'HAIRPIN',-5.68,1.33,0,2.37,.78,0x135952)
  }

 }
 m.sectionId=id;return m.upload()
}

// The same world-space height field serves every straight and switchback.
// Project onto three neighbouring traverses, including the actual curved road.
function passLeg(n){
 const {legs,period,r}=traverses[cfg.shape],i=mod(n,legs.length);
 const {start,run,at}=legs[i];
 return {s:floor(n/legs.length)*period+at-144,start,run,r,sign:n%2?-1:1,z:n*2*r}
}
function stoneNoise(x,z){
 const i=floor(x),j=floor(z);
 const hash=(u,v)=>{
  let h=Math.imul(u,374761393)+Math.imul(v,668265263)+seed|0;
  h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296
 };
 x-=i;z-=j;
 return mix(mix(hash(i,j),hash(i+1,j),x*x*(3-2*x)),mix(hash(i,j+1),hash(i+1,j+1),x*x*(3-2*x)),z*z*(3-2*z))
}
function ease(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
function passSamples(z){
 const n=floor(z/(2*traverses[cfg.shape].r));
 return [n-2,n-1,n,n+1,n+2].map(passLeg)
}
function passGround(x,z,legs=passSamples(z)){
 const u=abs(x),noise=stoneNoise;
 const broad=noise(x*.013,z*.013),fine=noise(x*.056,z*.056);
 const warp=(broad-.5)*21+29*sin(z*.012+.013*x);
 let d=100,y=0;
 if(u<282){
  let total=0,bed=0,inside=0;
  for(const p of legs){
   const a=x*p.sign+p.start,b=z-p.z;
   let t=clamp(a,0,p.run),gap=hypot(a-t,b);
   if(a>p.run){
    const arc=abs(hypot(a-p.run,b-p.r)-p.r);
    if(arc<gap){gap=arc;t=p.run+p.r*atan2(a-p.run,p.r-b)}
   }
   const weight=(1-ease(74,96,gap))/(1+(gap/9)**3);
   const level=passGrade(p.s+t);
   if(gap<d){d=gap;bed=level}
   inside=max(inside,1-ease(.4*p.r,1.12*p.r,hypot(a-p.run,b-p.r)))
   total+=weight;y+=weight*level
  }
  // Honour the closest road height across the full tyre footprint, plus one grid cell.
  y=mix(bed,total?y/total:-65,ease(8,19,d))-.59+ease(8,28,d)*((broad-.49)*24+(fine-.5)*6);
  const lake=ease(38,171,u+warp)*(1-ease(-35,-12,y))*(1-inside);
  y=mix(y,-61+9*broad+3*fine,ease(10,32,d)*lake);
  y+=ease(9,28,d)*(inside*(7+5*fine)+2*(fine-.5));
  y=mix(y,-65+7*broad,ease(13,87,d))
 }
 // A low ochre moraine, a broken sandstone escarpment and a snow range.
 const a=u+warp,fold=noise((x+.35*z)*.008,z*.016);
 const crag=1-abs(2*noise(x*.026,z*.035)-1);
 const hills=-67+ease(229,415,a)*(48+51*fold+16*broad+6*crag);
 const ridge=1-abs(2*noise(.0039*x,.0036*z)-1);
 const erosion=abs(2*noise(.014*x+.002*z,.015*z+warp*.006)-1);
 const peaks=-68+ease(323,659,a)*(105+114*ridge+45*fold+18*crag+11*fine-19*erosion);
 const land=max(hills,peaks);
 return [u>281?land:mix(y,land,ease(208,281,u)),d]
}
// Normals use a row of shared samples on both edges, avoiding seams when streaming.
const passX=Array.from({length:241},(_,i)=>{
 const k=abs(i-120);return Math.sign(i-120)*(k<=72?k*3:216+(k-72)*6+.18*(k-72)**2)
});
let passIndex,backdrop=null;
function terrainBand(id){
 const m=new Mesh(),w=passX.length,N=32,z0=id*96;
 const rows=[],data=new Float32Array((N+1)*w*7);
 for(let j=-1;j<=N+1;j++){
  const z=z0+j*3,legs=passSamples(z);
  rows.push(passX.map(x=>passGround(x,z,legs)))
 }
 for(let j=0;j<=N;j++)for(let i=0;i<w;i++){
  const row=rows[j+1],l=max(0,i-1),h=min(w-1,i+1);
  const dx=(row[l][0]-row[h][0])/(passX[h]-passX[l]),dz=(rows[j][i][0]-rows[j+2][i][0])/6;
  data.set([passX[i],row[i][0],z0+j*3-origin,dx,row[i][1],dz,18],7*(j*w+i))
 }
 if(!passIndex){
  const indices=[];
  for(let j=0;j<N;j++)for(let i=0;i<w-1;i++){
   const a=j*w+i;indices.push(a,a+1,a+w,a+1,a+w+1,a+w)
  }
  passIndex=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,passIndex);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null)
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
 m.draw=()=>{
  gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);
  gl.drawElements(gl.TRIANGLES,N*(w-1)*6,gl.UNSIGNED_SHORT,0)
 };
 return m
}
function valleyView(s){
 const mid=floor(passPlan(s).z/96),radius=Math.ceil(max(950,farD)/96)+1;
 if(!backdrop){
  const banks=new Map(),water=new Mesh();
  backdrop={sectionId:-Infinity,banks,water,dispose(){
   water.dispose();for(const band of banks.values())band.dispose()
  },draw(){
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,passIndex);
   for(const [id,band] of banks){
    const dz=id*96+48-origin-sceneEnv.eye[2];
    if(!sceneEnv.vw||abs(dz)<sceneEnv.farD+60)band.draw()
   }
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);water.draw()
  }}
 }
 if(backdrop.mid!==mid||backdrop.radius!==radius){
  const {banks,water}=backdrop;
  backdrop.mid=mid;backdrop.radius=radius;
  for(const [id,b] of banks)if(abs(id-mid)>radius){b.dispose();banks.delete(id)}
  for(let j=mid-radius;j<=mid+radius;j++)if(!banks.has(j))banks.set(j,terrainBand(j));
  const a=(mid-radius)*96,b=(mid+radius+1)*96;
  water.quad([-750,-53,a],[750,-53,a],[750,-53,b],[-750,-53,b],0x197c92,19);water.upload()
 }
 return backdrop
}
