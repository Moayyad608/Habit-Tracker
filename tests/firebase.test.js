const test=require('node:test'),assert=require('node:assert'),vm=require('vm'),fs=require('fs');
function boot(){const els={},writes=[],fake={},store=new Map();const el=id=>els[id]??={};
 const ref={doc:id=>({set:async(p,o)=>writes.push([id,p,o])}),onSnapshot:(o,next)=>{fake.snap=next;return()=>{}}};
 const auth={onAuthStateChanged:f=>fake.login=f};
 const c={localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem(){}},navigator:{onLine:true},
  window:{CONFIG:{apiKey:'k'},firebase:true},firebase:{initializeApp(){},auth:()=>auth,firestore:()=>({collection:()=>({doc:()=>({collection:()=>ref})})})},
  addEventListener(){},setInterval(){},setTimeout(){},document:{getElementById:el,documentElement:{dataset:{}},addEventListener(){},querySelector:()=>null}};
 vm.createContext(c);for(const f of['app.js','io.js','sync.js'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f,'utf8'),c);
 return{run:x=>vm.runInContext(x,c),fake,writes,c}}
const wait=()=>new Promise(r=>setImmediate(r)),snap=(fromCache,docs)=>({metadata:{fromCache},docs:Object.entries(docs).map(([id,d])=>({id,data:()=>d}))});
test('cached snapshots are ignored; server data loads',()=>{const a=boot();a.fake.login({uid:'u1',email:'a@b.c'});
 a.fake.snap(snap(true,{meta:{x:1}}));assert.equal(a.run('ready'),false);a.fake.snap(snap(false,{meta:{tz:'Asia/Riyadh'}}));assert.equal(a.run("doc('meta').tz"),'Asia/Riyadh')});
test('offline changes wait, then merge-write',async()=>{const a=boot();a.fake.login({uid:'u1'});a.c.navigator.onLine=false;a.fake.snap(snap(false,{}));
 a.run("save('m-2027-01','h0_1',true)");await wait();assert.equal(a.writes.length,0);assert.equal(a.run('Object.keys(pend).length'),1);
 a.c.navigator.onLine=true;await a.run('flush()');assert.equal(JSON.stringify(a.writes[0]),'["m-2027-01",{"h0_1":true},{"merge":true}]');assert.equal(a.run('Object.keys(pend).length'),0)});
test('another account never receives the previous data',()=>{const a=boot();a.fake.login({uid:'u1'});a.run("cache={meta:{tz:'x'}}");a.fake.login({uid:'u2'});assert.equal(a.run('Object.keys(cache).length+Object.keys(pend).length'),0)});
