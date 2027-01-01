const test=require('node:test'),assert=require('node:assert'),vm=require('vm'),fs=require('fs');
const {mergeImport,toICS}=require('../io.js');
function app(){const el={},c={localStorage:{getItem:()=>null,setItem(){}},window:{},addEventListener(){},setInterval(){},setTimeout(){},
 document:{getElementById:()=>el,documentElement:{dataset:{}},addEventListener(){},querySelector:()=>null}};vm.createContext(c);vm.runInContext(fs.readFileSync(__dirname+'/../app.js','utf8'),c);return x=>vm.runInContext(x,c)}
test('time zone changes the calendar date',()=>{const r=app(),at="zoned(new Date('2027-01-31T22:30:00Z')).getDate()";
 r("cache.meta={tz:'Asia/Riyadh'}");assert.equal(r(at),1);r("cache.meta={tz:'America/New_York'}");assert.equal(r(at),31)});
test('date formats',()=>{const r=app(),f=df=>{r(`cache.meta={df:'${df}'}`);return r("fmt('2027-03-09')")};
 assert.deepEqual(['dmy','mdy','ymd'].map(f),['09/03/2027','03/09/2027','2027-03-09'])});
test('rename, archive and delete keep history',()=>{const r=app();r("cache['m-2027-01']={h0_3:true}");const before=r("stats(2027,0).goal");
 r("cache.meta={'h0.n':'Renamed','h0.x':1,'h0.off':'2027-02-01:','h0.del':1}");assert.equal(r("stats(2027,0).goal"),before);assert.equal(r("stats(2027,0).done"),1);assert.equal(r("stats(2027,2).hs.some(h=>h.id==='h0')"),false)});
test('calendar export respects start date and zone',()=>{const s=toICS([{id:'a',n:'Gym',rem:'07:30',start:'2027-05-01'}],'2027-01-02','Asia/Riyadh');assert.match(s,/DTSTART;TZID=Asia\/Riyadh:20270501T073000/)});
test('import never overwrites a renamed or deleted habit',()=>{for(const old of [{id:'x-Gym',n:'Lift'},{id:'x-Gym',n:'Gym',del:1}]){
 const r=mergeImport([old],{habits:[{id:'x-Gym',n:'Gym',x:0}],docs:{'m-2027-01':{'x-Gym_1':true}}});assert.equal(r.meta['x-Gym~.n'],'Gym');assert.equal(r['m-2027-01']['x-Gym~_1'],true)}});
