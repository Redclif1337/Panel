\'use strict\';
/* ============================================================
   TABLO · genshin.js — страница ПЕРСОНАЖИ
   Ростер с аватарами (витрина + портреты всех из сборок),
   калькулятор ресурсов (вкл. 90–100 через Блуждающую удачу),
   планы, витрина Enka, РАДАР статов в карточке (реальное
   созвездие), РЕКОМЕНДОВАННЫЙ БИЛД из внешнего JSON —
   статы/оружие/артефакты + таланты отдельно (Атака/Навык/
   Ульта) + «как играть» простым языком; СБОРКИ // ENKA:
   avatar_data разбирается полностью — оружие, сеты, статы
   и созвездие у ВСЕХ персонажей, авто-сверка билдов со
   словарём гайдов, журнал, todo.
   Привязка имён: локаль → ID_FIX (avatarId) → CODE_FIX
   (код иконки) → алиасы → нечёткий поиск (от 5 символов).
   ============================================================ */
(function(){
const charsPage=document.getElementById('charsPage');
if(!charsPage)return;

const $=s=>document.querySelector(s);
const LS=k=>'tablo5_'+k;
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(LS(k)))??d}catch(e){return d}};
const save=(k,v)=>localStorage.setItem(LS(k),JSON.stringify(v));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const AGENT='http://127.0.0.1:8787';
const GUIDE_URL='data/genshin/guide_builds.json';

/* ---------- открытие/закрытие страницы (идемпотентно) ---------- */
document.querySelectorAll('[data-page="chars"]').forEach(b=>{
  b.addEventListener('click',()=>charsPage.classList.add('on'));
});
$('#cpBack').addEventListener('click',()=>charsPage.classList.remove('on'));

/* ---------- счётчик задач из общего хранилища ---------- */
const taskCount=()=>{
  try{const t=JSON.parse(localStorage.getItem(LS('tasks'))||'[]');
    return Array.isArray(t)?t.length:0;}catch(e){return 0}
};
addEventListener('storage',()=>{
  const el=document.getElementById('statTasks');
  if(el)el.textContent=taskCount();
});

/* ================= РОСТЕР ================= */
const EL={pyro:'🔥',hydro:'💧',anemo:'🌀',electro:'⚡',dendro:'🌿',cryo:'❄️',geo:'🪨'};
/* имена — по официальной русской локализации */
const CHARS=[
 ['Эмбер','pyro','Пиро','4','Лук'],['Кэйа','cryo','Крио','4','Меч'],
 ['Лиза','electro','Электро','4','Катализатор'],['Барбара','hydro','Гидро','4','Катализатор'],
 ['Рейзор','electro','Электро','4','Двуручный меч'],['Сян Лин','pyro','Пиро','4','Копьё'],
 ['Беннет','pyro','Пиро','4','Меч'],['Нин Гуан','geo','Гео','4','Катализатор'],
 ['Фишль','electro','Электро','4','Лук'],['Син Цю','hydro','Гидро','4','Меч'],
 ['Чун Юнь','cryo','Крио','4','Двуручный меч'],['Сахароза','anemo','Анемо','4','Катализатор'],
 ['Ноэлль','geo','Гео','4','Двуручный меч'],['Диона','cryo','Крио','4','Лук'],
 ['Синь Янь','pyro','Пиро','4','Двуручный меч'],
 ['Бэй Доу','electro','Электро','4','Двуручный меч'],
 ['Розария','cryo','Крио','4','Копьё'],['Янь Фэй','pyro','Пиро','4','Катализатор'],
 ['Саю','anemo','Анемо','4','Одноручный меч'],['Кудзё Сара','electro','Электро','4','Лук'],
 ['Горо','geo','Гео','4','Лук'],['Юнь Цзинь','geo','Гео','4','Копьё'],
 ['Куки Синобу','electro','Электро','4','Одноручный меч'],['Дори','electro','Электро','4','Двуручный меч'],
 ['Коллеи','dendro','Дендро','4','Лук'],['Кандакия','hydro','Гидро','4','Копьё'],
 ['Лайла','cryo','Крио','4','Одноручный меч'],['Мика','cryo','Крио','4','Копьё'],
 ['Фарузан','anemo','Анемо','4','Лук'],['Яо Яо','dendro','Дендро','4','Копьё'],
 ['Линетт','anemo','Анемо','4','Катализатор'],['Фремине','hydro','Гидро','4','Одноручный меч'],
 ['Шеврёз','pyro','Пиро','4','Копьё'],
 ['Ка Мин','pyro','Пиро','4','Двуручный меч'],
 ['Айно','hydro','Гидро','4','Двуручный меч'],
 ['Сетос','electro','Электро','4','Лук'],
 ['Оророн','electro','Электро','4','Лук'],
 ['Качина','geo','Гео','4','Копьё'],
 ['Иллуга','geo','Гео','4','Копьё'],
 ['Валерий','electro','Электро','4','Одноручный меч'],
 ['Дилюк','pyro','Пиро','5','Двуручный меч'],['Джинн','anemo','Анемо','5','Одноручный меч'],
 ['Кэ Цин','electro','Электро','5','Одноручный меч'],['Мона','hydro','Гидро','5','Катализатор'],
 ['Ци Ци','cryo','Крио','5','Одноручный меч'],['Кли','pyro','Пиро','5','Катализатор'],
 ['Венти','anemo','Анемо','5','Лук'],['Ху Тао','pyro','Пиро','5','Копьё'],
 ['Гань Юй','cryo','Крио','5','Лук'],['Аяка','cryo','Крио','5','Одноручный меч'],
 ['Е Лань','hydro','Гидро','5','Лук'],['Аято','hydro','Гидро','5','Одноручный меч'],
 ['Сяо','anemo','Анемо','5','Копьё'],['Чжун Ли','geo','Гео','5','Копьё'],
 ['Альбедо','geo','Гео','5','Одноручный меч'],['Кадзуха','anemo','Анемо','5','Одноручный меч'],
 ['Райдэн Сёгун','electro','Электро','5','Копьё'],['Кокоми','hydro','Гидро','5','Катализатор'],
 ['Итто','geo','Гео','5','Двуручный меч'],['Шэнь Хэ','cryo','Крио','5','Копьё'],
 ['Нахида','dendro','Дендро','5','Катализатор'],['Тигнари','dendro','Дендро','5','Лук'],
 ['Нилу','hydro','Гидро','5','Одноручный меч'],['Сайно','electro','Электро','5','Копьё'],
 ['Странник','anemo','Анемо','5','Катализатор'],['Кавех','dendro','Дендро','5','Двуручный меч'],
 ['Сянь Юнь','anemo','Анемо','5','Катализатор'],
 ['Лини','pyro','Пиро','5','Лук'],
 ['Клоринда','electro','Электро','5','Одноручный меч'],
 ['Сиджвин','hydro','Гидро','5','Лук'],
 ['Эмилия','dendro','Дендро','5','Копьё'],['Бай Чжу','dendro','Дендро','5','Катализатор'],
 ['Навия','geo','Гео','5','Двуручный меч'],['Кинич','dendro','Дендро','5','Двуручный меч'],
 ['Муалани','hydro','Гидро','5','Катализатор'],['Шилонэн','geo','Гео','5','Одноручный меч'],
 ['Часка','anemo','Анемо','5','Лук'],
 ['Мавуика','pyro','Пиро','5','Двуручный меч'],
 ['Нёвиллет','hydro','Гидро','5','Катализатор'],['Фурина','hydro','Гидро','5','Одноручный меч'],
 ['Чайлд','hydro','Гидро','5','Лук'],['Арлекино','pyro','Пиро','5','Копьё'],
 ['Мидзуки','anemo','Анемо','5','Катализатор'],
 ['Путешественник','','',5,'Одноручный меч'],
].map(c=>({name:c[0],el:c[1],elName:c[2],rare:c[3],weapon:c[4]}));

