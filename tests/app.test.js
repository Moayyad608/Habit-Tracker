const test=require('node:test'),assert=require('node:assert'),vm=require('vm'),fs=require('fs');
const {mergeImport,toCSV}=require('../io.js');
function app(){const el={},c={localStorage:{getItem:()=>null,setItem(){}},window:{},addEventListener(){},setInterval(){},setTimeout(){},
 document:{getElementById:()=>el,documentElement:{dataset:{}},addEventListener(){},querySelector:()=>null}};el.scrollLeft=0;
 vm.createContext(c);vm.runInContext(fs.readFileSync(__dirname+'/../app.js','utf8'),c);return c}
test('leap year, totals and weeks',()=>{const c=app();vm.runInContext("cache['m-2028-02']={h0_1:true,h0_29:true,h1_1:true}",c);const s=c.stats(2028,1);
 assert.equal(s.D,29);assert.equal(s.goal,8*29);assert.equal(s.done,3);assert.equal(s.wk.length,5);assert.equal(s.day[0],2/8)});
test('averages ignore missing days',()=>{const c=app();assert.equal(vm.runInContext("avg({mood_1:6,mood_3:9,mood_4:''},'mood_',[1,2,3,4])",c),'7.5')});
test('import does not duplicate habits',()=>{const r=mergeImport([{id:'h0',n:'Gym'}],{habits:[{id:'x-B5',n:'Gym'}],docs:{'m-2027-01':{'x-B5_2':true}}});
 assert.equal(r.meta,undefined);assert.deepEqual(r['m-2027-01'],{h0_2:true})});
test('CSV dates and values',()=>assert.match(toCSV({'m-2027-01':{h0_2:true}},[{id:'h0',n:'Gym'}]),/"2027-01-02","Gym","1"/));
