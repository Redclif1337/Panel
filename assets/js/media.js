'use strict';
// ============ media.js — медиатека и плеер ============
// prettyName(): скобки → сегменты, подчёркивания нормализуются ДО парсинга.
// Медиатека: дерево папок, прогресс, «продолжить» (= акцентная плитка
// текущей папки; fallback — свежая недосмотренная среди всех папок),
// кнопка ↺ на просмотренных плитках — ПОЛНЫЙ сброс серии,
// кнопка аварийного обнуления — стирает ТОЛЬКО medProg,
// OP/ED-калибровки (medSkip) не трогает.
// Средний клик (колесо) по плитке файла — открыть файл в новой вкладке.
// ПРОГРЕСС НА АГЕНТЕ: tablo_progress.json (/api/media/progress GET/POST),
// merge по свежести (when/ts); localStorage — запаска.
// Кнопка «Пропустить OP/ED»: зоны — весь опенинг (t<op, только при
// калибровке/главах) и весь эндинг (t≥ed, ВСЕГДА — по умолчанию
// последние ED_LEN секунд). Заливка по времени видео.
// Калибровка: O — опенинг ЗАКОНЧИЛСЯ, E — эндинг НАЧАЛСЯ.
// Санитизация: op<15 с — ошибочная калибровка, выбрасывается
// (и на загрузке, и при записи). Дефолт папки обновляется
// последней калибровкой (rec.ts → dk.ts).
// ДИАГНОСТИКА console.log: показ/тик/скрытие кнопки — префикс [ask].
// Плеер: натив + фоллбек ffmpeg, дорожки, субтитры, прогрев,
// скорость 0.5–2×, PiP, MediaSession, жесты.
// «Чёткость»: unsharp+deband+шумодав в стриме (&q=1 в agent.py).
// Превью бегунка: кадр от агента (/api/media/thumb), без второго декодера.
// Громкость: wantVol; затухание перед сменой источника, возврат на кадре.
// Переход между сериями: заморозка кадра + полупрозрачный лоадер,
// интро-карточка только при ручном открытии.
// Стрим: streamStart-нормализация таймстампов, рестарт >3 с.
// v37.1: HUD прячется по уходу курсора/потере фокуса окна (не только
// в нативном фуллскрине), ED-зона активна всегда, цифры 1–4 в плеере
// больше не переключают темы.
// v37.2: превью бегунка гасится, когда курсор не над полосой;
// плеер закрывает оверлей медиатеки (нет скроллбара и плиток под видео).
// v37.3: ED-зона активна ВСЕГДА (без калибровки — последние ED_LEN
// секунд серии), OP-зона только при известной границе (opKnown).
// v37.4: закрытие зоны (скип или крестик) отмечается ПОЗОННО
// (askDone{op,ed}) — скип OP больше не убивает кнопку ED в конце серии.
// v38.4: двойной клик по видео = фуллскрин без ложной паузы
// (одиночный клик отложен на 220 мс, двойной его отменяет).

function apiBase(){
  return String(typeof AGENT!=='undefined'?AGENT:'').replace(/\/+$/,'');
}

const medPage=$('#mediaPage');
const medGrid=$('#medGrid'),medCrumb=$('#medCrumb'),medRootLine=$('#medRootLine');

/* ---------- кнопка аварийного обнуления ----------
   Двухшаговое подтверждение. Стирает ТОЛЬКО прогресс просмотра
   (medProg). OP/ED-калибровки (medSkip) НЕ трогает */
const medResetBtn=document.createElement('button');
medResetBtn.className='med-reset';
medResetBtn.textContent='Сбросить весь прогресс';
medResetBtn.title='Стереть отметки «просмотрено» и позиции. Калибровки OP/ED не трогаются';
let resetArmed=0;
medResetBtn.addEventListener('click',()=>{
  const now=Date.now();
  if(now-resetArmed>3000){
    resetArmed=now;
    medResetBtn.textContent='Точно сбросить? Ещё раз — да';
    medResetBtn.classList.add('armed');
    setTimeout(()=>{
      if(now===resetArmed){
        resetArmed=0;
        medResetBtn.textContent='Сбросить весь прогресс';
        medResetBtn.classList.remove('armed');
      }
    },3000);
    return;
  }
  resetArmed=0;
  medResetBtn.textContent='Сбросить весь прогресс';
  medResetBtn.classList.remove('armed');
  Object.keys(medProg).forEach(k=>delete medProg[k]);
  save('medProg',medProg);
  medSave('medProg',medProg);
  renderTiles();
});

/* ---------- нативная панель навигации (Назад + чипы пути + путь агента) ---------- */
const medNavHost=medCrumb.parentElement;
const medCrumbAnchor=medCrumb.nextSibling;

const medNav=document.createElement('div');
medNav.className='med-nav';

const medNavLeft=document.createElement('div');
medNavLeft.className='med-nav-left';

const medUpBtn=document.createElement('button');
medUpBtn.type='button';
medUpBtn.className='med-back-dir';
medUpBtn.innerHTML='← Назад';
medUpBtn.title='Перейти на уровень выше';
medUpBtn.addEventListener('click',()=>{
  if(!medDir)return;
  const i=medDir.lastIndexOf('/');
  medOpen(i>=0?medDir.slice(0,i):'');
});

medNavLeft.appendChild(medUpBtn);
medNavLeft.appendChild(medCrumb);
medNav.appendChild(medNavLeft);
medNav.appendChild(medResetBtn);

if(medNavHost)medNavHost.insertBefore(medNav,medCrumbAnchor);

const medPathBox=document.createElement('details');
medPathBox.className='med-path-details';
const medPathSum=document.createElement('summary');
medPathSum.textContent='Путь агента';
const medPathCode=document.createElement('code');
medPathBox.append(medPathSum,medPathCode);
if(medRootLine)medRootLine.replaceWith(medPathBox);

function syncMedRootLine(text){
  if(!text){
    medPathBox.style.display='none';
    return;
  }
  medPathBox.style.display='';
  medPathCode.textContent=text.replace(/^путь агента:\s*/i,'');
}

/* ================= СИНХРОНИЗАЦИЯ ПРОГРЕССА С АГЕНТОМ ================= */
const MED_SYNC_KEYS=['medProg','medSkip','medAutoSkip','medRate','medSharp'];
let syncTimer=null;

function medStateObj(){
  const st={_ts:Date.now()};
  for(const k of MED_SYNC_KEYS)st[k]=load(k,k==='medAutoSkip'?true:null);
  return st;
}
function medSave(key,val){
  save(key,val);
  clearTimeout(syncTimer);
  syncTimer=setTimeout(pushState,1200);
}
async function pushState(){
  try{
    const base=apiBase();
    if(!base)return;
    const r=await fetch(base+'/api/media/progress',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(medStateObj())
    });
    if(r.ok)save('medSyncTs',medStateObj()._ts);
  }catch(e){}
}
function mergeByFreshness(src,dst,fld){
  if(!src)return;
  for(const k in src){
    const s=src[k],c=dst[k];
    if(!c||((s[fld]||0)>(c[fld]||0)))dst[k]=s;
  }
}
async function pullState(){
  try{
    const base=apiBase();
    if(!base)return;
    const r=await fetch(base+'/api/media/progress',{cache:'no-store'});
    if(!r.ok)return;
    const d=await r.json();
    if(!d.ok||!d.state)return;
    const st=d.state;
    if((st._ts||0)>(load('medSyncTs',0))){
      if(typeof st.medAutoSkip==='boolean')save('medAutoSkip',st.medAutoSkip);
      if(st.medRate!==undefined)save('medRate',st.medRate);
      if(typeof st.medSharp==='boolean')save('medSharp',st.medSharp);
      applySyncedGlobals();
    }
    const lp=load('medProg',{})||{};
    mergeByFreshness(st.medProg,lp,'when');
    save('medProg',lp);
    const ls=load('medSkip',{})||{};
    mergeByFreshness(st.medSkip,ls,'ts');
    save('medSkip',ls);
    renderTiles();
  }catch(e){}
}
window.addEventListener('beforeunload',()=>{
  try{
    const base=apiBase();
    if(!base)return;
    navigator.sendBeacon(base+'/api/media/progress',
      new Blob([JSON.stringify(medStateObj())],{type:'application/json'}));
  }catch(_){}
});

