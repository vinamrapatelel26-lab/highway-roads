'use strict';
const ratios=[0,5.0,3.2,2.14,1.72,1.31,1,.82,.64];
function gearName(){return car.reverse?'R':((cfg.transmission&&!car.auto&&!car.cruise)?'M':'D')+car.gear}
function rpmAt(g){return abs(car.v)*(81.4*.354/player().r)*(car.reverse?4.25:ratios[g])}
function shiftGear(g,user=false){
 if(user&&(car.auto||car.cruise)){msg('Take manual control to shift');return}
 if(user&&!cfg.transmission){cfg.transmission=1;save();msg("Manual · Q down / E up")}
 if(g<1||g>8||car.shift>.02||car.reverse)return;
 if(g<car.gear&&rpmAt(g)>7030){if(user)msg('Downshift blocked · high RPM');return}
 const up=g>car.gear;
 if(up&&car.rpm>3300)burble(.7);
 car.gear=g;car.shift=up?.23:.17;
 if(!up&&cfg.model===12)burble(.93);
 if(!up)car.rpm=min(7100,max(car.rpm,rpmAt(g)+480));
}
function powertrain(dt,acc){
 let v=abs(car.v),auto=!cfg.transmission||car.auto||car.cruise;
 car.shift=max(0,car.shift-dt);
 if(v<.6&&auto)car.gear=1;
 if(auto&&car.v>0&&car.shift<=0){
  let rpm=rpmAt(car.gear);
  const up=keys.gas?6650:car.auto||car.cruise?3180:4100;
  if(rpm>up&&car.gear<8&&(!keys.brake||rpm>6900))shiftGear(car.gear+1);
  else if(car.gear>1&&rpm<(keys.gas?2420:1290)&&rpmAt(car.gear-1)<up-230)shiftGear(car.gear-1)
 }
 const load=clamp((car.reverse?-acc:acc)/4.6)*(car.shift>.06?.12:1);
 if(car.load>.43&&load<.1&&car.rpm>3000&&!car.shift)burble(.44);
 car.load=mix(car.load,load,1-Math.exp(-12*dt));
 let rpm=rpmAt(car.gear),idle=810+18*sin(clock*5.4)+10*sin(clock*9.23);
 car.rpm=mix(car.rpm,clamp(max(idle+car.load*640,rpm+car.load*140),750,7150),1-Math.exp(-dt*(car.shift?17:12)));
 car.limiter=rpm>7050&&acc>0;
 if(car.limiter)return -1.85;
 if(car.v>=0&&acc>0&&keys.gas)acc*=clamp(.5+.51*clamp(rpm/2400)+.06*sin(rpm*.0007),.45,1.07);
 if(car.shift>.075&&acc>0&&!car.reverse)acc*=.14;
 return acc
}
// Firing count, timbre, intake resonance, exhaust cutoff, turbo level, idle variation and partials.
// Each vehicle gets its own harmonic fingerprint. No recorded audio or remote samples.
const engines=[
 [4,1.06,720,330,.04,.012,[.86,.45,.75,.26,.16,.29,.07,.13]],
 [6,1.08,940,495,.22,.008,[1,.32,.64,.37,.24,.18,.09,.11,.055,.03,.026,.013]],
 [8,.87,660,350,.18,.013,[.63,.97,.41,.57,.19,.26,.13,.2,.11]],
 [4,1.13,850,410,.035,.006,[.95,.61,.42,.18,.22,.09,.034,.062]],
 [6,1.19,1270,645,.025,.007,[.55,.92,.85,.63,.49,.4,.33,.24,.2,.11,.09,.05]],
 [4,.88,470,265,.21,.038,[1,.44,.23,.59,.085,.21,.16,.13,.11]],
 [4,.93,510,248,.17,.032,[.91,.75,.31,.58,.29,.21,.13,.18,.08,.1]],
 [3,1.15,730,350,.03,.019,[1,.64,.92,.19,.25,.36,.17,.11,.14]],
 [4,1.03,790,375,.185,.012,[.86,.47,.43,.42,.11,.13,.08,.19]],
 [2,1.29,910,365,.01,.048,[1,.83,.49,.72,.28,.48,.23,.16,.2,.09,.19]],
 [6,.68,410,186,.28,.044,[.95,.37,.92,.42,.21,.63,.13,.17,.32,.14,.05,.13]],
 [8,1.03,740,449,.27,.009,[.82,.97,.6,.38,.22,.34,.08,.09,.16,.06]],
 [10,1.12,1490,800,.01,.005,[1,.77,.58,.8,.32,.23,.31,.13,.11,.04]]
];
// Build one seamless six-cylinder cycle bank on first use. Each firing excites
// an exhaust pulse and a shorter, more irregular mechanical knock.
function dieselLoop(rate,mechanical){
 const beats=120,n=Math.round(rate*beats/42),out=new Float32Array(n);
 let state=mechanical?41507:76219;
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/2147483648)-1;
 const strength=[1,.84,.93,1.08,.90,.79];
 for(let i=0;i<beats;i++){
  const offset=Math.round(n*(i+.023*rand()+.035*sin(i*TAU/30))/beats);
  const hit=strength[i%6]*(1+.155*rand());
  const res=(mechanical?446:87)*(1+.054*rand());
  let air=0,deep=0;
  for(let j=0;j<rate*(mechanical?.041:.1);j++){
   const t=j/rate,raw=rand(),p=t*TAU;
   air+=.39*(raw-air);deep+=.095*(air-deep);
   const x=mechanical?
    Math.exp(-t*210)*(.38*sin(p*res)+.26*sin(p*res*2.71)+.57*air+.21*raw)+
    Math.exp(-t*86)*(.42*sin(p*215)+.8*deep)+
    (t>.008?Math.exp(-185*(t-.008))*(.3*air+.12*sin(p*683)):0):
    Math.exp(-t*47)*(.83*sin(p*res+.26*sin(235*t))+.78*sin(p*41)+.38*sin(p*123)+1.45*deep)+
    Math.exp(-t*106)*(.3*sin(p*res*2.15)+.27*air);
   out[(offset+j+n)%n]+=x*hit*(1-Math.exp(-t*4200))
  }
 }
 let sum=0,peak=0;
 for(const x of out)sum+=x;
 for(let j=0;j<n;j++){out[j]-=sum/n;peak=max(peak,abs(out[j]))}
 for(let j=0;j<n;j++)out[j]/=peak;
 return out
}
function truckAudio(s){
 const a=s.a;
 function layer(mech){
  const samples=dieselLoop(24000,mech);
  const buf=a.createBuffer(1,samples.length,24000);
  buf.getChannelData(0).set(samples);
  const source=a.createBufferSource(),low=a.createBiquadFilter(),amp=a.createGain();
  low.type='lowpass';low.Q.value=.55;amp.gain.value=0;
  source.loop=true;source.buffer=buf;source.connect(low);low.connect(amp);amp.connect(s.mix);
  return {source,low,amp}
 }
 const engine=layer(true),tail=layer(false),start=a.currentTime+.01;
 engine.source.start(start);tail.source.start(start);
 return {engine,tail}
}
function mixTruck(s,active,set,cab,load){
 if(!active&&!s.diesel)return;
 if(!s.diesel)s.diesel=truckAudio(s);
 const {engine,tail}=s.diesel;
 if(!active){
  set(engine.amp.gain,0);set(tail.amp.gain,0);return
 }
 // Map the shared tachometer into the narrower diesel pitch range.
 const pull=clamp(load*2.05),r=clamp((car.rpm-800)/5600);
 const pitch=.84+1.62*r+.021*sin(13*clock)*(1-r)+.033*pull;
 set(engine.source.playbackRate,pitch,.043);
 set(tail.source.playbackRate,pitch,.043);
 set(engine.low.frequency,(cab?1160:2510)+720*pull);
 set(tail.low.frequency,(cab?290:485)+255*pull+140*r);
 set(engine.amp.gain,cfg.engine*.0022*(cab?.63:1)*(.78+.48*pull-.18*r));
 set(tail.amp.gain,cfg.exhaust*.0034*(cab?.79:1)*(.62+.94*pull+.25*r));
}


