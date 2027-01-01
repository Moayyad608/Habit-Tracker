
const L={en:{t:'HABIT TRACKER',month:'Month',year:'Year',set:'Habits',today:'Today',goal:'Goal',act:'Actual',left:'Left',pct:'%',an:'Analysis',week:'Week',daily:'Daily progress',weekly:'Weekly progress',done:'Done',mood:'Mood (1-10)',sleep:'Hours of sleep',well:'Mental wellness',avg:'Average',streak:'Streak',note:'Note for today',add:'Add habit',arch:'Archive',rest:'Restore',del:'Delete',sure:'Tap again to delete',my:'My habits',total:'Total',best:'Best month',none:'No habits yet. Add one under Habits.',saved:'Saved to cloud',pend:'Waiting to sync',local:'Saved on this device only',load:'Loading…',theme:'Light / dark',habit:'Habit'},
ar:{t:'متتبع العادات',month:'الشهر',year:'السنة',set:'العادات',today:'اليوم',goal:'الهدف',act:'المنجز',left:'المتبقي',pct:'٪',an:'التحليل',week:'الأسبوع',daily:'التقدم اليومي',weekly:'التقدم الأسبوعي',done:'مكتمل',mood:'المزاج (1-10)',sleep:'ساعات النوم',well:'الصحة النفسية',avg:'المتوسط',streak:'التتابع',note:'ملاحظة اليوم',add:'إضافة عادة',arch:'أرشفة',rest:'استعادة',del:'حذف',sure:'اضغط مرة أخرى للحذف',my:'عاداتي',total:'المجموع',best:'أفضل شهر',none:'لا توجد عادات. أضف من «العادات».',saved:'محفوظ في السحابة',pend:'بانتظار المزامنة',local:'محفوظ على هذا الجهاز فقط',load:'جار التحميل…',theme:'فاتح / داكن',habit:'العادة'}};
const names=['Wake up at 05:00 ⏰','Gym 💪','Reading / Learning 📖','Cold Shower 🚿','10k Steps 🚶','Social Media Detox 📵','No⛓️','No PC Games 💻'],old=['Day Planning 📅','Plan Tomorrow 📝','Goal Journaling 📓','No Procrastination 🎯','Project Work 🛠'];
const DEF=[...names.map((n,i)=>({id:'h'+i,n})),...old.map((n,i)=>({id:'a'+i,n,x:1}))];
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch{return d}},keep=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let cache=load('ht-cache',{}),pend=load('ht-pend',{}),lang=load('ht-lang','en'),col=null,ready=false,cloud=true,busy=false,view='month',armed='';
let now=new Date(),Y=now.getFullYear(),M=now.getMonth(),sel=now.getDate(),err='',synced='';
const doc=d=>({...cache[d],...pend[d]});
Object.assign(L.en,{cal:'Calendar',cfg:'Settings',start:'Start date',rem:'Reminder',color:'Color',icon:'Icon',lang:'Language',notif:'Notifications on this device',ics:'Add reminders to my calendar (.ics)',rnote:'In-app reminders fire only while the app is open. For alerts when it is closed, use the calendar file. iPhone notifications need the app on the Home Screen.',now:'Sync now',dl:'Download unsynced changes',off:'Offline',last:'Last sync'});
Object.assign(L.ar,{cal:'التقويم',cfg:'الإعدادات',start:'تاريخ البدء',rem:'تذكير',color:'اللون',icon:'الأيقونة',lang:'اللغة',notif:'الإشعارات على هذا الجهاز',ics:'إضافة التذكيرات إلى التقويم (.ics)',rnote:'تعمل تذكيرات التطبيق وهو مفتوح فقط. للتنبيه وهو مغلق استخدم ملف التقويم. إشعارات آيفون تتطلب إضافة التطبيق للشاشة الرئيسية.',now:'مزامنة الآن',dl:'تنزيل التغييرات غير المتزامنة',off:'غير متصل',last:'آخر مزامنة'});
const ymd=(y,m,d)=>y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0'),todayStr=()=>{const n=zoned();return ymd(n.getFullYear(),n.getMonth(),n.getDate())};
// "now" holds the wall-clock time of the chosen zone
function zoned(at=new Date()){const tz=doc('meta').tz;if(!tz)return at;
 try{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(at).map(x=>[x.type,+x.value]));return new Date(p.year,p.month-1,p.day,p.hour,p.minute)}catch{return at}}