/* ================= КРАСИВЫЕ ИМЕНА ================= */
function prettyName(fname){
  const base=String(fname||'').replace(/\.[^.]+$/,'');
  const segs=[];
  const OPEN=String.fromCharCode(91,40);
  const CLOSE=String.fromCharCode(93,41);
  const reBrackets=new RegExp('['+OPEN.replace(/[-\]\\^]/g,'\\$&')+']([^'+CLOSE.replace(/[-\]\\^]/g,'\\$&')+']+)['+CLOSE.replace(/[-\]\\^]/g,'\\$&')+']','g');
  let rest=base.replace(reBrackets,(m,g)=>{segs.push(g);return ' ';});
  rest=rest.replace(/[_\.\-+]+/g,' ').replace(/\s+/g,' ').trim();
  const norm=segs.map(g=>g.replace(/[_]+/g,' ').trim());
  let ep=null,season=null;
  for(const g of norm){
    let m=g.match(/^\s*(\d{1,4})\s*(?:of|x|\/|\||~|-)\s*(\d{1,4}|xxx)\s*$/i);
    if(m){ep=+m[1];continue;}
    if(/^\s*\d{1,4}\s*$/.test(g)&&ep===null){ep=+g;}
  }
  if(ep===null){
    let m=rest.match(/\bs(\d{1,2})\s*[-_. ]?\s*e(\d{1,4})\b/i);
    if(m){season=+m[1];ep=+m[2];rest=rest.replace(m[0],' ');}
    else{
      m=rest.match(/\b(?:ep?|серия)\s*[.\-#]?\s*(\d{1,4})\b/i);
      if(m){ep=+m[1];rest=rest.replace(m[0],' ');}
      else{
        m=rest.match(/[\s\-–—](\d{1,4})\s*$/);
        if(m){ep=+m[1];rest=rest.slice(0,m.index);}
      }
    }
  }
  let type='';
  const TYPE_MAP={
    'tv':'ТВ-сериал','tv anime':'ТВ-сериал',
    'ova':'OVA','ona':'ONA','movie':'Фильм','film':'Фильм',
    'special':'Спэшл','sp':'Спэшл','ncop':'ТВ-сериал','specials':'Спэшл'};
  const hay=(rest+' '+norm.join(' ')).toLowerCase();
  for(const k in TYPE_MAP){
    if(new RegExp('(^|[\\s_-])'+k+'($|[\\s_-])','i').test(hay)){type=TYPE_MAP[k];break;}
  }
  const langs=norm.filter(g=>/^(?:[a-zа-яё]{2,3}(?:[ ][a-zа-яё]{2,3})*)$/i.test(g));
  let group='';
  for(let i=norm.length-1;i>=0;i--){
    const g=norm[i];
    if(!g)continue;
    if(/^\s*\d{1,4}(of|x|\/|\||~|-)?/i.test(g))continue;
    if(langs.includes(g))continue;
    if(/^\d{4}$/.test(g))continue;
    group=g;break;
  }
  let year='';
  for(const g of norm){
    const m=g.match(/^\s*(19\d{2}|20\d{2})\s*$/);
    if(m){year=m[1];break;}
  }
  rest=rest.trim();
  const parts=[];
  if(rest)parts.push(rest);
  if(type&&rest.toLowerCase().replace(/[\s_-]+/g,'')!==type.toLowerCase().replace(/[\s_-]+/g,''))parts.push(type);
  if(season!==null&&ep!==null)parts.push('Сезон '+season);
  if(ep!==null)parts.push('Серия '+ep);
  if(year)parts.push(year);
  if(group)parts.push(group);
  const out=parts.join(' · ');
  return out||rest||base;
}

/* ================= МЕДИАТЕКА ================= */
let medDir='',medRoot='',medErr='',medDirs=[],medFiles=[];
const medProg=load('medProg',{}); /* записи: {t,d,done,when} */
function saveProg(){medSave('medProg',medProg);}
function joinPath(dir,name){return dir?dir.replace(/\/+$/,'')+'/'+name:name;}
function fmtTime(s){
  if(!isFinite(s)||s<0)s=0;
  s=Math.floor(s);
  const h=Math.floor(s/3600),m=Math.floor(s%3600/60),ss=s%60;
  return (h?h+':':'')+String(m).padStart(h?2:1,'0')+':'+String(ss).padStart(2,'0');
}

async function medOpen(dir){
  medDir=dir||'';medErr='';
  medGrid.innerHTML='<div class="med-empty">Загрузка…</div>';
  try{
    const r=await fetch(apiBase()+'/api/media/tree?p='+encodeURIComponent(medDir),{cache:'no-store'});
    const d=await r.json();
    medRoot=d.root||'';
    if(!d.ok){medErr=d.err||('HTTP '+r.status);medDirs=[];medFiles=[];}
    else{medDirs=d.dirs;medFiles=d.files;}
  }catch(e){
    medRoot='';
    medErr='агент недоступен ('+(e.message||'fetch failed')+')';
    medDirs=[];medFiles=[];
  }
  syncMedRootLine(medRoot?('путь агента: '+medRoot):'');
  renderCrumb();renderTiles();
}

function renderCrumb(){
  const parts=medDir?medDir.split('/').filter(Boolean):[];
  medUpBtn.disabled=parts.length===0;

  let html=parts.length
    ?'<button type="button" class="med-crumb-btn" data-p="">КОРЕНЬ</button>'
    :'<span class="med-crumb-cur">КОРЕНЬ</span>';

  let acc='';
  parts.forEach((p,idx)=>{
    acc=acc?acc+'/'+p:p;
    const isLast=idx===parts.length-1;
    html+='<span class="med-crumb-sep">›</span>';
    if(isLast){
      html+='<span class="med-crumb-cur">'+esc(p.replace(/[_]+/g,' '))+'</span>';
    }else{
      html+='<button type="button" class="med-crumb-btn" data-p="'+esc(acc)+'">'+
        esc(p.replace(/[_]+/g,' '))+'</button>';
    }
  });
  medCrumb.innerHTML=html;
}
medCrumb.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-p]');
  if(!btn)return;
  medOpen(btn.dataset.p);
});

let curResumeIdx=-1;

function renderTiles(){
  if(medErr){
    medGrid.innerHTML='<div class="med-empty">Ошибка: '+esc(medErr)+
      (medRoot?'\nПуть агента: '+medRoot:'')+
      '\n\nПроверь: 1) агент перезапущен (agent.bat), 2) страница открыта на 127.0.0.1:8787, а не на GitHub Pages, 3) путь media_root в config.json</div>';
    renderResume();
    return;
  }
  curResumeIdx=-1;
  medFiles.forEach((f,i)=>{
    if(curResumeIdx>=0)return;
    const p=medProg[joinPath(medDir,f)];
    if(!(p&&(p.done||(p.t&&p.t>20))))curResumeIdx=i;
  });
  let html='';
  for(const dname of medDirs){
    html+=`<div class="med-tile" data-dir="${esc(joinPath(medDir,dname))}">
      <div class="ic">📁</div><div class="nm">${esc(dname.replace(/[_]+/g,' '))}</div>
      <div class="sub">папка</div></div>`;
  }
  medFiles.forEach((f,i)=>{
    const rel=joinPath(medDir,f);
    const pr=medProg[rel]||{};
    const isNext=(i===curResumeIdx);
    let sub='видео';
    if(pr.done)sub='✓ просмотрено';
    else if(isNext&&pr.t&&pr.d)sub='продолжить · серия '+(i+1);
    else if(isNext)sub='смотреть · серия '+(i+1);
    else if(pr.t&&pr.d)sub='просмотр '+Math.min(99,Math.round(pr.t/pr.d*100))+'%';
    const accent=isNext?' style="border-color:rgba(216,192,140,.6);box-shadow:0 0 24px rgba(216,192,140,.22)"':'';
    const unmark=pr.done?`<button class="unmark" data-unmark="${i}" title="Сбросить серию (галочка и позиция)">↺ сброс</button>`:'';
    html+=`<div class="med-tile" data-file="${i}" title="${esc(f)}"${accent}>
      <div class="ic">🎬</div><div class="nm">${esc(prettyName(f))}</div><div class="sub">${sub}</div>
      ${pr.t&&pr.d&&!pr.done?'<div class="prog"><i style="width:'+Math.min(100,pr.t/pr.d*100)+'%"></i></div>':''}
      ${unmark}
    </div>`;
  });
  if(!html)html='<div class="med-empty">Папка пуста: тут нет подпапок и видео.\nПуть агента: '+(medRoot||'?')+
    '\nЕсли файлы точно есть — поправь media_root в config.json рядом с agent.py</div>';
  medGrid.innerHTML=html;
  renderResume();
}