function selectEngine(s,id){
 const [cyl,ratio,res,cut,turbo,rough,h]=engines[id];
 const wave=a=>s.a.createPeriodicWave(new Float32Array(a.length+1),Float32Array.from([0,...a]));
 s.engine.setPeriodicWave(wave(h));
 s.bass.setPeriodicWave(wave(h.map((x,i)=>x*(i%2?1.23:.57)/(1+i*.18))));
 s.intake.Q.value=.54+turbo*1.7;s.outlet.Q.value=.62+rough*10;
 s.voice=id
}
function stopCretaHorn(loopsOnly=false){
 const note=sound?.cretaNote;
 if(!note||loopsOnly&&!note.loop)return;
 sound.cretaNote=null;
 if(note.src){
  const t=sound.a.currentTime;
  note.gain.gain.setTargetAtTime(0,t,.005);
  note.src.stop(t+.025)
 }
}
const hornLoads=new Map();
function requestRecording(truck){
 const ready=()=>truck?typeof truckMP3!=='undefined':typeof cretaMP3!=='undefined';
 if(ready())return Promise.resolve(true);
 if(!hornLoads.has(truck)){
  const pending=new Promise(resolve=>{
   const script=document.createElement('script');
   script.src=(truck?'truck':'creta')+'-horn.js?v=140';
   script.onload=script.onerror=()=>{script.remove();resolve(ready())};
   document.head.appendChild(script)
  }).catch(()=>false);
  hornLoads.set(truck,pending);
  pending.then(ok=>{if(!ok)hornLoads.delete(truck)})
 }
 return hornLoads.get(truck)
}
function recording(s,truck){
 const decode=()=>s.a.decodeAudioData(Uint8Array.from(atob(truck?truckMP3:cretaMP3),c=>c.charCodeAt(0)).buffer);
 if(truck?typeof truckMP3!=='undefined':typeof cretaMP3!=='undefined')return decode();
 return requestRecording(truck).then(ok=>{if(!ok)throw Error('Unable to load horn');return decode()})
}
function playCretaHorn(s){
 stopCretaHorn();
 const note=s.cretaNote={loop:!!cretaHeld()};
 const {a,mix}=s;
 s.cretaClip??=recording(s,false);
 s.cretaClip.then(buffer=>{
  // The player may have released the button or left the car while decoding.
  if(s.cretaNote!==note||cfg.model!==cretaId||cfg.mute||paused||panelOpen)return;
  const src=note.src=a.createBufferSource(),gain=note.gain=a.createGain();
  src.buffer=buffer;src.loop=note.loop;
  gain.gain.value=.007*cfg.horn;src.connect(gain);gain.connect(mix);
  src.onended=()=>{src.disconnect();gain.disconnect();if(s.cretaNote===note)s.cretaNote=null};
  src.start()
 }).catch(()=>{s.cretaClip=null;if(s.cretaNote===note){s.cretaNote=null;msg('Unable to play Creta horn')}})
}
// A single air-driven diaphragm, with a resonant bell and a noisy valve.
function airReed(a){
 const rate=a.sampleRate,b=a.createBuffer(1,rate*2,rate),d=b.getChannelData(0);
 let pressure=0,last=0;
 for(let i=0;i<d.length;i++){
  const t=i/rate,noise=Math.random()*2-1;
  pressure=.985*pressure+.015*noise;
  const p=TAU*158*t+.28*sin(TAU*6*t)+.13*sin(TAU*13.5*t)+pressure*.25;
  const reed=Math.tanh(3.4*(sin(p)+.31*sin(2*p+.4)-.16));
  const air=(noise-last)*.048;last=noise;
  d[i]=(.36*reed+.22*sin(2*p)+.21*sin(3*p-.5)+.14*sin(5*p)+.11*sin(6*p)+air)*(.88+pressure)
 }
 return b
}
// The truck recording is decoded once, on selection. Releasing N cancels even a pending decode.
function truckClip(s){
 return s.truckClip??=recording(s,true).then(buffer=>{
  const samples=buffer.getChannelData(0);
  let i=0,j=samples.length-1;
  while(i<j&&abs(samples[i])<.018)i++;
  while(j>i&&abs(samples[j])<.012)j--;
  return {buffer,start:max(0,i/buffer.sampleRate-.008),end:min(buffer.duration,j/buffer.sampleRate+.025)}
 }).catch(()=>{s.truckClip=null;return null})
}
function playTruckHorn(s){
 const h=s.heldHorn={id:truckId,sources:[],gain:s.a.createGain(),start:s.a.currentTime};
 truckClip(s).then(clip=>{
  if(s.heldHorn!==h)return;
  if(!clip||cfg.model!==truckId||cfg.mute||panelOpen||paused||photo){stopHorn();if(!clip)msg('Truck horn unavailable');return}
  const src=s.a.createBufferSource();h.sources.push(src);
  src.buffer=clip.buffer;src.loop=!!(keys.horn||padInput.horn);
  src.loopStart=clip.start;src.loopEnd=clip.end;
  h.gain.gain.value=cfg.horn*.009;src.connect(h.gain);h.gain.connect(s.mix);
  src.onended=()=>{src.disconnect();h.gain.disconnect();if(s.heldHorn===h)s.heldHorn=null};
  src.start(0,clip.start);
  if(!src.loop)stopHorn(s.a.currentTime+.48)
 })
}
function stopHorn(at){
 const h=sound?.heldHorn;if(!h)return;
 sound.heldHorn=null;
 const t=h.id===truckId?(at??sound.a.currentTime):max(h.start+.058,at??sound.a.currentTime);
 h.gain.gain.setTargetAtTime(.00001,t,h.big?.035:.016);
 for(const src of h.sources){
  if(h.big&&src.playbackRate)src.playbackRate.setTargetAtTime(.79,t,.053);
  src.stop(t+(h.big?.17:.081))
 }
}
function hornNote(){
 if(!sound||cfg.mute||!cfg.horn||panelOpen||paused)return;
 if(cfg.model===cretaId){playCretaHorn(sound);return}
 stopHorn();
 if(cfg.model===truckId&&sound.a.decodeAudioData){playTruckHorn(sound);return}
 const {a,mix}=sound,t=a.currentTime,big=cfg.hornStyle===3||cfg.model===truckId;
 const gain=a.createGain(),sources=[];
 gain.connect(mix);gain.gain.setValueAtTime(.0001,t);
 gain.gain.linearRampToValueAtTime((big?.0047:.00175)*cfg.horn,t+(big?.043:.016));
 if(big){
  const reed=a.createBufferSource(),air=a.createBufferSource(),bell=a.createBiquadFilter(),vent=a.createGain();
  reed.buffer=sound.reed??=airReed(a);reed.loop=true;
  reed.playbackRate.setValueAtTime(.85,t);reed.playbackRate.linearRampToValueAtTime(1,t+.052);
  reed.connect(gain);air.buffer=sound.noise;air.loop=true;
  bell.type='bandpass';bell.frequency.value=1750;bell.Q.value=.83;
  vent.gain.setValueAtTime(.73,t);vent.gain.setTargetAtTime(.12,t+.025,.027);
  air.connect(bell);bell.connect(vent);vent.connect(gain);sources.push(reed,air)
 }else for(const hz of cfg.hornStyle===1?[415]:cfg.hornStyle===2?[330,415]:cfg.model===9?[492,585]:[392,494]){
  const o=a.createOscillator(),filter=a.createBiquadFilter();
  o.type='sawtooth';o.frequency.value=hz;
  filter.type='lowpass';filter.frequency.value=1550;
  o.connect(filter);filter.connect(gain);sources.push(o)
 }
 for(const src of sources)src.start(t);
 sound.heldHorn={sources,gain,big,start:t,id:cfg.model};
 if(!keys.horn)stopHorn(t+(big?.52:.245))
}
function audioStart(){
 if(sound){if(sound.a.state==='suspended')sound.a.resume();return}
 if(!window.AudioContext)return;
 const a=new AudioContext(),mix=a.createGain(),comp=a.createDynamicsCompressor();
 mix.gain.value=0;mix.connect(comp);comp.connect(a.destination);
 comp.threshold.value=-13;comp.ratio.value=5;
 function gain(parent){let g=a.createGain();g.gain.value=0;g.connect(parent);return g}
 function filter(dst,type,hz,q){let f=a.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(dst);return f}
 let motor=gain(mix),pipe=gain(mix),hiss=gain(mix);
 let intake=filter(motor,'lowpass',500,.65),outlet=filter(pipe,'lowpass',390,.95);
 // The oscillators keep their connections while the vehicle changes.
 function voice(parent,partials){
  let o=a.createOscillator(),real=new Float32Array(partials.length+1),imag=Float32Array.from([0,...partials]);
  o.setPeriodicWave(a.createPeriodicWave(real,imag));o.connect(parent);o.start();return o
 }
 let engine=voice(intake,[.85,.32,.62,.36,.24,.18,.09,.11,.055,.03,.026,.013,.02,.012]);
 let bass=voice(outlet,[.32,1,.22,.46,.12,.17,.14,.16,.07,.046,.02,.06]);
 let whine=voice(intake,[.046,.014,.052,.03]);
 const whineGain=gain(intake);whine.disconnect();whine.connect(whineGain);
 let noise=a.createBuffer(1,a.sampleRate*3,a.sampleRate),ar=noise.getChannelData(0);
 for(let i=0;i<ar.length;i++)ar[i]=Math.random()*2-1;
 let n=a.createBufferSource();n.buffer=noise;n.loop=true;
 let grit=filter(hiss,'bandpass',610,.85);
 n.connect(grit);n.start();
 sound={a,mix,motor,pipe,hiss,engine,bass,whine,whineGain,noise,intake,outlet,grit}
}
function burble(amp){
 if(![1,2,4,8,11,12].includes(cfg.model)||!sound||!cfg.exhaust||cfg.mute||paused||panelOpen)return;
 const {a,noise,mix}=sound,t=a.currentTime;
 if(t<(sound.nextPop||0))return;sound.nextPop=t+.48;
 for(let i=0;i<2;i++){
  let src=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),at=t+i*.097;
  src.buffer=noise;src.connect(f);f.type='lowpass';f.frequency.value=470-i*120;f.Q.value=3;f.connect(g);g.connect(mix);
  g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(amp*cfg.exhaust*.011/(i+1),at+.007);
  g.gain.exponentialRampToValueAtTime(.0001,at+.126);src.start(at,.46+i*.54,.14)
 }
}
function tap(freq,duration,vol){
 if(!sound)return;let {a,mix}=sound,g=a.createGain(),o=a.createOscillator();o.type='triangle';o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*.48,a.currentTime+duration);o.connect(g);g.connect(mix);g.gain.value=max(.0001,vol*cfg.clicks*.01);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+duration);o.start();o.stop(a.currentTime+duration)
}
function volume(){
 if(!sound)return;
 let {a,mix,motor,pipe,hiss,engine,bass,whine,whineGain,intake,outlet,grit}=sound,t=a.currentTime;
 if(sound.lastUpdate!=null&&t-sound.lastUpdate<.014)return;
 sound.lastUpdate=t;
 if(sound.heldHorn&&(cfg.mute||panelOpen||paused||photo||sound.heldHorn.id!==cfg.model))stopHorn();
 if(sound.voice!==cfg.model){
  selectEngine(sound,cfg.model);
  if(cfg.model===truckId&&a.decodeAudioData)truckClip(sound)
 }
 const [cyl,ratio,res,cut,turbo,rough]=engines[cfg.model];
 let v=abs(car.v),L=car.load,r=car.rpm/7100,cab=cfg.cam===2;
 const hz=car.rpm*cyl/120*ratio*(1+rough*(1-r)*(.63*sin(t*25)+.37*sin(t*47)));
 const set=(param,val,dt=.035)=>param.setTargetAtTime(val,t,dt);
 set(mix.gain,photo||paused||panelOpen||cfg.mute?0:cfg.volume*.01);
 set(engine.frequency,hz,.012);set(bass.frequency,hz*(cfg.model===2?.668:.4998),.018);set(whine.frequency,hz*(4.85+turbo*13)+r*162);
 set(whineGain.gain,turbo*(.025+.25*L*r));
 set(intake.frequency,res*(cab?.64+travel.window*.36:1)*(.73+1.64*r+.64*L));set(outlet.frequency,cut*(.55+1.28*r+.57*L));
 const truck=cfg.model===truckId;
 const open=travel.window,live=travel.engine;
 ambience(set,v,cab);
 mixTruck(sound,truck&&live,set,cab&&open<.5,L);
 set(motor.gain,truck||!live?0:(1+.24*open)*cfg.engine*.0017*(.43+r*.48+L*.64));
 set(pipe.gain,truck||!live?0:cfg.exhaust*(cab?.00115+.00095*open:.0021)*(.43+r*.48+L*.84));
 set(hiss.gain,!live?0:truck?cfg.engine*.00045*(.12+L*1.95):cfg.engine*.00067*(.14+r*.36+L));set(grit.frequency,220+r*1060);

 if(blinker!==flash()){blinker=flash();if(car.signal)tap(blinker?960:740,.057,.16)}
}