/* локальный справочник: персонажи, которых не знает локализация Enka.
   У путешественника стихию не вписываем — дамп отдаёт текущую. */
const ID_FIX={
  '10000005':{name:'Путешественник',weapon:'Одноручный меч',rare:5},
  '10000007':{name:'Путешественник',weapon:'Одноручный меч',rare:5},
  '10000130':{name:'Линнея',el:'geo',weapon:'Лук',rare:5},
  '10000132':{name:'Прюн',el:'anemo',weapon:'Катализатор',rare:4},
  '10000148':{name:'Алеша',el:'cryo',weapon:'Копьё',rare:4},
  '10000125':{name:'Коломбина',el:'hydro',weapon:'Катализатор',rare:5},
  '10000127':{name:'Иллуга',el:'geo',weapon:'Копьё',rare:4},
  '10000137':{name:'Валерий',el:'electro',weapon:'Одноручный меч',rare:4},
};

/* привязка по внутреннему коду иконки (UI_AvatarIcon_Side_X → X):
   надёжнее любого нечёткого сравнения имён */
const CODE_FIX={
  'aino':'Айно',
  'gaming':'Ка Мин',
  'illuga':'Иллуга',
  'valeriy':'Валерий',
  'columbina':'Коломбина',
  'alneha':'Алеша',
  'prune':'Прюн',
  'linnea':'Линнея',
};

/* регионы новичков — для сверки гайдов */
const REGION={
  'Прюн':'Мондштадт','Алеша':'Снежная','Иллуга':'Нод-Край',
  'Валерий':'Снежная','Коломбина':'Нод-Край','Линнея':'—',
};

/* ---------- рекомендованные билды: внешний файл данных ---------- */
let GUIDE={};
(async()=>{try{
  const r=await fetch(GUIDE_URL,{cache:'no-store'});
  if(r.ok)GUIDE=await r.json();
}catch(e){}})();

/* экипировка для сверки: сначала live-витрина, потом сборки */
function eqInfoFor(name){
  const li=lastInfos.find(x=>x&&x.name===name);
  if(li&&(li.wpTxt||li.setTxt))return li;
  const idx=matchChar(name);
  const bi=idx>=0?buildsInfo.get(idx):null;
  if(bi&&(bi.wpTxt||bi.setTxt))return bi;
  return null;
}

function reccHTML(name,rec){
  /* авто-сверка: live-витрина → сборки Enka */
  let sway='';
  const info=eqInfoFor(name);
  if(info&&(info.wpTxt||info.setTxt)){
    const ws=String(rec.wpn||'').toLowerCase().split('/').map(s=>s.trim());
    const wpOK=ws.some(s=>info.wpTxt&&info.wpTxt.toLowerCase().includes(s.split(' ')[0]));
    const ss=String(rec.sets||'').toLowerCase().split('/').map(s=>s.trim());
    const stOK=ss.some(s=>info.setTxt&&info.setTxt.toLowerCase().includes(s.split(' ')[0]));
    sway=`<div class="rc-check">${wpOK?'✓ оружие совпадает с гайдом':'⚠ оружие отличается от гайда'} · `+
         `${stOK?'✓ сет совпадает':'⚠ сет отличается'}</div>`;
  }
  /* таланты: три строки — Атака / Навык / Ульта.
     Поддержка старого формата (одна строка rec.talent) */
  const t=rec.talents||null;
  const talLines=t?
    [['Атака',t.attack],['Навык',t.skill],['Ульта',t.burst]]:
    [['Таланты',rec.talent]];
  return `<div class="rc-role">${esc(rec.role||'')}</div>
    ${rec.howto?`<div class="rc-howto">${esc(rec.howto)}</div>`:''}
    <div class="rc-line"><b>Статы</b><span>${esc(rec.stat||'—')}</span></div>
    <div class="rc-line"><b>Оружие</b><span>${esc(rec.wpn||'—')}</span></div>
    <div class="rc-line"><b>Артефакты</b><span>${esc(rec.sets||'—')}</span></div>
    ${talLines.map(([lb,v])=>`<div class="rc-line"><b>${esc(lb)}</b><span>${esc(v||'—')}</span></div>`).join('')}
    ${rec.note?`<div class="rc-note">${esc(rec.note)}</div>`:''}
    ${sway}`;
}

