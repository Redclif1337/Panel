'use strict';
/* ============================================================
   TABLO · gs_card.js — карточка персонажа:
   отрисовка, созвездие, уровни и ТРИ таланта
   (Атака / Навык / Взрыв стихий), билд, калькулятор
   v6.4: иконка ТИПА оружия рядом с названием (assets/data/gi/type)
   ============================================================ */
(function(){
const S=TABLO_GS.state;
const $=TABLO_GS.$;
const esc=TABLO_GS.esc;

/* ---------- иконка типа оружия ----------
   Слаги совпадают с файлами в assets/data/gi/type/*.png.
   Если картинка не загрузилась — тег удаляет сам себя. */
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
    return `<img class="${cls||'gi-wicon'}" src="assets/img/type-${slug}.png" alt="" loading="lazy" onerror="this.remove()">`;
  };
}

/* ---------- аватар и данные для карточке ----------
   Приоритет как в оригинале:
   1) live-витрина (по привязке)
   2) последняя сборка Enka (полные данные)
   3) просто иконка из сборок */
TABLO_GS.avaFor=function(idx){
  for(const info of S.lastInfos){
    if(info&&info.name&&S.binds[info.name]===idx&&info.img)
      return {img:info.img,imgFb:info.imgFb,stats:info.stats,cons:info.cons};
  }
  const bi=S.buildsInfo.get(idx);
  if(bi)return bi;
  const b=S.buildsAv.get(idx);
  if(b)return {img:b.img,imgFb:b.imgFb,stats:null,cons:null};
  return null;
};

/* ---------- отрисовка карточки ---------- */
TABLO_GS.renderCard=function(){
  const c=S.roster[S.selIdx];
  if(!c){S.selIdx=0;return TABLO_GS.renderCard();}
  const card=$('#cpCard');
  if(!card)return;
  const av=TABLO_GS.avaFor(S.selIdx);
  const avTag=av?TABLO_GS.imgTag(av.img,av.imgFb,'cpc-ava'):'';
  const cons=(av&&av.cons!=null)?av.cons:
    (S.enkaInfo[c.name]&&S.enkaInfo[c.name].cons!=null?S.enkaInfo[c.name].cons:null);
  const reg=TABLO_GS.REGION&&TABLO_GS.REGION[c.name]?
    ` · регион: ${esc(TABLO_GS.REGION[c.name])}`:'';
  const wicon=TABLO_GS.wtag(c.weapon,'cpc-wicon');
  card.innerHTML=`
    <div class="cpc-card">
      <div class="cpc-top">
        ${avTag}
        <div>
          <div class="cpc-name">${esc(c.name)}</div>
          <div class="cpc-sub">редкость ${'★'.repeat(+c.rare||0)} · оружие: ${wicon}${esc(c.weapon)}${reg}</div>
          <div class="cpc-lvl">СОЗВЕЗДИЕ ${cons!=null?('C'+cons):'—'} · ЭЛЕМЕНТ: ${esc((c.elName||'—').toUpperCase())}</div>
        </div>
      </div>
    </div>
    <div class="cpc-cols">
      <div>
        <div class="sec-ttl">Уровни и таланты</div>
        <div class="calc-rows">
          <label class="mrow"><span class="n">Уровень</span>
            <input id="cpLvlCur" type="number" min="1" max="100" value="1"> →
            <input id="cpLvlTgt" type="number" min="1" max="100" value="90"></label>
          <label class="mrow"><span class="n">Атака</span>
            <input id="cpTal1Cur" type="number" min="1" max="10" value="1"> →
            <input id="cpTal1Tgt" type="number" min="1" max="10" value="8"></label>
          <label class="mrow"><span class="n">Навык</span>
            <input id="cpTal2Cur" type="number" min="1" max="10" value="1"> →
            <input id="cpTal2Tgt" type="number" min="1" max="10" value="8"></label>
          <label class="mrow"><span class="n">Взрыв стихий</span>
            <input id="cpTal3Cur" type="number" min="1" max="10" value="1"> →
            <input id="cpTal3Tgt" type="number" min="1" max="10" value="8"></label>
        </div>
        <div class="sec-ttl" style="margin-top:10px">Ресурсы прокачки</div>
        <div id="cpRes2"></div>
        <div style="margin:12px 0"><button class="gbtn" id="cpToPlan2">Добавить в план ✚</button></div>
      </div>
      <div class="cpc-stats">
        <div class="row"><span class="k">Редкость</span><span class="v">${'★'.repeat(+c.rare||0)}</span></div>
        <div class="row"><span class="k">Стихия</span><span class="v">${esc(c.elName||'—')}</span></div>
        <div class="row"><span class="k">Оружие</span><span class="v">${wicon}${esc(c.weapon)}</span></div>
        <div class="row"><span class="k">Планов</span><span class="v" id="statPlans">0</span></div>
        <div class="row"><span class="k">Задач</span><span class="v" id="statTasks">${TABLO_GS.taskCount()}</span></div>
        <div class="gbar"><i style="width:${Math.min(100,(S.selIdx+1)/S.roster.length*100)}%"></i></div>
        ${av&&av.stats?`<div class="sec-ttl" style="margin-top:14px">Статы сборки</div>${TABLO_GS.radarSVG(av.stats)}`:''}
        ${S.guide[c.name]?`<div class="sec-ttl" style="margin-top:14px">Рекомендованный билд</div>${TABLO_GS.reccHTML(c.name,S.guide[c.name])}`:''}
      </div>
    </div>`;

  /* подстановка уровней: память пользователя (через metaOf —
     нормализует старый формат tal:[cur,tgt]) → данные Enka */
  const g=id=>document.getElementById(id);
  const hasSaved=!!S.charMeta[c.name];
  const em=hasSaved?TABLO_GS.metaOf(c.name):null;
  const ei=S.enkaInfo[c.name];
  if(em){
    g('cpLvlCur').value=em.lvl[0];
    g('cpLvlTgt').value=Math.max(em.lvl[0],em.lvl[1]);
    em.tal.forEach((p,i)=>{
      g('cpTal'+(i+1)+'Cur').value=p[0];
      g('cpTal'+(i+1)+'Tgt').value=Math.max(p[0],p[1]);
    });
  }else if(ei&&ei.lvl){
    g('cpLvlCur').value=ei.lvl;
    g('cpLvlTgt').value=Math.max(90,ei.lvl);
    if(ei.tal){
      for(let i=1;i<=3;i++){
        g('cpTal'+i+'Cur').value=Math.min(10,ei.tal);
        g('cpTal'+i+'Tgt').value=Math.max(Math.min(10,ei.tal),8);
      }
    }
  }

  const st=document.getElementById('statTasks');
  if(st)st.textContent=TABLO_GS.taskCount();
  TABLO_GS.renderCalc();
  const bp=document.getElementById('cpToPlan2');
  if(bp)bp.addEventListener('click',()=>TABLO_GS.addPlan());
};
})();
