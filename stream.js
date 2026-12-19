'use strict';
// Car payloads share one format across HTTPS, extracted folders and the offline edition.
const carCacheName='highway-roads/models-v12';
const carTasks=new Map(),carFailures=new Set(),warmCars=new Set();
const localCarScripts=new Map();
let foregroundCar=-1,backgroundJob=null,warmTimer=0;

function carPackage(id,data){
 localCarScripts.get(id)?.(data);
}
function localCar(id){
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  localCarScripts.set(id,resolve);
  script.src=carFiles[id].file;
  script.onload=script.onerror=()=>{
   localCarScripts.delete(id);script.remove();
   reject(Error('Car file unavailable'))
  };
  document.head.appendChild(script)
 })
}
async function carStore(){
 try{return await window.caches?.open(carCacheName)}catch{return null}
}
async function downloadCar(id,signal,progress,preload=false,refresh=false){
 const {file,size,digest}=carFiles[id],cache=await carStore();
 const url=new URL(file,document.baseURI).href;
 let res;
 if(!refresh&&cache)try{res=await cache.match(url)}catch{}
 if(signal.aborted)throw Error('Cancelled');
 const hit=!!res;
 if(!res){
  const requestSignal=AbortSignal.any&&AbortSignal.timeout?AbortSignal.any([signal,AbortSignal.timeout(120000)]):signal;
  res=await fetch(url,{signal:requestSignal,cache:refresh?'reload':'force-cache',priority:preload?'low':'high'})
 }
 if(!res.ok||!res.body)throw Error('Car download failed');
 const bytes=new Uint8Array(size),reader=res.body.getReader();
 let n=0;
 for(;;){
  const {done,value}=await reader.read();
  if(done)break;
  if(signal.aborted||n+value.length>size){await reader.cancel();throw Error('Car stream interrupted')}
  bytes.set(value,n);n+=value.length;progress(n,size,hit)
 }
 const hash=window.crypto?.subtle?new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)):null;
 if(n!==size||hash&&Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')!==digest){
  if(cache)try{await cache.delete(url)}catch{}
  if(!refresh&&!signal.aborted)return downloadCar(id,signal,progress,preload,true);
  throw Error('Invalid car data')
 }
 if(signal.aborted)throw Error('Cancelled');
 if(cache&&!hit)try{await cache.put(url,new Response(bytes))}catch{}
 warmCars.add(id);
 if(preload)return;
 const text=new TextDecoder().decode(bytes),prefix='carPackage('+id+',"';
 if(!text.startsWith(prefix)||!text.endsWith('");\n'))throw Error('Invalid car package');
 return text.slice(prefix.length,-4)
}
async function unpackCar(data){
 const compressed=Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),c=>c.charCodeAt(0));
 const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Response(stream).arrayBuffer()
}
function reportCar(id,label,pct,retry=false){
 if(id!==foregroundCar)return;
 const box=$('carLoad');
 box.hidden=panelOpen||stage==='pause'||stage==='loading'||(stage==='road'&&$('hud').hidden);
 $('carLabel').textContent=fleet[id].name;
 $('carAmount').textContent=label;
 $('carRetry').hidden=!retry;
 $('carLine').style.width=pct+'%';
 box.dataset.stage=stage;
 box.dataset.error=retry?'yes':'no'
}
function stopWarmup(){
 clearTimeout(warmTimer);warmTimer=0;
 if(backgroundJob){backgroundJob.abort();backgroundJob=null}
}
function warmEnabled(){
 const c=navigator.connection;
 return cfg.warmGarage&&location.protocol==='https:'&&!c?.saveData&&c?.type!=='cellular'&&
   !['slow-2g','2g','3g'].includes(c?.effectiveType)&&!document.hidden&&stage==='road'&&!panelOpen
}
// Store compressed models in the background. Only the selected vehicle and shared traffic truck need geometry on arrival.
function scheduleWarmup(){
 // Traffic gets one shared truck after the selected car is ready. Respect limited data.
 if(stage==='road'&&!panelOpen&&cfg.world!==4&&cfg.density&&
    (!carFiles[foregroundCar]||builtCars.has(foregroundCar)||replacements.has(foregroundCar))&&!builtCars.has(truckId)&&!carFailures.has(truckId)&&!carTasks.size&&
    (location.protocol==='file:'||warmEnabled())){
  requestCar(truckId,false,true);return
 }
 if(warmTimer||backgroundJob||carTasks.size||!warmEnabled())return;
 const next=carFiles.map((f,id)=>id).filter(id=>!warmCars.has(id)&&!builtCars.has(id)&&!replacements.has(id)&&!carFailures.has(id))
   .sort((a,b)=>carFiles[a].size-carFiles[b].size)[0];
 if(next==null)return;
 warmTimer=setTimeout(async()=>{
  warmTimer=0;
  if(!warmEnabled()||carTasks.size)return;
  const ctrl=backgroundJob=new AbortController();
  let ok=false;
  try{
   await downloadCar(next,ctrl.signal,()=>{},true);ok=true
  }catch{}finally{
   if(backgroundJob===ctrl){backgroundJob=null;if(ok)scheduleWarmup()}
  }
 },8000)
}
async function requestCar(id,retry=false,trafficOnly=false){
 if(!carFiles[id]||builtCars.has(id)||!trafficOnly&&replacements.has(id))return;
 if(carTasks.has(id))return carTasks.get(id).promise;
 if(carFailures.has(id)&&!retry)return;
 carFailures.delete(id);stopWarmup();
 const ctrl=new AbortController(),task={ctrl};
 carTasks.set(id,task);
 task.promise=(async()=>{
  try{
   const embedded=document.getElementById('packed-car-'+id)?.textContent;
   let data;
   if(typeof embedded==='string'&&embedded.length)data=embedded;
   else if(location.protocol==='file:')data=await localCar(id);
   else data=await downloadCar(id,ctrl.signal,(n,total,hit)=>{
    const pct=Math.floor(100*n/total);
    reportCar(id,hit?'From cache':pct+'%',pct)
   },false,retry);
   if(ctrl.signal.aborted)return;
   reportCar(id,'Preparing',100);
   const glb=await unpackCar(data);
   if(ctrl.signal.aborted||!trafficOnly&&replacements.has(id))return;
   const carModel=typeof streamGeometry==='function'?await streamGeometry(glb,id):loadCar(glb,id,true);
   if(ctrl.signal.aborted){carModel.dispose();return}
   builtCars.set(id,carModel);
   lastBackdrop='';
   if(id===foregroundCar)$('carLoad').hidden=true
  }catch(error){
   if(!ctrl.signal.aborted){
    carFailures.add(id);reportCar(id,'Basic model',0,true);
    console.warn('Using lightweight car for '+fleet[id].name,error)
   }
  }finally{
   if(carTasks.get(id)===task)carTasks.delete(id);
   scheduleWarmup()
  }
 })();
 return task.promise
}
// Request the dedicated cab only when the player selects the truck.
let cabPending=false;
function requestCab(){
 if(cabPending||typeof truckCab!=='undefined')return;
 const script=document.createElement('script');
 script.src='truck-cab.js?v=133';cabPending=true;
 script.onload=script.onerror=()=>{cabPending=false;script.remove()};
 document.head.appendChild(script)
}
function syncCar(){
 const id=stage==='garage'?previewId:cfg.model;
 if(stage!=='road'||panelOpen)stopWarmup();
 for(const [other,task] of carTasks)if((other!==id||replacements.has(other))&&!(stage==='road'&&other===truckId&&cfg.world!==4)){
  task.ctrl.abort();carTasks.delete(other)
 }
 foregroundCar=id;
 if(id===truckId)requestCab();
 if(typeof requestRecording==='function'&&(id===truckId||id===cretaId))requestRecording(id===truckId);
 $('carLoad').hidden=true;
 if(carFiles[id]&&!replacements.has(id)&&!builtCars.has(id)){
  if(carFailures.has(id))reportCar(id,'Basic model',0,true);
  else{reportCar(id,'Loading',0);requestCar(id)}
 }else scheduleWarmup()
}
$('carRetry').onclick=()=>{
 const id=foregroundCar;
 reportCar(id,'Loading',0);
 requestCar(id,true)
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopWarmup();else scheduleWarmup()});