function fmt(iso){if(!iso)return'';const[y,m,d]=iso.split('-');return{mdy:`${m}/${d}/${y}`,ymd:iso}[doc('meta').df]||`${d}/${m}/${y}`}
// Follow today across midnight or a zone change
function tick(){const p=now;now=zoned();if(Y===p.getFullYear()&&M===p.getMonth()){if(sel===p.getDate())sel=now.getDate();Y=now.getFullYear();M=now.getMonth()}}
now=zoned();Y=now.getFullYear();M=now.getMonth();sel=now.getDate();
Object.assign(L.en,{tz:'Time zone',df:'Date format',dev:'Device time zone'});Object.assign(L.ar,{tz:'المنطقة الزمنية',df:'صيغة التاريخ',dev:'توقيت الجهاز'});
function habits(){const m=doc('meta'),map=new Map((m.habits||DEF).map((h,i)=>[h.id,{o:i,...h}]));
 for(const k in m){const i=k.lastIndexOf('.');if(i<0)continue;const id=k.slice(0,i);if(!map.has(id))map.set(id,{id,n:'',o:1e15});map.get(id)[k.slice(i+1)]=m[k]}
 return[...map.values()].sort((a,b)=>a.o-b.o)}
// A habit is due from its start date, except during archived periods ("from:to")
function due(h,date){if(h.start&&date<h.start)return false;const p=(h.off||'').split(',').filter(Boolean);
 if(h.x&&!p.some(r=>r.endsWith(':')))return false;return!p.some(r=>{const[a,b]=r.split(':');return date>=a&&(!b||date<b)})}
function archive(h,date){return{x:1,off:[h.off,date+':'].filter(Boolean).join(',')}}
function restore(h,date){const o=h.off||'';return{x:0,del:0,off:o.endsWith(':')?o+date:[o,':'+date].filter(Boolean).join(',')}}
const label=h=>(h.icon?h.icon+' ':'')+h.n,tint=(h,on)=>on&&h.color?`background:${esc(h.color)};color:#fff`:'';
const key=(y,m)=>'m-'+y+'-'+String(m+1).padStart(2,'0'),dim=(y,m)=>new Date(y,m+1,0).getDate();
const isToday=(y,m,d)=>new Date(y,m,d).toDateString()===now.toDateString();
const mname=(m,f='long')=>new Date(2027,m).toLocaleString(lang,{month:f});
function save(d,k,v){(pend[d]??={})[k]=v;keep('ht-pend',pend);render();flush()}
async function flush(){if(busy||!col||!ready)return;busy=true;
 try{for(const d in pend){const patch={...pend[d]},r=col.doc(d),s=await r.get();await(s.exists?r.update(patch):r.set(patch));
  cache[d]={...cache[d],...patch};for(const k in patch)if(pend[d][k]===patch[k]||k==='habits')delete pend[d][k];if(!Object.keys(pend[d]).length)delete pend[d];keep('ht-pend',pend);keep('ht-cache',cache)}}
 catch(e){busy=false;err=e.message;status();return}
 busy=false;err='';synced=new Date();status();if(Object.keys(pend).length)setTimeout(flush,500)}
