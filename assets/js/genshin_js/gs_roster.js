'use strict';
/* ============================================================
   TABLO · gs_roster.js — привязка имён и итоговый ростер:
   ID_FIX (avatarId), CODE_FIX (код иконки), алиасы,
   matchChar, ROSTER с дедупликацией
   v6.4: иконка ТИПА оружия в строке ростера
   ============================================================ */
(function(){
const S=TABLO_GS.state;
const $=TABLO_GS.$;

/* ---------- иконка типа оружия (общая с карточкой) ----------
   Цепочка путей: assets/img/ → assets/data/gi/type/type-* →
   assets/data/gi/type/*. Найдётся в любом из трёх мест. */
if(!TABLO_GS.WTYPE_SLUG){
  TABLO_GS.WTYPE_SLUG={
    'одноручный меч':'sword','двуручный меч':'claymore',
    'копьё':'polearm','катализатор':'catalyst','лук':'bow',
  };
}
if(!TABLO_GS.wtag){
  TABLO_GS.wtag=function(weapon,cls){
    const slug=TABLO_GS.WTYPE_SLUG[String(weapon||'').toLowerCase()
      .replace(/\s+/g,' ').trim()];
    if(!slug)return '';
    const chain=[
      'assets/img/type-'+slug+'.png',
      'assets/data/gi/type/type-'+slug+'.png',
      'assets/data/gi/type/'+slug+'.png'
    ];
    return `<img class="${cls||'gi-wicon'}" src="${chain[0]}" alt="" loading="lazy"`+
      ` data-ci="0" data-chain="${TABLO_GS.esc(chain.join('|'))}"`+
      ` onerror="const c=this.dataset.chain.split('|');const i=(+this.dataset.ci||0)+1;this.dataset.ci=i;if(c[i])this.src=c[i];else this.remove()">`;
  };
}

/* локальный справочник: персонажи, которых не знает локализация Enka.
   У путешественника стихию не вписываем — дамп отдаёт текущую. */
TABLO_GS.ID_FIX={
  '10000005':{name:'Путешественник',weapon:'Одноручный меч',rare:5},
  '10000007':{name:'Путешественник',weapon:'Одноручный меч',rare:5},
  '10000130':{name:'Линнея',el:'geo',weapon:'Лук',rare:5},
  '10000132':{name:'Прюн',el:'anemo',weapon:'Катализатор',rare:4},
  '10000148':{name:'Алеша',el:'cryo',weapon:'Копьё',rare:4},
  '10000125':{name:'Коломбина',el:'hydro',weapon:'Катализатор',rare:5},
  '10000127':{name:'Иллуга',el:'geo',weapon:'Копьё',rare:4},
  '10000137':{name:'Валерий',el:'electro',weapon:'Одноручный меч',rare:4},
};

/* привязка по внутреннему коду иконки (UI_AvatarIcon_Side_X → X).
   Для Алеши вписаны оба варианта кода — правильный совпадёт с дампом */
TABLO_GS.CODE_FIX={
  'aino':'Айно',
  'gaming':'Ка Мин',
  'illuga':'Иллуга',
  'valeriy':'Валерий',
  'columbina':'Коломбина',
  'alesha':'Алеша',
  'alneha':'Алеша',
  'prune':'Прюн',
  'linnea':'Линнея',
};

/* регионы новичков — для сверки гайдов */
TABLO_GS.REGION={
  'Прюн':'Мондштадт','Алеша':'Снежная','Иллуга':'Нод-Край',
  'Валерий':'Снежная','Коломбина':'Нод-Край','Линнея':'—',
};

/* ---------- итоговый ростер: статика + добавленные из витрины ---------- */
const _norm0=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').trim();
S.roster=(TABLO_GS.CHARS||[]).slice();
S.extraChars=TABLO_GS.load('enkaChars',[]).filter(x=>{
  const n=_norm0(x&&x.name);
  return n&&!S.roster.some(c=>_norm0(c.name)===n);
});
S.extraChars.forEach(x=>{
  S.roster.push({name:x.name,el:x.el||'',elName:'',
    rare:String(x.rare||4),weapon:'—',extra:true});
});
/* дедупликация: одно имя — одна карточка */
(function(){
  const seen=new Set();
  S.roster=S.roster.filter(c=>{
    const n=_norm0(c.name);
    if(!n||seen.has(n))return false;
    seen.add(n);return true;
  });
})();

/* алиасы: как Enka/локаль может назвать то, что в ростере иначе */
TABLO_GS.ALIAS={
  'сянлин':'Сян Лин','сян лин':'Сян Лин',
  'син ян':'Синь Янь','синянь':'Синь Янь',
  'чун юнь':'Чун Юнь','чунюнь':'Чун Юнь',
  'нин гуан':'Нин Гуан','нингуан':'Нин Гуан',
  'е лань':'Е Лань','елань':'Е Лань',
  'син цю':'Син Цю','синцю':'Син Цю',
  'райден':'Райдэн Сёгун','райдэн':'Райдэн Сёгун',
  'райден сегун':'Райдэн Сёгун',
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

TABLO_GS.normName=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').trim();

TABLO_GS.matchChar=function(name){
  const n=TABLO_GS.normName(name);
  if(!n)return -1;
  let i=S.roster.findIndex(c=>TABLO_GS.normName(c.name)===n);
  if(i>=0)return i;
  if(TABLO_GS.ALIAS[n])return S.roster.findIndex(c=>c.name===TABLO_GS.ALIAS[n]);
  /* нечёткий поиск только для длинных имён: «айно» не сцепится с «сайно» */
  i=S.roster.findIndex(c=>{const cn=TABLO_GS.normName(c.name);
    return n.length>=5&&cn.length>=5&&(n.includes(cn)||cn.includes(n));});
  return i;
};

if(S.selIdx>=S.roster.length)S.selIdx=0;

/* ---------- отрисовка ростера (разметка из оригинала) ---------- */
TABLO_GS.renderRoster=function(){
  const box=$('.cpRoster')||document.getElementById('cpRoster');
  if(!box)return;
  box.innerHTML=S.roster.map((c,i)=>{
    const av=typeof TABLO_GS.avaFor==='function'?TABLO_GS.avaFor(i):null;
    const icon=av?TABLO_GS.imgTag(av.img,av.imgFb,'cpr-ava')
      :(c.el?`<div class="cp-hex-s">${(TABLO_GS.EL&&TABLO_GS.EL[c.el])||'◆'}</div>`
            :`<div class="cp-hex-s">◆</div>`);
    const wicon=TABLO_GS.wtag(c.weapon,'cpr-wicon');
    return `<div class="cp-rtile${i===S.selIdx?' act':''}" data-i="${i}">
      ${icon}
      <div><div class="nm">${TABLO_GS.esc(c.name)}</div>
      <div class="sub">${TABLO_GS.esc(c.elName||'—')} · ${'★'.repeat(+c.rare||0)} · ${wicon}${TABLO_GS.esc(c.weapon)}</div></div></div>`;}).join('');
};
const rsBox=$('.cpRoster')||document.getElementById('cpRoster');
if(rsBox)rsBox.addEventListener('click',e=>{
  const t=e.target.closest('.cp-rtile');if(!t)return;
  S.selIdx=+t.dataset.i;TABLO_GS.save('selChar',S.selIdx);
  TABLO_GS.renderRoster();TABLO_GS.renderCard();
});
})();