/* динамическая часть: нераспознанные в статике персонажи из Enka */
const _norm0=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').trim();
let ROSTER=CHARS.slice();
let extraChars=load('enkaChars',[]).filter(x=>{
  const n=_norm0(x&&x.name);
  return n&&!CHARS.some(c=>_norm0(c.name)===n);
});
extraChars.forEach(x=>{
  ROSTER.push({name:x.name,el:x.el||'',elName:'',
    rare:String(x.rare||4),weapon:'—',extra:true});
});
/* дедупликация: одно имя — одна карточка */
(function(){
  const seen=new Set();
  ROSTER=ROSTER.filter(c=>{
    const n=_norm0(c.name);
    if(!n||seen.has(n))return false;
    seen.add(n);return true;
  });
})();

/* алиасы: как Enka/локаль может назвать то, что в ростере иначе */
const ALIAS={
  'сянлин':'Сян Лин','сян лин':'Сян Лин',
  'син ян':'Синь Янь','синянь':'Синь Янь',
  'чун юнь':'Чун Юнь','чунюнь':'Чун Юнь',
  'нин гуан':'Нин Гуан','нингуан':'Нин Гуан',
  'е лань':'Е Лань','елань':'Е Лань',
  'син цю':'Син Цю','синцю':'Син Цю',
  'райден':'Райдэн Сёгун','райдэн':'Райдэн Сёгун','райден сегун':'Райдэн Сёгун',
  'сёгун':'Райдэн Сёгун','эйи':'Райдэн Сёгун',
  'невиллет':'Нёвиллет','невильет':'Нёвиллет',
  'итто':'Итто','аратаки итто':'Итто',
  'ху тау':'Ху Тао','хутао':'Ху Тао',
  'ян фей':'Янь Фэй','яньфэй':'Янь Фэй',
  'ци ци':'Ци Ци',
  'бай чжу':'Бай Чжу','байчжу':'Бай Чжу',
  'джинн':'Джинн','джин':'Джинн',
  'бэй доу':'Бэй Доу','бэйдоу':'Бэй Доу',
  'тарталья':'Чайлд',
  'юмемидзуки мидзуки':'Мидзуки','юмемидзуки':'Мидзуки',
  'путешественница':'Путешественник',
  'гамин':'Ка Мин',
  'валерий':'Валерий',
};

const normName=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').trim();
function matchChar(name){
  const n=normName(name);
  if(!n)return -1;
  let i=ROSTER.findIndex(c=>normName(c.name)===n);
  if(i>=0)return i;
  if(ALIAS[n])return ROSTER.findIndex(c=>c.name===ALIAS[n]);
  /* нечёткий поиск только для длинных имён: «айно» не сцепится с «сайно» */
  i=ROSTER.findIndex(c=>{const cn=normName(c.name);
    return n.length>=5&&cn.length>=5&&(n.includes(cn)||cn.includes(n));});
  return i;
}

let selIdx=load('selChar',0);
if(selIdx>=ROSTER.length)selIdx=0;

/* память уровней по персонажам + последние данные Enka */
let charMeta=load('charMeta',{});
const enkaInfo=load('enkaInfo',{});

/* ---------- калькулятор ресурсов ---------- */
function calcRes(lc,lt,tc,tt){
  const lvl=Math.min(90,Math.max(0,lt-lc)),tal=Math.max(0,tt-tc);
  const res=[
    ['Мора',lvl*12000+tal*26000],
    ['Книга опыта героя',Math.round(lvl*8.4)],
    ['Камни стихии',Math.round(lvl*1.1)],
    ['Боссовые материалы',Math.round(lvl*0.7)],
    ['Книги таланта',tal*7],
    ['Свитки таланта',tal*14],
    ['Еженедельный босс',Math.max(0,tt-7)*3],
  ];
  let fort=0;
  if(lc<95&&lt>90)fort+=1;   /* 90 → 95 */
  if(lc<100&&lt>95)fort+=2;  /* 95 → 100 */
  if(fort)res.push(['Блуждающая удача',fort]);
  return res;
}

/* ---------- аватары ---------- */
let lastInfos=[];
const buildsAv=new Map();   /* индекс ростера → {img,imgFb} */
const buildsInfo=new Map(); /* индекс ростера → полные данные сборки */

const imgTag=(img,fb,cls)=>{
  if(!img)return '';
  return `<img class="${cls}" src="${esc(img)}"`+
    (fb?` data-fb="${esc(fb)}"`:'')+
    ` alt="" loading="lazy" onerror="if(this.dataset.fb){this.src=this.dataset.fb;this.removeAttribute('data-fb')}else{this.classList.add('noimg')}">`;
};

function avaFor(idx){
  for(const c of lastInfos){
    if(c&&c.name&&binds[c.name]===idx&&c.img)
      return {img:c.img,imgFb:c.imgFb,stats:c.stats,cons:c.cons};
  }
  const bi=buildsInfo.get(idx);
  if(bi)return bi;
  const b=buildsAv.get(idx);
  if(b)return {img:b.img,imgFb:b.imgFb,stats:null,cons:null};
  return null;
}

function renderRoster(){
  $('#cpRoster').innerHTML=ROSTER.map((c,i)=>{
    const av=avaFor(i);
    const icon=av?imgTag(av.img,av.imgFb,'cpr-ava')
      :(c.el?`<div class="cp-hex-s">${EL[c.el]||'◆'}</div>`
            :`<div class="cp-hex-s">◆</div>`);
    return `<div class="cp-rtile${i===selIdx?' act':''}" data-i="${i}">
      ${icon}
      <div><div class="nm">${esc(c.name)}</div>
      <div class="sub">${esc(c.elName||'—')} · ${'★'.repeat(+c.rare||0)} · ${esc(c.weapon)}</div></div></div>`;}).join('');
}
$('#cpRoster').addEventListener('click',e=>{
  const t=e.target.closest('.cp-rtile');if(!t)return;
  selIdx=+t.dataset.i;save('selChar',selIdx);renderRoster();renderCard();
});

