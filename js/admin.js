/* Admin — UGC Minimum Z-Score Trend
   Backend: Google Apps Script Web App URL in data/config.json.
   Without it, everything is stored on THIS device only (clearly labelled). */
'use strict';
const $=id=>document.getElementById(id);
let CONFIG={googleSheetsWebAppUrl:'',announcement:'',sourceFiles:[]};
let PIN='';           // kept in memory only for this session, never displayed
let visitors=[];      // [{whatsapp,count,first,last}]
let uploads=[];       // [{id,name,size,date,url?}]
let daily=[];         // [{date:'YYYY-MM-DD',count}] last 14 days
let refreshing=false,annDirty=false,autoTimer=null;
const LS={pin:'ugc-admin-pin-hash',visitors:'ugc-visitors',ann:'ugc-announcement',annExp:'ugc-announcement-expiry',uploads:'ugc-uploads',fails:'ugc-admin-fails',auto:'ugc-admin-auto-refresh'};

function backend(){return !!(CONFIG.googleSheetsWebAppUrl||'').trim();}
function api(payload){
  return fetch(CONFIG.googleSheetsWebAppUrl,{method:'POST',
    headers:{'Content-Type':'text/plain;charset=utf-8'},
    body:JSON.stringify(payload)}).then(r=>r.json());
}
async function sha256(text){
  if(window.crypto&&crypto.subtle){
    const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
  }
  let h=0;for(let i=0;i<text.length;i++){h=(h*31+text.charCodeAt(i))>>>0}return 'simple-'+h;
}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function fmtDate(iso){if(!iso)return '—';const d=new Date(iso);return isNaN(d)?esc(iso):d.toLocaleString();}
function fmtSize(n){if(!n&&n!==0)return '';if(n<1024)return n+' B';if(n<1048576)return (n/1024).toFixed(1)+' KB';return (n/1048576).toFixed(1)+' MB';}

/* ---------- sync spinner ---------- */
let syncCount=0,busy=false;
const syncOverlay=document.createElement('div');
syncOverlay.className='sync-overlay';syncOverlay.id='sync-overlay';
syncOverlay.innerHTML='<div class="sync-card"><div class="sync-ring"></div><div class="sync-text"><span id="sync-text">Loading… Syncing data</span><span class="sync-dots"></span></div></div>';
document.body.appendChild(syncOverlay);
function showSync(text){syncCount++;if(text)document.getElementById('sync-text').textContent=text;syncOverlay.classList.add('on');}
function hideSync(){syncCount=Math.max(0,syncCount-1);if(!syncCount)syncOverlay.classList.remove('on');}
function btnBusy(id,text){const b=$(id);if(!b)return;b.dataset.label=b.textContent;b.disabled=true;b.classList.add('btn-busy');if(text)b.textContent=text;}
function btnDone(id){const b=$(id);if(!b)return;b.disabled=false;b.classList.remove('btn-busy');if(b.dataset.label)b.textContent=b.dataset.label;}

/* ---------- local fallback storage ---------- */
function localVisitors(){
  try{const m=JSON.parse(localStorage.getItem(LS.visitors)||'{}');
    return Object.keys(m).map(k=>({whatsapp:k,count:m[k].count,first:m[k].first,last:m[k].last}));}
  catch(e){return[];}
}
function localUploads(){try{return JSON.parse(localStorage.getItem(LS.uploads)||'[]')}catch(e){return[]}}

/* ---------- login / PIN ---------- */
function lockInfo(){
  try{const f=JSON.parse(localStorage.getItem(LS.fails)||'{"n":0,"until":0}');
    if(f.until>Date.now())return Math.ceil((f.until-Date.now())/1000);}catch(e){}
  return 0;
}
function noteFail(){
  let f={n:0,until:0};try{f=JSON.parse(localStorage.getItem(LS.fails)||'{"n":0,"until":0}')}catch(e){}
  f.n++;if(f.n>=5){f.until=Date.now()+5*60*1000;f.n=0;}
  try{localStorage.setItem(LS.fails,JSON.stringify(f))}catch(e){}
}
function clearFails(){try{localStorage.removeItem(LS.fails)}catch(e){}}
function validPin(p){return /^\d{4,6}$/.test(p);}