medGrid.addEventListener('click',e=>{
  const um=e.target.closest('.unmark');
  if(um){
    e.stopPropagation();
    const rel=joinPath(medDir,medFiles[+um.dataset.unmark]);
    if(rel&&medProg[rel]){
      medProg[rel]={t:0,d:medProg[rel].d||0,done:false,when:Date.now()};
      saveProg();
      renderTiles();
    }
    return;
  }
  const t=e.target.closest('.med-tile');if(!t)return;
  if(t.dataset.dir!==undefined&&t.dataset.dir!==''){medOpen(t.dataset.dir);return;}
  if(t.dataset.file!==undefined){
    const i=+t.dataset.file;
    if(medFiles[i]===undefined)return;
    openPlayer(i);
  }
});

medGrid.addEventListener('auxclick',e=>{
  if(e.button!==1)return;
  const t=e.target.closest('.med-tile');if(!t)return;
  if(t.dataset.file!==undefined){
    const rel=joinPath(medDir,medFiles[+t.dataset.file]);
    if(rel){window.open(fileSrc(rel),'_blank');e.preventDefault();}
  }
});

let resBox=null;
function lastWatchedCross(){
  let best=null;
  for(const rel in medProg){
    const p=medProg[rel];
    if(!p||p.done||!p.d||!p.t)continue;
    const w=p.when||0;
    if(!best||w>best.w||(w===best.w&&p.t>best.t))best={rel,t:p.t,d:p.d,w};
  }
  return best;
}
function renderResume(){
  if(!resBox){
    resBox=document.createElement('div');
    resBox.className='med-resume';
    medGrid.parentElement.insertBefore(resBox,medGrid);
    resBox.addEventListener('click',e=>{
      const a=e.target.closest('a');if(!a)return;
      if(a.dataset.idx!==undefined){
        openPlayer(+a.dataset.idx);
        return;
      }
      resumeOpen(a.dataset.rel);
    });
  }
  if(medFiles.length&&curResumeIdx>=0&&!medErr){
    const f=medFiles[curResumeIdx];
    const pr=medProg[joinPath(medDir,f)]||{};
    const verb=(pr.t&&pr.d)?('продолжить · серия на '+fmtTime(pr.t)):
      'смотреть с начала';
    resBox.style.display='';
    resBox.innerHTML='продолжить: <a data-idx="'+curResumeIdx+'">'+
      esc(prettyName(f))+'</a> · '+verb;
    return;
  }
  const lw=lastWatchedCross();
  if(!lw){resBox.style.display='none';return;}
  resBox.style.display='';
  const fname=lw.rel.split('/').pop();
  resBox.innerHTML=
    'продолжить: <a data-rel="'+esc(lw.rel)+'">'+esc(prettyName(fname))+'</a>'+
    ' · серия на '+fmtTime(lw.t)+' ('+Math.min(99,Math.round(lw.t/lw.d*100))+'%)';
}
async function resumeOpen(rel){
  const dir=rel.slice(0,rel.lastIndexOf('/'));
  const fname=rel.split('/').pop();
  if(medDir!==dir)await medOpen(dir);
  const i=medFiles.indexOf(fname);
  if(i>=0)openPlayer(i);
}
$('#medBack').addEventListener('click',()=>medPage.classList.remove('on'));

/* ================= ПЛЕЕР ================= */
const plPage=$('#playerPage'),vid=$('#vid'),plBox=$('#plBox');
const plLoader=$('#plLoader'),plLoadStatus=$('#plLoadStatus');
const plIntro=$('#plIntro'),plPause=$('#plPause'),epGrid=$('#epGrid');
const OP_LEN=90, ED_LEN=45;
const OP_MAX=95;
const OP_MIN=15;
const ED_GAP=30;
const SKIP_PAD=5;
const ASK_WINDOW=7;
const STABILIZE=3;
const NATIVE_CODECS=['h264','hevc','vp8','vp9','av1','mpeg4','vp6','theora'];
let epIdx=-1,switching=false;
let meta=null,curAudio=-1,baseOffset=0,streamMode=false,ignoreSeek=false;
let streamTotal=0;
let started=false,loaderOn=false,introTimer=null;
let audioWait=false,userMuted=false,prefStream=false;
let lastBufEnd=0,stallSince=0;
let barDrag=false;
let lastSeekT=0,lastSeekP=-999999;
let streamStart=null;
let askZone=null;
let askDone={op:false,ed:false};
let askStartT=0;
let playStartT=null;
let askRaf=0,lastAskZone=null;
let askHbAt=0;
let pipActive=false;
let fadeGen=0;
let wantVol=0.8;
try{wantVol=(parseFloat($('#plVol').value)/100)||0.8;}catch(_){}
let prevDocTitle=null;
let plWasMedia=false;
let prewarmedRel='';

function triggerPrewarm(rel,step){
  const base=apiBase();
  if(!base||!rel||rel===prewarmedRel)return;
  prewarmedRel=rel;
  fetch(base+'/api/media/prewarm',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({p:rel,step:step||10})
  }).catch(()=>{});
}

/* ---------- звук: плавные переходы ---------- */
function fadeVolume(to,ms,cb){
  const gen=++fadeGen;
  const from=vid.volume;
  if(Math.abs(from-to)<0.01){if(cb)cb();return;}
  const t0=performance.now();
  const step=()=>{
    if(gen!==fadeGen)return;
    const k=Math.min(1,(performance.now()-t0)/ms);
    vid.volume=from+(to-from)*k;
    if(k<1)requestAnimationFrame(step);
    else if(cb)cb();
  };
  requestAnimationFrame(step);
}

/* ---------- заморозка кадра с блюром ---------- */
const plFreeze=document.createElement('canvas');
plFreeze.style.cssText='position:absolute;inset:0;width:100%;height:100%;'+
  'object-fit:contain;background:#000;z-index:9;pointer-events:none;'+
  'opacity:0;filter:blur(0);transition:opacity .6s ease,filter .6s ease';
plBox.appendChild(plFreeze);
function showFreeze(){
  try{
    if(!vid.videoWidth)return;
    plFreeze.width=vid.videoWidth;
    plFreeze.height=vid.videoHeight;
    plFreeze.getContext('2d').drawImage(vid,0,0);
    requestAnimationFrame(()=>{
      plFreeze.style.opacity='1';
      plFreeze.style.filter='blur(5px)';
    });
  }catch(_){}
}
function hideFreeze(){
  plFreeze.style.opacity='0';
  plFreeze.style.filter='blur(0)';
}

/* ---------- кнопка «Пропустить OP/ED» ---------- */
const plAsk=document.createElement('div');
plAsk.className='pl-ask';
plAsk.innerHTML='<button class="ask-btn" data-ask="skip">'+
  '<i class="ask-fill"></i><span>Пропустить</span></button>'+
  '<button class="ask-x" data-ask="cancel" title="Не пропускать">✕</button>';
