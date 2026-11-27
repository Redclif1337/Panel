'use strict';
/* ============================================================
   TABLO · gs_calc.js — калькулятор ресурсов прокачки:
   уровни 1–90 (официальная таблица опыта), 90–100 через
   Блуждающую удачу (1 шт. до 95, +2 до 100), таланты по трём
   навыкам (Атака / Навык / Взрыв стихий), возвышение, планы.
   Конкретные материалы — из gs_mats.js (TABLO_GS.MATS);
   незаполненные показываются как «не задано», не выдумываются.
   Мора за книжки = опыт ÷ 5.
   ============================================================ */
(function(){
const S=TABLO_GS.state;
const esc=TABLO_GS.esc;
const num=v=>{const n=parseInt(v,10);return isFinite(n)?n:0};

const TAL_NAMES=['Атака','Навык','Взрыв стихий'];
const UNSET='не задано (gs_mats.js)';

/* ---------- память уровней ---------- */
TABLO_GS.metaOf=function(name){
  const m=S.charMeta[name]||null;
  const out={lvl:[1,90],tal:[[1,8],[1,8],[1,8]]};
  if(m){
    if(Array.isArray(m.lvl)&&m.lvl.length===2)out.lvl=[num(m.lvl[0]),num(m.lvl[1])];
    if(Array.isArray(m.tal)){
      if(m.tal.length===2&&typeof m.tal[0]==='number'){
        const c=num(m.tal[0])||1,t=num(m.tal[1])||1;
        out.tal=[[c,t],[c,t],[c,t]];
      }else if(m.tal.length===3){
        out.tal=m.tal.map(p=>Array.isArray(p)?[num(p[0])||1,num(p[1])||1]:[1,8]);
      }
    }
  }
  return out;
};
TABLO_GS.saveMeta=function(name,m){
  S.charMeta[name]=m;
  TABLO_GS.save('charMeta',S.charMeta);
};

/* ---------- суммарный опыт до уровня L (официальные значения) ---------- */
const EXP_TOTAL=[
0,0,1000,2325,4025,6175,8800,11950,15675,20025,25025,
30725,37175,44400,52450,61375,71200,81950,93675,106400,120175,
135050,151850,169850,189100,209650,231525,254775,279425,305525,333100,
362200,392850,425100,458975,494525,531775,570750,611500,654075,698500,
744800,795425,848125,902900,959800,1018875,1080150,1143675,1209475,1277600,
1348075,1424575,1503625,1585275,1669550,1756500,1846150,1938550,2033725,2131725,
2232600,2341550,2453600,2568775,2687100,2808625,2933400,3061475,3192875,3327650,
3465825,3614525,3766900,3922975,4082800,4246400,4413825,4585125,4760350,4939525,
5122700,5338925,5581950,5855050,6161850,6506450,6893400,7327825,7815450,8362650
];
TABLO_GS.expTo=lvl=>{
  const L=Math.max(1,Math.min(num(lvl),90));
  return EXP_TOTAL[L]||0;
};

/* 91–100: книжки и мора не тратятся, нужна Блуждающая удача
   (1 шт. на 90→95, ещё 2 на 95→100 — всего 3) */
TABLO_GS.fortunaFor=tgt=>num(tgt)<=90?0:(num(tgt)>=100?3:1);

/* ---------- материалы ---------- */
const GEMS={
  pyro:'Агат Агнидус',hydro:'Лазурит Варунада',anemo:'Бирюза Вайрада',
  electro:'Аметист Ваджрада',dendro:'Изумруд Нагадуса',
  cryo:'Нефрит Шивады',geo:'Топаз Против Судьбы'
};
const GEM_TIER=['осколок','фрагмент','кусок','драгоценный камень'];

/* фазы возвышения */
const ASC=[
  {t:20,mora:20000, gem:0,boss:0, low:3, mid:0, high:0, loc:3},
  {t:40,mora:40000, gem:1,boss:2, low:15,mid:0, high:0, loc:10},
  {t:50,mora:60000, gem:2,boss:4, low:0, mid:12,high:0, loc:20},
  {t:60,mora:80000, gem:3,boss:8, low:0, mid:18,high:0, loc:30},
  {t:70,mora:100000,gem:4,boss:12,low:0, mid:0, high:12,loc:45},
  {t:80,mora:120000,gem:5,boss:20,low:0, mid:0, high:24,loc:60}
];

/* таланты: стоимость уровня l (на один навык) */
const TAL_BY_L={
  2: {t:3, g:0, p:0, low:6, mid:0, high:0, wk:0,crown:0,mora:12500},
  3: {t:0, g:2, p:0, low:0, mid:3, high:0, wk:0,crown:0,mora:17500},
  4: {t:0, g:4, p:0, low:0, mid:4, high:0, wk:0,crown:0,mora:25000},
  5: {t:0, g:6, p:0, low:0, mid:6, high:0, wk:0,crown:0,mora:30000},
  6: {t:0, g:9, p:0, low:0, mid:9, high:0, wk:0,crown:0,mora:37500},
  7: {t:0, g:0, p:4, low:0, mid:0, high:4, wk:1,crown:0,mora:120000},
  8: {t:0, g:0, p:6, low:0, mid:0, high:6, wk:1,crown:0,mora:260000},
  9: {t:0, g:0, p:12,low:0, mid:0, high:9, wk:2,crown:0,mora:450000},
  10:{t:0, g:0, p:16,low:0, mid:0, high:12,wk:2,crown:1,mora:700000}
};

/* ---------- расчёт ресурсов: массив [имя, количество] ---------- */
TABLO_GS.calcRes=function(name){
  const meta=TABLO_GS.metaOf(name);
  const idx=TABLO_GS.matchChar(name);
  const ch=S.roster[idx>=0?idx:S.selIdx]||{rare:'5',el:''};
  const M=(TABLO_GS.MATS&&TABLO_GS.MATS[name])||{};
  const lvlCur=Math.max(1,num(meta.lvl[0]));
  const lvlTgt=Math.max(1,num(meta.lvl[1]));
  const res=[];
  const push=(label,qty)=>{if(qty>0)res.push([label,qty])};

  /* уровни 1–90 */
  const L0=Math.min(90,lvlCur),L1=Math.min(90,lvlTgt);
  if(L1>L0){
    const expNeed=EXP_TOTAL[L1]-EXP_TOTAL[L0];
    push('Книга опыта героя (Слава героя)',Math.ceil(expNeed/20000));
    push('Мора (уровни)',Math.ceil(expNeed/5));
    const crossed=ASC.filter(a=>a.t>=L0&&a.t<L1);
    const gem=[0,0,0,0];
    let boss=0,loc=0,low=0,mid=0,high=0,ascMora=0;
    crossed.forEach(a=>{
      if(a.gem)gem[a.gem-1]++;
      boss+=a.boss;loc+=a.loc;
      low+=a.low;mid+=a.mid;high+=a.high;ascMora+=a.mora;
    });
    push('Мора (возвышение)',ascMora);
    const gemName=GEMS[ch.el]||'Самоцвет стихии';
    gem.forEach((n,i)=>push(`${gemName} — ${GEM_TIER[i]}`,n));
    push(M.wb||`Материал мирового босса — ${UNSET}`,boss);
    push(M.sp||`Диковина региона — ${UNSET}`,loc);
    push(M.cm&&M.cm[0]||`Обычный дроп, серый — ${UNSET}`,low);
    push(M.cm&&M.cm[1]||`Обычный дроп, синий — ${UNSET}`,mid);
    push(M.cm&&M.cm[2]||`Обычный дроп, фиолет — ${UNSET}`,high);
  }

  /* уровни 91–100 */
  push('Блуждающая удача',TABLO_GS.fortunaFor(lvlTgt));

  /* таланты: каждый из трёх — по своей паре [cur,tgt] */
  const acc={t:0,g:0,p:0,low:0,mid:0,high:0,wk:0,crown:0,mora:0};
  let anyTals=false;
  (meta.tal||[]).forEach(pair=>{
    const cur=Math.max(1,Math.min(10,num(pair[0])));
    const tgt=Math.max(1,Math.min(10,num(pair[1])));
    if(tgt<=cur)return;
    anyTals=true;
    for(let l=cur+1;l<=tgt;l++){
      const row=TAL_BY_L[l];
      if(!row)continue;
      acc.t+=row.t;acc.g+=row.g;acc.p+=row.p;
      acc.low+=row.low;acc.mid+=row.mid;acc.high+=row.high;
      acc.wk+=row.wk;acc.crown+=row.crown;acc.mora+=row.mora;
    }
  });
  if(anyTals){
    const bk=M.bk||null;
    push(bk?`Учения о ${bk}`:`Учения (2★) — ${UNSET}`,acc.t);
    push(bk?`Указания о ${bk}`:`Указания (3★) — ${UNSET}`,acc.g);
    push(bk?`Философия о ${bk}`:`Философия (4★) — ${UNSET}`,acc.p);
    push(M.ed&&M.ed[0]||`Дроп элитников, серый — ${UNSET}`,acc.low);
    push(M.ed&&M.ed[1]||`Дроп элитников, синий — ${UNSET}`,acc.mid);
    push(M.ed&&M.ed[2]||`Дроп элитников, фиолет — ${UNSET}`,acc.high);
    push(M.wk||`Материал еженедельного босса — ${UNSET}`,acc.wk);
    push('Корона прозрения',acc.crown);
    push('Мора (таланты)',acc.mora);
  }
  return res;
};

/* ---------- рендер калькулятора на карточке ---------- */
TABLO_GS.renderCalc=function(){
  const c=S.roster[S.selIdx];if(!c)return;
  const box=document.getElementById('cpRes2');
  if(!box)return;
  const g=id=>document.getElementById(id);

  /* если памяти ещё нет — предзаполняем из данных Enka */
  if(!S.charMeta[c.name]){
    const ei=S.enkaInfo[c.name];
    TABLO_GS.saveMeta(c.name,{
      lvl:[(ei&&ei.lvl)||1,Math.max(90,(ei&&ei.lvl)||90)],
      tal:[[1,8],[1,8],[1,8]].map(p=>{
        const t=Math.min(10,(ei&&ei.tal)||8);
        return [t,Math.max(t,8)];
      })
    });
  }

  const meta=TABLO_GS.metaOf(c.name);
  const lc=num(g('cpLvlCur')&&g('cpLvlCur').value)||1;
  const lt=num(g('cpLvlTgt')&&g('cpLvlTgt').value)||90;
  const pairs=TAL_NAMES.map((_,i)=>{
    const cur=num(g('cpTal'+(i+1)+'Cur')&&g('cpTal'+(i+1)+'Cur').value)||1;
    const tgt=num(g('cpTal'+(i+1)+'Tgt')&&g('cpTal'+(i+1)+'Tgt').value)||8;
    return [cur,Math.max(cur,Math.min(10,tgt))];
  });
  TABLO_GS.saveMeta(c.name,{lvl:[lc,Math.max(lc,lt)],tal:pairs});

  const res=TABLO_GS.calcRes(c.name);
  box.innerHTML=res.length?res.map(r=>
    `<div class="mrow"><span class="n">${esc(r[0])}</span><span class="c">${r[1].toLocaleString('ru')}</span></div>`).join('')
    :'<div class="clog-more">Уровни и таланты совпадают — прокачивать нечего.</div>';
  const sp=document.getElementById('statPlans');
  if(sp)sp.textContent=S.plans.length;
};

/* слушатели: делегирование на документе — поля карточки
   пересоздаются при каждом рендере */
const CALC_IDS=['cpLvlCur','cpLvlTgt',
  'cpTal1Cur','cpTal1Tgt',
  'cpTal2Cur','cpTal2Tgt',
  'cpTal3Cur','cpTal3Tgt'];
document.addEventListener('input',e=>{
  if(CALC_IDS.includes(e.target.id||''))TABLO_GS.renderCalc();
});

/* ---------- планы прокачки ---------- */
TABLO_GS.addPlan=function(){
  const c=S.roster[S.selIdx];if(!c)return;
  const meta=TABLO_GS.metaOf(c.name);
  S.plans.push({
    name:c.name,
    lvl:[meta.lvl[0],meta.lvl[1]],
    tal:meta.tal.map(p=>p.slice()),
    res:TABLO_GS.calcRes(c.name),
    done:{},ts:Date.now()
  });
  TABLO_GS.save('plans',S.plans);
  TABLO_GS.renderPlans();
  if(typeof TABLO_GS.syncTodoFromPlans==='function')TABLO_GS.syncTodoFromPlans();
};

const talShort=arr=>{
  const cur=arr.map(p=>p[0]).join('/'),tgt=arr.map(p=>p[1]).join('/');
  return cur+'→'+tgt;
};

TABLO_GS.renderPlans=function(){
  const box=document.getElementById('cpPlans');
  if(!box)return;
  box.innerHTML=S.plans.length?S.plans.map((p,i)=>{
    const total=p.res.length;
    const doneN=p.res.filter((r,ri)=>p.done[ri]).length;
    const talTxt=Array.isArray(p.tal)&&Array.isArray(p.tal[0])?
      talShort(p.tal):p.tal[0]+'→'+p.tal[1];
    return `<div class="pl-card">
      <div class="pl-head"><span class="nm">${esc(p.name)} <span class="upd">ур. ${p.lvl[0]}→${p.lvl[1]} · тал. ${talTxt} · ${doneN}/${total}</span></span>
      <span class="del" data-i="${i}">✕</span></div>
      ${p.res.map((r,ri)=>`<div class="pl-item${p.done[ri]?' ok':''}">
        <span class="cnt">${r[1].toLocaleString('ru')}</span><span class="nmx">${esc(r[0])}</span>
        <span class="pl-dec"><button data-p="${i}" data-r="${ri}">✓</button></span></div>`).join('')}
    </div>`;}).join(''):'<div class="clog-more">Планов нет — выберите персонажа и добавьте.</div>';
  const sp=document.getElementById('statPlans');
  if(sp)sp.textContent=S.plans.length;
};

const plBox=document.getElementById('cpPlans');
if(plBox)plBox.addEventListener('click',e=>{
  const del=e.target.closest('.del');
  if(del){S.plans.splice(+del.dataset.i,1);TABLO_GS.save('plans',S.plans);TABLO_GS.renderPlans();return;}
  const b=e.target.closest('button');
  if(b){const p=S.plans[+b.dataset.p],ri=+b.dataset.r;
    p.done[ri]=!p.done[ri];TABLO_GS.save('plans',S.plans);TABLO_GS.renderPlans();}
});
})();
