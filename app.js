const API='https://api.alquran.cloud/v1/surah/2/quran-uthmani';
const RANGES=[[1,29],[30,58],[59,87],[88,116],[117,145],[146,174],[175,203],[204,232],[233,261],[262,286]];
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const toAr=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const today=()=>new Date().toLocaleDateString('en-CA');
let state=JSON.parse(localStorage.getItem('baqarah-state')||'{}');
Object.assign(state,{read:state.read||[],bookmarks:state.bookmarks||[],notes:state.notes||{},history:state.history||[],page:state.page||0,ayah:state.ayah||1,goal:state.goal||20,font:state.font||30,theme:state.theme||'ivory',spacing:state.spacing||24});
let ayahs=[],installPrompt=null;
function save(){localStorage.setItem('baqarah-state',JSON.stringify(state));renderHome();renderStats()}
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2300)}
async function loadQuran(){
 let cached=localStorage.getItem('baqarah-quran-v1'); if(cached){try{ayahs=JSON.parse(cached);if(valid(ayahs))return true}catch(e){}}
 $('#readerNotice').textContent='جارٍ تحميل النص القرآني الموثوق لأول مرة…';
 try{
  const r=await fetch(API);if(!r.ok)throw Error('network');const j=await r.json();
  if(j.code!==200||!j.data?.ayahs)throw Error('bad response');
  const verses=j.data.ayahs.map(a=>({number:a.numberInSurah,text:a.text}));
  if(!valid(verses))throw Error('integrity');
  ayahs=verses;localStorage.setItem('baqarah-quran-v1',JSON.stringify(ayahs));return true;
 }catch(e){$('#readerNotice').textContent='تعذر تحميل النص. اتصل بالإنترنت ثم أعد المحاولة. لن نعرض نصاً غير مكتمل.';return false}
}
function valid(a){return Array.isArray(a)&&a.length===286&&a.every((v,i)=>v.number===i+1&&typeof v.text==='string'&&v.text.trim())}
function showView(id){$$('.view').forEach(v=>v.classList.toggle('active',v.id===id));$$('.bottom-nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===id));if(id==='statsView')renderStats();if(id==='homeView')renderHome();window.scrollTo(0,0)}
function progress(){return Math.round(state.read.length/286*100)}
function renderHome(){
 $('#percent').textContent=toAr(progress())+'٪';$('#progressRing').style.setProperty('--progress',progress()+'%');
 $('#readCount').textContent=toAr(state.read.length);$('#donePages').textContent=toAr(RANGES.filter(([a,b])=>Array.from({length:b-a+1},(_,i)=>a+i).every(n=>state.read.includes(n))).length)+' / ١٠';
 $('#lastPosition').textContent=state.read.length?`آخر موضع محفوظ: الآية ${toAr(state.ayah)} · الصفحة ${toAr(state.page+1)}`:'ابدأ رحلتك من الآية الأولى';
 $('#pagesGrid').innerHTML=RANGES.map(([a,b],i)=>{let count=Array.from({length:b-a+1},(_,k)=>a+k).filter(n=>state.read.includes(n)).length,p=Math.round(count/(b-a+1)*100),status=p===100?'مكتملة':p?'قيد القراءة':'لم تبدأ';return `<article class="page-card"><div class="page-top"><span class="page-num">${toAr(i+1)}</span><span class="status">${status}</span></div><h3>الصفحة ${toAr(i+1)}</h3><p>الآيات ${toAr(a)} – ${toAr(b)} · ${toAr(b-a+1)} آية</p><div class="mini-progress"><span style="width:${p}%"></span></div><button data-page="${i}">ابدأ القراءة ←</button></article>`}).join('');
}
async function openReader(page=state.page){if(!ayahs.length&&!await loadQuran())return;state.page=Math.max(0,Math.min(9,page));state.ayah=Math.max(RANGES[state.page][0],Math.min(RANGES[state.page][1],state.ayah));save();renderReader();showView('readerView')}
function renderReader(){
 const [a,b]=RANGES[state.page];$('#readerTitle').textContent=`الصفحة ${toAr(state.page+1)} من ١٠`;$(' #readerRange'.trim()).textContent=`الآيات ${toAr(a)}–${toAr(b)}`;
 $('#fontLabel').textContent=toAr(state.font);document.documentElement.style.setProperty('--font',state.font+'px');document.documentElement.style.setProperty('--gap',state.spacing+'px');
 $('#ayahContainer').innerHTML=ayahs.slice(a-1,b).map(v=>`<section class="ayah ${state.read.includes(v.number)?'read':''}" id="ayah-${v.number}" data-ayah="${v.number}">${v.text}<span class="ayah-number">${toAr(v.number)}</span><div class="ayah-actions"><button data-read="${v.number}">${state.read.includes(v.number)?'✓ مقروءة':'تحديد كمقروءة'}</button><button data-bookmark="${v.number}">${state.bookmarks.includes(v.number)?'★ محفوظة':'☆ علامة'}</button><button data-note="${v.number}">ملاحظة</button><button data-audio="${v.number}">▶ استماع</button><button data-tafsir="${v.number}">تدبر</button></div></section>`).join('');
 $('#prevPage').disabled=state.page===0;$('#nextPage').disabled=state.page===9;
 $('#readerNotice').textContent='النص بالرسم العثماني · مصدر النص: Tanzil عبر AlQuran Cloud';
}
function markRead(n){if(!state.read.includes(n))state.read.push(n);state.ayah=n;state.page=RANGES.findIndex(([a,b])=>n>=a&&n<=b);if(!state.history.includes(today()))state.history.push(today());save();renderReader();toast('أُضيفت الآية إلى سجل قراءتك')}
function pageComplete(){let [a,b]=RANGES[state.page];for(let n=a;n<=b;n++)if(!state.read.includes(n))state.read.push(n);if(!state.history.includes(today()))state.history.push(today());save();renderReader();toast('أحسنت، اكتملت هذه الصفحة')}
function renderStats(){
 $('#streak').textContent=toAr(calcStreak());$('#todayCount').textContent=toAr(state.read.filter(n=>state.history.includes(today())).length);$('#totalCount').textContent=toAr(state.read.length);$('#dailyGoal').value=state.goal;
 const d=new Date(),year=d.getFullYear(),month=d.getMonth(),first=new Date(year,month,1).getDay(),days=new Date(year,month+1,0).getDate();$('#calendar').innerHTML=Array.from({length:first},()=>'<span></span>').join('')+Array.from({length:days},(_,i)=>{let date=new Date(year,month,i+1).toLocaleDateString('en-CA');return `<span class="day ${state.history.includes(date)?'done':''}">${i+1}</span>`}).join('');
 $('#completionCard').classList.toggle('hidden',state.read.length!==286);
}
function calcStreak(){let n=0,d=new Date();if(!state.history.includes(today()))d.setDate(d.getDate()-1);while(state.history.includes(d.toLocaleDateString('en-CA'))){n++;d.setDate(d.getDate()-1)}return n}
function modal(html){$('#modalContent').innerHTML=html;$('#modal').classList.remove('hidden')}
function playAyah(n){const audio=new Audio(`https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/002${String(n).padStart(3,'0')}.mp3`);audio.playbackRate=1;audio.play().catch(()=>toast('تعذر تشغيل الصوت؛ تحقق من الاتصال'))}
function tafsir(n){modal(`<h2>التدبر والتفسير · الآية ${toAr(n)}</h2><p>لم نُضمّن تفسيراً غير موثّق داخل التطبيق. يمكنك الرجوع إلى تفسير موثوق للآية من مصدره مباشرة.</p><p><a target="_blank" rel="noopener" href="https://quran.ksu.edu.sa/tafseer/katheer/sura2-aya${n}.html">تفسير ابن كثير – جامعة الملك سعود ↗</a></p><p class="muted">يُفتح المصدر الخارجي عند توفر الإنترنت.</p>`)}
document.addEventListener('click',e=>{
 const p=e.target.closest('[data-page]');if(p){openReader(+p.dataset.page);return}
 const r=e.target.closest('[data-read]');if(r){markRead(+r.dataset.read);return}
 const b=e.target.closest('[data-bookmark]');if(b){let n=+b.dataset.bookmark;state.bookmarks=state.bookmarks.includes(n)?state.bookmarks.filter(x=>x!==n):[...state.bookmarks,n];save();renderReader();toast('تم تحديث العلامة المرجعية');return}
 const no=e.target.closest('[data-note]');if(no){let n=+no.dataset.note;modal(`<h2>ملاحظتك على الآية ${toAr(n)}</h2><textarea id="noteText" placeholder="اكتب ملاحظتك هنا…">${state.notes[n]||''}</textarea><button class="primary wide" id="saveNote" data-save-note="${n}">حفظ الملاحظة</button>`);return}
 const au=e.target.closest('[data-audio]');if(au){playAyah(+au.dataset.audio);return}
 const tf=e.target.closest('[data-tafsir]');if(tf){tafsir(+tf.dataset.tafsir);return}
 const sn=e.target.closest('[data-save-note]');if(sn){state.notes[sn.dataset.saveNote]=$('#noteText').value;save();$('#modal').classList.add('hidden');toast('حُفظت الملاحظة');return}
});
$$('.bottom-nav button').forEach(b=>b.onclick=()=>showView(b.dataset.view));
$('#continueBtn').onclick=()=>openReader(state.page);$('#backHome').onclick=()=>{document.body.classList.remove('focus');showView('homeView')};
$('#prevPage').onclick=()=>openReader(state.page-1);$('#nextPage').onclick=()=>openReader(state.page+1);$('#markPage').onclick=pageComplete;
$('#fontUp').onclick=()=>{state.font=Math.min(44,state.font+2);save();renderReader()};$('#fontDown').onclick=()=>{state.font=Math.max(24,state.font-2);save();renderReader()};
$('#spacingBtn').onclick=()=>{state.spacing=state.spacing===24?34:state.spacing===34?16:24;document.documentElement.style.setProperty('--gap',state.spacing+'px');toast('تم تغيير التباعد')};
$('#focusBtn').onclick=()=>document.body.classList.toggle('focus');$('#nightBtn').onclick=()=>setTheme(state.theme==='dark'?'ivory':'dark');$('#themeQuick').onclick=()=>setTheme(state.theme==='dark'?'ivory':'dark');
function setTheme(t){state.theme=t;document.body.className=document.body.classList.contains('focus')?'focus':'';document.body.classList.add(t==='ivory'?'':`theme-${t}`);if(t==='paper')document.body.classList.add('paper');save()}
$$('[data-theme]').forEach(b=>b.onclick=()=>setTheme(b.dataset.theme));
$('#fontSetting').oninput=e=>{state.font=+e.target.value;document.documentElement.style.setProperty('--font',state.font+'px');save()};
$('#saveGoal').onclick=()=>{state.goal=Math.max(1,Math.min(286,+$('#dailyGoal').value||20));save();toast('تم حفظ الهدف اليومي')};
$('#infoBtn').onclick=()=>modal('<h2>معلومات سورة البقرة</h2><p>سورة مدنية، ترتيبها الثاني في المصحف، وعدد آياتها ٢٨٦. تمتد في المصحف من الجزء الأول إلى أوائل الجزء الثالث. تتناول موضوعات الإيمان والهداية وأحكام العبادة والمعاملات وقصص بني إسرائيل وإبراهيم عليه السلام.</p><p>المصدر: المصحف الشريف وبيانات السورة المعتمدة.</p>');
$('#modalClose').onclick=()=>$('#modal').classList.add('hidden');$('#modal').onclick=e=>{if(e.target.id==='modal')$('#modal').classList.add('hidden')};
$('#certificateBtn').onclick=()=>modal('<div style="text-align:center"><h2>شهادة إتمام القراءة</h2><p>الحمد لله الذي بنعمته تتم الصالحات</p><h3>أتممت قراءة سورة البقرة</h3><p>نسأل الله القبول والإخلاص والثبات.</p><button class="secondary" onclick="window.print()">طباعة الشهادة</button></div>');
$('#resetBtn').onclick=()=>{if(confirm('هل تريد مسح تقدم القراءة والإعدادات؟')){localStorage.removeItem('baqarah-state');location.reload()}};
$('#reminderBtn').onclick=async()=>{if(!('Notification'in window)){toast('المتصفح لا يدعم الإشعارات');return}let p=await Notification.requestPermission();$('#reminderStatus').textContent=p==='granted'?'تم السماح بالإشعارات. أضف التطبيق للشاشة الرئيسية لتجربة التذكير.':'لم يتم منح إذن الإشعارات.';if(p==='granted')toast('تم منح الإذن؛ التذكير يحتاج خدمة إشعارات مجدولة لدعم موثوق')}
$('#installBtn').onclick=async()=>{if(installPrompt){installPrompt.prompt();installPrompt=null}};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('#installBtn').classList.remove('hidden')});
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
(async()=>{document.documentElement.style.setProperty('--font',state.font+'px');await loadQuran();renderHome();renderStats();if(state.theme!=='ivory')setTheme(state.theme)})();