plBox.appendChild(plAsk);
function showAsk(zone){
  plAsk.querySelector('.ask-btn span').textContent=zone==='op'?'Пропустить OP':'Пропустить ED';
  if(lastAskZone!==zone||!plAsk.classList.contains('on')){
    askStartT=curPos();
    lastAskZone=zone;
    const s=skipFor();
    console.log('[ask] показ: зона=%s op=%ss ed=%ss t=%s total=%s стрим=%s стабилизация=%s',
      zone,s.op.toFixed(1),(isFinite(s.ed)?s.ed.toFixed(1):'∞'),
      fmtTime(askStartT),fmtTime(totalDur()),streamMode?'да':'нет',
      (playStartT===null?'нет':'да'));
  }
  plAsk.classList.add('on');
  if(!askRaf)askRaf=requestAnimationFrame(askTick);
}
function hideAsk(why){
  if(plAsk.classList.contains('on')&&why)
    console.log('[ask] скрыта: %s (t=%s, зона=%s)',why,fmtTime(curPos()),lastAskZone);
  plAsk.classList.remove('on');
  if(askRaf){cancelAnimationFrame(askRaf);askRaf=0;}
  lastAskZone=null;
}
function askTick(){
  if(!plAsk.classList.contains('on')){askRaf=0;lastAskZone=null;return;}
  if(lastAskZone){
    const t=curPos();
    const elapsed=t-askStartT;
    const now=performance.now();
    if(now-askHbAt>1000){
      askHbAt=now;
      const tt=totalDur();
      const s=skipFor();
      console.log('[ask] тик: зона=%s прошло=%s/%s t=%s op=%s total=%s streamStart=%s playStart=%s',
        lastAskZone,elapsed.toFixed(1),ASK_WINDOW,fmtTime(t),
        (s.op||0).toFixed(1),fmtTime(tt),
        streamStart===null?'—':streamStart.toFixed(1),
        playStartT===null?'—':playStartT.toFixed(1));
    }
    if(elapsed>=ASK_WINDOW){skipZoneNow(lastAskZone);return;}
    const tt=totalDur();
    const stable=(playStartT!==null)&&(t-playStartT>STABILIZE);
    if(stable&&isFinite(tt)&&tt>0&&!askZoneFor(t,tt)){
      hideAsk('вне зон OP/ED: op-граница='+(skipFor().op||0).toFixed(1)+'с, t='+t.toFixed(1)+'с');
      return;
    }
    if(autoSkip){
      const fill=plAsk.querySelector('.ask-fill');
      if(fill)fill.style.width=Math.min(100,Math.max(0,elapsed/ASK_WINDOW*100))+'%';
    }
  }
  askRaf=requestAnimationFrame(askTick);
}
function skipZoneNow(zone){
  const total=totalDur(),s=skipFor();
  console.log('[ask] автоскип: зона=%s, приземление на %s (op=%s ed=%s)',
    zone,zone==='op'?fmtTime(Math.max(0,s.op-SKIP_PAD)):'конец',s.op.toFixed(1),
    (isFinite(s.ed)?s.ed.toFixed(1):'∞'));
  hideAsk('сработал автоскип ('+zone+')');
  if(zone==='op')seekTo(Math.max(0,s.op-SKIP_PAD),false);
  else if(isFinite(total)&&total)seekTo(total-1,false);
  askDone[zone]=true;
}
plAsk.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ask==='skip')skipZoneNow(lastAskZone||askZone);
  else{askDone[lastAskZone||askZone]=true;hideAsk('крестик');}
});

function fileSrc(rel){return apiBase()+'/api/media/file?p='+encodeURIComponent(rel);}
let sharpOn=load('medSharp',false);
function streamSrc(rel,a,start){
  return apiBase()+'/api/media/stream?p='+encodeURIComponent(rel)+'&a='+a+'&s='+start+
    (sharpOn?'&q=1':'');
}
function thumbSrc(rel,sec){
  const step=5;
  const snapped=Math.floor(Math.max(0,Number(sec)||0)/step)*step;
  return apiBase()+'/api/media/thumb?p='+encodeURIComponent(rel)+'&s='+snapped;
}
function subSrc(rel,val){
  if(val.startsWith('f:'))return apiBase()+'/api/media/sub?p='+encodeURIComponent(rel)+'&f='+encodeURIComponent(val.slice(2));
  return apiBase()+'/api/media/sub?p='+encodeURIComponent(rel)+'&i='+val.slice(2);
}

function totalDur(){
  if(streamMode&&streamTotal)return streamTotal;
  return baseOffset+(vid.duration||0);
}
function curPos(){
  if(streamMode){
    if(streamStart!==null)return baseOffset+Math.max(0,(vid.currentTime||0)-streamStart);
    return baseOffset;
  }
  return baseOffset+(vid.currentTime||0);
}

function showLoader(msg){
  loaderOn=true;
  plLoader.classList.remove('off');
  if(msg)plLoadStatus.textContent=msg;
}
function hideLoader(){
  loaderOn=false;
  plLoader.classList.add('off');
}

function bufEndAt(){
  try{
    const b=vid.buffered;
    for(let i=0;i<b.length;i++){
      if(b.start(i)<=vid.currentTime+0.1&&vid.currentTime+0.1<b.end(i))return b.end(i);
    }
    return b.length?b.end(b.length-1):0;
  }catch(e){return 0;}
}

/* прогрев следующей серии */
const plPre=document.createElement('video');
plPre.muted=true;plPre.preload='auto';plPre.style.display='none';
document.body.appendChild(plPre);
let preloadedIdx=-1;
function preloadNext(){
  const ni=epIdx+1;
  if(ni<0||ni>=medFiles.length||ni===preloadedIdx)return;
  if(!medFiles[ni])return;
  preloadedIdx=ni;
  plPre.src=fileSrc(joinPath(medDir,medFiles[ni]));
  plPre.load();
}

function setSource(url,resumeAt,wait){
  audioWait=!!wait;
  ignoreSeek=true;
  streamStart=null;
  lastBufEnd=0;stallSince=0;
  wantVol=vid.volume;
  const proceed=()=>{
    vid.pause();
    vid.muted=false;
    vid.volume=0;
    vid.src=url;
    vid.onloadedmetadata=()=>{
      vid.playbackRate=rate;
      if(streamMode){
        streamStart=vid.currentTime||0;
      }
      else if(resumeAt&&isFinite(vid.duration)&&vid.duration>resumeAt+1){vid.currentTime=resumeAt;}
      vid.play().catch(()=>{});
    };
    vid.load();
  };
  fadeGen++;
  if(vid.volume>0.01)fadeVolume(0,350,proceed);
  else proceed();
}

function onFirstFrame(){
  if(!audioWait)return;
  audioWait=false;
  hideLoader();
  started=true;
  vid.muted=userMuted;
  if(!userMuted)fadeVolume($('#plVol').value/100,900);
  else vid.volume=$('#plVol').value/100;
  preloadNext();
}
function watchFirstFrame(){
  if(!audioWait)return;
  if(vid.requestVideoFrameCallback){
    const rearm=()=>{
      if(!audioWait)return;
      if(vid.videoWidth>0){onFirstFrame();return;}
      if(vid.requestVideoFrameCallback){
        vid.requestVideoFrameCallback(()=>onFirstFrame());
        requestAnimationFrame(rearm);
      }
    };
    vid.requestVideoFrameCallback(()=>onFirstFrame());
    requestAnimationFrame(rearm);
  }else{
    const poll=()=>{
      if(!audioWait)return;
      if(vid.videoWidth>0&&vid.readyState>=2){onFirstFrame();return;}
      requestAnimationFrame(poll);
    };
    requestAnimationFrame(poll);
  }
}
vid.addEventListener('playing',()=>{
  if(playStartT===null)playStartT=curPos();
  ignoreSeek=false;
  hideFreeze();
  if(audioWait){
    watchFirstFrame();
  }else{
    if(userMuted){vid.muted=true;vid.volume=wantVol||vid.volume;}
    else if(wantVol>0.01&&vid.volume<0.02)fadeVolume(wantVol,600);
    if(loaderOn&&vid.videoWidth>0){hideLoader();started=true;preloadNext();}
  }
});
vid.addEventListener('error',()=>{
  if(!medFiles[epIdx])return;
  if(streamMode){
    if(loaderOn&&!started){
      plLoadStatus.textContent='файл повреждён или не читается (ffmpeg не смог открыть источник). Проверь целостность файла.';
    }
    return;
  }
  if(loaderOn)plLoadStatus.textContent='источник не читается — включаю перекодирование…';
  forceStream(baseOffset+vid.currentTime,0);
});

setInterval(()=>{
  if(!loaderOn||!medFiles[epIdx]||vid.videoWidth>0)return;
  const be=bufEndAt();
  const grew=be>lastBufEnd+0.25;
  lastBufEnd=be;
  if(grew){
    stallSince=0;
    const total=totalDur();
    plLoadStatus.textContent=total
      ?'буферизация… '+Math.round(be)+' с из '+fmtTime(total)
      :'буферизация… '+Math.round(be)+' с';
    return;
  }
  if(vid.readyState>=3){
    if(!stallSince)stallSince=Date.now();
    if((Date.now()-stallSince)>=4000&&!streamMode){
      plLoadStatus.textContent='декодер не даёт кадр — переключаю на перекодирование…';
      forceStream(baseOffset+vid.currentTime,0);
    }
    return;
  }
  if(!stallSince)stallSince=Date.now();
  if((Date.now()-stallSince)>=6000&&!streamMode){
    plLoadStatus.textContent='источник не отвечает — переключаю на перекодирование…';
    forceStream(baseOffset+vid.currentTime,0);
  }
},2000);

