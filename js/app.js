
/* ===== UGC Trend separate-files: config, WhatsApp gate, visit recording ===== */
let CONFIG={googleSheetsWebAppUrl:'',announcement:''};
window.__ANNOUNCEMENT__='';
const GATE_I18N={
en:{title:'UGC Minimum Z-Score Trend',sub:'Enter your WhatsApp number to open the 5-year minimum Z-score trend page.',label:'WhatsApp number',enter:'Enter',note:'Your WhatsApp number is saved only to count visitors and repeat visits. Please enter your own number.',err:'Please enter a valid WhatsApp number, e.g. 0771234567.',loading:'Loading…',sync:'Loading… Syncing data',loadErr:'Data could not load. Check internet and reload.',local:'Visitor counting is saved on this device only for now.',continueAs:'Continue as',another:'Use another number'},
ta:{title:'UGC குறைந்தபட்ச Z-புள்ளி போக்கு',sub:'5 ஆண்டு குறைந்தபட்ச Z-புள்ளி போக்குப் பக்கத்தைத் திறக்க உங்கள் WhatsApp எண்ணை உள்ளிடவும்.',label:'WhatsApp எண்',enter:'உள்ளே செல்',note:'பார்வையாளர்களையும் மீண்டும் வரும் வருகைகளையும் எண்ண மட்டுமே உங்கள் WhatsApp எண் சேமிக்கப்படுகிறது. உங்கள் சொந்த எண்ணை உள்ளிடவும்.',err:'சரியான WhatsApp எண்ணை உள்ளிடவும், எ.கா. 0771234567.',loading:'ஏற்றுகிறது…',sync:'ஏற்றுகிறது… தரவு ஒத்திசைக்கப்படுகிறது',loadErr:'தரவை ஏற்ற முடியவில்லை. இணையத்தைச் சரிபார்த்து மீண்டும் ஏற்றவும்.',local:'பார்வையாளர் எண்ணிக்கை தற்போது இந்தச் சாதனத்தில் மட்டுமே சேமிக்கப்படும்.',continueAs:'இந்த எண்ணுடன் தொடரவும்',another:'வேறு எண்ணைப் பயன்படுத்தவும்'},
si:{title:'UGC අවම Z-ලකුණු ප්‍රවණතාව',sub:'වසර 5ක අවම Z-ලකුණු ප්‍රවණතා පිටුව විවෘත කිරීමට ඔබේ WhatsApp අංකය ඇතුළත් කරන්න.',label:'WhatsApp අංකය',enter:'ඇතුළු වන්න',note:'අමුත්තන් සහ නැවත පැමිණීම් ගණන් කිරීමට පමණක් ඔබේ WhatsApp අංකය සුරකිනු ලැබේ. ඔබේම අංකය ඇතුළත් කරන්න.',err:'වලංගු WhatsApp අංකයක් ඇතුළත් කරන්න, උදා. 0771234567.',loading:'පූරණය වෙමින්…',sync:'පූරණය වෙමින්… දත්ත සමමුහුර්ත වෙමින්',loadErr:'දත්ත පූරණය කළ නොහැකි විය. අන්තර්ජාලය පරීක්ෂා කර නැවත පූරණය කරන්න.',local:'අමුත්තන් ගණන් කිරීම දැනට මෙම උපාංගයේ පමණක් සුරැකේ.',continueAs:'මෙම අංකයෙන් ඉදිරියට යන්න',another:'වෙනත් අංකයක් භාවිත කරන්න'}};
let gateLang='en';try{gateLang=localStorage.getItem('ugc-gate-lang')||'en'}catch(e){}
if(!GATE_I18N[gateLang])gateLang='en';
/* sync spinner overlay (injected, no extra markup needed) */
let syncCount=0;
const syncOverlay=document.createElement('div');
syncOverlay.className='sync-overlay';syncOverlay.id='sync-overlay';
syncOverlay.innerHTML='<div class="sync-card"><div class="sync-ring"></div><div class="sync-text"><span id="sync-text"></span><span class="sync-dots"></span></div></div>';
document.body.appendChild(syncOverlay);
function showSync(){syncCount++;document.getElementById('sync-text').textContent=GATE_I18N[gateLang].sync;syncOverlay.classList.add('on');}
function hideSync(){syncCount=Math.max(0,syncCount-1);if(!syncCount)syncOverlay.classList.remove('on');}
/* small non-blocking syncing chip: page stays usable while backend syncs */
const syncChip=document.createElement('div');syncChip.className='sync-chip';syncChip.id='sync-chip';
syncChip.innerHTML='<span class="sync-chip-ring"></span><span id="sync-chip-text"></span>';
document.body.appendChild(syncChip);
let chipCount=0;
function showChip(){chipCount++;document.getElementById('sync-chip-text').textContent=GATE_I18N[gateLang].sync;syncChip.classList.add('on');}
function hideChip(){chipCount=Math.max(0,chipCount-1);if(!chipCount)syncChip.classList.remove('on');}
function gateText(){const t=GATE_I18N[gateLang];
 document.getElementById('gate-title').textContent=t.title;
 document.getElementById('gate-sub').textContent=t.sub;
 document.getElementById('gate-label').textContent=t.label;
 document.getElementById('gate-enter').textContent=t.enter;
 document.getElementById('gate-note').textContent=t.note+(CONFIG.googleSheetsWebAppUrl?'':' '+t.local);
 const st=document.getElementById('sync-text');if(st)st.textContent=t.sync;
 document.querySelectorAll('#gate-lang button').forEach(b=>b.classList.toggle('on',b.dataset.glang===gateLang));
 renderGateMode();}
let gateManual=false;
function savedNumber(){try{return normaliseWhatsApp(localStorage.getItem('ugc-whatsapp')||'')}catch(e){return null}}
function renderGateMode(){const saved=savedNumber();const t=GATE_I18N[gateLang];
 const wrap=document.getElementById('gate-continue-wrap'),man=document.getElementById('gate-manual');
 if(!wrap||!man)return;
 if(saved&&!gateManual){wrap.style.display='block';man.style.display='none';
  document.getElementById('gate-continue').textContent=t.continueAs+' '+saved;
  document.getElementById('gate-another').textContent=t.another;}
 else{wrap.style.display='none';man.style.display='block';}}
function normaliseWhatsApp(raw){let s=String(raw||'').replace(/[\s\-()]/g,'');
 if(/^07\d{8}$/.test(s))return '+94'+s.slice(1);
 if(/^94\d{9}$/.test(s))return '+'+s;
 if(/^\+\d{9,15}$/.test(s))return s;
 return null;}
function backendPost(payload){return fetch(CONFIG.googleSheetsWebAppUrl,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)}).then(r=>r.json());}
function recordVisitLocal(num){try{const k='ugc-visitors';const m=JSON.parse(localStorage.getItem(k)||'{}');const now=new Date().toISOString();
 if(m[num]){m[num].count++;m[num].last=now}else m[num]={count:1,first:now,last:now};
 localStorage.setItem(k,JSON.stringify(m));
 const log=JSON.parse(localStorage.getItem('ugc-visit-log')||'[]');
 log.push({whatsapp:num,ts:now});localStorage.setItem('ugc-visit-log',JSON.stringify(log.slice(-2000)));}catch(e){}}
function recordVisit(num){let done=false;try{done=sessionStorage.getItem('ugc-visit-recorded')===num}catch(e){}
 if(done)return Promise.resolve();try{sessionStorage.setItem('ugc-visit-recorded',num)}catch(e){}
 if(CONFIG.googleSheetsWebAppUrl){return backendPost({action:'recordVisit',whatsapp:num}).catch(()=>recordVisitLocal(num));}
 recordVisitLocal(num);return Promise.resolve();}
function showGateAnnouncement(){const a=window.__ANNOUNCEMENT__;const el=document.getElementById('gate-announce');
 if(a){el.textContent=a;el.style.display='block'}else el.style.display='none';}
let annExpiryTimer=null;
function setAnnouncement(a,expiry){expiry=expiry||'';
 if(expiry&&Date.now()>Date.parse(expiry))a='';
 window.__ANNOUNCEMENT__=a||'';window.__ANNOUNCEMENT_EXPIRY__=expiry;
 try{localStorage.setItem('ugc-announcement-cache-v2',JSON.stringify({text:window.__ANNOUNCEMENT__,expiry:expiry}))}catch(e){}
 showGateAnnouncement();
 try{document.dispatchEvent(new CustomEvent('ugc-announcement',{detail:window.__ANNOUNCEMENT__}))}catch(e){}
 if(annExpiryTimer)clearTimeout(annExpiryTimer);
 if(window.__ANNOUNCEMENT__&&expiry){const ms=Date.parse(expiry)-Date.now();
  if(ms>0&&ms<2147483647)annExpiryTimer=setTimeout(()=>setAnnouncement('',expiry),ms+500);}}
function refreshAnnouncement(){if(!CONFIG.googleSheetsWebAppUrl)return Promise.resolve();
 return fetch(CONFIG.googleSheetsWebAppUrl+'?action=announcement').then(r=>r.json())
  .then(r=>{if(r&&r.ok&&typeof r.announcement==='string')setAnnouncement(r.announcement,r.announcementExpiry||'');})
  .catch(()=>{});}
function warmBackend(){if(!CONFIG.googleSheetsWebAppUrl)return;
 fetch(CONFIG.googleSheetsWebAppUrl+'?action=ping').catch(()=>{});}
let appStarted=false;
function enterApp(num){try{localStorage.setItem('ugc-whatsapp',num)}catch(e){}
 document.getElementById('gate').style.display='none';
 if(!appStarted){appStarted=true;startApp();}}
document.addEventListener('click',e=>{
 const gb=e.target.closest('[data-glang]');
 if(gb){gateLang=gb.dataset.glang;try{localStorage.setItem('ugc-gate-lang',gateLang)}catch(err){}gateText();return}
 if(e.target.id==='gate-another'){gateManual=true;renderGateMode();
  document.getElementById('gate-wa').value='';document.getElementById('gate-wa').focus();return}
 if(e.target.id==='gate-continue'){const saved=savedNumber();
  if(saved)enterWith(saved,document.getElementById('gate-continue'));return}
 if(e.target.id==='gate-enter'){
  const num=normaliseWhatsApp(document.getElementById('gate-wa').value);
  if(!num){document.getElementById('gate-err').textContent=GATE_I18N[gateLang].err;return}
  enterWith(num,document.getElementById('gate-enter'));
 }});
