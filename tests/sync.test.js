const test=require('node:test'),assert=require('node:assert'),vm=require('vm'),fs=require('fs');
const {parseWorkbook,parseBackup}=require('../io.js');
function device(store=new Map(),server){const el={},c={localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},window:{},addEventListener(){},setInterval(){},setTimeout(){},
 document:{getElementById:()=>el,documentElement:{dataset:{}},addEventListener(){},querySelector:()=>null}};vm.createContext(c);vm.runInContext(fs.readFileSync(__dirname+'/../app.js','utf8'),c);
 const run=x=>vm.runInContext(x,c);if(server){c.SERVER={doc:id=>({get:async()=>({exists:true}),update:async p=>{if(server.down)throw Error('offline');server[id]={...server[id],...p}}})};run('col=SERVER;ready=true')}return{c,run}}
const wait=()=>new Promise(r=>setImmediate(r));
test('offline edits survive restart, then sync',async()=>{const store=new Map(),server={down:true};device(store,server).run("save('m-2027-01','h0_1',true)");await wait();
 server.down=false;const d=device(store,server);await d.run('flush()');assert.equal(server['m-2027-01'].h0_1,true);assert.equal(d.run('Object.keys(pend).length'),0)});
test('two devices keep both habit edits',async()=>{const server={},a=device(new Map(),server),b=device(new Map(),server);
 a.run("setF('h0',{n:'Early'})");await wait();b.run("setF('h1',{color:'#ff0000'})");await wait();assert.equal(server.meta['h0.n'],'Early');assert.equal(server.meta['h1.color'],'#ff0000')});
test('create, archive, restore keep history',()=>{const d=device();d.run("cache.meta={'n.n':'New','n.start':'2027-03-11'}");const g=()=>d.run("stats(2027,2).hs.find(h=>h.id==='n').g");
 assert.equal(g(),21);d.run("Object.assign(cache.meta,{'n.x':1,'n.off':'2027-03-21:'})");assert.equal(g(),10);
 d.run("const r=restore(habits().find(h=>h.id==='n'),'2027-03-26');cache.meta['n.x']=r.x;cache.meta['n.off']=r.off");assert.equal(g(),16)});
test('annual total over a leap year',()=>assert.equal(device().run('[...Array(12).keys()].reduce((s,m)=>s+stats(2028,m).goal,0)'),8*366));
test('backup restores',()=>{assert.equal(parseBackup('{"app":"habit-tracker","docs":{"meta":{}}}').meta!==undefined,true);assert.throws(()=>parseBackup('{}'))});
test('Excel import reads ticks, mood, sleep',()=>{const r=parseWorkbook({Sheets:{Setup:{B3:{v:2027},B5:{v:'Gym'}},January:{C14:{v:true},D31:{v:7},D32:{v:6.5}}}});
 assert.deepEqual(r.docs['m-2027-01'],{'x-Gym_1':true,mood_2:7,sleep_2:6.5})});