function openPlayer(i){
  if(!medFiles||!medFiles[i])return;
  epIdx=i;
  plWasMedia=medPage.classList.contains('on');
  medPage.classList.remove('on');
  plPage.classList.add('on');
  const bg=document.getElementById('bg');
  if(bg)bg.style.display='none';
  loadEpisode(true,true);
}

async function loadEpisode(tryResume,showIntro){
  const rel=joinPath(medDir,medFiles[epIdx]);
  meta=null;curAudio=-1;baseOffset=0;streamMode=false;streamTotal=0;
  started=false;switching=false;
  askZone=null;askDone={op:false,ed:false};
  playStartT=null;askStartT=0;
  hideAsk('смена серии');
  clearTimeout(introTimer);
  if(vid.videoWidth)showFreeze();
  showLoader('подготовка источника…');
  plPause.classList.remove('on');
  $('#plAudio').innerHTML='<option value="-1">Дорожка: авто</option>';
  $('#plAudio').disabled=true;
  $('#plSub').innerHTML='<option value="">Субтитры: выкл</option>';
  $('#plSub').disabled=true;
  const num=String(epIdx+1).padStart(2,'0');
  $('#introNum').textContent=num;$('#introNumTxt').textContent=num;
  $('#introTitle').textContent=prettyName(medFiles[epIdx]);
  if(showIntro===false){
    plIntro.classList.add('off');
  }else{
    plIntro.classList.remove('off');
    introTimer=setTimeout(()=>plIntro.classList.add('off'),2600);
  }
  $('#plTitleOv').textContent='СЕРИЯ '+num+' · '+(epIdx+1)+'/'+medFiles.length;
  $('#plTitleName').textContent=prettyName(medFiles[epIdx]);
  $('#plTitle').title=medFiles[epIdx];
  document.title=prettyName(medFiles[epIdx])+' — Panel';
  const pr=medProg[rel];
  let resumeAt=(tryResume&&pr&&pr.t)?pr.t:0;
  if(resumeAt&&pr&&pr.d&&pr.t>pr.d-10)resumeAt=0;
  if(resumeAt)resumeAt=Math.max(0,resumeAt-3);
  if(prefStream){
    forceStream(resumeAt,0);
  }else{
    setSource(fileSrc(rel),resumeAt,true);
  }
  triggerPrewarm(rel,10);
  try{
    const r=await fetch(apiBase()+'/api/media/meta?p='+encodeURIComponent(rel),{cache:'no-store'});
    const d=await r.json();
    if(d.ok){
      meta=d;streamTotal=d.duration||0;
      const chd=opEdFromChapters(meta);
      if(chd)meta._oped=chd;
      if(!streamMode&&meta.vcodec&&!NATIVE_CODECS.includes(meta.vcodec.toLowerCase())){
        forceStream(Math.max(0,resumeAt||0),0);
      }
    }
  }catch(e){}
  fillTrackSelects();
  updateMediaSession();
}

function opEdFromChapters(m){
  const list=(m&&m.chapters)||[];
  if(!list.length)return null;
  let op=null,ed=null;
  for(const c of list){
    const t=(c.title||'').toLowerCase();
    if(op===null&&/\b(opening|op\b|intro|опенинг)/.test(t)&&isFinite(c.end))op=c.end;
    if(ed===null&&/\b(ending|ed\b|outro|credits|эндинг)/.test(t)&&isFinite(c.start))ed=c.start;
  }
  if(op===null&&ed===null)return null;
  return {op:isFinite(op)?op:OP_LEN, ed:isFinite(ed)?ed:null};
}

const keySkip=load('medSkip',{});
const skipKey=()=>medDir||'(корень)';

(function sanitizeSkips(){
  let changed=false;
  for(const k in keySkip){
    const r=keySkip[k];
    if(!r)continue;
    if(isFinite(r.op)&&r.op<OP_MIN){delete r.op;changed=true;}
    if(isFinite(r.op)&&isFinite(r.ed)&&r.ed<r.op+ED_GAP){delete r.ed;changed=true;}
    if(!('op' in r)&&!('ed' in r)){delete keySkip[k];changed=true;}
  }
  if(changed){
    console.log('[ask] санитизация: выброшены ошибочные калибровки (op<'+OP_MIN+' с)');
    save('medSkip',keySkip);
    medSave('medSkip',keySkip);
  }
})();

function skipFor(){
  const rel=joinPath(medDir,medFiles[epIdx]);
  const f=keySkip[rel]||{},d=keySkip[skipKey()]||{};
  const ch=(meta&&meta._oped)||null;
  const total=totalDur();
  if(!isFinite(total)||total<=0)
    return {op:OP_LEN,ed:Infinity,calibrated:false,opKnown:false};
  const op=(ch&&isFinite(ch.op)&&ch.op>=OP_MIN)?ch.op:
    (isFinite(f.op)&&f.op>=OP_MIN?f.op:
    (isFinite(d.op)&&d.op>=OP_MIN?d.op:OP_LEN));
  let ed=(ch&&isFinite(ch.ed)&&ch.ed>op+ED_GAP)?ch.ed:
    (isFinite(f.ed)&&f.ed>op+ED_GAP?f.ed:
    (isFinite(d.ed)&&d.ed>op+ED_GAP?d.ed:(total-ED_LEN)));
  if(!isFinite(ed)||ed<=op)ed=total-ED_LEN;
  const calibrated=!!(ch&&(isFinite(ch.op)&&ch.op>=OP_MIN||isFinite(ch.ed)&&ch.ed>op+ED_GAP))||
    (isFinite(f.op)&&f.op>=OP_MIN)||(isFinite(f.ed)&&f.ed>op+ED_GAP)||
    (isFinite(d.op)&&d.op>=OP_MIN)||(isFinite(d.ed)&&d.ed>op+ED_GAP);
  const opKnown=!!((ch&&isFinite(ch.op)&&ch.op>=OP_MIN)||
    (isFinite(f.op)&&f.op>=OP_MIN)||(isFinite(d.op)&&d.op>=OP_MIN));
  return {op:op,ed:ed,calibrated:calibrated,opKnown:opKnown};
}

function markSkip(kind){
  const rel=joinPath(medDir,medFiles[epIdx]);
  const rec=keySkip[rel]||(keySkip[rel]={});
  rec[kind]=curPos();
  rec.ts=Date.now();
  if(kind==='op'&&rec.op<OP_MIN){
    console.log('[ask] калибровка отклонена: op=%s < %s с — O нужно нажимать, КОГДА ОПЕНИНГ ЗАКОНЧИЛСЯ',fmtTime(rec.op),OP_MIN);
    delete rec[kind];delete rec.ts;
    $('#plTitleName').textContent='слишком рано: O запоминает КОНЕЦ опенинга — нажми, когда опенинг уже прошёл';
    setTimeout(()=>{$('#plTitleName').textContent=prettyName(medFiles[epIdx]||'');},3500);
    return;
  }
  if(kind==='ed'&&isFinite(rec.ed)&&isFinite((keySkip[rel]||{}).op)&&rec.ed<keySkip[rel].op+ED_GAP){
    console.log('[ask] калибровка отклонена: ed=%s слишком близко к op=%s',fmtTime(rec.ed),fmtTime(keySkip[rel].op));
    delete rec[kind];delete rec.ts;
    $('#plTitleName').textContent='эндинг не может начинаться раньше конца опенинга';
    setTimeout(()=>{$('#plTitleName').textContent=prettyName(medFiles[epIdx]||'');},3500);
    return;
  }
  const dk=keySkip[skipKey()]||(keySkip[skipKey()]={});
  dk[kind]=rec[kind];
  dk.ts=rec.ts;
  medSave('medSkip',keySkip);
  console.log('[ask] калибровка: %s=%s для %s; дефолт папки обновлён: op=%s ed=%s',
    kind,fmtTime(rec[kind]),rel.split('/').pop(),
    isFinite(dk.op)?dk.op.toFixed(1):'—',isFinite(dk.ed)?dk.ed.toFixed(1):'—');
  $('#plTitleName').textContent=(kind==='op'?'опенинг кончился на ':'эндинг начался на ')
    +fmtTime(rec[kind])+' — запомнено для этой серии и сезона';
  setTimeout(()=>{$('#plTitleName').textContent=prettyName(medFiles[epIdx]||'');},2500);
}

