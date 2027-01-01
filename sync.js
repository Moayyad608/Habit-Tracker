const allDocs=()=>Object.fromEntries([...new Set([...Object.keys(cache),...Object.keys(pend)])].map(d=>[d,doc(d)]));
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function applyDocs(docs){for(const d in docs)pend[d]={...pend[d],...docs[d]};keep('ht-pend',pend);render();flush()}
$('bj').onclick=()=>download('habit-backup.json',JSON.stringify({app:'habit-tracker',docs:allDocs()}),'application/json');
$('bc').onclick=()=>download('habits.csv','\ufeff'+toCSV(allDocs(),habits()),'text/csv');
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{
 if(cloud&&!ready)throw Error('Wait for the first sync');let docs,info;
 if(f.name.endsWith('.json')){docs=parseBackup(await f.text());info=Object.keys(docs).length+' records. Matching entries will be overwritten.'}
 else{const p=parseWorkbook(XLSX.read(await f.arrayBuffer()));docs=mergeImport(habits(),p);info=`Year ${p.year}, ${p.habits.length} habits, ${Object.keys(p.docs).length} months with data. Merge?`}
 if(confirm(info))applyDocs(docs)}catch(x){alert(x.message)}e.target.value=''};

const C=window.CONFIG||{};
if(!C.apiKey||!window.firebase){cloud=false;status()}else{
 firebase.initializeApp(C);const auth=firebase.auth(),db=firebase.firestore();let user=null,stop=null;
 const fail=e=>{err=e.code||e.message;status()};
 function listen(){if(!user||stop)return;const ref=db.collection('users').doc(user.uid).collection('docs');
  // merge:true keeps other fields, so edits to different cells never overwrite each other
  col={doc:id=>({get:async()=>({exists:true}),update:async patch=>{if(navigator.onLine===false)throw Error('offline');await ref.doc(id).set(patch,{merge:true})}})};
  stop=ref.onSnapshot({includeMetadataChanges:true},s=>{if(s.metadata.fromCache)return;
   cache=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));keep('ht-cache',cache);ready=true;
   if(document.activeElement?.tagName!=='INPUT')render();else status();flush()},e=>{stop=null;fail(e)})}
 function authUI(){const a=$('auth');
  if(user){a.innerHTML=`<div class="row"><span>${esc(user.email)}</span><button id="out">Sign out · خروج</button></div>`;
   $('out').onclick=async()=>{if(Object.keys(pend).length)return alert('Unsynced changes. Reconnect before signing out.');stop?.();stop=null;await auth.signOut();localStorage.removeItem('ht-cache');localStorage.removeItem('ht-uid');location.reload()}}
  else{a.innerHTML='<div class="row" style="flex-wrap:wrap"><input id="em" type="email" placeholder="Email" aria-label="Email"><input id="pw" type="password" placeholder="Password" aria-label="Password"><button id="in">Sign in · دخول</button><button id="up">Create account · حساب جديد</button><button id="forgot">Reset password · استعادة</button></div>';
   for(const [id,fn] of [['in','signInWithEmailAndPassword'],['up','createUserWithEmailAndPassword']])$(id).onclick=()=>auth[fn]($('em').value,$('pw').value).catch(e=>alert(e.message));
   $('forgot').onclick=()=>auth.sendPasswordResetEmail($('em').value).then(()=>alert('Check your email')).catch(e=>alert(e.message))}}
 auth.onAuthStateChanged(u=>{stop?.();stop=null;user=u;ready=false;col=null;
  if(!u){cloud=false;authUI();return status()}
  const prev=load('ht-uid','');
  // A hyphen marks an ID from the old Supabase version: upload its local data
  if(prev.includes('-'))for(const d in cache)pend[d]={...cache[d],...pend[d]};
  else if(prev&&prev!==u.uid){cache={};pend={}}
  keep('ht-cache',cache);keep('ht-pend',pend);keep('ht-uid',u.uid);
  cloud=true;authUI();render();listen()});
 const resume=()=>{listen();flush()};
 addEventListener('online',resume);document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume()})}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