function renderCard(){
  const c=ROSTER[selIdx];
  if(!c){selIdx=0;return renderCard();}
  const av=avaFor(selIdx);
  const avTag=av?imgTag(av.img,av.imgFb,'cpc-ava'):'';
  const cons=(av&&av.cons!=null)?av.cons:
    (enkaInfo[c.name]&&enkaInfo[c.name].cons!=null?enkaInfo[c.name].cons:null);
  const reg=REGION[c.name]?` · регион: ${esc(REGION[c.name])}`:'';
  $('#cpCard').innerHTML=`
    <div class="cpc-card">
      <div class="cpc-top">
        ${avTag}
        <div>
          <div class="cpc-name">${esc(c.name)}</div>
          <div class="cpc-sub">редкость ${'★'.repeat(+c.rare||0)} · оружие: ${esc(c.weapon)}${reg}</div>
          <div class="cpc-lvl">СОЗВЕЗДИЕ ${cons!=null?('C'+cons):'—'} · ЭЛЕМЕНТ: ${esc((c.elName||'—').toUpperCase())}</div>
        </div>
      </div>
    </div>
    <div class="cpc-cols">
      <div>
        <div class="sec-ttl">Ресурсы прокачки</div>
        <div id="cpRes2"></div>
        <div style="margin:12px 0"><button class="gbtn" id="cpToPlan2">Добавить в план ✚</button></div>
      </div>
      <div class="cpc-stats">
        <div class="row"><span class="k">Редкость</span><span class="v">${'★'.repeat(+c.rare||0)}</span></div>
        <div class="row"><span class="k">Стихия</span><span class="v">${esc(c.elName||'—')}</span></div>
        <div class="row"><span class="k">Оружие</span><span class="v">${esc(c.weapon)}</span></div>
        <div class="row"><span class="k">Планов</span><span class="v" id="statPlans">0</span></div>
        <div class="row"><span class="k">Задач</span><span class="v" id="statTasks">${taskCount()}</span></div>
        <div class="gbar"><i style="width:${Math.min(100,(selIdx+1)/ROSTER.length*100)}%"></i></div>
        ${av&&av.stats?`<div class="sec-ttl" style="margin-top:14px">Статы сборки</div>${radarSVG(av.stats)}`:''}
        ${GUIDE[c.name]?`<div class="sec-ttl" style="margin-top:14px">Рекомендованный билд</div>${reccHTML(c.name,GUIDE[c.name])}`:''}
      </div>
    </div>`;
  const em=charMeta[c.name],ei=enkaInfo[c.name];
  if(em){
    $('#cpLvlCur').value=em.lvl[0];
    $('#cpLvlTgt').value=Math.max(em.lvl[0],em.lvl[1]);
    $('#cpTalCur').value=em.tal[0];
    $('#cpTalTgt').value=Math.max(em.tal[0],em.tal[1]);
  }else if(ei&&ei.lvl){
    $('#cpLvlCur').value=ei.lvl;
    $('#cpLvlTgt').value=Math.max(90,ei.lvl);
    if(ei.tal)$('#cpTalCur').value=Math.min(10,ei.tal);
  }
  const st=document.getElementById('statTasks');
  if(st)st.textContent=taskCount();
  renderCalc();
  $('#cpToPlan2').addEventListener('click',addPlan);
}
function renderCalc(){
  const lc=+$('#cpLvlCur').value,lt=+$('#cpLvlTgt').value,
        tc=+$('#cpTalCur').value,tt=+$('#cpTalTgt').value;
  const box=$('#cpRes2')||$('#cpRes');
  box.innerHTML=calcRes(lc,lt,tc,tt).map(r=>
    `<div class="mrow"><span class="n">${esc(r[0])}</span><span class="c">${r[1].toLocaleString('ru')}</span></div>`).join('');
}
['cpLvlCur','cpLvlTgt','cpTalCur','cpTalTgt'].forEach(id=>{
  document.getElementById(id).addEventListener('input',()=>{
    const c=ROSTER[selIdx];if(!c)return;
    charMeta[c.name]={lvl:[+$('#cpLvlCur').value,+$('#cpLvlTgt').value],
                      tal:[+$('#cpTalCur').value,+$('#cpTalTgt').value]};
    save('charMeta',charMeta);
    renderCalc();
  });
});

/* ================= ПЛАНЫ ПРОКАЧКИ ================= */
let plans=load('plans',[]);
function addPlan(){
  const c=ROSTER[selIdx];if(!c)return;
  const lc=+$('#cpLvlCur').value,lt=+$('#cpLvlTgt').value,
        tc=+$('#cpTalCur').value,tt=+$('#cpTalTgt').value;
  plans.push({name:c.name,lvl:[lc,lt],tal:[tc,tt],res:calcRes(lc,lt,tc,tt),done:{},ts:Date.now()});
  save('plans',plans);renderPlans();
}
function renderPlans(){
  $('#cpPlans').innerHTML=plans.length?plans.map((p,i)=>{
    const total=p.res.length;
    const doneN=p.res.filter((r,ri)=>p.done[ri]).length;
    return `<div class="pl-card">
      <div class="pl-head"><span class="nm">${esc(p.name)} <span class="upd">ур. ${p.lvl[0]}→${p.lvl[1]} · тал. ${p.tal[0]}→${p.tal[1]} · ${doneN}/${total}</span></span>
      <span class="del" data-i="${i}">✕</span></div>
      ${p.res.map((r,ri)=>`<div class="pl-item${p.done[ri]?' ok':''}">
        <span class="cnt">${r[1].toLocaleString('ru')}</span><span class="nmx">${esc(r[0])}</span>
        <span class="pl-dec"><button data-p="${i}" data-r="${ri}">✓</button></span></div>`).join('')}
    </div>`;}).join(''):'<div class="clog-more">Планов нет — выберите персонажа и добавьте.</div>';
  const sp=document.getElementById('statPlans');
  if(sp)sp.textContent=plans.length;
}
$('#cpPlans').addEventListener('click',e=>{
  const del=e.target.closest('.del');
  if(del){plans.splice(+del.dataset.i,1);save('plans',plans);renderPlans();return;}
  const b=e.target.closest('button');
  if(b){const p=plans[+b.dataset.p],ri=+b.dataset.r;
    p.done[ri]=!p.done[ri];save('plans',plans);renderPlans();}
});