let autoSkip=load('medAutoSkip',true);

function skipOpEd(){
  const total=totalDur(),t=curPos();
  if(!total)return;
  const s=skipFor();
  if(t<s.op)seekTo(Math.max(0,s.op-SKIP_PAD));
  else if(t>=s.ed)seekTo(total-1);
  else seekTo(s.ed);
}

function askZoneFor(t,total){
  if(!isFinite(total)||total<=0)return null;
  const s=skipFor();
  if(t<s.op)return (s.opKnown&&t>=s.op-OP_MAX)?'op':null;
  if(t>=s.ed&&t<total-1.2)return 'ed';
  return null;
}

function fillTrackSelects(){
  const selA=$('#plAudio'),selS=$('#plSub');
  const STREAM_OPT='<option value="-2">Стрим (перекодирование)</option>';
  if(!meta||!meta.ffmpeg){
    selA.innerHTML='<option value="-1">Звук: авто</option>'+STREAM_OPT;
    selS.innerHTML='<option value="">Субтитры: выкл</option>';
    return;
  }
  selA.disabled=false;selS.disabled=false;
  selA.innerHTML='<option value="-1">Звук: авто</option>'+STREAM_OPT+
    meta.audio.map(a=>{
      const lbl=((a.lang&&a.lang!=='und')?'['+a.lang+'] ':'')+(a.title||'')+
        ' ('+a.codec+(a.channels?', '+a.channels+' ch':'')+')';
      return '<option value="'+a.index+'">'+esc(lbl.trim()||'Дорожка '+(a.index+1))+'</option>';
    }).join('');
  selS.innerHTML='<option value="">Субтитры: выкл</option>'+
    meta.subs.map(s=>{
      const lbl=((s.lang&&s.lang!=='und')?'['+s.lang+'] ':'')+(s.title||'')+' ('+s.codec+')';
      return '<option value="i:'+s.index+'">'+esc(lbl.trim()||'Субтитры '+(s.index+1))+'</option>';
    }).join('')+
    (meta.srt||[]).map(f=>'<option value="f:'+esc(f)+'">'+esc(f)+' (файл)</option>').join('');
}

function applySub(val){
  [...vid.querySelectorAll('track')].forEach(t=>t.remove());
  if(!val)return;
  const rel=joinPath(medDir,medFiles[epIdx]);
  const tr=document.createElement('track');
  tr.kind='subtitles';tr.label='SUB';tr.default=true;
  tr.src=subSrc(rel,val);
  vid.appendChild(tr);
  setTimeout(()=>{try{if(tr.track)tr.track.mode='showing';}catch(_){}},400);
}

function forceStream(at,track){
  const rel=joinPath(medDir,medFiles[epIdx]);
  streamMode=true;prefStream=true;
  curAudio=(track===undefined?0:track);
  const lim=(streamTotal&&streamTotal>4)?streamTotal-2:0;
  baseOffset=Math.max(0,Math.min(Math.floor(at||0),lim));
  if(!streamTotal&&meta&&meta.duration)streamTotal=meta.duration;
  $('#plAudio').value='-2';
  showLoader(streamTotal?'конвертация → h264 · 8 бит…':'конвертация → h264…');
  setSource(streamSrc(rel,curAudio,baseOffset),0,true);
}

$('#plAudio').addEventListener('change',e=>{
  const v=+e.target.value;
  if(v===-2){saveCurrent();forceStream(curPos(),0);return;}
  if(!meta||!meta.ffmpeg)return;
  if(v===curAudio)return;
  const t=curPos();
  saveCurrent();
  const rel=joinPath(medDir,medFiles[epIdx]);
  if(v===-1){
    streamMode=false;curAudio=-1;baseOffset=0;
    setSource(fileSrc(rel),t,true);
  }else{
    forceStream(t,v);
  }
});
$('#plSub').addEventListener('change',e=>applySub(e.target.value));

vid.addEventListener('seeking',()=>{
  if(!streamMode||ignoreSeek||streamStart===null)return;
  const at=Math.floor(baseOffset+Math.max(0,(vid.currentTime||0)-streamStart));
  if(Math.abs(at-baseOffset)<=3)return;
  showFreeze();
  baseOffset=at;
  const rel=joinPath(medDir,medFiles[epIdx]);
  setSource(streamSrc(rel,curAudio,at),0,false);
});

function saveCurrent(){
  if(!medFiles[epIdx])return;
  const rel=joinPath(medDir,medFiles[epIdx]);
  const total=totalDur();
  if(!total)return;
  const t=Math.min(curPos(),total);
  const done=(medProg[rel]&&medProg[rel].done)||t>=total-10;
  medProg[rel]={t:t,d:total,done:done,when:Date.now()};
  saveProg();
}

function goEpisode(delta,showIntro){
  const ni=epIdx+delta;
  if(ni<0){$('#plTitleName').textContent='Это первая серия.';return;}
  if(ni>=medFiles.length){$('#plTitleName').textContent='Это последняя серия.';return;}
  if(!medFiles[ni])return;
  saveCurrent();
  const cur=medProg[joinPath(medDir,medFiles[epIdx])];
  if(cur&&delta>0)cur.done=true;
  saveProg();
  epIdx=ni;
  loadEpisode(false,showIntro!==false);
  renderTiles();
}
const nextEpisode=()=>goEpisode(1,false);
const prevEpisode=()=>goEpisode(-1,false);

function selectEpisode(i){
  if(i===epIdx){vid.play().catch(()=>{});return;}
  if(!medFiles[i])return;
  saveCurrent();
  const cur=medProg[joinPath(medDir,medFiles[epIdx])];
  if(cur&&i>epIdx)cur.done=true;
  saveProg();
  epIdx=i;
  loadEpisode(true,true);
  renderTiles();
}
function renderEpGrid(){
  epGrid.innerHTML=medFiles.map((f,i)=>{
    const pr=medProg[joinPath(medDir,f)];
    const cls=(i===epIdx?' cur':'')+(pr&&pr.done?' seen':'');
    return `<button class="${cls.trim()}" data-ep="${i}" title="${esc(prettyName(f))}">${String(i+1).padStart(2,'0')}</button>`;
  }).join('');
  const curB=epGrid.querySelector('button.cur');
  if(curB)curB.scrollIntoView({block:'nearest'});
}

function seekTo(abs,manual){
  abs=Math.max(0,abs);
  const p=Math.floor(abs);
  const now=Date.now();
  if(now-lastSeekT<700&&Math.abs(p-lastSeekP)<2)return;
  lastSeekT=now;lastSeekP=p;
  if(streamMode){
    let lim=Infinity;
    if(streamTotal>4)lim=streamTotal-2;
    else if(isFinite(vid.duration)&&vid.duration>4)lim=baseOffset+vid.duration-2;
    baseOffset=Math.max(0,Math.min(p,lim));
    const rel=joinPath(medDir,medFiles[epIdx]);
    showFreeze();
    setSource(streamSrc(rel,curAudio,baseOffset),0,false);
  }else{
    vid.currentTime=abs;
  }
}

