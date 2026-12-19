'use strict';
const $=id=>document.getElementById(id), canvas=$('view'),fx=$('fx'),ctx=fx.getContext('2d'),gl=canvas.getContext('webgl2',{alpha:false,antialias:true});
if(!gl){$('msg').hidden=false;$('msg').textContent='Enable hardware acceleration and WebGL 2 in your browser.';throw Error('WebGL2 unavailable')}
const {sin,cos,PI,abs,min,max,sqrt,atan2,hypot,floor}=Math,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,TAU=PI*2;
const rgb=c=>typeof c==='number'?[(c>>16)/255,((c>>8)&255)/255,(c&255)/255]:c,
tone=(c,s)=>rgb(c).map(v=>v*s),blend=(a,b,t)=>rgb(a).map((v,i)=>mix(v,rgb(b)[i],t));
function shader(type,src){const a=gl.createShader(type);gl.shaderSource(a,'#version 300 es\nprecision highp float;\n'+src);gl.compileShader(a);if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));return a}
function program(v,f){const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
const shadeSource=`
uniform vec3 sAxis,tAxis,shadowFocus,toLight;
vec3 lightSpace(vec3 position){
 vec3 q=position-shadowFocus;
 return vec3(dot(q,sAxis)/72.,dot(q,tAxis)/72.,-dot(q,toLight)/195.);
}
`;
const shadowP=program(shadeSource+`
layout(location=0) in vec3 pos;
void main(){gl_Position=vec4(lightSpace(pos),1.);}
`,`void main(){}`);
const sunDepth=gl.createTexture(),sunFrame=gl.createFramebuffer();
let shadowResolution=0,shadowView={};
function renderShadows(meshes,carPos,dir,sun){
 const size=(touchDrive?[768,1280,2048,2048]:[1024,2048,3072,4096])[cfg.shadows?cfg.shadows-1:cfg.quality];
 let l=[sun[0],max(.32,sun[1]),sun[2]],len=hypot(...l);
 l=l.map(v=>v/len);
 let a=hypot(l[0],l[2]),u=[l[2]/a,0,-l[0]/a],v=[-l[1]*l[0]/a,a,-l[1]*l[2]/a];
 let focus=carPos.map((x,i)=>x+dir[i]*33);
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 for(let axis of [u,v]){
  const x=dot(focus,axis),n=144/size,shift=Math.round(x/n)*n-x;
  focus=focus.map((p,i)=>p+axis[i]*shift)
 }
 shadowView={sAxis:u,tAxis:v,shadowFocus:focus,toLight:l};
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,sunDepth);
 gl.bindFramebuffer(gl.FRAMEBUFFER,sunFrame);
 if(size!==shadowResolution){
  shadowResolution=size;
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  for(let p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
  for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,sunDepth,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow map unavailable')
 }
 gl.viewport(0,0,size,size);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
 gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.4,2.5);
 gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);
 uniforms(shadowP,shadowView);
 for(let mesh of meshes)mesh.draw(true);drawImported(true);
 gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
}
const air=`
uniform vec3 sky,horizon,sun,light,eye,rightV,upV,front,car,beam,bore;
uniform float mountainSnow,landShift,routeOffset,city,studio,zoom,aspect,fog,dark,wet,head,gloss,brakes,cabin,rangeWet,farD,offsetX,offsetY;
vec3 atmosphere(vec3 dir){
 float h=clamp(dir.y*1.95,0.,1.);
 vec3 c=mix(horizon,sky,pow(h,.66));
 float s=max(dot(dir,sun),0.)*(1.-smoothstep(.28,.65,dark));
 return c+vec3(1.,.8,.52)*(.32*pow(s,12.)+.6*pow(s,270.)+smoothstep(.9994,.9996,s))*(1.-.78*wet);
}
float rand(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);}
`;
const skyP=program(`out vec2 uv;
void main(){uv=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(uv,1.,1.);}`,air+`
in vec2 uv;out vec4 col;
void main(){
 vec3 d=normalize(front*zoom+(uv.x-offsetX)*rightV*aspect+(uv.y-offsetY)*upV);
 vec3 c=atmosphere(d);
 if(studio>.5){
  float g=exp(-2.2*length((uv-vec2(offsetX,.01))*vec2(.93,1.32)));
  col=vec4(vec3(.036,.075,.097)+vec3(.32,.49,.55)*g,1.);
  return;
 }
 vec2 a=d.xz/max(.025,d.y+.04);
 float n=noise(a*1.7)*.55+noise(4.5*a)*.28+noise(10.*a)*.12+noise(26.*a)*.05;
 c=mix(c,horizon*1.04,smoothstep(.46-wet*.14,.76,n)*smoothstep(.01,.27,d.y)*.76);
 c+=dark*step(.9984,rand(floor(a*135.)))*smoothstep(.01,.32,d.y)*.76;
 col=vec4(c,1.);
}`);
const sceneP=program(air+`
layout(location=0) in vec3 pos;layout(location=1) in vec4 paint;
out vec3 wp;out vec3 color;flat out float mat;
void main(){
 wp=pos;vec3 v=pos-eye;float z=dot(v,front);
 gl_Position=vec4(dot(v,rightV)*zoom/aspect+offsetX*z,dot(v,upV)*zoom+offsetY*z,z*1.0001-.115,z);
 color=paint.rgb;mat=paint.a;
}`,air+`
`+shadeSource+`
uniform highp sampler2DShadow depthSun;
float shadowAt(vec3 p){
 vec3 uv=lightSpace(p)*.5+.5;
 float fade=1.-smoothstep(.36,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
 if(fade<=0.||dark>.5)return 1.;
 uv.z-=.00021;
 vec2 px=.8/vec2(textureSize(depthSun,0));
 float s=texture(depthSun,uv)+texture(depthSun,uv+vec3(px,0))+texture(depthSun,uv-vec3(px,0))+texture(depthSun,uv+vec3(px.x,-px.y,0))+texture(depthSun,uv+vec3(-px.x,px.y,0));
 return mix(1.,s*.2,fade);
}
in vec3 wp;in vec3 color;flat in float mat;out vec4 col;
void main(){
 vec3 delta=wp-eye;float dist=length(delta);vec3 dir=delta/dist;
 vec3 base=color;
 float lum=0.;
 float covered=(mat==2.||mat==3.)?0.:bore.z*(1.-cabin)*smoothstep(0.,6.,min(wp.z-bore.x,bore.y-wp.z));
 float sunlit=shadowAt(wp);float direct=(1.-covered)*(cabin>.5?0.:sunlit)*max(0.,1.-dark*1.65);
 if(mat==2.||mat==1.) {
  vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
  float nd=dot(n,sun)*sign(dot(-dir,n));
  base*=.84+.23*nd+.07*noise(wp.xz*.034);
 }
 if(mat==1.||mat==2.){
  vec2 p=wp.xz;
  float grain=(rand(floor(p*36.))-.5)*(1.-smoothstep(8.,53.,dist));
  if(mat==1.){
   float n=noise(p*.16)*.53+noise(p*.69)*.29+noise(p*4.)*.18;
   base*=.78+.39*n+.19*grain;
   base+=.11*(1.-covered)*wet*smoothstep(.45,.68,n);
  }
  else base*=.80+.23*noise(p*.18)+.12*noise(p*1.8)+.19*grain;
 }
 if(mat==18.){
  // Interpolated gradient and distance to the pass are stored in the paint channels.
  vec3 normal=normalize(vec3(color.x,1.,color.z));
  vec2 p=vec2(wp.x,wp.z+landShift);
  vec2 uv=p+wp.y*vec2(.34,.28);
  vec2 face=vec2(p.y-.43*p.x,wp.y+.11*p.x);
  float grit=noise(face*.76)+noise(p*2.45);
  vec2 strata=vec2(.71*p.x+.66*p.y,wp.y+.08*p.y);
  float stone=noise(strata*.41)+noise(strata*1.6)-1.;
  float large=noise(uv*.038),fine=noise(face*.24);
  float cut=noise(face*.082)+noise(p*.23)-1.;
  float rock=.35*noise(uv*.13)+.22*fine+.17*noise(uv*1.48)+.13*grit+.19*cut;
  float shelf=wp.y*.79+.24*p.x+.08*p.y+4.5*large+rock+1.3*cut;
  float band=noise(vec2(shelf*.56,uv.x*.014));
  float sand=smoothstep(.35,.94,normal.y+rock*.29-.18);
  vec3 shale=mix(vec3(.31,.26,.26),vec3(.63,.48,.35),.35*band+.45*large+.2*fine);
  vec3 soil=mix(shale,vec3(.76,.59,.43),.22+.49*sand);
  soil*=.51+.48*rock+.2*band+.13*fine+.1*cut+.1*stone;
  soil=mix(soil,vec3(.36,.35,.38)*(.64+.63*rock),smoothstep(12.,109.,wp.y)*.68);
  float sunward=dot(normal,sun);
  float snow=smoothstep(56.,83.,wp.y+53.*(normal.y-.7)+73.*(rock-.5)+36.*(large-.5)-14.*sunward+mountainSnow*196.);
  snow*=smoothstep(.19,.7,normal.y+.75*(rock-.5));
  soil=mix(soil,vec3(.9,.94,.98)*(.87+.22*rock),snow);
  float close=1.-smoothstep(9.,28.,color.y);
  float detail=((noise(uv*6.)-.5)*.15+.14*(grit-1.)+.15*(rand(floor(p*33.))-.5))*(1.-smoothstep(16.,74.,dist));
  vec3 gravel=mix(vec3(.59,.46,.34),vec3(.89,.91,.93),mountainSnow);
  soil=mix(soil,gravel*(.69+.48*rock+detail),.69*close);
  base=soil*(vec3(.58,.65,.76)+vec3(.56,.48,.38)*smoothstep(-.32,.89,sunward));
  base*=.76+.24*normal.y+.13*(rock-.5)+.66*detail+.095*stone;
  base*=1.-.17*smoothstep(.73,.93,band)*(1.-sand);
 }
 if(mat==19.){
  vec2 p=vec2(wp.x,wp.z+landShift);
  float ripple=noise(p*vec2(.34,3.4))*.66+noise(p*vec2(1.2,8.2))*.34;
  float grazing=pow(1.-abs(dir.y),4.);
  base=mix(vec3(.032,.46,.53),vec3(.12,.45,.61),noise(p*.015));
  float shore=smoothstep(.18,.57,noise(p*.03)*.3+abs(dir.y));
  base=mix(base,vec3(.12,.65,.64),shore*.56);
  vec3 lakeSky=mix(sky,horizon,.28);
  float reflection=noise(vec2(dir.x*3.+dir.z*4.,dir.y*10.)+ripple*.22);
  base=mix(base,mix(vec3(.22,.31,.34),lakeSky,reflection),grazing*.73)+.12*(ripple-.5);
  vec3 reflected=reflect(dir,normalize(vec3(.03*(ripple-.5),1.,.08*(ripple-.5))));
  base+=direct*vec3(.98,.84,.68)*pow(max(dot(reflected,sun),0.),185.);
 }
 if(mat==3.){
 float sw=noise(wp.xz*vec2(.31,2.8));
 vec3 r=reflect(dir,vec3(0,1,0));
 base=mix(base*(.85+.26*sw),mix(horizon,sky,clamp(r.y,0.,1.)),.35*pow(1.-abs(dir.y),3.));
 base+=direct*vec3(1.,.77,.49)*(.25+sw)*pow(max(0.,dot(sun,r)),230.);
 }
 if(mat==7.){
   vec2 uv=wp.xz+wp.y*vec2(.12,.25);
   float tree=noise(uv*2.4)*.24+noise(wp.xy*5.9)*.26+noise(wp.yz*12.4)*.23+noise(uv*22.6)*.27;
   base*=.63+.76*smoothstep(.24,.76,tree);
   base+=vec3(.055,.044,.013)*smoothstep(.49,.68,tree);
  }
  if(mat==4.)lum=.92;
 if(mat==16.)lum=dark;
 if(mat==5.||mat==6.){
  vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
  vec3 r=reflect(dir,n);
  float f=pow(1.-abs(dot(n,dir)),3.);
  base*=.76+.23*abs(n.y)+.12*abs(n.x);
  vec3 env=mix(vec3(.075,.113,.135),mix(horizon,sky,clamp(r.y,0.,1.)),smoothstep(.03,.24,r.y+.16*noise(r.xz*14.)));
  env=mix(env,vec3(.13,.15,.175),covered);
  base=mix(base,env,mat==5.?.16+.32*f:.49+.35*f);
  if(studio>.5){
    float stripe=smoothstep(.921,.998,cos(r.x*3.4+r.y*4.8-r.z*1.6));
    float top=smoothstep(.22,.95,r.y);
    base=base*(.94+.19*top)+vec3(.16,.2,.23)*top+vec3(.48,.57,.62)*stripe*(.3+f);
    if(mat==6.)base=mix(vec3(.03,.061,.08),base,.54);
  }
  if(mat==6.)base*=vec3(.66,.77,.85);
  base+=direct*.45*pow(max(0.,dot(r,sun)),64.);
 }
 // City facades. Generate the window grid in the shader so a tower needs only a few faces.
 if(mat==9.||mat==10.){
  vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
  if(abs(n.y)<.6){
   bool brick=mat==10.;
   vec2 p=vec2(abs(n.x)>.6?wp.z:wp.x,wp.y)/vec2(brick?3.1:2.04,brick?3.55:3.35);
   vec2 g=abs(fract(p)-.5),a=min(fwidth(p),vec2(.26));
   vec2 frame=brick?vec2(.292,.326):vec2(.443,.396);
   vec2 win=1.-smoothstep(frame-a*.54,frame+a*.54+.001,g);
   float id=rand(floor(p)+floor(wp.zx*.001));
   float intensity=win.x*win.y;
   vec3 r=reflect(dir,n);
   vec3 reflection=mix(vec3(.065,.107,.17),mix(horizon,sky,clamp(r.y,0.,1.)),smoothstep(-.25,.9,r.y));
   // Vary reflected skylines, floors, sash bars and masonry at street level.
   float row=rand(vec2(floor(p.y),floor(p.x*.16)));
   float skyline=step(r.y,.24+.25*noise(vec2(r.x+r.z,0.)*13.));
   vec3 pane=mix(reflection,base,.24)*(.50+.22*id+.22*row);
   pane*=1.-.34*skyline;
   float bars=1.-smoothstep(.009,.022+a.x,g.x);
   pane*=1.-.32*bars*(1.-smoothstep(25.,100.,dist));
   if(brick){
    vec2 course=p*vec2(10.,26.);
    course.x+=.5*mod(floor(course.y),2.);
    vec2 seam=abs(fract(course)-.5);
    base*=.92+.12*rand(floor(course));
    base+=vec3(.075,.062,.055)*smoothstep(.428,.49,max(seam.x,seam.y))*(1.-smoothstep(17.,64.,dist));
   }
   base*=.84+.16*smoothstep(.03,.1,fract(p.y));
   float on=step(.58,id*.77+row*.23);
   float glow=on*intensity*(.05+.93*dark+.28*(1.-smoothstep(.05,.5,sun.y))*(1.-dark));
   vec3 lamp=mix(vec3(1.,.66,.32),vec3(.64,.85,1.),step(.85,id));
   base=mix(base*(.82+.14*abs(n.z)),pane,intensity);
   base=mix(base,lamp,glow);lum=glow*.96;
  }
 }
 if(mat==11.){
  float spots=rand(vec2(floor(wp.z*.57),floor(wp.x*.25)));
  base+=dark*(.042+.33*pow(spots,5.))*vec3(1.,.7,.42)*(.35+.65*noise(wp.xz*vec2(2.7,.65)));
  lum=.26+.44*dark;
 }
 if(mat==12.){
  lum=.14+.86*dark;
  base=mix(base,vec3(1.,.85,.61),dark*.55);
 }
 if(mat==8.){
  float radius=length(wp.xz);
  float glow=exp(-radius*.17);
  float ring=1.-smoothstep(.007,.021,abs(radius-3.05));
  vec2 seams=abs(fract(wp.xz/2.6+.5)-.5);
  float line=1.-smoothstep(.0002,.002,min(seams.x,seams.y));
  base=vec3(.035,.065,.092)+vec3(.19,.26,.28)*glow+vec3(.32,.52,.55)*ring-.02*line;
  base+=vec3(.18,.29,.33)*smoothstep(6.,19.,radius);
 }
 if(mat==5.||mat==6.)sunlit=max(.47,sunlit);
 vec3 l=light*mix(vec3(.51,.6,.7)+.22*wet,vec3(1.),sunlit);
 if(covered>0.){
  float lamps=.5+.5*cos((wp.z-bore.x-2.)*.392699);
  l=mix(l,vec3(.35,.38,.415)*(.64+.5*lamps+.22*light.g),covered);
 }
 if(city>.5&&dark>.5&&wp.y<8.&&mat!=3.){
  float pool=pow(.5+.5*cos(wp.z*.19634954),2.5);
  vec3 bounce=mix(vec3(.25,.15,.32),vec3(.18,.32,.35),.5+.5*sin(wp.z*.096));
  l+=vec3(.35,.29,.215)*pool+bounce*(.22+.4*wet);
 }
 if(mat==1.&&wet>.5&&gloss>.5&&dist<rangeWet){
  float refl=pow(max(0.,dot(reflect(dir,vec3(0,1,0)),sun)),45.);
  base+=refl*vec3(.31,.23,.15)*direct;
 }
 vec3 q=wp-car;float along=dot(q,beam);
 float spread=abs(dot(q.xz,vec2(beam.z,-beam.x)));
 float power=head*smoothstep(.8,3.5,along)*(1.-smoothstep(12.+16.*head,46.+43.*head,along))*(1.-smoothstep(1.+along*.17,1.8+along*.4,spread))*(1.-smoothstep(1.2,3.+along*.06,abs(q.y)));
 if(mat==17.)lum=clamp(.035+power*.88,0.,1.);
 if(mat==1.){
  if(gloss>.5&&wet>.001&&dist<rangeWet&&covered<.99){
   float reach=(1.-covered)*(1.-smoothstep(.66*rangeWet,rangeWet,dist));
   vec3 wetSky=mix(horizon,sky,clamp(-dir.y*2.,0.,1.));
   float pool=smoothstep(131.,132.4,mod(wp.z+routeOffset,137.));
   base=mix(base,wetSky*.78,wet*reach*(.32+.27*pool));
   if(gloss>1.5&&dist<rangeWet){
    float streak=pow(.5+.5*cos(wp.z*.19635),6.)*exp(-spread*.31)*reach;
    base+=vec3(.72,.53,.32)*streak*wet*dark;
   }
  }
  float red=exp(-abs(spread-.69)*2.8-abs(along+3.25)*.55);
  l+=vec3(1.,.048,.009)*brakes*red*(1.3+1.7*wet);
 }
 vec3 c=base*mix(l+vec3(.92,.91,.84)*power*(.32+dark*.82),vec3(1.18),lum);
 if(mat==13.||mat==14.||mat==15.){
  vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
  if(dot(n,dir)>0.)n=-n;
  float hemi=.6+.27*n.y+.13*max(0.,dot(n,sun));
  float grain=rand(floor(wp.xy*2450.+wp.z*1211.))-.5;
  vec3 cabinLight=mix(vec3(.67,.72,.79),light,.47);
  c=base*cabinLight*(hemi*1.28+grain*.094);
  if(mat==14.)c+=vec3(.12,.14,.155)*(.55+.49*n.y)+vec3(.14)*direct*pow(max(0.,dot(reflect(dir,n),sun)),24.);
  if(mat==15.)c=base;
 }
 c+=vec3(.98,.91,.82)*power*min(.15,fog*7.)*dark;
 float fade=max(smoothstep(farD*.5,farD,dist),1.-exp(-dist*fog));
 vec3 haze=mix(mix(horizon,sky,clamp(dir.y*1.95,0.,1.)),vec3(.118,.138,.16),covered);
 if(mat==18.||mat==19.){
  float range=farD<300.?farD:max(950.,farD);
  float farHaze=smoothstep(.72*range,range,dist);
  float air=1.-exp(-dist*fog*.91);
  vec3 tint=mix(sky,horizon,.46);
  haze=mix(tint,haze,max(farHaze,smoothstep(.55,1.,air)));
  fade=max(air,farHaze);
 }
 col=vec4(mix(c,studio>.5?vec3(.115,.191,.226):haze,studio>.5?smoothstep(9.,29.,dist):fade),1.);
}`);
// WebGL locations are stable for the life of a linked program.
const locations=new Map();
function uniformSlot(prog,name){
 let table=locations.get(prog);
 if(!table){table=Object.create(null);locations.set(prog,table)}
 if(!(name in table))table[name]=gl.getUniformLocation(prog,name);
 return table[name]
}
function uniforms(prog,values){
 gl.useProgram(prog);
 for(let n in values){let l=uniformSlot(prog,n),v=values[n];if(l===null)continue;if(typeof v==='number')gl.uniform1f(l,v);else gl.uniform3fv(l,v)}
}
class Mesh{
 constructor(){this.buf=gl.createBuffer();this.v=[]}
 put(p,c,m){this.v.push(p[0],p[1],p[2]-origin,c[0],c[1],c[2],m)}
 tri(a,b,c,col,m=0){col=rgb(col);this.put(a,col,m);this.put(b,col,m);this.put(c,col,m)}
 quad(a,b,c,d,col,m=0){this.tri(a,b,c,col,m);this.tri(a,c,d,col,m)}
 upload(stream=false){this.count=this.v.length/7;gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.v),stream?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);this.v=[];return this}
 draw(distant=false){gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);gl.drawArrays(gl.TRIANGLES,0,distant&&this.remoteCount||this.count)}
 dispose(){gl.deleteBuffer(this.buf)}
}
// Local car and roadside prop coordinates, with +Z along the road.
class Frame {
 constructor(mesh,x,y,z,yaw=0,slope=0){this.m=mesh;this.x=x;this.y=y;this.z=z;this.c=cos(yaw);this.s=sin(yaw);this.k=slope}
 // Vehicles use rigid rotations. Keep the road mesh on its original graded plane.
 suspend(bank,pivot,slope,camber){
  this.setTilt(this.k,bank,pivot);
  const axle=Object.create(this);
  axle.setTilt(slope,camber,0);
  this.axle=axle
 }
 setTilt(slope,bank,pivot){
  const b=Math.atan(bank),a=Math.atan(slope);
  this.pose=[b,a,pivot];this.cb=cos(b);this.sb=sin(b);this.ca=cos(a);this.sa=sin(a)
 }
 p(x,y,z){
  if(this.pose){
   const y0=this.pose[2],h=y-y0,v=x*this.sb+h*this.cb;
   x=x*this.cb-h*this.sb;y=y0+v*this.ca+z*this.sa;z=z*this.ca-v*this.sa
  }else y+=z*this.k;
  return [this.x+x*this.c+z*this.s,this.y+y,this.z+z*this.c-x*this.s]
 }
 quad(a,b,c,d,col,m=0){this.m.quad(this.p(...a),this.p(...b),this.p(...c),this.p(...d),col,m)}
 box(x,y,z,w,h,l,c,m=0){
 let a=x-w/2,b=x+w/2,d=z-l/2,e=z+l/2,t=y+h;
 const p=this.p.bind(this),A=p(a,y,d),B=p(b,y,d),C=p(b,y,e),D=p(a,y,e),E=p(a,t,d),F=p(b,t,d),G=p(b,t,e),H=p(a,t,e);
 this.m.quad(A,B,F,E,c,m);this.m.quad(C,D,H,G,c,m);this.m.quad(A,D,H,E,tone(c,m===4?1:.83),m);this.m.quad(B,C,G,F,tone(c,m===4?1:.72),m);this.m.quad(E,F,G,H,tone(c,1.09),m);this.m.quad(A,B,C,D,tone(c,.57),m)
 }
}

function projectScene(env){
 env={mountainSnow:cfg.world===5&&localWeather()===4?1:0,landShift:cfg.world===5?origin:0,city:cfg.world===4?1:0,studio:0,offsetX:0,offsetY:0,gloss:0,brakes:0,cabin:0,bore:[0,0,0],routeOffset:mod(origin,137),rangeWet:140,...env};sceneEnv=env;gl.viewport(0,0,env.vw||canvas.width,env.vh||canvas.height);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);
 gl.disableVertexAttribArray(0);gl.disableVertexAttribArray(1);uniforms(skyP,env);gl.drawArrays(gl.TRIANGLES,0,3);gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);uniforms(sceneP,{...env,...shadowView})
}