async function init(){showSync('Loading… Syncing data');
  try{CONFIG=await (await fetch('data/config.json')).json();}catch(e){}
  $('mode-note').innerHTML=backend()
    ? '<b>Google Sheets backend connected.</b> Visitor numbers, announcement and uploads are saved centrally.'
    : '<b>Backend not connected yet.</b> Visitor data, announcement and uploads are saved on <b>this device only</b>. Follow GOOGLE-SHEETS-SETUP.txt and put the Web App URL in data/config.json so all students\' numbers come to one place.';
  let hasPin=false;
  if(backend()){
    try{const r=await api({action:'adminStatus'});hasPin=!!(r&&r.hasPin);}catch(e){}
  }else{
    try{hasPin=!!localStorage.getItem(LS.pin);}catch(e){}
  }
  if(hasPin){
    $('login-title').textContent='Admin login';
    $('login-help').textContent='Enter your Admin PIN.';
    $('login-fields').style.display='block';
  }else{
    $('login-title').textContent='Set Admin PIN';
    $('login-help').textContent='First time: set your 4–6 digit Admin PIN now, before sharing the student link. The first person to set the PIN becomes Admin.';
    $('setpin-fields').style.display='block';
  }
  hideSync();
}

async function setPin(){
  const p=$('pin-new').value.trim(),c=$('pin-confirm').value.trim();
  if(!validPin(p)){$('login-err').textContent='PIN must be 4–6 digits.';return;}
  if(p!==c){$('login-err').textContent='PIN and Confirm PIN do not match.';return;}
  if(busy)return;busy=true;btnBusy('btn-setpin','Saving…');showSync('Saving… Syncing data');
  try{
    if(backend()){
      const r=await api({action:'setPin',pin:p});
      if(!r||!r.ok)throw new Error((r&&r.error)||'Could not set PIN');
    }else{
      localStorage.setItem(LS.pin,await sha256('ugc-admin:'+p));
    }
    PIN=p;clearFails();openDashboard();
  }catch(err){$('login-err').textContent=err.message;}
  hideSync();btnDone('btn-setpin');busy=false;
}

async function login(){
  const wait=lockInfo();
  if(wait){$('login-err').textContent='Too many wrong PINs. Try again in '+wait+' seconds.';return;}
  const p=$('pin-login').value.trim();
  if(!validPin(p)){$('login-err').textContent='PIN must be 4–6 digits.';return;}
  if(busy)return;busy=true;btnBusy('btn-login','Checking…');showSync('Checking… Syncing data');
  let ok=false;
  try{
    if(backend()){
      const r=await api({action:'adminLogin',pin:p});ok=!!(r&&r.ok);
    }else{
      ok=(await sha256('ugc-admin:'+p))===localStorage.getItem(LS.pin);
    }
  }catch(e){ok=false;}
  hideSync();btnDone('btn-login');busy=false;
  if(ok){PIN=p;clearFails();$('pin-login').value='';openDashboard();}
  else{noteFail();$('login-err').textContent='Wrong PIN.';}
}

function logout(){
  PIN='';visitors=[];uploads=[];daily=[];annDirty=false;
  if(autoTimer){clearInterval(autoTimer);autoTimer=null;}
  $('dashboard').style.display='none';
  $('login-card').style.display='block';
  $('login-fields').style.display='block';
  $('setpin-fields').style.display='none';
  $('login-title').textContent='Admin login';
  $('login-help').textContent='Enter your Admin PIN.';
}