function stats(y,m){const D=dim(y,m),v=doc(key(y,m)),days=[...Array(D)].map((_,i)=>i+1);
 const cnt=(h,d)=>!!v[h.id+'_'+d]||due(h,ymd(y,m,d));
 const hs=habits().map(h=>{const g=days.filter(d=>cnt(h,d)).length,a=days.filter(d=>v[h.id+'_'+d]).length;return{...h,g,a,p:g?a/g:0}}).filter(h=>h.g);
 const goal=hs.reduce((s,h)=>s+h.g,0),done=hs.reduce((s,h)=>s+h.a,0);
 const rate=ds=>{let n=0,t=0;for(const d of ds)for(const h of hs)if(cnt(h,d)){t++;if(v[h.id+'_'+d])n++}return t?n/t:0};
 return{D,v,days,hs,goal,done,day:days.map(d=>rate([d])),wk:[0,7,14,21,28].filter(s=>s<D).map(s=>rate(days.slice(s,s+7))),p:goal?done/goal:0}}
function streak(id){let d=new Date(now.getFullYear(),now.getMonth(),now.getDate()),n=0;const on=()=>doc(key(d.getFullYear(),d.getMonth()))[id+'_'+d.getDate()];
 if(!on())d.setDate(d.getDate()-1);while(on()){n++;d.setDate(d.getDate()-1)}return n}
const pc=x=>Math.round(x*100)+'%';
const bars=(a,lab)=>`<svg viewBox="0 0 320 120" direction="ltr">${a.map((x,i)=>{const w=320/a.length;return`<rect x="${i*w+1}" y="${105-x*95}" width="${w-2}" height="${x*95}" fill="var(--gold)"><title>${lab(i)}: ${pc(x)}</title></rect>${a.length<8||i%5==0?`<text x="${i*w+w/2}" y="117" text-anchor="middle">${lab(i)}</text>`:''}`}).join('')}<line x1="0" x2="320" y1="105" y2="105" stroke="var(--line)"/><text x="0" y="9">100%</text></svg>`;
const donut=p=>`<svg viewBox="0 0 120 120" style="max-width:180px;margin:auto"><circle cx="60" cy="60" r="45" fill="none" stroke="var(--line)" stroke-width="16"/><circle cx="60" cy="60" r="45" fill="none" stroke="var(--ink)" stroke-width="16" pathLength="100" stroke-dasharray="${p*100} 100" transform="rotate(-90 60 60)"/><text x="60" y="66" text-anchor="middle" style="font-size:18px">${pc(p)}</text></svg>`;
function line(v,days,k,max,color,dash){return days.map(d=>{const y=v[k+d];if(y==null||y==='')return'';const x=5+(d-1)*310/(days.length-1),Yp=100-y/max*90,p=v[k+(d-1)];
 return(p!=null&&p!==''?`<line x1="${x-310/(days.length-1)}" y1="${100-p/max*90}" x2="${x}" y2="${Yp}" stroke="${color}" ${dash}/>`:'')+`<circle cx="${x}" cy="${Yp}" r="2.5" fill="${color}"><title>${d}: ${+y}</title></circle>`}).join('')}