vid.addEventListener('timeupdate',()=>{
  if(barDrag)return;
  const total=totalDur(),t=curPos();
  $('#plTime').textContent=fmtTime(t)+' / '+fmtTime(total);
  $('#plTimeCur').textContent=fmtTime(t);
  const pct=total?Math.min(100,t/total*100):0;
  $('#plBarFill').style.width=pct+'%';$('#plKnob').style.left=pct+'%';
  const z=askZoneFor(t,total);
  const stable=(playStartT!==null)&&(t-playStartT>STABILIZE);
  if(z&&!askDone[z])showAsk(z);
  else if(stable&&isFinite(total)&&total>0)
    hideAsk(z?'зона '+z+' уже обработана':'вне зон OP/ED на t='+fmtTime(t));
  if(!switching&&total&&total-t<3)switching=true;
  if(Math.floor(t)%5===0)saveCurrent();
  updatePositionState(t,total);
});
vid.addEventListener('ended',()=>{
  hideAsk('серия кончилась');
  showFreeze();
  const t=curPos(),total=totalDur();
  if(streamMode&&streamTotal&&(streamTotal-t)>5){
    const now=Date.now();
    if(now-lastSeekT>1000){lastSeekT=now;vid.play().catch(()=>{});}
    return;
  }
  const cur=medProg[joinPath(medDir,medFiles[epIdx])];
  if(cur)cur.done=true;
  saveProg();
  fadeGen++;
  vid.volume=0;
  nextEpisode();
});
vid.addEventListener('pause',()=>{
  $('#plPlay').textContent='▶';
  setPlaybackState('paused');
  hideAsk('пауза');
  if(started&&!loaderOn){
    renderEpGrid();
    plPause.classList.add('on');
  }
});
vid.addEventListener('play',()=>{
  $('#plPlay').textContent='⏸';
  setPlaybackState('playing');
  plPause.classList.remove('on');
});
plPause.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ep!==undefined){selectEpisode(+b.dataset.ep);return;}
  const act=b.dataset.act;
  if(act==='resume')vid.play().catch(()=>{});
  else if(act==='next')nextEpisode();
  else if(act==='prev')prevEpisode();
  else if(act==='close')closePlayer();
});

function closePlayer(){
  saveCurrent();
  plPage.classList.remove('on');
  if(plWasMedia)medPage.classList.add('on');
  vid.pause();
  plPause.classList.remove('on');
  hideAsk('закрытие плеера');
  hideFreeze();
  hideLoader();
  if(prevDocTitle!==null)document.title=prevDocTitle;
  const bg=document.getElementById('bg');
  if(bg)bg.style.display='';
  renderTiles();
  pushState();
}

$('#plPlay').addEventListener('click',()=>vid.paused?vid.play():vid.pause());
$('#plBack10').addEventListener('click',()=>seekTo(curPos()-10));
$('#plFwd10').addEventListener('click',()=>seekTo(curPos()+10));
$('#plNext').addEventListener('click',()=>goEpisode(1,true));
$('#plPrev').addEventListener('click',()=>goEpisode(-1,true));
$('#plSkip').addEventListener('click',skipOpEd);
$('#plMute').addEventListener('click',()=>{
  if(audioWait){userMuted=!userMuted;return;}
  vid.muted=!vid.muted;userMuted=vid.muted;
});
vid.addEventListener('volumechange',()=>{
  $('#plMute').textContent=vid.muted?'🔇':'🔊';
});
$('#plVol').addEventListener('input',e=>{
  wantVol=e.target.value/100;
  vid.volume=wantVol;vid.muted=false;
});
$('#plFull').addEventListener('click',()=>{document.fullscreenElement?document.exitFullscreen():plBox.requestFullscreen();});
$('#plClose').addEventListener('click',closePlayer);

/* ================= ЧЁТКОСТЬ · СКОРОСТЬ · PiP · MEDIASESSION ================= */

const plSharp=document.createElement('button');
plSharp.className='pc-btn';plSharp.id='plSharp';
plSharp.textContent='Чёткость';
plSharp.title='Резкость, шумоподавление и дебандинг в режиме перекодирования';
function updateSharpBtn(){plSharp.classList.toggle('act',!!sharpOn);}
updateSharpBtn();
plSharp.addEventListener('click',()=>{
  sharpOn=!sharpOn;
  medSave('medSharp',sharpOn);
  updateSharpBtn();
  saveCurrent();
  forceStream(curPos(),0);
  $('#plTitleName').textContent='чёткость: '+(sharpOn?'вкл — смотрим в стриме':'выкл');
  setTimeout(()=>{$('#plTitleName').textContent=prettyName(medFiles[epIdx]||'');},2000);
});

let rate=parseFloat(load('medRate',1))||1;
const plRate=document.createElement('select');
plRate.className='pc-sel';plRate.id='plRate';plRate.title='Скорость воспроизведения';
[[0.5,'0.5×'],[0.75,'0.75×'],[1,'1×'],[1.25,'1.25×'],[1.5,'1.5×'],[2,'2×']].forEach(([v,l])=>{
  const o=document.createElement('option');o.value=String(v);o.textContent=l;plRate.appendChild(o);
});
plRate.value=String(rate);
const plPipBtn=document.createElement('button');
plPipBtn.className='pc-btn';plPipBtn.id='plPip';
plPipBtn.textContent='PiP';plPipBtn.title='Картинка в картинке';
(function(){
  const ctrl=plBox.querySelector('.pl-ctrl');
  if(ctrl){
    ctrl.appendChild(plSharp);
    ctrl.appendChild(plRate);
    ctrl.appendChild(plPipBtn);
  }
})();
plRate.addEventListener('change',()=>{
  rate=parseFloat(plRate.value)||1;
  medSave('medRate',rate);
  vid.playbackRate=rate;
});
function applySyncedGlobals(){
  autoSkip=load('medAutoSkip',true);
  sharpOn=load('medSharp',false);
  updateSharpBtn();
  rate=parseFloat(load('medRate',1))||1;
  plRate.value=String(rate);
  if(started)vid.playbackRate=rate;
}
const PIP_OK=('pictureInPictureEnabled' in document)&&document.pictureInPictureEnabled;
if(!PIP_OK)plPipBtn.style.display='none';
plPipBtn.addEventListener('click',async()=>{
  try{
    if(document.pictureInPictureElement){await document.exitPictureInPicture();return;}
    if(!PIP_OK)return;
    prevDocTitle=prevDocTitle??document.title;
    await vid.requestPictureInPicture();
  }catch(e){
    $('#plTitleName').textContent='PiP недоступен: '+(e.message||e);
    setTimeout(()=>{$('#plTitleName').textContent=prettyName(medFiles[epIdx]||'');},2500);
  }
});
vid.addEventListener('enterpictureinpicture',()=>{pipActive=true;});
vid.addEventListener('leavepictureinpicture',()=>{pipActive=false;});

function updateMediaSession(){
  if(!('mediaSession' in navigator))return;
  try{
    navigator.mediaSession.metadata=new MediaMetadata({
      title:prettyName(medFiles[epIdx]||''),
      artist:'Panel',
      album:(medDir.split('/').pop()||'Медиатека').replace(/[_]+/g,' ')
    });
  }catch(_){}
}
function setPlaybackState(st){
  if(!('mediaSession' in navigator))return;
  try{navigator.mediaSession.playbackState=st;}catch(_){}
}
function updatePositionState(t,total){
  if(!('mediaSession' in navigator)||!navigator.mediaSession.setPositionState)return;
  try{
    if(isFinite(total)&&total>0){
      navigator.mediaSession.setPositionState({
        duration:total,playbackRate:vid.playbackRate||rate,
        position:Math.max(0,Math.min(t,total))
      });
    }
  }catch(_){}
}
(function initMediaSession(){
  if(!('mediaSession' in navigator))return;
  const H=navigator.mediaSession.setActionHandler.bind(navigator.mediaSession);
  const safe=(a,fn)=>{try{H(a,fn);}catch(_){}};
  safe('play',()=>vid.play().catch(()=>{}));
  safe('pause',()=>vid.pause());
  safe('nexttrack',nextEpisode);
  safe('previoustrack',prevEpisode);
  safe('seekforward',()=>seekTo(curPos()+10));
  safe('seekbackward',()=>seekTo(curPos()-10));
})();

/* ================= ЖЕСТЫ ================= */
(function(){
  let lastTap=0,lastTapX=0,pressTimer=null,pressing=false,boosted=false;
  vid.addEventListener('touchstart',e=>{
    pressing=true;boosted=false;
    clearTimeout(pressTimer);
    pressTimer=setTimeout(()=>{
      if(pressing&&!vid.paused){
        boosted=true;
        vid.playbackRate=2;
        $('#plTitleName').textContent='×2 — удерживай палец';
      }
    },550);
  },{passive:true});
  vid.addEventListener('touchmove',()=>{
    pressing=false;clearTimeout(pressTimer);
    if(boosted){boosted=false;vid.playbackRate=rate;}
  },{passive:true});
  vid.addEventListener('touchend',e=>{
    pressing=false;clearTimeout(pressTimer);
    if(boosted){boosted=false;vid.playbackRate=rate;}
    const x=(e.changedTouches[0]||{}).clientX||0;
    const now=Date.now();
    if(now-lastTap<350&&Math.abs(x-lastTapX)<80){
      const r=vid.getBoundingClientRect();
      seekTo(curPos()+(x-r.left<r.width/2?-10:10));
      lastTap=0;
    }else{
      lastTap=now;lastTapX=x;
    }
  });
})();

