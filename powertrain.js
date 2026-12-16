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
 if(!up)car.rpm=min(7100,max(car.rpm,rpmAt(g)+480));
}
function powertrain(dt,acc){
 let v=abs(car.v),auto=!cfg.transmission||car.auto||car.cruise;
 car.shift=max(0,car.shift-dt);
 if(v<.6&&auto)car.gear=1;
 if(auto&&car.v>0&&car.shift<=0){
  let rpm=rpmAt(car.gear);
  const up=keys.gas?(keys.boost?6650:5200):car.auto||car.cruise?3180:4100;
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
 [6,.68,410,186,.28,.044,[.95,.37,.92,.42,.21,.63,.13,.17,.32,.14,.05,.13]]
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
function playCretaHorn(s){
 stopCretaHorn();
 const note=s.cretaNote={loop:!!cretaHeld()};
 const {a,mix}=s;
 s.cretaClip??=a.decodeAudioData(Uint8Array.from(atob(cretaMP3),c=>c.charCodeAt(0)).buffer);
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
function hornNote(){
 if(!sound||cfg.mute||!cfg.horn||panelOpen||paused)return;
 if(cfg.model===cretaId){playCretaHorn(sound);return}
 const {a,mix}=sound,t=a.currentTime,big=cfg.model===truckId;
 const hold=big?.48:.245;
 for(const hz of big?[146,184,220]:cfg.model===9?[492,585]:[392,494]){
  const o=a.createOscillator(),filter=a.createBiquadFilter(),g=a.createGain();
  o.type=big?'sawtooth':'square';o.frequency.value=hz;
  filter.type='lowpass';filter.frequency.value=big?950:1550;
  o.connect(filter);filter.connect(g);g.connect(mix);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.00175*cfg.horn,t+.016);
  g.gain.setValueAtTime(.00175*cfg.horn,t+hold);g.gain.exponentialRampToValueAtTime(.0001,t+hold+.092);
  o.start(t);o.stop(t+hold+.1)
 }
}
function audioStart(){
 if(sound){if(sound.a.state==='suspended')sound.a.resume();return}
 if(!window.AudioContext)return;
 const a=new AudioContext(),mix=a.createGain(),comp=a.createDynamicsCompressor();
 mix.gain.value=0;mix.connect(comp);comp.connect(a.destination);
 comp.threshold.value=-13;comp.ratio.value=5;
 function gain(parent){let g=a.createGain();g.gain.value=0;g.connect(parent);return g}
 function filter(dst,type,hz,q){let f=a.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(dst);return f}
 let motor=gain(mix),pipe=gain(mix),wind=gain(mix),hiss=gain(mix);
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
 let breeze=filter(wind,'lowpass',700,.6),grit=filter(hiss,'bandpass',610,.85);
 n.connect(breeze);n.connect(grit);n.start();
 sound={a,mix,motor,pipe,wind,hiss,engine,bass,whine,whineGain,noise,intake,outlet,breeze,grit}
}
function burble(amp){
 if(![1,2,4,8].includes(cfg.model)||!sound||!cfg.exhaust||cfg.mute||paused||panelOpen)return;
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
 let {a,mix,motor,pipe,wind,hiss,engine,bass,whine,whineGain,intake,outlet,breeze,grit}=sound,t=a.currentTime;
 if(sound.lastUpdate!=null&&t-sound.lastUpdate<.014)return;
 sound.lastUpdate=t;
 if(sound.voice!==cfg.model)selectEngine(sound,cfg.model);
 const [cyl,ratio,res,cut,turbo,rough]=engines[cfg.model];
 let v=abs(car.v),L=car.load,r=car.rpm/7100,cab=cfg.cam===2;
 const hz=car.rpm*cyl/120*ratio*(1+rough*(1-r)*(.63*sin(t*25)+.37*sin(t*47)));
 const set=(param,val,dt=.035)=>param.setTargetAtTime(val,t,dt);
 set(mix.gain,paused||panelOpen||cfg.mute?0:cfg.volume*.01);
 set(engine.frequency,hz,.012);set(bass.frequency,hz*(cfg.model===2?.668:.4998),.018);set(whine.frequency,hz*(4.85+turbo*13)+r*162);
 set(whineGain.gain,turbo*(.025+.25*L*r));
 set(intake.frequency,res*(cab?.64:1)*(.73+1.64*r+.64*L));set(outlet.frequency,cut*(.55+1.28*r+.57*L));
 const truck=cfg.model===truckId;
 mixTruck(sound,truck,set,cab,L);
 set(motor.gain,truck?0:cfg.engine*.0017*(.43+r*.48+L*.64));
 set(pipe.gain,truck?0:cfg.exhaust*(cab?.00115:.0021)*(.43+r*.48+L*.84));
 set(hiss.gain,truck?cfg.engine*.00045*(.12+L*1.95):cfg.engine*.00067*(.14+r*.36+L));set(grit.frequency,220+r*1060);
 set(breeze.frequency,320+v*12);set(wind.gain,cfg.road*.001*(v*.059+(cfg.weather===2?.85:0))*(cab?.62:1));
 if(blinker!==flash()){blinker=flash();if(car.signal)tap(blinker?960:740,.057,.16)}
}