const avg=(v,k,ds)=>{const a=ds.map(d=>v[k+d]).filter(x=>x!=null&&x!=='').map(Number);return a.length?(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1):'–'};
function monthView(T){const S=stats(Y,M),d0=key(Y,M),{v,days,hs}=S;
 const fut=d=>new Date(Y,M,d)>now,cls=d=>(isToday(Y,M,d)?'today ':'')+(fut(d)?'fut':'');
 let h='';
 const td=now.getFullYear()==Y&&now.getMonth()==M?now.getDate():0;
 if(td)h+=`<div class="card"><h2>${T.today} <bdi dir="ltr">${fmt(todayStr())}</bdi> · ${pc(S.day[td-1])}</h2>${hs.filter(x=>due(x,ymd(Y,M,td))).map(x=>`<div class="row"><button class="c" style="${tint(x,v[x.id+'_'+td])}" data-t="${x.id}_${td}" aria-label="${esc(label(x))}" aria-pressed="${!!v[x.id+'_'+td]}">${v[x.id+'_'+td]?'✓':''}</button><span>${esc(label(x))}</span></div>`).join('')}<div class="row"><input class="g" data-v="note_${td}" aria-label="${T.note}" placeholder="${T.note}" value="${esc(v['note_'+td])}"></div></div>`;
 const num=(k,d,max,step)=>`<td><input type="number" inputmode="decimal" min="${k=='mood_'?1:0}" max="${max}" step="${step}" data-v="${k}${d}" aria-label="${k=='mood_'?T.mood:T.sleep} ${d}" value="${esc(v[k+d])}"></td>`;
 h+=`<h2>${T.my}</h2>${hs.length?'':`<p>${T.none}</p>`}<div class="scroll" id="grid"><table><tr><th class="name" rowspan="2">${T.habit}</th>${S.wk.map((_,i)=>`<th class="w" colspan="${Math.min(7,S.D-i*7)}">${T.week} ${i+1}</th>`).join('')}<th class="w" colspan="5">${T.an}</th></tr><tr>${days.map(d=>`<th class="${cls(d)}">${new Date(Y,M,d).toLocaleString(lang,{weekday:'short'}).slice(0,lang=='en'?2:9)}<br>${d}</th>`).join('')}${['goal','act','left','pct','streak'].map(k=>`<th>${T[k]}</th>`).join('')}</tr>
 ${hs.map(x=>`<tr><td class="name" title="${esc(label(x))}">${esc(label(x))}</td>${days.map(d=>`<td class="${cls(d)}"><button class="c" style="${tint(x,v[x.id+'_'+d])}" data-t="${x.id}_${d}" aria-label="${esc(label(x))} ${d}" aria-pressed="${!!v[x.id+'_'+d]}">${v[x.id+'_'+d]?'✓':''}</button></td>`).join('')}<td>${x.g}</td><td>${x.a}</td><td>${x.g-x.a}</td><td>${pc(x.p)}<div class="bar"><i style="width:${pc(x.p)}"></i></div></td><td>${streak(x.id)}</td></tr>`).join('')}
 <tr><th class="name">${T.daily}</th>${S.day.map(x=>`<td>${Math.round(x*100)}</td>`).join('')}</tr>
 <tr><th class="name">${T.mood}</th>${days.map(d=>num('mood_',d,10,1)).join('')}</tr><tr><th class="name">${T.sleep}</th>${days.map(d=>num('sleep_',d,24,.5)).join('')}</tr></table></div>
 <div class="cards" style="margin-top:12px"><div class="card"><h2>${T.daily}</h2>${bars(S.day,i=>i+1)}</div><div class="card"><h2>${T.weekly}</h2>${bars(S.wk,i=>T.week+' '+(i+1))}</div>
 <div class="card"><h2>${T.done} / ${T.left}</h2>${donut(S.p)}<p>${T.goal}: ${S.goal} · ${T.done}: ${S.done} · ${T.left}: ${S.goal-S.done}</p></div>
 <div class="card"><h2>${T.well}</h2><svg viewBox="0 0 320 110" direction="ltr">${line(v,days,'mood_',10,'var(--gold)','')}${line(v,days,'sleep_',24,'var(--ink)','stroke-dasharray="4 2"')}</svg><p style="color:var(--gold)">● ${T.mood} (0–10)</p><p>● ${T.sleep} (0–24)</p>
 <table><tr><th>${T.avg}</th>${S.wk.map((_,i)=>`<th>${i+1}</th>`).join('')}<th>${T.month}</th></tr>${[['mood_',T.mood],['sleep_',T.sleep]].map(([k,n])=>`<tr><td>${n}</td>${S.wk.map((_,i)=>`<td>${avg(v,k,days.slice(i*7,i*7+7))}</td>`).join('')}<td>${avg(v,k,days)}</td></tr>`).join('')}</table></div></div>
 <div class="card" style="margin-top:12px"><h2>${T.an}</h2>${[...hs].sort((a,b)=>b.p-a.p).map(x=>`<div class="row"><span>${esc(label(x))}</span><b>${pc(x.p)}</b></div>`).join('')}</div>`;return h}