/* дорожка: превью от агента, без второго декодера.
   v37.2: превью гасится, когда курсор не над полосой;
   ожидание остановки + кэш готовых кадров в памяти */
(function(){
  const bar=$('#plBar');
  const wrap=bar.closest('.pl-barwrap')||plBox;
  const pbox=document.createElement('div');
  pbox.className='pl-preview';pbox.id='plPreview';
  const pimg=document.createElement('img');
  pimg.alt='';
  const ptim=document.createElement('span');
  ptim.className='pt';ptim.textContent='0:00';
  pbox.appendChild(pimg);pbox.appendChild(ptim);
  wrap.appendChild(pbox);

  const IDLE_MS=320;
  const readyMap=new Map();
  let idleTimer=null, activeKey='', inflightKey='', loaderImg=null;

  const hidePreview=()=>{
    clearTimeout(idleTimer);
    activeKey='';
    pbox.style.display='none';
  };
  const ratio=e=>{
    const r=bar.getBoundingClientRect();
    return Math.min(1,Math.max(0,(e.clientX-r.left)/Math.max(1,r.width)));
  };
  const fetchThumb=(key,url)=>{
    if(inflightKey===key)return;
    inflightKey=key;
    const img=new Image();
    loaderImg=img;
    img.onload=()=>{
      if(loaderImg===img)loaderImg=null;
      if(inflightKey===key)inflightKey='';
      if(img.naturalWidth>0){
        readyMap.set(key,url);
        if(activeKey===key){
          pimg.src=url;
          pimg.style.display='block';
        }
      }
    };
    img.onerror=()=>{
      if(loaderImg===img)loaderImg=null;
      if(inflightKey===key)inflightKey='';
    };
    img.src=url;
  };
  const place=e=>{
    const total=totalDur();if(!total||epIdx<0||!medFiles[epIdx])return;
    const rr=ratio(e),t=Math.max(0,Math.min(total-1,rr*total));
    const r=bar.getBoundingClientRect();
    const wr=wrap.getBoundingClientRect();
    const w=pbox.offsetWidth||180;
    let x=(r.left-wr.left)+rr*r.width;
    x=Math.max(w/2+4,Math.min(wr.width-w/2-4,x));
    pbox.style.left=x+'px';
    pbox.style.display='block';
    ptim.textContent=fmtTime(t);

    const rel=joinPath(medDir,medFiles[epIdx]);
    const snapped=Math.floor(Math.max(0,t)/5)*5;
    const key=rel+'@'+snapped;
    const url=thumbSrc(rel,t);
    activeKey=key;

    const cached=readyMap.get(key);
    if(cached){
      if(pimg.src!==cached)pimg.src=cached;
      pimg.style.display='block';
    }

    clearTimeout(idleTimer);
    if(!cached){
      idleTimer=setTimeout(()=>{
        if(activeKey===key&&!readyMap.has(key))fetchThumb(key,url);
      },IDLE_MS);
    }
  };

  bar.addEventListener('pointermove',place);
  bar.addEventListener('pointerdown',e=>{
    if(e.button!==0||!totalDur())return;
    barDrag=true;
    try{bar.setPointerCapture(e.pointerId);}catch(_){}
    place(e);
  });
  bar.addEventListener('pointerup',e=>{
    if(!barDrag)return;
    barDrag=false;
    const total=totalDur();if(!total)return;
    seekTo(ratio(e)*total);
  });
  bar.addEventListener('pointercancel',()=>{barDrag=false;hidePreview();});
  bar.addEventListener('pointerleave',()=>{if(!barDrag)hidePreview();});
  plBox.addEventListener('pointermove',e=>{
    if(!bar.contains(e.target)&&!barDrag)hidePreview();
  });
})();

/* клик vs двойной клик: одиночный — пауза/плей с задержкой 220 мс,
   двойной — отменяет отложенную паузу и переключает фуллскрин */
let vidClickT=null;
vid.addEventListener('click',()=>{
  if(vidClickT){clearTimeout(vidClickT);vidClickT=null;return;}
  vidClickT=setTimeout(()=>{
    vidClickT=null;
    vid.paused?vid.play():vid.pause();
  },220);
});
vid.addEventListener('dblclick',()=>{
  if(vidClickT){clearTimeout(vidClickT);vidClickT=null;}
  document.fullscreenElement?document.exitFullscreen():plBox.requestFullscreen();
});

/* активность: HUD прячется, когда идёт playback и курсора нет */
let fsIdleT=null,cursorIn=true;
function hudHide(){plBox.classList.add('fs-idle');}
function wake(){
  plBox.classList.remove('fs-idle');
  clearTimeout(fsIdleT);
  fsIdleT=setTimeout(()=>{
    if(vid.paused)return;
    if(document.fullscreenElement||!cursorIn)hudHide();
  },2500);
}
plBox.addEventListener('pointermove',wake);
plBox.addEventListener('pointerdown',wake);
plBox.addEventListener('mouseenter',()=>{cursorIn=true;wake();});
plBox.addEventListener('mouseleave',()=>{cursorIn=false;wake();});
window.addEventListener('blur',()=>{if(document.fullscreenElement)hudHide();});
document.addEventListener('fullscreenchange',()=>{
  if(document.fullscreenElement)wake();
  else plBox.classList.remove('fs-idle');
});

/* горячие клавиши */
document.addEventListener('keydown',e=>{
 if(e.ctrlKey&&e.code==='KeyK'){e.preventDefault();openPal();return;}
  const tag=(e.target.tagName||'').toLowerCase();
  const inField=(tag==='input'||tag==='textarea'||tag==='select');
  if(e.key>='1'&&e.key<='4'&&!inField&&!pal.classList.contains('on')&&!plPage.classList.contains('on')){
    applyTheme(THEMES[+e.key-1]);
  }
  if(plPage.classList.contains('on')){
    if([' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))e.preventDefault();
    wake();
    if(e.key>='1'&&e.key<='8'&&!inField)return;
    switch(e.key){
      case ' ':vid.paused?vid.play():vid.pause();break;
      case 'ArrowLeft':seekTo(curPos()-10);break;
      case 'ArrowRight':seekTo(curPos()+10);break;
      case 'ArrowUp':vid.volume=Math.min(1,vid.volume+.05);$('#plVol').value=vid.volume*100;wantVol=vid.volume;break;
      case 'ArrowDown':vid.volume=Math.max(0,vid.volume-.05);$('#plVol').value=vid.volume*100;wantVol=vid.volume;break;
      case 'm':case 'ь':$('#plMute').click();break;
      case 'f':case 'а':document.fullscreenElement?document.exitFullscreen():plBox.requestFullscreen();break;
      case 'n':case 'т':nextEpisode();break;
      case 'p':case 'з':prevEpisode();break;
      case 's':case 'ы':skipOpEd();break;
      case 'o':case 'щ':markSkip('op');break;
      case 'e':case 'у':markSkip('ed');break;
      case 'a':case 'ф':{
        autoSkip=!autoSkip;
        medSave('medAutoSkip',autoSkip);
        $('#plTitleName').textContent='автопропуск OP/ED: '+(autoSkip?'вкл · кнопка с таймером':'выкл · кнопка без таймера');
        setTimeout(()=>{$('#plTitleName').textContent=prettyName(medFiles[epIdx]||'');},2000);
        break;
      }
      case 'Escape':if(!document.pictureInPictureElement)closePlayer();break;
    }
    return;
  }
  if(e.key==='Escape'){closePal();medPage.classList.remove('on');}
});

/* регистрация страницы в реестре core.js */
TABLO.pages.media=()=>{medPage.classList.add('on');medOpen(medDir);};

/* стартовый синк: забрать прогресс с агента и перерисовать плитки */
pullState();