/* ================= ENKA: витрина по UID ================= */
const UID=load('uid','737634719');
const binds=load('enkaBinds',{});
const EK=AGENT+'/api/enka';
const CDN='https://enka.network/ui/';
const REPO='https://api.enka.network/api_repo/avatars/latest/';
const EL_MAP={fire:'pyro',water:'hydro',wind:'anemo',electric:'electro',
  electro:'electro',grass:'dendro',ice:'cryo',rock:'geo'};
const EL_RU={pyro:'Пиро',hydro:'Гидро',anemo:'Анемо',electro:'Электро',
  dendro:'Дендро',cryo:'Крио',geo:'Гео'};
let enkaLocRu=null,enkaLocEn=null,avDump=null;
const iconRepo={};

/* ---------- радар статов ---------- */
const RADAR_CAPS=[
  ['НР',40000],['Атака',3000],['Защита',2000],['МС',400],
  ['ШК',100],['КУ',200],['ВЭ',200],['Бонус',100],
];
function finalStats(ch){
  const f=ch.fightPropMap||{};
  const n=k=>+f[k]||0;
  let bonus=0;
  for(let k=40;k<=49;k++){const v=n(k);if(v>bonus)bonus=v;}
  return {hp:n('2000'),atk:n('2001'),def:n('2002'),
    em:n('28'),cr:n('20')*100,cd:n('22')*100,
    er:n('23')*100,bonus:bonus*100};
}
function radarSVG(st){
  const CX=110,CY=110,R=86,N=RADAR_CAPS.length;
  const pt=(i,r)=>{
    const a=Math.PI*2*i/N-Math.PI/2;
    return [CX+r*Math.cos(a),CY+r*Math.sin(a)];
  };
  let web='',lab='',dots='';
  for(let ring=1;ring<=4;ring++){
    const r=R*ring/4;
    web+=`<polygon points="${RADAR_CAPS.map((_,i)=>pt(i,r).join(',')).join(' ')}" class="rd-web"/>`;
  }
  RADAR_CAPS.forEach((c,i)=>{
    const [x,y]=pt(i,R);
    web+=`<line x1="${CX}" y1="${CY}" x2="${x}" y2="${y}" class="rd-web"/>`;
    const [lx,ly]=pt(i,R+14);
    lab+=`<text x="${lx}" y="${ly}" class="rd-lab" text-anchor="middle" dominant-baseline="middle">${esc(c[0])}</text>`;
    const v=Math.min(1,(st[['hp','atk','def','em','cr','cd','er','bonus'][i]]||0)/c[1]);
    const [px,py]=pt(i,R*v);
    dots+=`${px},${py} `;
  });
  const fmt=v=>{
    if(v>=10000)return Math.round(v).toLocaleString('ru');
    if(v>=100)return v.toFixed(0);
    return v.toFixed(1);
  };
  const lines=RADAR_CAPS.map((c,i)=>{
    const key=['hp','atk','def','em','cr','cd','er','bonus'][i];
    const v=st[key]||0;
    return `<div class="rd-row"><span>${esc(c[0])}</span><b>${fmt(v)}</b></div>`;
  }).join('');
  return `<div class="rd-wrap">
    <svg viewBox="0 0 220 220" class="rd-svg">
      ${web}<polygon points="${dots.trim()}" class="rd-fill"/>
      ${lab}
    </svg>
    <div class="rd-stats">${lines}</div>
  </div>`;
}