function noiseBurst(freq,duration,amp){
 if(!sound||paused||panelOpen||photo||cfg.mute||!cfg.environment)return;
 const {a,noise,mix}=sound,start=a.currentTime,n=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();
 n.buffer=noise;f.type='lowpass';f.frequency.value=freq;f.Q.value=2;
 n.connect(f);f.connect(g);g.connect(mix);
 g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(amp*cfg.environment*.01,start+.018);
 g.gain.exponentialRampToValueAtTime(.0001,start+duration);n.start(start,0,duration)
}
function outsideTone(hz,end,len,amp,source=null){
 if(!sound||!cfg.environment||paused||panelOpen||photo||cfg.mute)return;
 const {a,mix}=sound,o=a.createOscillator(),g=a.createGain(),t=a.currentTime;
 o.type='triangle';o.frequency.value=hz;o.frequency.linearRampToValueAtTime(end,t+len);
 o.connect(g);
 if(source&&a.createPanner){
  const pan=spatialNode(a,mix),[x,z]=relativeAudio(source);
  pan.positionX.value=x;pan.positionZ.value=z;g.connect(pan)
 }else g.connect(mix);
 g.gain.setValueAtTime(.0001,t);
 g.gain.linearRampToValueAtTime(amp*cfg.environment*.01,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 o.start(t);o.stop(t+len)
}
// Panners use camera-relative metres. Web Audio faces -Z.
function spatialNode(a,output){
 const p=a.createPanner();
 p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=4;p.rolloffFactor=.48;
 p.positionY.value=-.17;p.connect(output);return p
}
function relativeAudio(t){
 const yaw=cfg.cam===6&&car.auto&&sceneEnv?atan2(sceneEnv.front[0],sceneEnv.front[2]):car.heading+orbit+(keys.behind?PI:0);
 const x=roadX(t.s,t.d)-roadX(car.s,car.d),z=t.s-car.s;
 return [x*cos(yaw)-z*sin(yaw),-x*sin(yaw)-z*cos(yaw)]
}
function spatialTraffic(a,bed){
 const units=[];
 if(!a.createPanner)return units;
 for(let i=0;i<4;i++){
  const p=spatialNode(a,sound.mix),rush=bed(660,p),motor=a.createOscillator(),level=a.createGain();
  motor.type='triangle';level.gain.value=0;motor.connect(level);level.connect(p);motor.start();
  units.push({p,rush,motor,level,car:null})
 }
 return units
}
function moveSound(p,t,set){
 const [x,z]=relativeAudio(t);
 set(p.positionX,x,.019);set(p.positionZ,z,.019)
}
function ambience(set,v,cab){
 const {a,mix,noise}=sound;
 if(!a.createDelay)return;
 if(!sound.outside){
  const gain=()=>{let g=a.createGain();g.gain.value=0;g.connect(mix);return g};
  function bed(hz,dst){
   const n=a.createBufferSource(),f=a.createBiquadFilter(),g=gain();
   if(dst){g.disconnect();g.connect(dst)}
   f.type='bandpass';f.frequency.value=hz;n.loop=true;n.buffer=noise;n.connect(f);f.connect(g);n.start(0,Math.random()*2);return {f,g}
  }
  const echo=gain(),delay=a.createDelay(),damp=a.createBiquadFilter();
  delay.delayTime.value=.173;damp.frequency.value=1850;
  mix.connect(delay);delay.connect(damp);damp.connect(echo);
  const siren=a.createOscillator(),level=gain();siren.type='triangle';siren.connect(level);siren.start();
  const ambulance=a.createPanner?spatialNode(a,mix):null;
  if(ambulance){level.disconnect();level.connect(ambulance)}
  // Decorrelated wind over each side window. Silent on browsers without stereo.
  const winds=a.createStereoPanner?[-1,1].map(side=>{
   const pan=a.createStereoPanner();pan.connect(mix);return {...bed(420,pan),side,pan}
  }):[];
  sound.outside={echo,siren,level,ambulance,winds,units:spatialTraffic(a,bed),roof:bed(1500),town:bed(210),road:bed(450),bird:clock+1}
 }
 const b=sound.outside,tunnel=inTunnel(car.s),wet=rainfall(),open=travel.window;
 let strength=0,sirenCar=null;
 const nearby=[];
 for(const t of traffic){
  const d=abs(t.s-car.s);
  if(t.special==='ambulance'&&1-d/150>strength){strength=1-d/150;sirenCar=t}
  if(d<45)nearby.push(t)
 }
 nearby.sort((a,b)=>hypot(a.s-car.s,a.d-car.d)-hypot(b.s-car.s,b.d-car.d));
 nearby.length=min(nearby.length,b.units.length);
 if(sirenCar&&b.ambulance)moveSound(b.ambulance,sirenCar,set);
 const area=cfg.world===4||[1,2,6,8,14].includes(sector(car.s)),vol=cfg.environment*.01,air=vol*(cab?.36+.64*open:1);
 set(b.level.gain,strength**2*.13*air);
 set(b.siren.frequency,815+251*sin(clock*6.4));
 set(b.echo.gain,tunnel&&!photo&&!paused&&!cfg.mute&&!panelOpen?.42*vol:0,.08);
 for(const w of b.winds){
  const gust=1+max(0,w.side*travel.gust)*1.8+.095*sin(clock*1.8+w.side)+.05*sin(clock*4.1-w.side);
  const angle=orbit+(keys.behind?PI:0);
  set(w.pan.pan,clamp(w.side*.82*cos(angle)-.33*sin(angle),-1,1));
  set(w.f.frequency,(210+v*(6.4+open*8.6))*gust,.09);
  set(w.g.gain,cfg.road*.000018*v*(cab?.33+.96*open:.79+.34*open)*(tunnel?.48:1)*gust*(1+w.side*clamp(car.yawRate,-.4,.4)),.08)
 }
 // Hold each voice on its vehicle as it crosses the listener.
 for(const u of b.units)if(!nearby.includes(u.car))u.car=null;
 for(const t of nearby)if(!b.units.some(u=>u.car===t))b.units.find(u=>!u.car).car=t;
 for(const u of b.units){
  const t=u.car;
  if(!t){set(u.level.gain,0);set(u.rush.g.gain,0);continue}
  moveSound(u.p,t,set);
  const dz=t.s-car.s,closing=(car.v-t.dir*t.v)*dz/max(1,hypot(dz,t.d-car.d));
  const doppler=343/(343-clamp(closing,-100,100)),gain=air*clamp(1-abs(dz)/45);
  const heavy=t.type===1||t.type===2;
  set(u.motor.frequency,(heavy?52:t.special==='bike'?150:84)*(1+t.v*.026)*doppler);
  set(u.level.gain,gain*(heavy?.085:.042));
  set(u.rush.f.frequency,(heavy?470:720)*doppler);
  set(u.rush.g.gain,gain*(.054+clamp(abs(car.v-t.dir*t.v)/55)*.145))
 }
 set(b.roof.g.gain,wet*vol*(cab?.085:.04));set(b.roof.f.frequency,cab?960+open*1600:2850);
 const surf=.5+.5*sin(clock*1.19+.6*sin(clock*.38));
 const bedLevel=[area?.091:.023,.047+surf*.027,.038+.044*surf,.118+.12*surf,.12,.028+.026*surf][cfg.world];
 set(b.town.g.gain,bedLevel*air*(tunnel?.06:1));
 set(b.town.f.frequency,[245,1030+surf*330,390+surf*410,270+surf*310,130,515][cfg.world]);
 const dirt=abs(car.d)>width&&cfg.world!==4;
 set(b.road.f.frequency,dirt?310:510+v*7+wet*580);set(b.road.g.gain,clamp(v/32)*(dirt?.32:.065+wet*.063)*air);
 if(clock>b.bird){
  b.bird=clock+2+Math.random()*5;
  if(tunnel)return;
  if(!wet&&cfg.world===3&&v<31)outsideTone(1080,685,.73,.036);
  else if(!wet&&skyTime()<1.75&&cfg.world===1&&v<32){outsideTone(2350,3650,.25,.029);outsideTone(1890,2500,.32,.019)}
  else if(!wet&&skyTime()<.55&&cfg.world===0&&v<24)outsideTone(2150,3210,.24,.054*(cab?.32+.68*open:1));
  else if(area&&traffic.length&&v<18)outsideTone(417,395,.31,.028)
 }
}