/* ---------- dashboard data ---------- */
async function openDashboard(){
  $('login-card').style.display='none';
  $('dashboard').style.display='block';
  renderSources();
  try{$('auto-refresh').checked=localStorage.getItem(LS.auto)!=='0';}catch(e){}
  await refresh();
  if(autoTimer)clearInterval(autoTimer);
  autoTimer=setInterval(autoTick,30000);
}
function editingAnnouncement(){
  const a=document.activeElement;
  return annDirty||(a&&(a.id==='ann-text'||a.id==='ann-expiry'));
}
function autoTick(){
  if(!PIN||busy||refreshing||document.hidden)return;
  if(!$('auto-refresh').checked)return;
  if($('dashboard').style.display==='none')return;
  if(editingAnnouncement())return;   /* never overwrite while typing */
  refresh(true);
}
function toLocalInput(iso){
  if(!iso)return '';const d=new Date(iso);if(isNaN(d))return '';
  const pad=n=>String(n).padStart(2,'0');
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes());
}
function showAnnouncement(text,expiry){
  if(editingAnnouncement())return;
  $('ann-text').value=text||'';
  $('ann-expiry').value=toLocalInput(expiry);
  $('ann-expiry-note').textContent=expiry
    ? ('Expires: '+fmtDate(expiry)+(Date.now()>Date.parse(expiry)?' (expired — students no longer see it)':''))
    : 'No expiry set.';
}
function localDaily(){
  let log=[];try{log=JSON.parse(localStorage.getItem('ugc-visit-log')||'[]');}catch(e){}
  const out=[],counts={};
  const key=ms=>new Date(ms+5.5*3600*1000).toISOString().slice(0,10);
  for(let i=13;i>=0;i--){const k=key(Date.now()-i*86400000);counts[k]=0;out.push({date:k,count:0});}
  log.forEach(e=>{const t=Date.parse(e.ts);if(!isNaN(t)){const k=key(t);if(k in counts)counts[k]++;}});
  out.forEach(d=>d.count=counts[d.date]);
  return out;
}
async function refresh(silent){
  if(refreshing)return;refreshing=true;
  if(!silent){showSync('Loading… Syncing data');btnBusy('btn-refresh','Refreshing…');}
  try{
  if(backend()){
    try{
      const [r,a,s]=await Promise.all([
        api({action:'getVisitors',pin:PIN}),
        api({action:'getAnnouncement',pin:PIN}),
        api({action:'listSources',pin:PIN})]);
      visitors=(r&&r.ok&&r.visitors)||[];
      daily=(r&&r.ok&&r.daily)||[];
      if(a&&a.ok)showAnnouncement(a.announcement||'',a.announcementExpiry||'');
      uploads=(s&&s.ok&&s.uploads)||[];
    }catch(e){if(!silent){visitors=[];uploads=[];daily=[];}}
  }else{
    visitors=localVisitors();daily=localDaily();
    try{showAnnouncement(localStorage.getItem(LS.ann)||CONFIG.announcement||'',
      localStorage.getItem(LS.annExp)||'');}catch(e){}
    uploads=localUploads();
  }
  renderStats();renderVisitors();renderDaily();renderUploads();
  $('last-updated').textContent='Last updated: '+new Date().toLocaleTimeString();
  }finally{refreshing=false;if(!silent){hideSync();btnDone('btn-refresh');}}
}
function renderDaily(){
  const el=$('daily-chart');
  if(!daily.length){el.innerHTML='<p class="small">No daily data yet — deploy the updated backend, then visits will appear here.</p>';return;}
  const max=Math.max(1,...daily.map(d=>+d.count||0));
  const W=720,H=250,base=205,top=28,bw=W/14;
  const cols=['#6a1b9a','#c2185b','#ef6c00','#00838f','#2e7d32','#1565c0','#ad1457'];
  let svg='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Daily visits chart">';
  svg+='<line x1="0" y1="'+base+'" x2="'+W+'" y2="'+base+'" stroke="#ce93d8" stroke-width="2"/>';
  daily.forEach((d,i)=>{
    const h=Math.round((+d.count||0)/max*(base-top));
    const x=Math.round(i*bw+7),w=Math.round(bw-14),y=base-h;
    svg+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+Math.max(h,2)+'" rx="6" fill="'+cols[i%cols.length]+'"><title>'+esc(d.date)+': '+esc(d.count)+' visits</title></rect>';
    svg+='<text x="'+(x+w/2)+'" y="'+(y-6)+'" text-anchor="middle" font-size="15" font-weight="700" fill="#4a148c">'+esc(d.count)+'</text>';
    svg+='<text x="'+(x+w/2)+'" y="'+(base+20)+'" text-anchor="middle" font-size="12.5" fill="#5b4a7a">'+esc(String(d.date).slice(5))+'</text>';
  });
  el.innerHTML=svg+'</svg>';
}
function mergeVisitors(list){const m={};
 (list||[]).forEach(v=>{let d=String(v.whatsapp||'').replace(/\D/g,'');
  if(/^0\d{9}$/.test(d))d='94'+d.slice(1);const num='+'+d;
  if(!m[num])m[num]={whatsapp:num,count:0,first:v.first||'',last:v.last||''};
  m[num].count+=+v.count||0;
  if(v.first&&(!m[num].first||v.first<m[num].first))m[num].first=v.first;
  if(v.last&&(!m[num].last||v.last>m[num].last))m[num].last=v.last;});
 return Object.values(m);}