function enterWith(num,btn){
  document.getElementById('gate-err').textContent='';
  if(btn.disabled)return;
  btn.disabled=true;btn.classList.add('btn-busy');
  const label=btn.textContent;btn.textContent=GATE_I18N[gateLang].loading;
  /* Enter as soon as local data is ready; spreadsheet sync runs in
     background with a small chip so students never wait on Apps Script. */
  dataReady.then(()=>{enterApp(num);
    showChip();
    Promise.allSettled([recordVisit(num),refreshAnnouncement()]).finally(()=>hideChip());
   })
   .catch(()=>{document.getElementById('gate-err').textContent=GATE_I18N[gateLang].loadErr;})
   .finally(()=>{btn.disabled=false;btn.classList.remove('btn-busy');btn.textContent=label;gateText();});
}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='gate-wa')document.getElementById('gate-enter').click();});
try{const saved=localStorage.getItem('ugc-whatsapp');if(saved)document.getElementById('gate-wa').value=saved;}catch(e){}
const dataReady=(async()=>{showSync();
 /* cached announcement shows instantly */
 try{const cached=JSON.parse(localStorage.getItem('ugc-announcement-cache-v2')||'null');
  if(cached&&!(cached.expiry&&Date.now()>Date.parse(cached.expiry))){
   window.__ANNOUNCEMENT__=cached.text||'';window.__ANNOUNCEMENT_EXPIRY__=cached.expiry||'';}}catch(e){}
 showGateAnnouncement();
 const configP=fetch('data/config.json').then(r=>r.json()).then(c=>{CONFIG=c;gateText();
   if(!window.__ANNOUNCEMENT__&&CONFIG.announcement)setAnnouncement(CONFIG.announcement);
   warmBackend();refreshAnnouncement();}).catch(()=>{});
 const dataP=fetch('data/data.json').then(r=>r.json()).then(d=>{window.__DATA__=d;});
 await Promise.all([configP,dataP]);
 if(!window.__DATA__)throw new Error('data load failed');
})().finally(()=>hideSync());
gateText();