async function ekJSON(url,fresh){
  const r=await fetch(url,fresh?{cache:'no-store'}:{});
  const d=await r.json().catch(()=>null);
  if(!r.ok||!d||d.ok===false)throw new Error((d&&(d.error||d.err))||('HTTP '+r.status));
  return d;
}
async function ensureLoc(){
  if(enkaLocRu||enkaLocEn)return;
  const raw=await ekJSON(EK+'/loc?lang=ru',false);
  enkaLocRu=(raw&&raw.ru)?raw.ru:null;
  enkaLocEn=(raw&&raw.en)?raw.en:null;
  if(!enkaLocRu&&!enkaLocEn)throw new Error('в локали нет ни ru, ни en');
}
async function ensureDumps(){
  if(avDump)return;
  avDump=await ekJSON(EK+'/dump?file=avatars',false);
}
const tx=h=>{
  if(h===undefined||h===null)return null;
  const k=String(h);
  return (enkaLocRu&&enkaLocRu[k])||(enkaLocEn&&enkaLocEn[k])||
    (enkaLocRu&&enkaLocRu[String(+h+512)])||(enkaLocEn&&enkaLocEn[String(+h+512)])||null;
};
const dumpGet=(m,needle)=>{
  for(const k of Object.keys(m)){
    if(k.toLowerCase()===needle)return m[k];
  }
  return null;
};
function findIcon(m){
  const side=dumpGet(m,'sideiconname')||dumpGet(m,'sideicon');
  const full=dumpGet(m,'iconname')||dumpGet(m,'icon');
  return (side||full||'');
}
const codeName=s=>{
  const m=String(s||'').match(/(?:Side_|Icon_)?([A-Za-z_]+?)(?:\.png)?$/i);
  return m?m[1]:'';
};
const cleanIcon=s=>String(s||'')
  .replace(/^\//,'').replace(/^ui\//i,'').replace(/^\/+/,'')
  .replace(/\.png$/i,'');
function parseEl(m,repoRec){
  const raw=String(dumpGet(m,'costelemtype')||dumpGet(m,'elementtype')||
    (repoRec&&repoRec.el)||'').replace(/^ELEMENT_/,'').replace(/^COST_ELEM_/i,'')
    .toLowerCase();
  return EL_MAP[raw]||raw;
}
function parseRar(m,repoRec){
  const q=dumpGet(m,'qualitytype')||(repoRec&&repoRec.rare);
  return (typeof q==='number')?q:
    ({QUALITY_ORANGE:5,QUALITY_PURPLE:4,QUALITY_BLUE:3,QUALITY_GREEN:2}[q]||0);
}
async function ensureIcons(list){
  const need=list.filter(ch=>{
    const m=(avDump&&avDump[String(ch.avatarId)])||{};
    return !findIcon(m)&&!iconRepo[ch.avatarId];
  });
  if(!need.length)return;
  await Promise.all(need.map(async ch=>{
    try{
      const r=await fetch(REPO+ch.avatarId+'/data.json');
      const d=r.ok?await r.json():null;
      if(!d)return;
      const rawEl=String(d.CostElemType||d.ElementType||'')
        .replace(/^ELEMENT_/,'').replace(/^COST_ELEM_/i,'').toLowerCase();
      iconRepo[ch.avatarId]={
        icon:cleanIcon(d.SideIconName||d.sideIconName||d.IconName||d.iconName||''),
        el:EL_MAP[rawEl]||rawEl,
        rare:(typeof d.QualityType==='number')?d.QualityType:0,
      };
    }catch(e){}
  }));
}
/* портрет любого персонажа по avatarId: дамп → репозиторий */
function iconForId(id){
  const meta=(avDump&&avDump[String(id)])||{};
  const ic=cleanIcon(findIcon(meta))||(iconRepo[id]&&iconRepo[id].icon)||'';
  if(!ic)return null;
  return {
    img:EK+'/asset?path='+encodeURIComponent(ic+'.png'),
    imgFb:CDN+encodeURIComponent(ic+'.png'),
  };
}

function charInfo(ch){
  const m=(avDump&&avDump[String(ch.avatarId)])||{};
  const fix=ID_FIX[String(ch.avatarId)]||null;
  const rec=iconRepo[ch.avatarId]||null;
  const ic=cleanIcon(findIcon(m))||(rec&&rec.icon)||'';
  const cod=codeName(findIcon(m))||(rec&&rec.icon?codeName(rec.icon):'');
  const codKey=cod?String(cod).toLowerCase():'';
  let name=tx(m.NameTextMapHash!=null?m.NameTextMapHash:m.nameTextMapHash)||null;
  let viaFix=false;
  if(!name&&fix){name=fix.name;viaFix=true;}
  /* CODE_FIX срабатывает даже если локаль дала неверное имя */
  if(!viaFix&&!fix&&codKey&&CODE_FIX[codKey]&&matchChar(name||'')<0){
    name=CODE_FIX[codKey];viaFix=true;
  }
  const el=parseEl(m,rec)||(fix?fix.el:'');
  const q=dumpGet(m,'qualitytype');
  let rar=(typeof q==='number')?q:
    ({QUALITY_ORANGE:5,QUALITY_PURPLE:4,QUALITY_BLUE:3,QUALITY_GREEN:2}[q]||0);
  if(!rar&&rec&&rec.rare)rar=rec.rare;
  if(!rar&&fix)rar=fix.rare||5;
  const p=ch.propMap||{};
  let lvl='?';
  if(p['4001']){
    let lv=parseFloat(p['4001'].val)||0;
    if(lv>200)lv=lv/100;
    lvl=Math.max(1,Math.round(lv));
  }
  const cons=(ch.talentIdList||[]).length;
  const talMap=ch.skillLevelMap||{};
  const tal=Object.values(talMap).length?
    Math.max(...Object.values(talMap).map(v=>+v||0)):'?';
  const equips=ch.equipList||[];
  const wp=equips.find(e=>e.flat&&e.flat.itemType==='ITEM_TYPE_WEAPON');
  let wpTxt='';
  if(wp&&wp.flat){
    wpTxt=(tx(wp.flat.nameTextMapHash)||'оружие')+
      ' · ур. '+((wp.weapon&&wp.weapon.level)||'?')+
      (wp.weapon&&wp.weapon.affixMap?' · R'+Math.max(...Object.values(wp.weapon.affixMap)):'');
  }
  const sets={};
  equips.filter(e=>e.flat&&e.flat.itemType==='ITEM_TYPE_RELIQUARY').forEach(a=>{
    const sn=a.flat.setNameTextMapHash;
    if(sn!=null)sets[sn]=(sets[sn]||0)+1;
  });
  const setTxt=Object.entries(sets).filter(([,n])=>n>=2)
    .map(([h,n])=>(tx(h)||'сет')+' ×'+n).join(' · ');
  const fname=ic?ic+'.png':'';
  return {name,el,rar,lvl,tal,cons,wpTxt,setTxt,
    img:fname?EK+'/asset?path='+encodeURIComponent(fname):'',
    imgFb:fname?CDN+encodeURIComponent(fname):'',
    ic,cod,viaFix,
    stats:finalStats(ch),
    dumpHash:(m.NameTextMapHash!=null?m.NameTextMapHash:m.nameTextMapHash),
    inDump:!!Object.keys(m).length};
}

function appendUnknown(c){
  if(!c.name)return false;
  const n=normName(c.name);
  if(ALIAS[n])return false;
  if(ROSTER.some(ch=>normName(ch.name)===n))return false;
  ROSTER.push({name:c.name,el:c.el||'',elName:EL_RU[c.el]||'—',
    rare:String(c.rar||4),weapon:'—',extra:true});
  extraChars.push({name:c.name,el:c.el||'',rare:c.rar||4});
  return true;
}

function autoBind(infos){
  let changed=false,auto=0;
  infos.forEach(c=>{
    if(!c.name)return;
    /* код иконки — самый надёжный ключ привязки */
    const ck=c.cod?String(c.cod).toLowerCase():'';
    if(ck&&CODE_FIX[ck]){
      const j=matchChar(CODE_FIX[ck]);
      if(j>=0){
        if(binds[c.name]!==j){binds[c.name]=j;changed=true;}
        auto++;return;
      }
    }
    const idx=matchChar(c.name);
    if(idx<0)return;
    if(binds[c.name]!==idx){binds[c.name]=idx;changed=true;}
    auto++;
  });
  if(changed)save('enkaBinds',binds);
  return auto;
}

async function loadEnka(force){
  const prof=$('#enkProfile'),rows=$('#enkRows');
  prof.textContent='загрузка витрины…';
  try{
    const data=await ekJSON(EK+'/profile?uid='+encodeURIComponent(UID)+(force?'&refresh=1':''),true);
    let locOk=true,dumpOk=true;
    try{await ensureLoc();}catch(e){locOk=false;enkaLocRu=enkaLocEn=null;}
    try{await ensureDumps();}catch(e){dumpOk=false;avDump=null;}
    if(!locOk)pushClog('Локализация Enka не загрузилась — имена будут как ID');
    if(!dumpOk)pushClog('Дамп avatars.json не загрузился — без имён, стихий и звёзд');
    const pi=data.playerInfo||{};
    prof.textContent=[
      'Ник: '+(pi.nickname||'—'),'AR '+(pi.level||'—'),'мир '+(pi.worldLevel||'—'),
      'достижения '+(pi.finishAchievementNum!=null?pi.finishAchievementNum:(pi.finishAchievementCount||0)),
      'Бездна '+((pi.towerFloorIndex||0)+'-'+(pi.towerLevelIndex||0)),
      'UID '+(pi.uid||UID),
      'справочники: '+(locOk?'локаль ✓':'локаль ✕')+' / '+(dumpOk?'дамп ✓':'дамп ✕')
    ].join(' · ');
    const list=data.avatarInfoList||[];
    if(!list.length){
      rows.innerHTML='<div class="clog-more">Витрина пуста: в игре не открыт показ персонажей в профиле.</div>';
      return;
    }
    if(dumpOk)await ensureIcons(list);
    lastInfos=list.map(charInfo);
    lastInfos.forEach(c=>{
      if(c.viaFix)pushClog('ID из справочника: '+c.name);
    });
    let appended=0;
    lastInfos.forEach(c=>{if(appendUnknown(c))appended++;});
    if(appended)save('enkaChars',extraChars);
    const autoN=autoBind(lastInfos);
    if(appended)pushClog('Ростер дополнен из витрины: '+appended);
    if(autoN)pushClog('Автопривязка к ростеру: '+autoN+' персонажей');
    let eiChanged=false;
    lastInfos.forEach(c=>{
      if(c.name&&c.lvl!=='?'){enkaInfo[c.name]={lvl:c.lvl,cons:c.cons,tal:c.tal};eiChanged=true;}
    });
    if(eiChanged)save('enkaInfo',enkaInfo);
    lastInfos.forEach((c,i)=>{
      if(!c.name){
        pushClog('Не распознан ID '+list[i].avatarId+
          (c.cod?(' — код персонажа: '+c.cod):'')+' — '+
          (c.inDump?('hash '+c.dumpHash+' не найден в локали'):'нет в дампе avatars.json'));
      }
    });
    rows.innerHTML=lastInfos.map((c,i)=>{
      const stars=c.rar?'★'.repeat(c.rar):'☆☆☆☆☆';
      const bound=c.name?binds[c.name]:undefined;
      return `<div class="enk-row" data-i="${i}">
        ${imgTag(c.img,c.imgFb,'enk-ava')}
        <span class="enk-star">${stars}</span>
        <span class="enk-name">${esc(c.name||('ID '+list[i].avatarId+(c.cod?(' · код '+c.cod):'')))}</span>
        <span class="enk-sub">C${c.cons} · ур. ${c.lvl} · ${esc(EL_RU[c.el]||'—')}${c.wpTxt?' · '+esc(c.wpTxt):''}${c.setTxt?' · '+esc(c.setTxt):''}${bound!=null?' · <span class="enk-bound">ростер: '+esc(ROSTER[bound]?ROSTER[bound].name:'')+'</span>':''}</span>
        <select class="enk-sel" data-i="${i}">
          <option value="">— привязать вручную —</option>
          ${ROSTER.map((cc,ci)=>`<option value="${ci}"${bound==ci?' selected':''}>${esc(cc.name)}</option>`).join('')}
        </select></div>`;}).join('');
    rows.querySelectorAll('.enk-sel').forEach(s=>s.addEventListener('change',()=>{
      const c=lastInfos[+s.dataset.i];if(!c)return;
      const key=c.name||('ID '+list[+s.dataset.i].avatarId);
      if(s.value==='')delete binds[key];else binds[key]=+s.value;
      save('enkaBinds',binds);renderRoster();
    }));
    pushClog('Витрина Enka обновлена ('+list.length+' персонажей)');
    renderRoster();
    renderCard();
  }catch(e){
    prof.textContent='ДЕМО: агент или Enka недоступны ('+(e.message||'сеть')+')';
    rows.innerHTML='';
  }
}

/* ---------- СБОРКИ // ENKA ---------- */
async function loadBuilds(){
  const box=document.getElementById('buildRows');
  if(!box)return;
  box.innerHTML='<div class="clog-more">загрузка сборок…</div>';
  try{
    if(!avDump){try{await ensureDumps();}catch(e){}}
    try{await ensureLoc();}catch(e){}
    const d=await ekJSON(EK+'/builds',false);
    const m=d.builds||{};
    const ids=Object.keys(m).filter(k=>Array.isArray(m[k])&&m[k].length);
    if(!ids.length){
      box.innerHTML='<div class="clog-more">Сборок нет — сохрани хоть одну в редакторе Enka.</div>';
      pushClog('Сборки Enka: пусто (hoyo '+(d.hoyo||'?')+')');
      return;
    }
    const charName=id=>{
      const fix=ID_FIX[String(id)];
      const meta=(avDump&&avDump[String(id)])||{};
      const h=meta.NameTextMapHash!=null?meta.NameTextMapHash:meta.nameTextMapHash;
      const nm=(tx(h)||null)||(fix&&fix.name);
      if(nm)return nm;
      const cod=codeName(findIcon(meta));
      if(cod&&CODE_FIX[String(cod).toLowerCase()])return CODE_FIX[String(cod).toLowerCase()];
      return 'ID '+id+(cod?(' · код '+cod):'');
    };
    buildsAv.clear();
    buildsInfo.clear();
    let total=0,parsed=0;
    ids.forEach(k=>{total+=m[k].length;});
    pushClog('Сборки Enka: '+total+' у '+ids.length+' персонажей (hoyo '+(d.hoyo||'?')+')');
    ids.sort((a,b)=>charName(a).localeCompare(charName(b),'ru'));
    box.innerHTML=ids.map(id=>{
      const arr=m[id].slice().sort((x,y)=>(+x.order||0)-(+y.order||0));
      const ic=iconForId(id);
      const nm=charName(id);
      const idx=matchChar(nm);
      /* разбираем avatar_data каждой сборки: оружие, сеты, статы, созвездие */
      let bi=null,cons=null;
      arr.forEach(b=>{
        const ad=b.avatar_data;
        if(ad&&typeof ad==='object'){
          try{
            const ci=charInfo(ad);
            b._ci=ci;parsed++;
            if(ci.cons!=null&&ci.cons>0)cons=Math.max(cons||0,ci.cons);
            if(!bi){
              bi={img:(ic&&ic.img)?ic.img:ci.img,
                  imgFb:(ic&&ic.img)?ic.imgFb:ci.imgFb,
                  stats:ci.stats,cons:ci.cons,
                  wpTxt:ci.wpTxt,setTxt:ci.setTxt,
                  lvl:ci.lvl,tal:ci.tal};
            }
          }catch(e){}
        }
      });
      if(idx>=0&&bi)buildsInfo.set(idx,bi);
      if(idx>=0&&ic)buildsAv.set(idx,ic);
      if(idx>=0&&bi&&bi.lvl&&bi.lvl!=='?'&&!enkaInfo[nm]){
        enkaInfo[nm]={lvl:bi.lvl,cons:bi.cons,tal:bi.tal};
        save('enkaInfo',enkaInfo);
      }
      return `<div class="pl-card">
        <div class="pl-head"><span class="pl-avw">${ic?imgTag(ic.img,ic.imgFb,'pl-ava'):''}</span>
          <span class="nm">${esc(nm)}${cons?(' · C'+cons):''}
          <span class="upd">${arr.length} сборок</span></span></div>
        ${arr.map(b=>{
          const bn=(typeof b.name==='number')
            ?(tx(b.name)||('сборка '+(b.id||'')))
            :(b.name||('сборка '+(b.id||'')));
          const ci=b._ci;
          const eq=(ci&&(ci.wpTxt||ci.setTxt))
            ?`<span class="pl-eq">${esc(ci.wpTxt||'—')}${ci.setTxt?' · '+esc(ci.setTxt):''}</span>`
            :'';
          return `<div class="pl-item"><span class="nmx">${esc(String(bn))}${b.live?' · live':''}${eq}</span></div>`;
        }).join('')}
      </div>`;
    }).join('');
    if(parsed)pushClog('Разобрано сборок: '+parsed+'/'+total+
      ' (оружие, сеты, статы — из avatar_data)');
    renderRoster();
    renderCard();
  }catch(e){
    box.innerHTML='<div class="clog-more">Сборки недоступны: '+esc(e.message||'сеть')+'</div>';
    pushClog('Сборки Enka: ошибка — '+(e.message||'сеть'));
  }
}

$('#enkRefresh').addEventListener('click',()=>{loadEnka(true);loadBuilds();});

/* ================= ЖУРНАЛ ================= */
let clog=load('clog',[]);
function pushClog(msg){
  clog.unshift({ts:Date.now(),msg});
  clog=clog.slice(0,50);save('clog',clog);renderClog();
}
function renderClog(){
  const shown=clog.slice(0,8);
  $('#clogRows').innerHTML=shown.map(c=>
    `<div class="clog-row"><span class="ts">${new Date(c.ts).toLocaleString('ru')}</span><span>${esc(c.msg)}</span></div>`).join('');
  $('#clogMore').textContent=clog.length>8?'…и ещё '+(clog.length-8)+' записей':'';
}

/* ================= ГЛОБАЛЬНЫЙ TODO ================= */
let todo=load('todo',[]);
function renderTodo(){
  $('#todoRows').innerHTML=todo.length?todo.map((t,i)=>
    `<div class="todo-row"><span>${esc(t.text)}</span><b>${t.done?'✓':'—'}</b></div>`).join('')
    :'<div class="clog-more">Пусто.</div>';
}
$('#todoRows').addEventListener('click',e=>{
  const r=e.target.closest('.todo-row');if(!r)return;
  const i=[...$('#todoRows').children].indexOf(r);
  if(!todo[i])return;
  todo[i].done=!todo[i].done;save('todo',todo);renderTodo();
});
function syncTodoFromPlans(){
  const names=plans.map(p=>p.name+' (прокачка)');
  const have=new Set(todo.map(t=>t.src));
  names.forEach(n=>{if(!have.has(n))todo.push({text:n,done:false,src:n});});
  save('todo',todo);renderTodo();
}

/* ================= ИНИЦИАЛИЗАЦИЯ ================= */
renderRoster();renderCard();renderPlans();renderTodo();renderClog();
syncTodoFromPlans();
pushClog('Сессия запущена · тема: '+(document.body.dataset.theme||'gilded'));
loadEnka();
loadBuilds();
})();