function renderStats(){visitors=mergeVisitors(visitors);
  const total=visitors.reduce((a,v)=>a+(+v.count||0),0);
  const repeat=visitors.filter(v=>(+v.count||0)>=2).length;
  const today=new Date().toDateString();
  const seenToday=visitors.filter(v=>v.last&&new Date(v.last).toDateString()===today).length;
  $('st-total').textContent=total;
  $('st-unique').textContent=visitors.length;
  $('st-repeat').textContent=repeat;
  $('st-today').textContent=seenToday;
}
function renderVisitors(){
  const q=($('v-search').value||'').trim();
  const sort=$('v-sort').value;
  let rows=visitors.filter(v=>!q||String(v.whatsapp).includes(q));
  rows.sort((a,b)=>{
    if(sort==='count')return (+b.count||0)-(+a.count||0);
    if(sort==='last')return String(b.last||'').localeCompare(String(a.last||''));
    if(sort==='first')return String(a.first||'').localeCompare(String(b.first||''));
    return String(a.whatsapp).localeCompare(String(b.whatsapp));
  });
  $('v-body').innerHTML=rows.map(v=>
    '<tr><td>'+esc(v.whatsapp)+'</td><td><b>'+esc(v.count)+'</b></td><td>'+fmtDate(v.first)+'</td><td>'+fmtDate(v.last)+'</td></tr>'
  ).join('');
  $('v-empty').textContent=rows.length?'':'No visitors yet.'+(backend()?'':' (This device only — connect the Google Sheets backend to see all students.)');
}
function downloadCsv(){
  const lines=['WhatsApp number,Visit count,First visit,Last visit'];
  visitors.forEach(v=>lines.push([v.whatsapp,v.count,v.first||'',v.last||'']
    .map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')));
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/csv'}));
  a.download='ugc-trend-visitors.csv';a.click();URL.revokeObjectURL(a.href);
}
function downloadBlob(content,type,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([content],{type:type}));
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500);
}
function downloadContactsCsv(){
  const lines=['Name,Phone,Visit Count,First Visit,Last Visit'];
  mergeVisitors(visitors).forEach(v=>lines.push(['',v.whatsapp,v.count,v.first||'',v.last||'']
    .map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')));
  downloadBlob(lines.join('\n'),'text/csv','ugc-trend-whatsapp-contacts.csv');
  $('export-msg').textContent='Contacts CSV downloaded ('+mergeVisitors(visitors).length+' numbers). Name column is empty — fill names in Excel/Sheets if needed.';
}
async function copyNumbers(){
  const nums=mergeVisitors(visitors).map(v=>v.whatsapp).join('\n');
  if(!nums){$('export-msg').textContent='No visitor numbers yet.';return;}
  try{await navigator.clipboard.writeText(nums);}
  catch(e){
    const ta=document.createElement('textarea');ta.value=nums;document.body.appendChild(ta);
    ta.select();try{document.execCommand('copy');}catch(err){}ta.remove();
  }
  $('export-msg').textContent='Copied '+mergeVisitors(visitors).length+' WhatsApp numbers (one per line).';
}
function downloadVcf(){
  const cards=mergeVisitors(visitors).map(v=>
    'BEGIN:VCARD\r\nVERSION:3.0\r\nFN:UGC Student '+v.whatsapp+
    '\r\nTEL;TYPE=CELL:'+v.whatsapp+'\r\nEND:VCARD').join('\r\n');
  downloadBlob(cards,'text/vcard','ugc-trend-contacts.vcf');
  $('export-msg').textContent='Contacts file (.vcf) downloaded — open it on your phone to import numbers.';
}

/* ---------- announcement ---------- */
async function saveAnnouncement(text){
  const expVal=$('ann-expiry').value;
  const expiry=(text&&expVal)?new Date(expVal).toISOString():'';
  if(text&&expiry&&Date.now()>Date.parse(expiry)){
    $('ann-msg').textContent='Expiry is in the past — choose a future date/time or clear expiry.';return;}
  if(busy)return;busy=true;
  btnBusy('btn-ann-save','Saving…');btnBusy('btn-ann-clear','Saving…');showSync('Saving… Syncing data');
  $('ann-msg').textContent='Saving…';
  try{
    if(backend()){
      const r=await api({action:'setAnnouncement',pin:PIN,announcement:text,announcementExpiry:expiry});
      if(!r||!r.ok)throw new Error((r&&r.error)||'Save failed');
    }else{
      if(text){localStorage.setItem(LS.ann,text);
        if(expiry)localStorage.setItem(LS.annExp,expiry);else localStorage.removeItem(LS.annExp);}
      else{localStorage.removeItem(LS.ann);localStorage.removeItem(LS.annExp);}
    }
    $('ann-text').value=text;annDirty=false;
    if(!text)$('ann-expiry').value='';
    $('ann-expiry-note').textContent=expiry?('Expires: '+fmtDate(expiry)):'No expiry set.';
    $('ann-msg').innerHTML='<span class="ok-note">'+(text?'Announcement saved. Students will see it.':'Announcement cleared.')+'</span>'
      +(expiry?' Expires '+fmtDate(expiry)+'.':'')+(backend()?'':' (This device only until backend is connected.)');
  }catch(err){$('ann-msg').textContent=err.message;}
  hideSync();btnDone('btn-ann-save');btnDone('btn-ann-clear');busy=false;
}

/* ---------- source files ---------- */
function renderSources(){
  const list=CONFIG.sourceFiles||[];
  $('src-list').innerHTML=list.map(s=>
    '<div class="src-row"><div><b>'+esc(s.year)+'</b> — '+esc(s.name)+'<div class="small">'+esc(s.file)+'</div></div></div>'
  ).join('')||'<p class="small">No source files listed in data/config.json.</p>';
}
function renderUploads(){
  $('upload-list').innerHTML=uploads.map(u=>
    '<div class="src-row"><div><b>'+esc(u.name)+'</b><div class="small">'+fmtSize(u.size)+' · '+fmtDate(u.date)
    +(backend()?'':' · stored on this device only')+'</div></div>'
    +'<div class="btnrow" style="margin:0">'
    +(u.url?'<a href="'+esc(u.url)+'" target="_blank" rel="noopener"><button class="act ghost" type="button">Download</button></a>':'')
    +'<button class="act ghost" data-del-upload="'+esc(u.id)+'">Delete</button></div></div>'
  ).join('')||'<p class="small">No uploaded files yet.</p>';
}
async function uploadFile(){
  const input=$('src-file');
  if(!input.files||!input.files[0]){$('src-msg').textContent='Choose a file first.';return;}
  const file=input.files[0];
  if(busy)return;busy=true;btnBusy('btn-upload','Uploading…');showSync('Uploading… Syncing data');
  try{
    const base64=await new Promise((res,rej)=>{
      const r=new FileReader();
      r.onload=()=>res(String(r.result).split(',')[1]||'');
      r.onerror=rej;r.readAsDataURL(file);
    });
    if(backend()){
      const r=await api({action:'uploadSource',pin:PIN,name:file.name,mime:file.type||'application/octet-stream',base64:base64});
      if(!r||!r.ok)throw new Error((r&&r.error)||'Upload failed');
    }else{
      if(file.size>2*1024*1024)throw new Error('Without backend, local upload limit is 2 MB. Connect Google Sheets backend for bigger files.');
      const list=localUploads();
      list.push({id:'local-'+Date.now(),name:file.name,size:file.size,date:new Date().toISOString(),
        url:'data:'+(file.type||'application/octet-stream')+';base64,'+base64});
      try{localStorage.setItem(LS.uploads,JSON.stringify(list));}
      catch(e){throw new Error('This device storage is full. Connect the backend or delete old uploads.');}
    }
    input.value='';
    $('src-msg').innerHTML='<span class="ok-note">Uploaded: '+esc(file.name)+'</span> Student data is unchanged until the new file is verified.';
    await refresh();
  }catch(err){$('src-msg').textContent=err.message;}
  hideSync();btnDone('btn-upload');busy=false;
}
async function deleteUpload(id){
  if(busy)return;busy=true;showSync('Deleting… Syncing data');
  document.querySelectorAll('[data-del-upload]').forEach(b=>{b.disabled=true;b.classList.add('btn-busy');});
  try{
    if(backend()){
      const r=await api({action:'deleteSource',pin:PIN,id:id});
      if(!r||!r.ok)throw new Error((r&&r.error)||'Delete failed');
    }else{
      localStorage.setItem(LS.uploads,JSON.stringify(localUploads().filter(u=>u.id!==id)));
    }
    await refresh();
  }catch(err){$('src-msg').textContent=err.message;}
  hideSync();busy=false;
}

/* ---------- events (delegated, no inline handlers) ---------- */
document.addEventListener('click',e=>{
  if(e.target.id==='btn-setpin')setPin();
  else if(e.target.id==='btn-login')login();
  else if(e.target.id==='btn-logout')logout();
  else if(e.target.id==='btn-refresh')refresh();
  else if(e.target.id==='btn-csv')downloadCsv();
  else if(e.target.id==='btn-contacts-csv')downloadContactsCsv();
  else if(e.target.id==='btn-copy-numbers')copyNumbers();
  else if(e.target.id==='btn-vcf')downloadVcf();
  else if(e.target.id==='btn-ann-save')saveAnnouncement($('ann-text').value.trim());
  else if(e.target.id==='btn-ann-clear')saveAnnouncement('');
  else if(e.target.id==='btn-upload')uploadFile();
  else if(e.target.dataset&&e.target.dataset.delUpload)deleteUpload(e.target.dataset.delUpload);
});
document.addEventListener('input',e=>{
  if(e.target.id==='v-search')renderVisitors();
  if(e.target.id==='ann-text'||e.target.id==='ann-expiry')annDirty=true;
});
document.addEventListener('change',e=>{
  if(e.target.id==='v-sort')renderVisitors();
  if(e.target.id==='auto-refresh'){
    try{localStorage.setItem(LS.auto,e.target.checked?'1':'0');}catch(err){}
    if(e.target.checked)autoTick();
  }
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter')return;
  if(e.target.id==='pin-login')login();
  if(e.target.id==='pin-confirm'||e.target.id==='pin-new')setPin();
});
init();
