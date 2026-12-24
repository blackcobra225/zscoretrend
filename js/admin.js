/* Admin — UGC Minimum Z-Score Trend
   Backend: Google Apps Script Web App URL in data/config.json.
   Without it, everything is stored on THIS device only (clearly labelled). */
'use strict';
const $=id=>document.getElementById(id);
let CONFIG={googleSheetsWebAppUrl:'',announcement:'',sourceFiles:[]};
let PIN='';           // kept in memory only for this session, never displayed
let visitors=[];      // [{whatsapp,count,first,last}]
let uploads=[];       // [{id,name,size,date,url?}]
const LS={pin:'ugc-admin-pin-hash',visitors:'ugc-visitors',ann:'ugc-announcement',uploads:'ugc-uploads',fails:'ugc-admin-fails'};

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
  PIN='';visitors=[];uploads=[];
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
  await refresh();
}
async function refresh(){
  showSync('Loading… Syncing data');btnBusy('btn-refresh','Refreshing…');
  try{
  if(backend()){
    try{
      const r=await api({action:'getVisitors',pin:PIN});
      visitors=(r&&r.ok&&r.visitors)||[];
      const a=await api({action:'getAnnouncement',pin:PIN});
      if(a&&a.ok)$('ann-text').value=a.announcement||'';
      const s=await api({action:'listSources',pin:PIN});
      uploads=(s&&s.ok&&s.uploads)||[];
    }catch(e){visitors=[];uploads=[];}
  }else{
    visitors=localVisitors();
    try{$('ann-text').value=localStorage.getItem(LS.ann)||CONFIG.announcement||'';}catch(e){}
    uploads=localUploads();
  }
  renderStats();renderVisitors();renderUploads();
  }finally{hideSync();btnDone('btn-refresh');}
}
function renderStats(){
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

/* ---------- announcement ---------- */
async function saveAnnouncement(text){
  if(busy)return;busy=true;
  btnBusy('btn-ann-save','Saving…');btnBusy('btn-ann-clear','Saving…');showSync('Saving… Syncing data');
  $('ann-msg').textContent='Saving…';
  try{
    if(backend()){
      const r=await api({action:'setAnnouncement',pin:PIN,announcement:text});
      if(!r||!r.ok)throw new Error((r&&r.error)||'Save failed');
    }else{
      if(text)localStorage.setItem(LS.ann,text);else localStorage.removeItem(LS.ann);
    }
    $('ann-text').value=text;
    $('ann-msg').innerHTML='<span class="ok-note">'+(text?'Announcement saved. Students will see it.':'Announcement cleared.')+'</span>'
      +(backend()?'':' (This device only until backend is connected.)');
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
  else if(e.target.id==='btn-ann-save')saveAnnouncement($('ann-text').value.trim());
  else if(e.target.id==='btn-ann-clear')saveAnnouncement('');
  else if(e.target.id==='btn-upload')uploadFile();
  else if(e.target.dataset&&e.target.dataset.delUpload)deleteUpload(e.target.dataset.delUpload);
});
document.addEventListener('input',e=>{if(e.target.id==='v-search')renderVisitors();});
document.addEventListener('change',e=>{if(e.target.id==='v-sort')renderVisitors();});
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter')return;
  if(e.target.id==='pin-login')login();
  if(e.target.id==='pin-confirm'||e.target.id==='pin-new')setPin();
});
init();
