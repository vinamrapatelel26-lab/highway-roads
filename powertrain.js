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
 // Six cylinders in four strokes give three combustion events per revolution.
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
 if(!sound||!cfg.exhaust||cfg.mute||paused||panelOpen)return;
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
 let v=abs(car.v),hz=car.rpm*player().pitch/20,L=car.load,r=car.rpm/7100,cab=cfg.cam===2;
 const set=(param,val,dt=.035)=>param.setTargetAtTime(val,t,dt);
 set(mix.gain,paused||panelOpen||cfg.mute?0:cfg.volume*.01);
 set(engine.frequency,hz,.012);set(bass.frequency,hz*([2,3].includes(cfg.model)?.668:.4998),.018);set(whine.frequency,hz*3.01);
 set(whineGain.gain,.014+.039*L*r);
 set(intake.frequency,(cab?410:580)*player().pitch+r*1040+L*750);set(outlet.frequency,160+480*r+230*L);
 set(motor.gain,cfg.engine*.0017*(.43+r*.48+L*.64));
 set(pipe.gain,cfg.exhaust*(cab?.00115:.0021)*(.43+r*.48+L*.84));
 set(hiss.gain,cfg.engine*.00067*(.14+r*.36+L));set(grit.frequency,220+r*1060);
 set(breeze.frequency,320+v*12);set(wind.gain,cfg.road*.001*(v*.059+(cfg.weather===2?.85:0))*(cab?.62:1));
 if(blinker!==flash()){blinker=flash();if(car.signal)tap(blinker?960:740,.057,.16)}
}