function yearView(T){const a=[...Array(12)].map((_,m)=>stats(Y,m)),g=a.reduce((s,x)=>s+x.goal,0),c=a.reduce((s,x)=>s+x.done,0),b=a.reduce((i,x,j)=>x.p>a[i].p?j:i,0);
 return`<h2>${T.year} ${Y}</h2><div class="scroll"><table><tr><th>${T.month}</th><th>${T.goal}</th><th>${T.done}</th><th>${T.pct}</th></tr>${a.map((x,m)=>`<tr><td><button data-m="${m}">${mname(m)}</button></td><td>${x.goal}</td><td>${x.done}</td><td>${pc(x.p)}</td></tr>`).join('')}<tr><th>${T.total}</th><th>${g}</th><th>${c}</th><th>${pc(g?c/g:0)}</th></tr></table></div><div class="card">${bars(a.map(x=>x.p),i=>mname(i,'narrow'))}<p>${T.best}: ${c?mname(b):'–'}</p></div>`}
function habitView(T){const hs=habits().filter(h=>!h.del),f=(h,k,type,extra='')=>`<label>${T[k]} <input type="${type}" data-f="${k}" data-id="${h.id}" value="${esc(h[k==='rem'?'rem':k]||(type==='color'?'#14161f':''))}" ${extra}></label>`;
 const row=h=>`<div class="row" style="flex-wrap:wrap;border-top:1px solid var(--line);padding-top:6px"><input class="g" data-n="${h.id}" value="${esc(h.n)}" aria-label="${T.habit}"><label>${T.icon} <select data-f="icon" data-id="${h.id}">${['','⏰','💪','📖','🚿','🚶','📵','💻','📝','🎯','💧','🕌','😴','🥗','🩺'].map(i=>`<option ${i===(h.icon||'')?'selected':''}>${i}</option>`).join('')}</select></label>${f(h,'color','color')}${f(h,'start','date')}<bdi dir="ltr">${fmt(h.start)}</bdi>${f(h,'rem','time')}<button data-up="${h.id}" aria-label="↑">↑</button><button data-x="${h.id}">${h.x?T.rest:T.arch}</button><button data-del="${h.id}">${armed==h.id?T.sure:T.del}</button></div>`;
 return`<div class="card"><h2>${T.my}</h2>${hs.filter(h=>!h.x).map(row).join('')}<div class="row"><input class="g" id="new" maxlength="60" aria-label="${T.add}" placeholder="${T.add}"><button data-add>${T.add}</button></div><h2 style="margin:12px -10px">${T.arch}</h2>${hs.filter(h=>h.x).map(row).join('')}</div>`}
function calView(T){const S=stats(Y,M),d=Math.min(sel,S.D),v=S.v,lead=new Date(Y,M,1).getDay();
 const cells=S.days.map(n=>`<button data-day="${n}" class="${isToday(Y,M,n)?'today':''}" aria-pressed="${n===d}" style="min-width:0;padding:4px 0;${n===d?'outline:2px solid var(--gold);':''}background:color-mix(in srgb,var(--gold) ${Math.round(S.day[n-1]*60)}%,var(--cell))">${n}<br><small>${pc(S.day[n-1])}</small></button>`);
 const hs=S.hs.filter(h=>due(h,ymd(Y,M,d))||v[h.id+'_'+d]),inp=(k,t,extra)=>`<div class="row"><label class="g">${t} <input ${extra} data-v="${k}${d}" value="${esc(v[k+d])}"></label></div>`;
 return`<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px">${[...Array(7)].map((_,i)=>`<b style="text-align:center">${new Date(2023,0,1+i).toLocaleString(lang,{weekday:'narrow'})}</b>`).join('')}${'<span></span>'.repeat(lead)}${cells.join('')}</div>
 <div class="card" style="margin-top:12px"><h2><bdi dir="ltr">${fmt(ymd(Y,M,d))}</bdi></h2>${hs.map(h=>`<div class="row"><button class="c" data-t="${h.id}_${d}" aria-label="${esc(label(h))}" aria-pressed="${!!v[h.id+'_'+d]}" style="${tint(h,v[h.id+'_'+d])}">${v[h.id+'_'+d]?'✓':''}</button><span>${esc(label(h))}</span></div>`).join('')}${inp('mood_',T.mood,'type="number" min="1" max="10"')}${inp('sleep_',T.sleep,'type="number" min="0" max="24" step="0.5"')}${inp('note_',T.note,'type="text"')}</div>`}