function startApp(){
const DATA=window.__DATA__;
let ANNOUNCEMENT=window.__ANNOUNCEMENT__||'';
const I18N={
en:{search:'Search course / university / code',type:'Selection type',typeAll:'All types',zonly:'Only where my Z ≥ latest past minimum',favonly:'Shortlist only ★',viewTable:'Table view',viewCards:'Card view',loadMore:'Load more',recent:'Recently viewed',group:'universities',fav:'Shortlist',title:"UGC Minimum Z-Score Trend — Last 5 Years",sub:"University admission minimum Z-scores by Uni-Code, course, university and district, 2021/2022 to 2025/2026.",
warn:"<b>For students:</b> These are <b>past</b> minimum Z-scores. They do <b>not</b> guarantee selection and do <b>not</b> predict next year. You must also meet the course eligibility requirements in the UGC handbook. Always confirm with official UGC notices. <b>All five years are after re-scrutiny.</b>",
unicode:"Uni-Code search",course:"Course",uni:"University",district:"District",myz:"Your Z-score (optional)",sort:"Sort results",
all:"All",reset:"Reset filters",csv:"Download CSV (filtered)",print:"Print analysis",copy:"Copy summary",results:"Courses",
sortCode:"Uni-Code order",sortHigh:"Latest cutoff: high to low",sortLow:"Latest cutoff: low to high",sortRise:"Biggest rise (latest year − year before)",sortFall:"Biggest fall (latest year − year before)",
found:"course/university columns found",latest:"Latest cutoff",changeHead:"Change (latest year − year before)",tapGroup:"Tap to expand / collapse",tapRow:"Tap a row to see graph & analysis",compare:"Compare on graph",noCode:"No Uni-Code in tables given",
graph:"Trend graph",analysis:"Complete analysis",yearTable:"Year by year — selected district",allDistricts:"All districts × all years",
year:"Year",cutoff:"Minimum Z",change:"Change",source:"Source page",direction:"Direction",rose:"Rose",fell:"Fell",same:"Same",
notIn:"Not in table",after:"after re-scrutiny",merit:"All-island merit (*)",aptitude:"Aptitude / practical test (#)",
alsoPrinted:"Also printed as",latestYear:"Latest available",firstYear:"First available",overall:"Overall change",highest:"Highest",lowest:"Lowest",range:"Range (high − low)",
avgAfter:"Average yearly change",rises:"Rises",falls:"Falls",districtRank:"Selected district rank (latest year, 1 = highest cutoff)",
districtMedian:"Median district cutoff (latest year)",nqcDistricts:"Districts with NQC (latest year)",yourMargin:"Your Z minus latest minimum",
marginNote:"Above/below a past minimum only — not a selection guarantee.",sources:"Sources",
footer:"Data from the UGC minimum Z-score tables supplied for 2021/2022–2025/2026. Past cutoffs do not guarantee selection.",
srcHtml:`<ul>
<li>UGC minimum Z-score table 2025/2026 (Final, after re-scrutiny).</li>
<li>UGC minimum Z-score table 2024/2025 (Final, after re-scrutiny).</li>
<li>UGC minimum Z-score table 2023/2024 (after re-scrutiny).</li>
<li>UGC minimum Z-score table 2022/2023 (after re-scrutiny) with corrected page.</li>
<li>UGC minimum Z-score table 2021/2022 AR FINAL (after re-scrutiny, 23/02/2023).</li>
<li>UGC Student Handbook, Academic Year 2025/2026 (English, Tamil, Sinhala) — eligibility, intake, Uni-Codes.</li></ul>`},
ta:{search:'பாடநெறி / பல்கலைக்கழகம் / குறியீடு தேடு',type:'தெரிவு வகை',typeAll:'அனைத்து வகைகள்',zonly:'என் Z ≥ சமீபத்திய கடந்த குறைந்தபட்சம் மட்டும்',favonly:'சுருக்கப்பட்டியல் மட்டும் ★',viewTable:'அட்டவணை காட்சி',viewCards:'அட்டை காட்சி',loadMore:'மேலும் ஏற்று',recent:'சமீபத்தில் பார்த்தவை',group:'பல்கலைக்கழகங்கள்',fav:'சுருக்கப்பட்டியல்',title:"UGC குறைந்தபட்ச Z-புள்ளி போக்கு — கடந்த 5 ஆண்டுகள்",sub:"Uni-Code, பாடநெறி, பல்கலைக்கழகம் மற்றும் மாவட்டம் வாரியாக 2021/2022 முதல் 2025/2026 வரை பல்கலைக்கழக அனுமதி குறைந்தபட்ச Z-புள்ளிகள்.",
warn:"<b>மாணவர்களுக்கு:</b> இவை <b>கடந்த</b> குறைந்தபட்ச Z-புள்ளிகள். இவை தெரிவை <b>உறுதி செய்யாது</b>, அடுத்த ஆண்டை <b>முன்னறிவிக்காது</b>. UGC கையேட்டில் உள்ள தகைமைகளையும் நீங்கள் பூர்த்தி செய்ய வேண்டும். எப்போதும் அதிகாரபூர்வ UGC அறிவிப்புகளில் உறுதிப்படுத்தவும். <b>ஐந்து ஆண்டுகளும் மீள்பரிசீலனைக்குப் பின்.</b>",
unicode:"Uni-Code தேடல்",course:"பாடநெறி",uni:"பல்கலைக்கழகம்",district:"மாவட்டம்",myz:"உங்கள் Z-புள்ளி (விருப்பம்)",sort:"வரிசைப்படுத்து",
all:"அனைத்தும்",reset:"வடிப்பான்களை மீட்டமை",csv:"CSV பதிவிறக்கம் (வடிகட்டியவை)",print:"பகுப்பாய்வை அச்சிடு",copy:"சுருக்கத்தை நகலெடு",results:"பாடநெறிகள்",
sortCode:"Uni-Code வரிசை",sortHigh:"சமீபத்திய வெட்டுப்புள்ளி: உயர்வு முதல்",sortLow:"சமீபத்திய வெட்டுப்புள்ளி: குறைவு முதல்",sortRise:"மிகப்பெரிய உயர்வு",sortFall:"மிகப்பெரிய வீழ்ச்சி",
found:"பாடநெறி/பல்கலைக்கழக நிரல்கள் கிடைத்தன",latest:"சமீபத்திய வெட்டுப்புள்ளி",changeHead:"மாற்றம் (சமீபத்திய ஆண்டு − முந்தைய ஆண்டு)",tapGroup:"விரிவாக்க / சுருக்க தட்டவும்",tapRow:"வரைபடம் & பகுப்பாய்வு காண வரிசையைத் தட்டவும்",compare:"வரைபடத்தில் ஒப்பிடு",noCode:"அட்டவணைகளில் Uni-Code இல்லை",
graph:"போக்கு வரைபடம்",analysis:"முழுமையான பகுப்பாய்வு",yearTable:"ஆண்டு வாரியாக — தெரிந்த மாவட்டம்",allDistricts:"அனைத்து மாவட்டங்கள் × அனைத்து ஆண்டுகள்",
year:"ஆண்டு",cutoff:"குறைந்தபட்ச Z",change:"மாற்றம்",source:"மூலப் பக்கம்",direction:"திசை",rose:"உயர்ந்தது",fell:"குறைந்தது",same:"மாறவில்லை",
notIn:"அட்டவணையில் இல்லை",after:"மீள்பரிசீலனைக்குப் பின்",merit:"அகில இலங்கை திறமை (*)",aptitude:"திறன் / செய்முறைப் பரீட்சை (#)",
alsoPrinted:"இவ்வாறும் அச்சிடப்பட்டது",latestYear:"சமீபத்திய கிடைப்பது",firstYear:"முதலில் கிடைப்பது",overall:"மொத்த மாற்றம்",highest:"அதிகபட்சம்",lowest:"குறைந்தபட்சம்",range:"வீச்சு (அதிகம் − குறைவு)",
avgAfter:"சராசரி ஆண்டு மாற்றம்",rises:"உயர்வுகள்",falls:"வீழ்ச்சிகள்",districtRank:"தெரிந்த மாவட்ட தரம் (சமீபத்திய ஆண்டு, 1 = அதிக வெட்டுப்புள்ளி)",
districtMedian:"மாவட்ட இடைநிலை வெட்டுப்புள்ளி (சமீபத்திய ஆண்டு)",nqcDistricts:"NQC மாவட்டங்கள் (சமீபத்திய ஆண்டு)",yourMargin:"உங்கள் Z − சமீபத்திய குறைந்தபட்சம்",
marginNote:"கடந்த குறைந்தபட்சத்துடன் ஒப்பீடு மட்டும் — தெரிவு உறுதி அல்ல.",sources:"மூலங்கள்",
footer:"2021/2022–2025/2026 UGC குறைந்தபட்ச Z-புள்ளி அட்டவணைகளிலிருந்து தரவு. கடந்த வெட்டுப்புள்ளிகள் தெரிவை உறுதி செய்யாது.",
srcHtml:"<ul><li>UGC குறைந்தபட்ச Z-புள்ளி அட்டவணை 2025/2026 (இறுதி, மீள்பரிசீலனைக்குப் பின்).</li><li>UGC குறைந்தபட்ச Z-புள்ளி அட்டவணை 2024/2025 (இறுதி, மீள்பரிசீலனைக்குப் பின்).</li><li>UGC குறைந்தபட்ச Z-புள்ளி அட்டவணை 2023/2024 (மீள்பரிசீலனைக்குப் பின்).</li><li>UGC குறைந்தபட்ச Z-புள்ளி அட்டவணை 2022/2023 (மீள்பரிசீலனைக்குப் பின்) திருத்தப்பட்ட பக்கத்துடன்.</li><li>UGC குறைந்தபட்ச Z-புள்ளி அட்டவணை 2021/2022 AR FINAL (மீள்பரிசீலனைக்குப் பின், 23/02/2023).</li><li>UGC மாணவர் கையேடு, கல்வியாண்டு 2025/2026 (ஆங்கிலம், தமிழ், சிங்களம்).</li></ul>"},
si:{search:'පාඨමාලාව / විශ්වවිද්‍යාලය / කේතය සොයන්න',type:'තේරීම් වර්ගය',typeAll:'සියලු වර්ග',zonly:'මගේ Z ≥ නවතම පසුගිය අවමය පමණි',favonly:'කෙටි ලැයිස්තුව පමණි ★',viewTable:'වගු දර්ශනය',viewCards:'කාඩ් දර්ශනය',loadMore:'තව පටවන්න',recent:'මෑතකදී බැලූ',group:'විශ්වවිද්‍යාල',fav:'කෙටි ලැයිස්තුව',title:"UGC අවම Z-ලකුණු ප්‍රවණතාව — පසුගිය වසර 5",sub:"Uni-Code, පාඨමාලාව, විශ්වවිද්‍යාලය සහ දිස්ත්‍රික්කය අනුව 2021/2022 සිට 2025/2026 දක්වා විශ්වවිද්‍යාල ප්‍රවේශ අවම Z-ලකුණු.",
warn:"<b>සිසුන් සඳහා:</b> මේවා <b>පසුගිය</b> අවම Z-ලකුණුය. ඒවා තේරීම <b>සහතික නොකරයි</b>, ලබන වසර <b>පුරෝකථනය නොකරයි</b>. UGC අත්පොතේ සුදුසුකම්ද ඔබ සපුරාලිය යුතුය. සැමවිටම නිල UGC නිවේදනවලින් තහවුරු කරන්න. <b>වසර පහම නැවත පරීක්ෂාවට පසුවය.</b>",
unicode:"Uni-Code සෙවීම",course:"පාඨමාලාව",uni:"විශ්වවිද්‍යාලය",district:"දිස්ත්‍රික්කය",myz:"ඔබේ Z-ලකුණ (අත්‍යවශ්‍ය නොවේ)",sort:"අනුපිළිවෙල",
all:"සියල්ල",reset:"පෙරහන් යළි සකසන්න",csv:"CSV බාගන්න (පෙරූ)",print:"විශ්ලේෂණය මුද්‍රණය කරන්න",copy:"සාරාංශය පිටපත් කරන්න",results:"පාඨමාලා",
sortCode:"Uni-Code අනුපිළිවෙල",sortHigh:"නවතම කඩඉම: ඉහළ සිට",sortLow:"නවතම කඩඉම: අඩු සිට",sortRise:"විශාලතම ඉහළ යාම",sortFall:"විශාලතම පහළ යාම",
found:"පාඨමාලා/විශ්වවිද්‍යාල තීරු හමු විය",latest:"නවතම කඩඉම",changeHead:"වෙනස (නවතම වසර − පෙර වසර)",tapGroup:"පුළුල් කිරීමට / හැකිලීමට තට්ටු කරන්න",tapRow:"ප්‍රස්ථාරය සහ විශ්ලේෂණය බැලීමට පේළියක් තට්ටු කරන්න",compare:"ප්‍රස්ථාරයේ සසඳන්න",noCode:"වගුවල Uni-Code නැත",
graph:"ප්‍රවණතා ප්‍රස්ථාරය",analysis:"සම්පූර්ණ විශ්ලේෂණය",yearTable:"වසරින් වසර — තෝරාගත් දිස්ත්‍රික්කය",allDistricts:"සියලු දිස්ත්‍රික්ක × සියලු වසර",
year:"වසර",cutoff:"අවම Z",change:"වෙනස",source:"මූලාශ්‍ර පිටුව",direction:"දිශාව",rose:"ඉහළ ගියේය",fell:"පහළ ගියේය",same:"වෙනස් නැත",
notIn:"වගුවේ නැත",after:"නැවත පරීක්ෂාවට පසු",merit:"දිවයින පුරා කුසලතා (*)",aptitude:"යෝග්‍යතා / ප්‍රායෝගික පරීක්ෂණය (#)",
alsoPrinted:"මෙසේද මුද්‍රණය විය",latestYear:"නවතම ඇති",firstYear:"පළමුව ඇති",overall:"සමස්ත වෙනස",highest:"ඉහළම",lowest:"අඩුම",range:"පරාසය (ඉහළ − අඩු)",
avgAfter:"සාමාන්‍ය වාර්ෂික වෙනස",rises:"ඉහළ යාම්",falls:"පහළ යාම්",districtRank:"තෝරාගත් දිස්ත්‍රික්ක ශ්‍රේණිය (නවතම වසර, 1 = ඉහළම කඩඉම)",
districtMedian:"දිස්ත්‍රික්ක මධ්‍යස්ථ කඩඉම (නවතම වසර)",nqcDistricts:"NQC දිස්ත්‍රික්ක (නවතම වසර)",yourMargin:"ඔබේ Z − නවතම අවමය",
marginNote:"පසුගිය අවමය සමඟ සංසන්දනයක් පමණි — තේරීමේ සහතිකයක් නොවේ.",sources:"මූලාශ්‍ර",
footer:"2021/2022–2025/2026 UGC අවම Z-ලකුණු වගුවලින් දත්ත. පසුගිය කඩඉම් තේරීම සහතික නොකරයි.",
srcHtml:"<ul><li>UGC අවම Z-ලකුණු වගුව 2025/2026 (අවසාන, නැවත පරීක්ෂාවට පසුව).</li><li>UGC අවම Z-ලකුණු වගුව 2024/2025 (අවසාන, නැවත පරීක්ෂාවට පසුව).</li><li>UGC අවම Z-ලකුණු වගුව 2023/2024 (නැවත පරීක්ෂාවට පසුව).</li><li>UGC අවම Z-ලකුණු වගුව 2022/2023 (නැවත පරීක්ෂාවට පසුව) නිවැරදි කළ පිටුව සමඟ.</li><li>UGC අවම Z-ලකුණු වගුව 2021/2022 AR FINAL (නැවත පරීක්ෂාවට පසුව, 23/02/2023).</li><li>UGC ශිෂ්‍ය අත්පොත, අධ්‍යයන වර්ෂය 2025/2026 (ඉංග්‍රීසි, දෙමළ, සිංහල).</li></ul>"}
};

const I18N2={
en:{stream:"Stream",streamAll:"All streams",st_biological:"Biological Science",st_physical:"Physical Science",st_commerce:"Commerce",st_arts:"Arts",st_multi:"Multiple streams",st_engineering_technology:"Engineering Technology",st_biosystems_technology:"Biosystems Technology",
safe:"Safe",borderline:"Borderline",dream:"Dream",bandDef:"Safe = your Z is at least +0.0500 above the latest past minimum. Borderline = within ±0.0500. Dream = more than 0.0500 below. Past data only — not a guarantee of selection.",
distCompare:"District comparison graph",pickDistricts:"Tick up to 5 districts",ranking:"District ranking — latest year",rank:"Rank",nqcList:"NQC districts",
cmpTable:"Course vs course comparison",cmpEmpty:"Tick Compare or star Shortlist on courses to compare them here.",marginBand:"Your margin / band",
whatChanged:"What changed this year — 2024/2025 → 2025/2026",topRises:"Biggest rises",topFalls:"Biggest falls",
uniPage:"University courses",viewUni:"View this university",uniHint:"Choose a university filter, or tap “View this university” in a course analysis.",
eligibility:"Eligibility (Handbook 2025/2026 summary)",reqPage:"Requirement page",unicodePage:"Uni-Code list page",page:"p.",
intake:"Course intake — all universities (Handbook 2025/2026)",notInHandbook:"Not in the 2025/2026 handbook data given — check the official UGC handbook/notices. Nothing is guessed here.",
aptitudeNote:"Aptitude/practical test: check the UGC Handbook 2025/2026 aptitude section and official UGC notices for dates. Dates are not shown here because they must come from UGC.",
aptSection:"Aptitude section",handbook:"UGC Handbook 2025/2026",
pref:"My preference list",addPref:"Add to preference list",inPref:"In preference list ✓",remove:"Remove",up:"↑",down:"↓",
prefEmpty:"No courses yet. Tap “Add to preference list” on a course.",prefDownload:"Download preference list (print / save as PDF)",
prefNote:"Order matters: list courses in your true order of preference and double-check every Uni-Code before applying. Past cutoffs do not guarantee selection.",
newDisc:"New and discontinued courses",new2025:"First appearing in 2025/2026",new2024:"First appearing in 2024/2025",not2025:"Not in the 2025/2026 table",
guide:"Student guide — read this first",
guideHtml:`<ul>
<li><b>Minimum Z-score (cutoff):</b> the lowest Z-score selected for that course, university and district in that year. It changes every year.</li>
<li><b>District quota vs all-island merit (*):</b> most courses select by district quota, so your district cutoff matters. Courses marked * select 100% on all-island merit — one cutoff for every district.</li>
<li><b>NQC</b> means No Qualified Candidates from that district that year. It does not mean the cutoff was zero.</li>
<li><b>#</b> means a practical/aptitude test is also required. Passing the Z cutoff alone is not enough.</li>
<li><b>After re-scrutiny:</b> all five years here are after re-scrutiny, so years can be compared directly.</li>
<li><b>Past cutoffs do not guarantee selection</b> and do not predict next year. Safe/Borderline/Dream here only compare your Z with past data.</li>
<li><b>Eligibility is separate:</b> you must also have the required subjects/grades (and O/L or aptitude where stated) in the UGC handbook.</li>
<li><b>Preference order:</b> list courses in your true order of preference, and double-check every Uni-Code before you submit.</li></ul>`},
ta:{stream:"பாடநெறிப் பிரிவு",streamAll:"அனைத்துப் பிரிவுகளும்",st_biological:"உயிரியல் விஞ்ஞானம்",st_physical:"பௌதிக விஞ்ஞானம்",st_commerce:"வணிகம்",st_arts:"கலை",st_multi:"பல பிரிவுகள்",st_engineering_technology:"பொறியியல் தொழில்நுட்பம்",st_biosystems_technology:"உயிர்முறைமைத் தொழில்நுட்பம்",
safe:"பாதுகாப்பானது",borderline:"எல்லையில்",dream:"கனவு",bandDef:"பாதுகாப்பானது = உங்கள் Z சமீபத்திய கடந்த குறைந்தபட்சத்தை விட குறைந்தது +0.0500 அதிகம். எல்லையில் = ±0.0500 க்குள். கனவு = 0.0500 க்கு மேல் குறைவு. கடந்த தரவு மட்டும் — தெரிவு உறுதி அல்ல.",
distCompare:"மாவட்ட ஒப்பீட்டு வரைபடம்",pickDistricts:"5 மாவட்டங்கள் வரை தெரிவு செய்யவும்",ranking:"மாவட்ட தரவரிசை — சமீபத்திய ஆண்டு",rank:"தரம்",nqcList:"NQC மாவட்டங்கள்",
cmpTable:"பாடநெறி ஒப்பீடு",cmpEmpty:"ஒப்பிட, பாடநெறிகளில் Compare அல்லது ★ சுருக்கப்பட்டியலைத் தெரிவு செய்யவும்.",marginBand:"உங்கள் வித்தியாசம் / நிலை",
whatChanged:"இந்த ஆண்டு என்ன மாறியது — 2024/2025 → 2025/2026",topRises:"மிகப்பெரிய உயர்வுகள்",topFalls:"மிகப்பெரிய வீழ்ச்சிகள்",
uniPage:"பல்கலைக்கழகப் பாடநெறிகள்",viewUni:"இந்தப் பல்கலைக்கழகத்தைப் பார்",uniHint:"பல்கலைக்கழக வடிப்பானைத் தெரிவு செய்யவும், அல்லது பாடநெறிப் பகுப்பாய்வில் “இந்தப் பல்கலைக்கழகத்தைப் பார்” என்பதைத் தட்டவும்.",
eligibility:"தகைமை (கையேடு 2025/2026 சுருக்கம்)",reqPage:"தகைமைப் பக்கம்",unicodePage:"Uni-Code பட்டியல் பக்கம்",page:"பக்.",
intake:"பாடநெறி உள்ளெடுப்பு — அனைத்துப் பல்கலைக்கழகங்களும் (கையேடு 2025/2026)",notInHandbook:"கொடுக்கப்பட்ட 2025/2026 கையேட்டுத் தரவில் இல்லை — அதிகாரபூர்வ UGC கையேடு/அறிவிப்புகளில் சரிபார்க்கவும். இங்கு எதுவும் ஊகிக்கப்படவில்லை.",
aptitudeNote:"திறன்/செய்முறைப் பரீட்சை: திகதிகளுக்கு UGC கையேடு 2025/2026 திறன் பிரிவையும் அதிகாரபூர்வ UGC அறிவிப்புகளையும் பார்க்கவும். திகதிகள் UGC இடமிருந்து வர வேண்டும் என்பதால் இங்கு காட்டப்படவில்லை.",
aptSection:"திறன் பிரிவு",handbook:"UGC கையேடு 2025/2026",
pref:"எனது விருப்பப் பட்டியல்",addPref:"விருப்பப் பட்டியலில் சேர்",inPref:"விருப்பப் பட்டியலில் உள்ளது ✓",remove:"நீக்கு",up:"↑",down:"↓",
prefEmpty:"இன்னும் பாடநெறிகள் இல்லை. ஒரு பாடநெறியில் “விருப்பப் பட்டியலில் சேர்” என்பதைத் தட்டவும்.",prefDownload:"விருப்பப் பட்டியலைப் பதிவிறக்கு (அச்சிடு / PDF ஆகச் சேமி)",
prefNote:"வரிசை முக்கியம்: உங்கள் உண்மையான விருப்ப வரிசையில் பாடநெறிகளைப் பட்டியலிட்டு, விண்ணப்பிக்கும் முன் ஒவ்வொரு Uni-Code ஐயும் சரிபார்க்கவும். கடந்த வெட்டுப்புள்ளிகள் தெரிவை உறுதி செய்யாது.",
newDisc:"புதிய மற்றும் நிறுத்தப்பட்ட பாடநெறிகள்",new2025:"2025/2026 இல் முதலில் வந்தவை",new2024:"2024/2025 இல் முதலில் வந்தவை",not2025:"2025/2026 அட்டவணையில் இல்லாதவை",
guide:"மாணவர் வழிகாட்டி — முதலில் இதைப் படியுங்கள்",
guideHtml:`<ul>
<li><b>குறைந்தபட்ச Z-புள்ளி (வெட்டுப்புள்ளி):</b> அந்த ஆண்டில் அந்தப் பாடநெறி, பல்கலைக்கழகம், மாவட்டத்திற்குத் தெரிவு செய்யப்பட்ட மிகக் குறைந்த Z-புள்ளி. இது ஒவ்வொரு ஆண்டும் மாறும்.</li>
<li><b>மாவட்ட ஒதுக்கீடு மற்றும் அகில இலங்கை திறமை (*):</b> பெரும்பாலான பாடநெறிகள் மாவட்ட ஒதுக்கீட்டால் தெரிவு செய்யும்; உங்கள் மாவட்ட வெட்டுப்புள்ளி முக்கியம். * குறியிட்டவை 100% அகில இலங்கை திறமையால் தெரிவு செய்யும்.</li>
<li><b>NQC</b> என்றால் அந்த ஆண்டு அந்த மாவட்டத்திலிருந்து தகுதி பெற்ற விண்ணப்பதாரிகள் இல்லை. வெட்டுப்புள்ளி பூச்சியம் என்று அர்த்தமல்ல.</li>
<li><b>#</b> என்றால் செய்முறை/திறன் பரீட்சையும் தேவை. Z வெட்டுப்புள்ளி மட்டும் போதாது.</li>
<li><b>மீள்பரிசீலனைக்குப் பின்:</b> இங்கு ஐந்து ஆண்டுகளும் மீள்பரிசீலனைக்குப் பின், நேரடியாக ஒப்பிடலாம்.</li>
<li><b>கடந்த வெட்டுப்புள்ளிகள் தெரிவை உறுதி செய்யாது</b>, அடுத்த ஆண்டை முன்னறிவிக்காது.</li>
<li><b>தகைமை தனியானது:</b> UGC கையேட்டில் உள்ள பாடங்கள்/தரங்களையும் நீங்கள் பெற்றிருக்க வேண்டும்.</li>
<li><b>விருப்ப வரிசை:</b> உண்மையான விருப்ப வரிசையில் பட்டியலிட்டு, ஒவ்வொரு Uni-Code ஐயும் சரிபார்க்கவும்.</li></ul>`},
si:{stream:"විෂය ධාරාව",streamAll:"සියලු ධාරා",st_biological:"ජීව විද්‍යාව",st_physical:"භෞතික විද්‍යාව",st_commerce:"වාණිජ",st_arts:"කලා",st_multi:"ධාරා කිහිපයක්",st_engineering_technology:"ඉංජිනේරු තාක්ෂණය",st_biosystems_technology:"ජීව පද්ධති තාක්ෂණය",
safe:"ආරක්ෂිතයි",borderline:"මායිමේ",dream:"සිහිනය",bandDef:"ආරක්ෂිතයි = ඔබේ Z නවතම පසුගිය අවමයට වඩා අවම වශයෙන් +0.0500 වැඩිය. මායිමේ = ±0.0500 ඇතුළත. සිහිනය = 0.0500 ට වඩා අඩුය. පසුගිය දත්ත පමණි — තේරීමේ සහතිකයක් නොවේ.",
distCompare:"දිස්ත්‍රික්ක සංසන්දන ප්‍රස්ථාරය",pickDistricts:"දිස්ත්‍රික්ක 5 ක් දක්වා තෝරන්න",ranking:"දිස්ත්‍රික්ක ශ්‍රේණිගත කිරීම — නවතම වසර",rank:"ශ්‍රේණිය",nqcList:"NQC දිස්ත්‍රික්ක",
cmpTable:"පාඨමාලා සංසන්දනය",cmpEmpty:"සංසන්දනය කිරීමට පාඨමාලාවල Compare හෝ ★ කෙටි ලැයිස්තුව තෝරන්න.",marginBand:"ඔබේ වෙනස / තත්ත්වය",
whatChanged:"මෙම වසරේ වෙනස් වූ දේ — 2024/2025 → 2025/2026",topRises:"විශාලතම ඉහළ යාම්",topFalls:"විශාලතම පහළ යාම්",
uniPage:"විශ්වවිද්‍යාල පාඨමාලා",viewUni:"මෙම විශ්වවිද්‍යාලය බලන්න",uniHint:"විශ්වවිද්‍යාල පෙරහන තෝරන්න, නැතහොත් පාඨමාලා විශ්ලේෂණයේ “මෙම විශ්වවිද්‍යාලය බලන්න” තට්ටු කරන්න.",
eligibility:"සුදුසුකම් (අත්පොත 2025/2026 සාරාංශය)",reqPage:"සුදුසුකම් පිටුව",unicodePage:"Uni-Code ලැයිස්තු පිටුව",page:"පි.",
intake:"පාඨමාලා බඳවාගැනීම — සියලු විශ්වවිද්‍යාල (අත්පොත 2025/2026)",notInHandbook:"ලබා දුන් 2025/2026 අත්පොත් දත්තවල නැත — නිල UGC අත්පොත/නිවේදන බලන්න. මෙහි කිසිවක් අනුමාන නොකරයි.",
aptitudeNote:"යෝග්‍යතා/ප්‍රායෝගික පරීක්ෂණය: දින සඳහා UGC අත්පොත 2025/2026 යෝග්‍යතා කොටස සහ නිල UGC නිවේදන බලන්න. දින UGC වෙතින් ලැබිය යුතු බැවින් මෙහි නොපෙන්වයි.",
aptSection:"යෝග්‍යතා කොටස",handbook:"UGC අත්පොත 2025/2026",
pref:"මගේ අභිමත ලැයිස්තුව",addPref:"අභිමත ලැයිස්තුවට එක් කරන්න",inPref:"අභිමත ලැයිස්තුවේ ඇත ✓",remove:"ඉවත් කරන්න",up:"↑",down:"↓",
prefEmpty:"තවම පාඨමාලා නැත. පාඨමාලාවක “අභිමත ලැයිස්තුවට එක් කරන්න” තට්ටු කරන්න.",prefDownload:"අභිමත ලැයිස්තුව බාගන්න (මුද්‍රණය / PDF ලෙස සුරකින්න)",
prefNote:"අනුපිළිවෙල වැදගත්ය: ඔබේ සැබෑ අභිමත අනුපිළිවෙලට පාඨමාලා ලැයිස්තුගත කර, අයදුම් කිරීමට පෙර සෑම Uni-Code එකක්ම පරීක්ෂා කරන්න. පසුගිය කඩඉම් තේරීම සහතික නොකරයි.",
newDisc:"නව සහ අත්හිටුවූ පාඨමාලා",new2025:"2025/2026 හි පළමුව ඇති",new2024:"2024/2025 හි පළමුව ඇති",not2025:"2025/2026 වගුවේ නැති",
guide:"සිසු මාර්ගෝපදේශය — මුලින්ම මෙය කියවන්න",
guideHtml:`<ul>
<li><b>අවම Z-ලකුණ (කඩඉම):</b> එම වසරේ එම පාඨමාලාව, විශ්වවිද්‍යාලය සහ දිස්ත්‍රික්කය සඳහා තේරුණු අඩුම Z-ලකුණ. එය සෑම වසරකම වෙනස් වේ.</li>
<li><b>දිස්ත්‍රික්ක කෝටාව සහ දිවයින පුරා කුසලතා (*):</b> බොහෝ පාඨමාලා දිස්ත්‍රික්ක කෝටාවෙන් තෝරයි; ඔබේ දිස්ත්‍රික්ක කඩඉම වැදගත්ය. * ලකුණු කළ ඒවා 100% දිවයින පුරා කුසලතාවෙන් තෝරයි.</li>
<li><b>NQC</b> යනු එම වසරේ එම දිස්ත්‍රික්කයෙන් සුදුසුකම් ලත් අයදුම්කරුවන් නැති බවයි. කඩඉම ශුන්‍ය බව නොවේ.</li>
<li><b>#</b> යනු ප්‍රායෝගික/යෝග්‍යතා පරීක්ෂණයක්ද අවශ්‍ය බවයි. Z කඩඉම පමණක් ප්‍රමාණවත් නොවේ.</li>
<li><b>නැවත පරීක්ෂාවට පසුව:</b> මෙහි වසර පහම නැවත පරීක්ෂාවට පසුවය, සෘජුවම සැසඳිය හැක.</li>
<li><b>පසුගිය කඩඉම් තේරීම සහතික නොකරයි</b>, ලබන වසර පුරෝකථනය නොකරයි.</li>
<li><b>සුදුසුකම් වෙනමය:</b> UGC අත්පොතේ විෂයන්/සාමාර්ථද ඔබ සතු විය යුතුය.</li>
<li><b>අභිමත අනුපිළිවෙල:</b> සැබෑ අභිමත අනුපිළිවෙලට ලැයිස්තුගත කර, සෑම Uni-Code එකක්ම පරීක්ෂා කරන්න.</li></ul>`}
};
for(const k in I18N2)Object.assign(I18N[k],I18N2[k]);

let lang='en',district=0,selected=null,compare=new Set(),filtered=[],view='table',shown=20,groupOpen=new Set(['Medicine']),groupClosed=new Set(),favs=new Set(),recentIds=[],cmpDistricts=null,uniView='',pref=[];try{pref=JSON.parse(localStorage.getItem('ugc-pref')||'[]').filter(id=>DATA.rows.some(r=>r.id===id))}catch(e){}try{(JSON.parse(localStorage.getItem('ugc-favs')||'[]')).forEach(id=>favs.add(id))}catch(e){}
const $=id=>document.getElementById(id),T=()=>I18N[lang];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>typeof v==='number'?v.toFixed(4):v;
const sgn=v=>(v>0?'+':'')+v.toFixed(4);
function courseName(r){return lang==='ta'&&r.courseTa?r.courseTa:lang==='si'&&r.courseSi?r.courseSi:r.course}
function uniName(r){return lang==='ta'&&r.universityTa?r.universityTa:lang==='si'&&r.universitySi?r.universitySi:r.university}
function distName(i){return lang==='ta'?DATA.districtTa[i]:lang==='si'?DATA.districtSi[i]:DATA.districts[i]}
function series(r){return r.years.map(y=>y?y.values[district]:null)}
function spark(r){const s=series(r),vals=s.filter(v=>typeof v==='number');if(vals.length<2)return '';const mn=Math.min(...vals),mx=Math.max(...vals),rg=(mx-mn)||1;const pts=s.map((v,i)=>typeof v==='number'?`${(i*16+2).toFixed(1)},${(22-(v-mn)/rg*18).toFixed(1)}`:null).filter(Boolean).join(' ');return `<svg width="70" height="26" viewBox="0 0 70 26" style="width:70px"><polyline points="${pts}" fill="none" stroke="#1565c0" stroke-width="2"/></svg>`}
function latestIdx(r){for(let i=4;i>=0;i--)if(r.years[i])return i;return -1}
function latestVal(r){const i=latestIdx(r);return i<0?null:r.years[i].values[district]}
function overallChange(r){const s=series(r).filter(v=>typeof v==='number');return s.length>1?s[s.length-1]-s[0]:null}

function latestChange(r){const s=series(r),pts=s.map((v,i)=>({v,i})).filter(x=>typeof x.v==='number');
 if(pts.length<2)return null;const a=pts[pts.length-2],b=pts[pts.length-1];
 return {v:b.v-a.v,from:a.i,to:b.i}}
function bandOf(m){return m>=0.05?'safe':m>=-0.05?'borderline':'dream'}
function bandBadge(r){const z=parseFloat($('f-myz').value),lv=latestVal(r);
 if(isNaN(z)||typeof lv!=='number')return '';
 const b=bandOf(z-lv);return ` <span class="band band-${b}">${T()[b]}</span>`}
function streamLabel(v){return v?T()['st_'+v]||v:''}
function firstIdx(r){for(let i=0;i<5;i++)if(r.years[i])return i;return -1}
function fillFilters(){
 const courses=[...new Set(DATA.rows.map(r=>r.course))].sort(),unis=[...new Set(DATA.rows.map(r=>r.university))].sort();
 $('f-course').innerHTML=`<option value="">${T().all}</option>`+courses.map(c=>`<option>${esc(c)}</option>`).join('');
 $('f-uni').innerHTML=`<option value="">${T().all}</option>`+unis.map(c=>`<option>${esc(c)}</option>`).join('');
 $('f-district').innerHTML=DATA.districts.map((d,i)=>`<option value="${i}">${esc(distName(i))}</option>`).join('');
 $('f-district').value=district;
 const streams=['biological','physical','commerce','arts','multi','engineering_technology','biosystems_technology'];const sv=$('f-stream').value;$('f-stream').innerHTML=`<option value="">${T().streamAll}</option>`+streams.map(v=>`<option value="${v}">${esc(streamLabel(v))}</option>`).join('');$('f-stream').value=sv;
 const so=$('f-sort');[...so.options].forEach((o,i)=>o.text=[T().sortCode,T().sortHigh,T().sortLow,T().sortRise,T().sortFall][i]);
}
function applyText(){
 document.documentElement.lang=lang;
 $('t-title').textContent=T().title;$('t-sub').textContent=T().sub;$('t-warn').innerHTML=T().warn;
 $('l-unicode').textContent=T().unicode;$('l-course').textContent=T().course;$('l-uni').textContent=T().uni;
 $('l-district').textContent=T().district;$('l-myz').textContent=T().myz;$('l-sort').textContent=T().sort;
 $('b-reset').textContent=T().reset;$('l-stream').textContent=T().stream;renderAnnounce();
 $('l-search').textContent=T().search;$('l-type').textContent=T().type;$('f-type').options[0].text=T().typeAll;$('f-type').options[1].text=T().merit;$('f-type').options[2].text=T().aptitude;$('l-zonly').textContent=T().zonly;$('l-favonly').textContent=T().favonly;$('v-table').textContent=T().viewTable;$('v-cards').textContent=T().viewCards;$('loadmore').textContent=T().loadMore;$('t-results').textContent=T().results;$('t-sources').textContent=T().sources;$('sources').innerHTML=T().srcHtml;$('t-footer').textContent=T().footer;
 document.querySelectorAll('#langbar button').forEach(b=>b.classList.toggle('on',b.dataset.lang===lang));
}

function renderAnnounce(){const el=$('announce');if(ANNOUNCEMENT){el.textContent=ANNOUNCEMENT;el.style.display='block'}else el.style.display='none'}
document.addEventListener('ugc-announcement',e=>{ANNOUNCEMENT=e.detail||'';renderAnnounce();});
function doFilter(){
 const q=$('f-unicode').value.trim().toUpperCase(),c=$('f-course').value,u=$('f-uni').value,sort=$('f-sort').value;
 const sq=$('f-search').value.trim().toLowerCase(),tp=$('f-type').value,myz=parseFloat($('f-myz').value);
 filtered=DATA.rows.filter(r=>{
  if(q&&!(r.unicode||'').includes(q)&&!(r.unicode2024||'').includes(q))return false;
  if(c&&r.course!==c)return false; if(u&&r.university!==u)return false;const st=$('f-stream').value; if(st&&r.stream!==st)return false;
  if(sq&&!((r.course+' '+r.university+' '+(r.unicode||'')).toLowerCase().includes(sq)))return false;
  const li=latestIdx(r);
  if(tp==='merit'&&!(r.years[li]&&r.years[li].merit))return false;
  if(tp==='aptitude'&&!(r.years[li]&&r.years[li].aptitude))return false;
  if($('f-favonly').checked&&!favs.has(r.id))return false;
  if($('f-zonly').checked){const lv=latestVal(r);if(isNaN(myz)||typeof lv!=='number'||myz<lv)return false}
  return true});
 if(sort==='high')filtered.sort((a,b)=>(latestVal(b)??-99)-(latestVal(a)??-99));
 if(sort==='low')filtered.sort((a,b)=>(latestVal(a)??99)-(latestVal(b)??99));
 if(sort==='rise')filtered.sort((a,b)=>((latestChange(b)||{}).v??-99)-((latestChange(a)||{}).v??-99));
 if(sort==='fall')filtered.sort((a,b)=>((latestChange(a)||{}).v??99)-((latestChange(b)||{}).v??99));
 if(sort==='code')filtered.sort((a,b)=>(a.unicode||'999Z').localeCompare(b.unicode||'999Z'));
 $('count').textContent=filtered.length+' '+T().found+' · '+distName(district);
 if(filtered.length&&!filtered.some(r=>r.id===selected))selected=filtered[0].id;
 renderList(); saveHash();
 renderDetail(); renderSections();
}
function rowCells(r){
 const li=latestIdx(r),lv=latestVal(r),lc=latestChange(r),oc=lc?lc.v:null,z=parseFloat($('f-myz').value);
 const margin=(!isNaN(z)&&typeof lv==='number')?`<div class="small"><b class="${z-lv>=0?'down':'up'}">${sgn(z-lv)}</b>${bandBadge(r)}</div>`:'';
 const ocYears=lc?`<div class="small">${DATA.years[lc.to]}<br>− ${DATA.years[lc.from]}</div>`:'';
 return {li,lv,oc,margin,ocYears}}
function renderList(){
 document.querySelectorAll('#viewbar button').forEach(b=>b.classList.toggle('on',b.dataset.view===view));
 $('recent').innerHTML=recentIds.length?`<span class="small">${T().recent}:</span>`+recentIds.map(id=>{
  const r=DATA.rows.find(x=>x.id===id);return r?`<button class="chipbtn" data-recent="${id}">${esc(r.unicode||'—')} ${esc(courseName(r))}</button>`:''}).join(''):'';
 const groups=[];const byCourse={};
 filtered.forEach(r=>{if(!byCourse[r.course]){byCourse[r.course]=[];groups.push(r.course)}byCourse[r.course].push(r)});
 const autoOpen=filtered.length<=25;
 const visGroups=groups.slice(0,shown);
 let h='';
 if(view==='table'){
  h=`<div class="scroll" style="max-height:none"><table class="rows mainrows"><tr><th>★</th><th class="l">Uni-Code</th><th class="l">${T().course} — ${T().uni}</th><th>${T().latest}</th><th>${T().changeHead}</th><th title="${T().compare}">✓</th></tr>`;
  visGroups.forEach(g=>{
   const rows=byCourse[g],open=!groupClosed.has(g)&&(autoOpen||groupOpen.has(g));
   h+=`<tr class="grp" data-group="${esc(g)}"><td colspan="6">${open?'▾':'▸'} ${esc(courseName(rows[0]))} <span class="small">(${rows.length} ${T().group}) · ${T().tapGroup}</span></td></tr>`;
   if(open)rows.forEach(r=>{const{li,lv,oc,margin,ocYears}=rowCells(r);
    h+=`<tr class="row ${r.id===selected?'sel':''}" data-id="${r.id}">
    <td><button class="star ${favs.has(r.id)?'on':''}" data-fav="${r.id}" title="${T().fav}">★</button></td>
    <td class="l"><b>${esc(r.unicode||'—')}</b></td>
    <td class="l">${esc(uniName(r))}<div class="small">${T().latest}: ${DATA.years[li]}</div></td>
    <td><b>${lv===null?'—':fmt(lv)}</b>${margin}</td>
    <td class="${oc>0?'up':oc<0?'down':''}">${oc===null?'—':sgn(oc)}${ocYears}</td>
    <td><input type="checkbox" data-cmp="${r.id}" ${compare.has(r.id)?'checked':''} title="${T().compare}">
    <button class="chipbtn mini" data-pref="${r.id}" title="${pref.includes(r.id)?T().inPref:T().addPref}" aria-label="${pref.includes(r.id)?T().inPref:T().addPref}">${pref.includes(r.id)?'✓':'+'}</button></td></tr>`});
  });
  h+='</table></div>';
 }else{
  const rows=filtered.slice(0,shown*2);
  h='<div class="cards">'+rows.map(r=>{const{li,lv,oc,margin,ocYears}=rowCells(r);
   return `<div class="result ${r.id===selected?'sel':''}" data-id="${r.id}">
   <div class="top"><span class="code">${esc(r.unicode||'—')}</span><span class="latest">${lv===null?'—':fmt(lv)}</span></div>
   <div><b>${esc(courseName(r))}</b> <button class="star ${favs.has(r.id)?'on':''}" data-fav="${r.id}" title="${T().fav}">★</button></div>
   <div class="uni">${esc(uniName(r))}</div>${spark(r)}
   <div class="small">${T().latest}: ${DATA.years[li]}${oc===null?'':' · '+T().changeHead+': <span class="'+(oc>0?'up':oc<0?'down':'')+'">'+sgn(oc)+'</span>'}${ocYears}</div>${margin}
   <label class="cmp"><input type="checkbox" data-cmp="${r.id}" ${compare.has(r.id)?'checked':''}> ${T().compare}</label>
   <button class="chipbtn mini" data-pref="${r.id}">${pref.includes(r.id)?T().inPref:'+ '+T().addPref}</button></div>`}).join('')+'</div>';
 }
 $('list').innerHTML=(h?`<p class="small" style="margin:0 0 8px">👆 ${T().tapRow}</p>`+h:'<p class="note">—</p>');
 $('loadmore').style.display=(view==='table'?groups.length>shown:filtered.length>shown*2)?'':'none';
}
function saveHash(){try{const p=new URLSearchParams({d:district,sel:selected??'',v:view});
 const q=$('f-unicode').value.trim();if(q)p.set('q',q);
 const z=$('f-myz').value;if(z)p.set('z',z);
 history.replaceState(null,'','#'+p.toString())}catch(e){}}
const COLORS=['#1565c0','#b3261e','#137333','#7b1fa2','#e65100'];
function graph(rows){
 const W=760,H=330,L=58,R=18,Tp=24,B=44,seriesList=rows.map(r=>({r,s:series(r)}));
 const vals=seriesList.flatMap(x=>x.s).filter(v=>typeof v==='number');
 if(!vals.length)return '<p class="note">NQC / —</p>';
 let mn=Math.min(...vals),mx=Math.max(...vals);if(mx-mn<0.2){mx+=0.1;mn-=0.1}
 const pad=(mx-mn)*0.12;mx+=pad;mn-=pad;
 const X=i=>L+i*(W-L-R)/4,Y=v=>Tp+(mx-v)*(H-Tp-B)/(mx-mn);
 let g=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(T().graph)}">`;
 for(let i=0;i<=4;i++){const v=mn+(mx-mn)*i/4,y=Y(v);
  g+=`<line x1="${L}" y1="${y}" x2="${W-R}" y2="${y}" stroke="#e2eaf5"/><text x="${L-7}" y="${y+4}" text-anchor="end" font-size="12" fill="#5b6b82">${v.toFixed(2)}</text>`}
 DATA.years.forEach((y,i)=>{g+=`<text x="${X(i)}" y="${H-22}" text-anchor="middle" font-size="12.5" fill="#33465f">${y}</text>`});
 seriesList.forEach((x,si)=>{
  const col=COLORS[si%COLORS.length];let d='',pen=false;
  x.s.forEach((v,i)=>{if(typeof v==='number'){d+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)+' ';pen=true}else pen=false});
  if(d)g+=`<path d="${d}" fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round"/>`;
  x.s.forEach((v,i)=>{if(typeof v==='number'){
   g+=`<circle cx="${X(i)}" cy="${Y(v)}" r="5.5" fill="${col}" stroke="${col}" stroke-width="2.5"><title>${esc(x.r.unicode||'')} ${DATA.years[i]}: ${fmt(v)}</title></circle>`;
   if(si===0)g+=`<text x="${X(i)}" y="${Y(v)-12}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${col}">${fmt(v)}</text>`;
  }else if(v==='NQC'){g+=`<text x="${X(i)}" y="${H-B-8}" text-anchor="middle" font-size="12" fill="#8a94a6">NQC</text>`}});
 });
 return g+'</svg>'+(rows.length>1?`<div class="legend">${rows.map((r,i)=>`<span><span class="dot" style="background:${COLORS[i%COLORS.length]}"></span>${esc(r.unicode||'—')} ${esc(courseName(r))}</span>`).join('')}</div>`:'');
}
function renderDetail(){
 const r=DATA.rows.find(x=>x.id===selected);if(!r){$('detail').innerHTML='';return}
 const s=series(r),nums=s.map((v,i)=>({v,i})).filter(x=>typeof x.v==='number');
 const li=latestIdx(r),lv=latestVal(r),myz=parseFloat($('f-myz').value);
 const changes=[];for(let i=1;i<5;i++)if(typeof s[i]==='number'&&typeof s[i-1]==='number')changes.push(s[i]-s[i-1]);
  const latestDistVals=r.years[li]?r.years[li].values.filter(v=>typeof v==='number').slice().sort((a,b)=>a-b):[];
 const median=latestDistVals.length?latestDistVals[Math.floor(latestDistVals.length/2)]:null;
 const rank=typeof lv==='number'?latestDistVals.filter(v=>v>lv).length+1:null;
 const stat=(b,lab)=>`<div class="stat"><b>${b}</b><span>${lab}</span></div>`;
 let h=`<h2>${esc(r.unicode||'—')} · ${esc(courseName(r))}</h2><div class="uni" style="font-size:15px">${esc(uniName(r))} · ${esc(distName(district))}</div>`;
 if(lang!=='en'&&(r.courseTa||r.courseSi))h+=`<div class="small">${esc(r.course)} — ${esc(r.university)}</div>`;
 h+='<div class="badges">';
 if(r.years[li]&&r.years[li].merit)h+=`<span class="badge">${T().merit}</span>`;
 if(r.years[li]&&r.years[li].aptitude)h+=`<span class="badge">${T().aptitude}</span>`;
 h+=`<span class="badge">2021/2022 ${T().after}</span></div>`;
 if(!isNaN(myz)&&typeof lv==='number')h+=`<div class="warn" style="margin:10px 0"><b>${T().yourMargin}: ${sgn(myz-lv)}</b>${bandBadge(r)} (${DATA.years[li]} ${fmt(lv)}). ${T().bandDef}</div>`;
 h+=`<div class="toolbar"><button class="chipbtn" data-viewuni="${esc(r.university)}">${T().viewUni}</button>
 <button class="chipbtn" data-pref="${r.id}">${pref.includes(r.id)?T().inPref:'+ '+T().addPref}</button></div>`;
 h+=eligibilityHtml(r);
 if(r.codeNote)h+=`<p class="note"><b>Uni-Code:</b> ${esc(r.codeNote)}</p>`;
 if(r.alsoPrintedAs.length)h+=`<p class="note"><b>${T().alsoPrinted}:</b> ${r.alsoPrintedAs.map(esc).join(' · ')}</p>`;
 const cmpRows=[r,...[...compare].filter(id=>id!==r.id).map(id=>DATA.rows.find(x=>x.id===id)).filter(Boolean)].slice(0,5);
 h+=`<h3>${T().graph} — ${esc(distName(district))}</h3>`+graph(cmpRows);
 h+=`<h3>${T().analysis}</h3><div class="stats">`;
 if(nums.length){
  const hi=nums.reduce((a,b)=>b.v>a.v?b:a),lo=nums.reduce((a,b)=>b.v<a.v?b:a);
  h+=stat(fmt(nums[nums.length-1].v)+' ('+DATA.years[nums[nums.length-1].i]+')',T().latestYear);
  h+=stat(fmt(nums[0].v)+' ('+DATA.years[nums[0].i]+')',T().firstYear);
  if(nums.length>1)h+=stat(sgn(nums[nums.length-1].v-nums[0].v),T().overall);
  h+=stat(fmt(hi.v)+' ('+DATA.years[hi.i]+')',T().highest);
  h+=stat(fmt(lo.v)+' ('+DATA.years[lo.i]+')',T().lowest);
  h+=stat((hi.v-lo.v).toFixed(4),T().range);
  if(changes.length)h+=stat(sgn(changes.reduce((a,b)=>a+b,0)/changes.length),T().avgAfter);
  h+=stat(changes.filter(c=>c>0).length,T().rises)+stat(changes.filter(c=>c<0).length,T().falls);
 }
 if(rank)h+=stat(rank+' / '+latestDistVals.length,T().districtRank);
 if(median!==null)h+=stat(fmt(median),T().districtMedian);
 if(r.years[li])h+=stat(r.years[li].values.filter(v=>v==='NQC').length,T().nqcDistricts);
 if(!isNaN(myz)&&typeof lv==='number')h+=stat(sgn(myz-lv),T().yourMargin);
 h+='</div>';
 if(!isNaN(myz)&&typeof lv==='number')h+=`<p class="note">${T().marginNote}</p>`;
 h+=`<h3>${T().yearTable}</h3><div class="scroll"><table><tr><th class="l">${T().year}</th><th>${T().cutoff}</th><th>${T().change}</th><th>${T().direction}</th><th>${T().source}</th></tr>`;
 DATA.years.forEach((y,i)=>{
  const yr=r.years[i],v=s[i],ch=(i>0&&typeof v==='number'&&typeof s[i-1]==='number')?v-s[i-1]:null;
  h+=`<tr class="${i===li?'hl':''}"><td class="l">${y} <span class="small">(${T().after})</span></td>
  <td>${yr?(v==='NQC'?'<span class="nqc">NQC</span>':fmt(v)):T().notIn}</td>
  <td class="${ch>0?'up':ch<0?'down':''}">${ch===null?'—':sgn(ch)}</td>
  <td>${ch===null?'—':ch>0?T().rose:ch<0?T().fell:T().same}</td>
  <td>${yr?(yr.page??'—')+(yr.corrected?' *':''):'—'}</td></tr>`});
 h+='</table></div>';
 if(r.years.some(y=>y&&y.corrected))h+=`<p class="small">* ${esc('Corrected page value')}</p>`;
 h+=districtCompareHtml(r); h+=rankingHtml(r);
 h+=`<h3>${T().allDistricts}</h3><div class="scroll"><table class="alldist"><tr><th class="l">${T().district}</th>${DATA.years.map(y=>`<th>${y}${''}</th>`).join('')}</tr>`;
 DATA.districts.forEach((d,di)=>{
  h+=`<tr class="${di===district?'hl':''}"><td class="l">${esc(distName(di))}</td>`+r.years.map(y=>{
   if(!y)return '<td>—</td>';const v=y.values[di];return `<td>${v==='NQC'?'<span class="nqc">NQC</span>':fmt(v)}</td>`}).join('')+'</tr>'});
 h+=`</table></div><p class="small">2021/2022 ${T().after} (AR FINAL)</p>`;
 $('detail').innerHTML=h;
}

