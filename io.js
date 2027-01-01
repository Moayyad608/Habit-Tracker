const MONTHS='January February March April May June July August September October November December'.split(' ');
function parseWorkbook(wb){const S=wb.Sheets.Setup;if(!S)throw Error('No Setup sheet');
 const val=(s,a)=>s[a]?.v,year=+val(S,'B3');if(!year)throw Error('No year in Setup!B3');
 const habits=[],slot={},docs={};
 for(const [c,x] of [['B',0],['D',1]])for(let r=5;r<=19;r++){const n=String(val(S,c+r)??'').trim();if(!n)continue;const h={id:'x-'+encodeURIComponent(n).replace(/'/g,'%27'),n,x};habits.push(h);if(!x)slot[r+9]=h.id}
 MONTHS.forEach((name,m)=>{const s=wb.Sheets[name];if(!s)return;const d={};
  for(let c=2;c<=32;c++){const col=c<26?String.fromCharCode(65+c):'A'+String.fromCharCode(39+c),day=c-1;if(day>new Date(year,m+1,0).getDate())break;
   for(let r=14;r<=28;r++)if(slot[r]&&val(s,col+r)===true)d[slot[r]+'_'+day]=true;
   for(const [r,k] of [[31,'mood_'],[32,'sleep_']]){const v=val(s,col+r);if(typeof v==='number')d[k+day]=v}}
  if(Object.keys(d).length)docs['m-'+year+'-'+String(m+1).padStart(2,'0')]=d});
 return{year,habits,docs}}
// Match habits by name so importing twice never duplicates them
function mergeImport(current,imp){const list=current.map(h=>({...h})),map={};
 for(const h of imp.habits){const e=list.find(c=>c.n===h.n&&!c.del);if(e){map[h.id]=e.id;continue}
  let id=h.id;while(list.some(c=>c.id===id))id+='~';list.push({...h,id});map[h.id]=id}
 const docs={};for(const d in imp.docs){docs[d]={};for(const k in imp.docs[d]){const i=k.lastIndexOf('_'),id=k.slice(0,i);docs[d][(map[id]||id)+k.slice(i)]=imp.docs[d][k]}}
 const meta={};for(const h of list.slice(current.length)){meta[h.id+'.n']=h.n;meta[h.id+'.x']=h.x;meta[h.id+'.del']=0;meta[h.id+'.off']='';meta[h.id+'.o']=1e12+Object.keys(meta).length}
 return Object.keys(meta).length?{...docs,meta}:docs}
function parseBackup(text){const b=JSON.parse(text);if(b.app!=='habit-tracker'||typeof b.docs!=='object')throw Error('Not a backup file');if(Object.values(b.docs).some(d=>Object.keys(d).some(k=>/[<>"]/.test(k))))throw Error('Unsafe backup file');return b.docs}
function toICS(habits,date,tz){const esc=s=>String(s).replace(/([\\;,])/g,'\\$1').replace(/\n/g,' ');
 return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//habit-tracker//EN',...habits.flatMap(h=>['BEGIN:VEVENT','UID:'+h.id+'@habit-tracker','DTSTAMP:'+date.replace(/-/g,'')+'T000000Z',(tz?'DTSTART;TZID='+tz+':':'DTSTART:')+(h.start>date?h.start:date).replace(/-/g,'')+'T'+h.rem.replace(':','')+'00','DURATION:PT10M','RRULE:FREQ=DAILY','SUMMARY:'+esc(h.n),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+esc(h.n),'TRIGGER:PT0S','END:VALARM','END:VEVENT']),'END:VCALENDAR'].join('\r\n')}
function toCSV(docs,habits){const q=s=>{s=String(s);if(/^[=+\-@]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'},rows=[['date','item','value']];
 for(const d of Object.keys(docs).sort()){if(d==='meta')continue;for(const [k,v] of Object.entries(docs[d])){if(v===''||v===false||v==null)continue;
  const i=k.lastIndexOf('_'),id=k.slice(0,i);rows.push([d.slice(2)+'-'+k.slice(i+1).padStart(2,'0'),habits.find(h=>h.id===id)?.n??id,v===true?1:v])}}
 return rows.map(r=>r.map(q).join(',')).join('\n')}
if(typeof module!=='undefined')module.exports={parseWorkbook,mergeImport,toCSV,parseBackup,toICS};
