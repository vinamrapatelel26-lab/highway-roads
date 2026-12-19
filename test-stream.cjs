// Simulate slow chunks, interrupted downloads, a warm cache and direct file loading.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const get=name=>fs.readFileSync(__dirname+'/'+name);
const html=get('index.html').toString(),files=Array.from(html.matchAll(/<script src="([^"?]+)/g),m=>m[1]);
const size=get('index.html').length+files.reduce((n,f)=>n+get(f).length,0);
const hornSize=get('creta-horn.js').length;
// V14 moves both recordings off the critical path. Keep the total below V13's budget.
assert(hornSize<34000&&get('truck-horn.js').length<220000&&size<350000);
assert(files.every(file=>!file.endsWith('-horn.js')));
const nodes={},requests=[],store=new Map(),bars=[];
let fail=false,block=true,timer=null;
const sandbox=vm.createContext({
 URL,TextDecoder,AbortController,AbortSignal,Blob,Response,Uint8Array,DecompressionStream,crypto,atob,console:{warn(){}},
 truckId:10,stage:'welcome',cfg:{model:1,warmGarage:true},previewId:1,navigator:{connection:{}},location:{protocol:'https:'},
 document:{hidden:false,baseURI:'https://example.org/highway-roads/',addEventListener(){},getElementById(){return null}},
 $:id=>nodes[id]??={dataset:{},style:{set width(value){bars.push(value)}}},
 builtCars:new Map(),replacements:new Map(),fleet:Array.from({length:13},(_,i)=>({name:'car'+i})),
 panelOpen:false,lastBackdrop:'x',loadCar:(data,id)=>{assert.equal(Buffer.from(data).toString('ascii',0,4),'glTF');return {id}},
 setTimeout:fn=>{timer=fn;return 1},clearTimeout:()=>{timer=null},
 caches:{open:async()=>({match:url=>store.get(url)?.clone(),put:(url,res)=>store.set(url,res),delete:url=>store.delete(url)})},
 fetch:async(url,{signal,priority})=>{
  const name=new URL(url).pathname.split('/').pop();
  requests.push({name,signal,priority});
  if(block)await new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('aborted'))));
  if(fail)return new Response('Error',{status:503});
  const bytes=get(name);
  return new Response(new ReadableStream({start(c){
   for(let i=0;i<bytes.length;i+=65536)c.enqueue(bytes.subarray(i,i+65536));
   c.close()
  }}))
 }
});
sandbox.window=sandbox;
const run=code=>vm.runInContext(code,sandbox);
run(get('cars.js').toString());run(get('stream.js').toString());
const cars=run('carFiles');
assert(cars.every(c=>!files.includes(c.file)&&c.size+size<10000000));
console.log('Bytes before any model',size,'with default car',size+cars[1].size,'with all cars',size+cars.reduce((n,f)=>n+f.size,0));
(async()=>{
 run('syncCar()');await new Promise(setImmediate);
 assert.equal(requests.length,1);
 block=false;
 run("stage='garage';previewId=2;syncCar()");
 await run('requestCar(2)');
 assert(requests[0].signal.aborted);assert(!sandbox.builtCars.has(1));assert(sandbox.builtCars.has(2));
 assert(bars.includes('100%')&&bars.some(x=>parseFloat(x)>0&&parseFloat(x)<100));
 sandbox.builtCars.clear();await run('requestCar(2)');assert.equal(requests.length,2);
 store.set(new URL(cars[2].file,sandbox.document.baseURI).href,new Response('bad data'));
 sandbox.builtCars.clear();await run('requestCar(2)');assert.equal(requests.length,3);
 fail=true;run('previewId=4;syncCar()');await run('requestCar(4)');
 assert(!nodes.carRetry.hidden);assert(!sandbox.builtCars.has(4));
 fail=false;nodes.carRetry.onclick();await run('requestCar(4)');
 assert(sandbox.builtCars.has(4)&&nodes.carLoad.hidden);
 run("stage='road';cfg.model=4;syncCar()");assert(timer);
 const count=sandbox.builtCars.size;await timer();
 assert.equal(requests.at(-1).priority,'low');assert.equal(count,sandbox.builtCars.size);
 run("navigator.connection.saveData=true;stopWarmup();scheduleWarmup()");assert(!timer);
 run("navigator.connection.saveData=false;cfg.warmGarage=false;scheduleWarmup()");assert(!timer);
 run("cfg.world=0;cfg.density=44;cfg.warmGarage=true;navigator.connection.saveData=true;scheduleWarmup()");
 assert(!run('carTasks.has(truckId)'));
 run("navigator.connection.saveData=false;cfg.world=4;scheduleWarmup()");
 assert(!run('carTasks.has(truckId)'));
 run("stopWarmup();cfg.world=1;scheduleWarmup()");
 assert(run('carTasks.has(truckId)'));
 await run('carTasks.get(truckId).promise');assert(sandbox.builtCars.has(10));
 run("stopWarmup();cfg.warmGarage=false");
 const net=requests.length;
 sandbox.location.protocol='file:';
 sandbox.document.createElement=()=>({remove(){}});
 sandbox.document.head={appendChild(s){run(get(s.src).toString());s.onload()}};
 for(let id=0;id<cars.length;id++){
  sandbox.builtCars.clear();await run('requestCar('+id+')');assert(sandbox.builtCars.has(id))
 }
 assert.equal(requests.length,net);
 let cabRequests=0;
 sandbox.document.head.appendChild=s=>{
  assert.equal(s.src.split('?')[0],'truck-cab.js');
  cabRequests++;run(get('truck-cab.js').toString());s.onload()
 };
 run('stage="road";cfg.model=1;syncCar()');assert.equal(cabRequests,0);
 run('cfg.model=truckId;syncCar();syncCar()');assert.equal(cabRequests,1);
 assert(run("typeof truckCab.wheel==='function'&&typeof truckCab.shell==='function'"));
 console.log('Player truck cab loaded once, independent of background traffic PASS');
 console.log('Progress, cancellation, cache reuse and repair, retry, preload, data saver and offline mode PASS')
})().catch(e=>{console.error(e);process.exitCode=1});