function eligibilityHtml(r){
 const aptPage={en:151,ta:146,si:150}[lang];
 let h=`<h3>${T().eligibility}</h3>`;
 if(r.eligibility){
  h+=`<p class="note">${esc(r.eligibility)}</p><p class="note">`;
  if(r.stream)h+=`<b>${T().stream}:</b> ${esc(streamLabel(r.stream))} · `;
  if(r.intake!=null)h+=`<b>${T().intake}:</b> ${r.intake} · `;
  if(r.reqPage)h+=`<b>${T().reqPage}:</b> ${T().handbook} ${T().page}${r.reqPage[lang]} · `;
  if(r.unicodeListPage)h+=`<b>${T().unicodePage}:</b> ${T().page}${r.unicodeListPage[lang]}`;
  h+='</p>';
 }else h+=`<p class="note">${T().notInHandbook}</p>`;
 const li=latestIdx(r);
 if(r.years[li]&&r.years[li].aptitude)
  h+=`<p class="note"><span class="badge">${T().aptitude}</span> <b>${T().aptSection}:</b> ${T().handbook} ${T().page}${aptPage}. ${T().aptitudeNote}</p>`;
 return h}
function dgraph(r,dists){
 const list=dists.map(di=>({di,s:r.years.map(y=>y?y.values[di]:null)}));
 const vals=list.flatMap(x=>x.s).filter(v=>typeof v==='number');
 if(!vals.length)return '<p class="note">NQC / —</p>';
 const W=760,H=330,L=58,R=18,Tp=24,B=44;
 let mn=Math.min(...vals),mx=Math.max(...vals);if(mx-mn<0.2){mx+=0.1;mn-=0.1}
 const pad=(mx-mn)*0.12;mx+=pad;mn-=pad;
 const X=i=>L+i*(W-L-R)/4,Y=v=>Tp+(mx-v)*(H-Tp-B)/(mx-mn);
 let g=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(T().distCompare)}">`;
 for(let i=0;i<=4;i++){const v=mn+(mx-mn)*i/4,y=Y(v);
  g+=`<line x1="${L}" y1="${y}" x2="${W-R}" y2="${y}" stroke="#e2eaf5"/><text x="${L-7}" y="${y+4}" text-anchor="end" font-size="12" fill="#5b6b82">${v.toFixed(2)}</text>`}
 DATA.years.forEach((y,i)=>{g+=`<text x="${X(i)}" y="${H-22}" text-anchor="middle" font-size="12.5" fill="#33465f">${y}</text>`});
 list.forEach((x,si)=>{const col=COLORS[si%COLORS.length];let d='',pen=false;
  x.s.forEach((v,i)=>{if(typeof v==='number'){d+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)+' ';pen=true}else pen=false});
  if(d)g+=`<path d="${d}" fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round"/>`;
  x.s.forEach((v,i)=>{if(typeof v==='number')
   g+=`<circle cx="${X(i)}" cy="${Y(v)}" r="5.5" fill="${col}" stroke="${col}" stroke-width="2.5"><title>${esc(distName(x.di))} ${DATA.years[i]}: ${fmt(v)}</title></circle>`;
   else if(v==='NQC')g+=`<text x="${X(i)}" y="${H-B-8}" text-anchor="middle" font-size="12" fill="#8a94a6">NQC</text>`})});
 return g+'</svg><div class="legend">'+list.map((x,i)=>`<span><span class="dot" style="background:${COLORS[i%COLORS.length]}"></span>${esc(distName(x.di))}</span>`).join('')+'</div>'}