function setView(T){return`<div class="card"><h2>${T.cfg}</h2><div class="row"><button data-lang>${T.lang}: ${lang=='en'?'English':'العربية'}</button><button data-theme-b>${T.theme}</button></div>
 <div class="row" style="flex-wrap:wrap"><label>${T.tz} <select data-p="tz"><option value="">${T.dev}</option>${Intl.supportedValuesOf('timeZone').map(z=>`<option ${z===doc('meta').tz?'selected':''}>${z}</option>`).join('')}</select></label><label>${T.df} <select data-p="df">${[['dmy','DD/MM/YYYY'],['mdy','MM/DD/YYYY'],['ymd','YYYY-MM-DD']].map(([k,n])=>`<option value="${k}" ${k===doc('meta').df?'selected':''}>${n}</option>`).join('')}</select></label></div>
 <div class="row"><button data-notif aria-pressed="${!!load('ht-notif',false)}">${T.notif}: ${load('ht-notif',false)?'✓':'✗'}</button><button data-ics>${T.ics}</button></div><p>${T.rnote}</p>
 <div class="row" style="flex-wrap:wrap"><button data-sync>${T.now}</button><button data-dl>${T.dl}</button></div><p>${T.last}: ${synced?fmt(ymd(zoned(synced).getFullYear(),zoned(synced).getMonth(),zoned(synced).getDate()))+' '+zoned(synced).toTimeString().slice(0,5):'–'} ${esc(err)}</p></div>`}
function status(){const T=L[lang],e=$('st'),n=Object.values(pend).reduce((s,o)=>s+Object.keys(o).length,0);
 if(e)e.textContent=(!cloud?T.local:!ready&&!n?T.load:n?T.pend:T.saved)+(n?' ('+n+')':'')+(globalThis.navigator?.onLine===false?' · '+T.off:'')}
function render(){tick();const T=L[lang],sx=$('grid')?.scrollLeft,f=document.activeElement?.dataset,sel=f&&['t','v','n'].map(k=>f[k]&&`[data-${k}="${f[k]}"]`).find(Boolean);
 document.documentElement.lang=lang;document.documentElement.dir=lang=='ar'?'rtl':'ltr';
 $('app').innerHTML=`<h1>${T.t}</h1><div id="st" role="status"></div><nav>${[['month',T.month],['cal',T.cal],['year',T.year],['habits',T.set],['set',T.cfg]].map(([k,n])=>`<button data-view="${k}" class="${view==k?'on':''}">${n}</button>`).join('')}<button data-lang>${lang=='en'?'العربية':'English'}</button><button data-theme-b>${T.theme}</button></nav>
 <nav><button data-go="-1" aria-label="previous">${lang=='ar'?'›':'‹'}</button><select id="ms" aria-label="${T.month}">${[...Array(12)].map((_,m)=>`<option value="${m}" ${m==M?'selected':''}>${mname(m)}</option>`).join('')}</select><input id="ys" type="number" min="2020" max="2100" value="${Y}" style="width:84px" aria-label="${T.year}"><button data-go="1" aria-label="next">${lang=='ar'?'‹':'›'}</button><button data-now>${T.today}</button></nav>${({month:monthView,cal:calView,year:yearView,habits:habitView,set:setView})[view](T)}`;
 if(sx&&$('grid'))$('grid').scrollLeft=sx;if(sel)document.querySelector(sel)?.focus({preventScroll:true});if($('data'))$('data').hidden=view!=='set';status()}