function districtCompareHtml(r){
 if(!cmpDistricts)cmpDistricts=new Set([district,0,4]);
 const dists=[...cmpDistricts].slice(0,5);
 let h=`<h3>${T().distCompare}</h3><p class="small">${T().pickDistricts}</p><div class="toolbar">`;
 h+=DATA.districts.map((d,i)=>`<label class="tgl"><input type="checkbox" data-cmpdist="${i}" ${cmpDistricts.has(i)?'checked':''}> ${esc(distName(i))}</label>`).join('');
 return h+'</div>'+dgraph(r,dists)}
function rankingHtml(r){
 const li=latestIdx(r);if(li<0||!r.years[li])return '';
 const vals=r.years[li].values.map((v,i)=>({v,i})).filter(x=>typeof x.v==='number').sort((a,b)=>b.v-a.v);
 const nqc=r.years[li].values.map((v,i)=>({v,i})).filter(x=>x.v==='NQC');
 let h=`<h3>${T().ranking} (${DATA.years[li]})</h3><div class="scroll"><table><tr><th>${T().rank}</th><th class="l">${T().district}</th><th>${T().cutoff}</th></tr>`;
 vals.forEach((x,i)=>{h+=`<tr class="${x.i===district?'hl':''}"><td>${i+1}</td><td class="l">${esc(distName(x.i))}</td><td>${fmt(x.v)}</td></tr>`});
 h+='</table></div>';
 if(nqc.length)h+=`<p class="note"><b>${T().nqcList}:</b> ${nqc.map(x=>esc(distName(x.i))).join(', ')}</p>`;
 return h}
function miniTable(rows,showBand){
 const z=parseFloat($('f-myz').value);
 let h=`<div class="scroll" style="max-height:none"><table class="rows minitable"><tr><th class="l">Uni-Code</th><th class="l">${T().course} — ${T().uni}</th><th>${T().latest}</th><th>${T().changeHead}</th><th class="hilo">${T().highest}</th><th class="hilo">${T().lowest}</th>${showBand?`<th>${T().marginBand}</th>`:''}</tr>`;
 rows.forEach(r=>{const li=latestIdx(r),lv=latestVal(r),lc=latestChange(r);
  const nums=series(r).filter(v=>typeof v==='number');
  h+=`<tr class="row ${r.id===selected?'sel':''}" data-id="${r.id}"><td class="l"><b>${esc(r.unicode||'—')}</b></td>
  <td class="l">${esc(courseName(r))}<div class="small">${esc(uniName(r))}</div></td>
  <td><b>${lv===null?'—':fmt(lv)}</b><div class="small">${DATA.years[li]}</div></td>
  <td class="${lc&&lc.v>0?'up':lc&&lc.v<0?'down':''}">${lc?sgn(lc.v):'—'}${lc?`<div class="small">${DATA.years[lc.to]}<br>− ${DATA.years[lc.from]}</div>`:''}</td>
  <td class="hilo">${nums.length?fmt(Math.max(...nums)):'—'}</td><td class="hilo">${nums.length?fmt(Math.min(...nums)):'—'}</td>
  ${showBand?`<td>${(!isNaN(z)&&typeof lv==='number')?sgn(z-lv)+bandBadge(r):'—'}</td>`:''}</tr>`});
 return h+'</table></div>'}