function saveMany(d,o){Object.assign(pend[d]??={},o);keep('ht-pend',pend);render();flush()}
const setF=(id,o)=>saveMany('meta',Object.fromEntries(Object.entries(o).map(([k,v])=>[id+'.'+k,v])));
const saveFile=(name,text,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.closest('#auth,#data'))return;const q=b.dataset,hs=habits(),find=id=>hs.find(h=>h.id==id);
 if(q.t){const d=key(Y,M);return save(d,q.t,!doc(d)[q.t])}
 if(q.view)view=q.view;else if('lang'in q){lang=lang=='en'?'ar':'en';keep('ht-lang',lang)}
 else if('themeB'in q){const r=document.documentElement,dark=r.dataset.theme?r.dataset.theme=='dark':matchMedia('(prefers-color-scheme:dark)').matches;r.dataset.theme=dark?'light':'dark';keep('ht-theme',r.dataset.theme)}
 else if(q.go){const d=new Date(Y,M+ +q.go);Y=d.getFullYear();M=d.getMonth()}else if('now'in q){Y=now.getFullYear();M=now.getMonth();sel=now.getDate();view='month'}
 else if(q.m){M=+q.m;view='month'}else if(q.day)sel=+q.day;
 else if('notif'in q){const on=!load('ht-notif',false);if(on&&!window.Notification)return alert('Notifications are not supported here');
  if(on)return Notification.requestPermission().then(p=>{keep('ht-notif',p==='granted');render()});keep('ht-notif',false)}
 else if('ics'in q)return saveFile('habit-reminders.ics',toICS(hs.filter(h=>h.rem&&!h.x&&!h.del).map(h=>({...h,n:label(h)})),todayStr(),doc('meta').tz),'text/calendar');
 else if('sync'in q)return dispatchEvent(new Event('online'));
 else if('dl'in q)return saveFile('unsynced.json',JSON.stringify({app:'habit-tracker',docs:pend}),'application/json');
 else if('add'in q){const n=$('new').value.trim();if(n)return setF('u'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),{n,o:Date.now(),start:todayStr()})}
 else if(q.x){const h=find(q.x);return setF(h.id,(h.x?restore:archive)(h,todayStr()))}
 else if(q.up){const h=find(q.up),l=hs.filter(a=>!a.del&&!a.x==!h.x),p=l[l.findIndex(a=>a.id==h.id)-1];if(p)return saveMany('meta',{[h.id+'.o']:p.o,[p.id+'.o']:h.o})}
 else if(q.del){if(armed==q.del){armed='';const h=find(q.del);return setF(h.id,{...(h.x?{}:archive(h,todayStr())),del:1})}armed=q.del}
 render()});
document.addEventListener('change',e=>{const t=e.target,q=t.dataset;
 if(t.id=='ms'){M=+t.value;render()}else if(t.id=='ys'){Y=Math.min(2100,Math.max(2020,+t.value||Y));render()}
 else if(q.v){let x=t.value;if(x!==''&&!q.v.startsWith('note'))x=Math.min(+t.max,Math.max(+t.min,+x));setTimeout(()=>save(key(Y,M),q.v,x),0)}
 else if(q.p)saveMany('meta',{[q.p]:t.value});
 else if(q.f)setF(q.id,{[q.f]:t.value});
 else if(q.n&&t.value.trim())setF(q.n,{n:t.value.trim()})});
function remind(){if(zoned().getDate()!==now.getDate()&&document.activeElement?.tagName!=='INPUT')render();if(!load('ht-notif',false)||window.Notification?.permission!=='granted')return;
 const d=zoned(),today=ymd(d.getFullYear(),d.getMonth(),d.getDate()),time=d.toTimeString().slice(0,5),sent=load('ht-sent',{}),v=doc(key(d.getFullYear(),d.getMonth()));
 for(const h of habits())if(h.rem&&h.rem<=time&&due(h,today)&&!v[h.id+'_'+d.getDate()]&&sent[h.id]!==today){sent[h.id]=today;navigator.serviceWorker?.ready.then(r=>r.showNotification(label(h)))}
 keep('ht-sent',sent)}
setInterval(remind,30000);
const theme=load('ht-theme','');if(theme)document.documentElement.dataset.theme=theme;
addEventListener('online',flush);setInterval(flush,15000);
render();