function renderSections(){
 // compare vs compare
 const ids=[...new Set([...compare,...favs])];
 const rows=ids.map(id=>DATA.rows.find(r=>r.id===id)).filter(Boolean);
 $('cmpsection').innerHTML=`<h3 style="margin-top:0">${T().cmpTable}</h3>`+
  (rows.length?miniTable(rows,true)+`<p class="note">${T().bandDef}</p>`:`<p class="note">${T().cmpEmpty}</p>`);
 // what changed
 const ch=DATA.rows.map(r=>{const a=r.years[3]?r.years[3].values[district]:null,b=r.years[4]?r.years[4].values[district]:null;
  return (typeof a==='number'&&typeof b==='number')?{r,v:b-a}:null}).filter(Boolean);
 const rises=ch.slice().sort((x,y)=>y.v-x.v).slice(0,10),falls=ch.slice().sort((x,y)=>x.v-y.v).slice(0,10);
 const listHtml=a=>'<div class="scroll" style="max-height:none"><table class="rows">'+a.map(x=>
  `<tr class="row" data-id="${x.r.id}"><td class="l"><b>${esc(x.r.unicode||'—')}</b></td><td class="l">${esc(courseName(x.r))}<div class="small">${esc(uniName(x.r))}</div></td><td class="${x.v>0?'up':'down'}">${sgn(x.v)}</td></tr>`).join('')+'</table></div>';
 $('changedsection').innerHTML=`<h3 style="margin-top:0">${T().whatChanged} · ${esc(distName(district))}</h3>
  <h3>${T().topRises}</h3>${listHtml(rises)}<h3>${T().topFalls}</h3>${listHtml(falls)}`;
 // university page
 const uni=$('f-uni').value||uniView;
 const urows=uni?DATA.rows.filter(r=>r.university===uni):[];
 $('unisection').innerHTML=`<h3 style="margin-top:0">${T().uniPage}${uni?' — '+esc(uniName(urows[0]||{university:uni}))+' ('+urows.length+')':''}</h3>`+
  (urows.length?miniTable(urows,true):`<p class="note">${T().uniHint}</p>`);
 // preference list
 let ph=`<h3 style="margin-top:0">${T().pref} (${pref.length}/125)</h3>`;
 if(pref.length){
  ph+=pref.map((id,i)=>{const r=DATA.rows.find(x=>x.id===id);if(!r)return '';
   const li=latestIdx(r),lv=latestVal(r);
   return `<div class="prefrow"><b>${i+1}.</b><span><b>${esc(r.unicode||'—')}</b> ${esc(courseName(r))} — ${esc(uniName(r))}</span>
   <span class="small">${T().latest} ${DATA.years[li]}: ${lv===null?'—':fmt(lv)} (${esc(distName(district))})</span>${bandBadge(r)}
   <button class="chipbtn mini" data-prefmove="${i}|-1">${T().up}</button>
   <button class="chipbtn mini" data-prefmove="${i}|1">${T().down}</button>
   <button class="chipbtn mini" data-prefremove="${id}">${T().remove}</button></div>`}).join('');
  ph+=`<div class="btnrow"><button class="act" id="b-prefdownload">${T().prefDownload}</button></div>`;
 }else ph+=`<p class="note">${T().prefEmpty}</p>`;
 ph+=`<p class="note">${T().prefNote}</p>`;
 $('prefsection').innerHTML=ph;
 // new / discontinued
 const grp=(title,rows2)=>rows2.length?`<h3>${title} (${rows2.length})</h3>`+miniTable(rows2,false):'';
 $('newsection').innerHTML=`<h3 style="margin-top:0">${T().newDisc}</h3>`+
  grp(T().new2025,DATA.rows.filter(r=>firstIdx(r)===4))+
  grp(T().new2024,DATA.rows.filter(r=>firstIdx(r)===3))+
  grp(T().not2025,DATA.rows.filter(r=>!r.years[4]));
 // guide
 $('guidesection').innerHTML=`<h3 style="margin-top:0">${T().guide}</h3><div class="note">${T().guideHtml}</div><p class="note">${T().bandDef}</p>`;
}
function savePref(){try{localStorage.setItem('ugc-pref',JSON.stringify(pref))}catch(e){}}
function downloadPref(){
 const rows=pref.map((id,i)=>{const r=DATA.rows.find(x=>x.id===id);const li=latestIdx(r),lv=latestVal(r);
  return `<tr><td>${i+1}</td><td>${esc(r.unicode||'—')}</td><td>${esc(r.course)}</td><td>${esc(r.university)}</td><td>${lv===null?'—':fmt(lv)} (${DATA.years[li]}, ${esc(DATA.districts[district])})</td></tr>`}).join('');
 const html=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${T().pref}</title>
 <style>body{font-family:system-ui,sans-serif;color:#16233a;margin:24px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #d8e2f0;padding:8px;text-align:left}th{background:#0b2c5f;color:#fff}</style></head>
 <body><h1>${T().pref}</h1><p>${T().prefNote}</p><p>${T().warn}</p>
 <table><tr><th>#</th><th>Uni-Code</th><th>${T().course}</th><th>${T().uni}</th><th>${T().latest}</th></tr>${rows}</table>
 <p>${T().footer}</p></body></html>`;
 a.download='ugc-preference-list.html';a.click();URL.revokeObjectURL(a.href)}

function selectRow(id){selected=id;recentIds=[id,...recentIds.filter(x=>x!==id)].slice(0,6);
 renderList();renderDetail();renderSections();saveHash();
 if(window.innerWidth<=900)$('detail').scrollIntoView({behavior:'smooth',block:'start'})}
function summaryText(){
 const r=DATA.rows.find(x=>x.id===selected);if(!r)return '';
 const s=series(r);
 return `${r.unicode||'—'} ${r.course} — ${r.university} (${DATA.districts[district]})\n`+
 DATA.years.map((y,i)=>`${y}: ${s[i]===null?'Not in table':fmt(s[i])}`).join('\n')+
 `\nPast minimum Z-scores only; not a selection guarantee. All five years after re-scrutiny.`;
}
document.addEventListener('click',e=>{
 const lb=e.target.closest('#langbar button');
 if(lb){lang=lb.dataset.lang;const c=$('f-course').value,u=$('f-uni').value;applyText();fillFilters();$('f-course').value=c;$('f-uni').value=u;doFilter();return}
 if(e.target.id==='topbtn'){window.scrollTo({top:0,behavior:'smooth'});return}
 if(e.target.id==='loadmore'){shown+=20;renderList();return}
 const vb=e.target.closest('#viewbar button');
 if(vb){view=vb.dataset.view;renderList();saveHash();return}
 const fav=e.target.closest('[data-fav]');
 if(fav){const id=+fav.dataset.fav;favs.has(id)?favs.delete(id):favs.add(id);
  try{localStorage.setItem('ugc-favs',JSON.stringify([...favs]))}catch(err){}
  if($('f-favonly').checked)doFilter();else{renderList();renderSections()}return}
 const rec=e.target.closest('[data-recent]');
 if(rec){selectRow(+rec.dataset.recent);return}
 const grp=e.target.closest('tr.grp');
 if(grp){const g=grp.dataset.group;const isOpen=!groupClosed.has(g)&&(filtered.length<=25||groupOpen.has(g));if(isOpen){groupClosed.add(g);groupOpen.delete(g)}else{groupOpen.add(g);groupClosed.delete(g)}renderList();return}
 const pf=e.target.closest('[data-pref]');
 if(pf){const id=+pf.dataset.pref;
  if(pref.includes(id))pref=pref.filter(x=>x!==id);
  else if(pref.length<125)pref.push(id);
  savePref();renderList();renderDetail();renderSections();return}
 const pm=e.target.closest('[data-prefmove]');
 if(pm){const[i,d]=pm.dataset.prefmove.split('|').map(Number),j=i+d;
  if(j>=0&&j<pref.length){[pref[i],pref[j]]=[pref[j],pref[i]];savePref();renderSections()}return}
 const pr=e.target.closest('[data-prefremove]');
 if(pr){pref=pref.filter(x=>x!==+pr.dataset.prefremove);savePref();renderList();renderDetail();renderSections();return}
 const vu=e.target.closest('[data-viewuni]');
 if(vu){uniView=vu.dataset.viewuni;renderSections();
  $('unisection').scrollIntoView({behavior:'smooth'});return}
 if(e.target.id==='b-prefdownload'){downloadPref();return}
 const res=e.target.closest('.result,tr.row');
 if(res&&!e.target.matches('input')&&!e.target.closest('[data-fav]')){selectRow(+res.dataset.id);return}
 if(e.target.id==='b-reset'){$('f-unicode').value='';$('f-search').value='';$('f-course').value='';$('f-uni').value='';
  $('f-type').value='';$('f-stream').value='';uniView='';$('f-myz').value='';$('f-zonly').checked=false;$('f-favonly').checked=false;
  compare.clear();shown=20;doFilter()}
});
document.addEventListener('change',e=>{
 if(e.target.id==='f-district'){district=+$('f-district').value;doFilter()}
 if(['f-course','f-uni','f-sort','f-type','f-zonly','f-favonly','f-stream'].includes(e.target.id)){shown=20;doFilter()}
 if(e.target.matches('[data-cmpdist]')){const i=+e.target.dataset.cmpdist;
  if(!cmpDistricts)cmpDistricts=new Set([district,0,4]);
  e.target.checked?cmpDistricts.add(i):cmpDistricts.delete(i);
  if(cmpDistricts.size>5){cmpDistricts.delete(i);e.target.checked=false}
  renderDetail();return}
 if(e.target.matches('[data-cmp]')){const id=+e.target.dataset.cmp;
  e.target.checked?compare.add(id):compare.delete(id);
  if(compare.size>4){compare.delete(id);e.target.checked=false}
  renderDetail();renderSections()}
});
document.addEventListener('input',e=>{
 if(e.target.id==='f-unicode'||e.target.id==='f-search'){shown=20;doFilter()}
 if(e.target.id==='f-myz'){if($('f-zonly').checked)doFilter();else{renderList();renderDetail();renderSections()}saveHash()}
});
selected=(DATA.rows.find(r=>r.unicode==='001A')||DATA.rows[0]).id;
applyText();fillFilters();
try{const p=new URLSearchParams(location.hash.slice(1));
 if(p.get('d')!==null)district=Math.min(24,Math.max(0,+p.get('d')||0));
 if(p.get('q'))$('f-unicode').value=p.get('q');
 if(p.get('z'))$('f-myz').value=p.get('z');
 if(p.get('v')==='cards')view='cards';
 const sel=+p.get('sel');if(DATA.rows.some(r=>r.id===sel))selected=sel;
 $('f-district').value=district}catch(e){}
doFilter();
}
