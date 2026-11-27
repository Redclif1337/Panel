'use strict';
/* ============================================================
   TABLO · gs_enka_ui.js — интерфейс Enka:
   витрина по UID, СБОРКИ // ENKA, обработчики
   Хвост (renderRoster → кнопка) реконструирован — сверь с оригиналом
   ============================================================ */
(function(){
const S=TABLO_GS.state;
const $=TABLO_GS.$;
const esc=TABLO_GS.esc;
const EK=TABLO_GS.EK;
const ID_FIX=TABLO_GS.ID_FIX;
const CODE_FIX=TABLO_GS.CODE_FIX;
const EL_RU=TABLO_GS.EL_RU;

/* ---------- витрина Enka по UID ---------- */
TABLO_GS.loadEnka=async function(force){
  const prof=$('#enkProfile'),rows=$('#enkRows');
  if(!prof||!rows)return;
  if(!S.uid){
    prof.textContent='Укажи UID в поле выше.';
    rows.innerHTML='';
    return;
  }
  prof.textContent='загрузка витрины…';
  try{
    const data=await TABLO_GS.ekJSON(EK+'/profile?uid='+encodeURIComponent(S.uid)+(force?'&refresh=1':''),true);
    let locOk=true,dumpOk=true;
    try{await TABLO_GS.ensureLoc();}catch(e){locOk=false;S.enkaLocRu=S.enkaLocEn=null;}
    try{await TABLO_GS.ensureDumps();}catch(e){dumpOk=false;S.avDump=null;}
    if(!locOk)TABLO_GS.pushClog('Локализация Enka не загрузилась — имена будут как ID');
    if(!dumpOk)TABLO_GS.pushClog('Дамп avatars.json не загрузился — без имён, стихий и звёзд');
    const pi=data.playerInfo||{};
    prof.textContent=[
      'Ник: '+(pi.nickname||'—'),'AR '+(pi.level||'—'),'мир '+(pi.worldLevel||'—'),
      'достижения '+(pi.finishAchievementNum!=null?pi.finishAchievementNum:(pi.finishAchievementCount||0)),
      'Бездна '+((pi.towerFloorIndex||0)+'-'+(pi.towerLevelIndex||0)),
      'UID '+(pi.uid||S.uid),
      'справочники: '+(locOk?'локаль ✓':'локаль ✕')+' / '+(dumpOk?'дамп ✓':'дамп ✕')
    ].join(' · ');
    const list=data.avatarInfoList||[];
    if(!list.length){
      rows.innerHTML='<div class="clog-more">Витрина пуста: в игре не открыт показ персонажей в профиле.</div>';
      return;
    }
    if(dumpOk)await TABLO_GS.ensureIcons(list);
    S.lastInfos=list.map(TABLO_GS.charInfo);
    S.lastInfos.forEach(c=>{
      if(c.viaFix)TABLO_GS.pushClog('ID из справочника: '+c.name);
    });
    let appended=0;
    S.lastInfos.forEach(c=>{if(TABLO_GS.appendUnknown(c))appended++;});
    if(appended)TABLO_GS.save('enkaChars',S.extraChars);
    const autoN=TABLO_GS.autoBind(S.lastInfos);
    if(appended)TABLO_GS.pushClog('Ростер дополнен из витрины: '+appended);
    if(autoN)TABLO_GS.pushClog('Автопривязка к ростеру: '+autoN+' персонажей');
    let eiChanged=false;
    S.lastInfos.forEach(c=>{
      if(c.name&&c.lvl!=='?'){S.enkaInfo[c.name]={lvl:c.lvl,cons:c.cons,tal:c.tal};eiChanged=true;}
    });
    if(eiChanged)TABLO_GS.save('enkaInfo',S.enkaInfo);
    S.lastInfos.forEach((c,i)=>{
      if(!c.name){
        TABLO_GS.pushClog('Не распознан ID '+list[i].avatarId+
          (c.cod?(' — код персонажа: '+c.cod):'')+' — '+
          (c.inDump?('hash '+c.dumpHash+' не найден в локали'):'нет в дампе avatars.json'));
      }
    });
    rows.innerHTML=S.lastInfos.map((c,i)=>{
      const stars=c.rar?'★'.repeat(c.rar):'☆☆☆☆☆';
      const bound=c.name?S.binds[c.name]:undefined;
      return `<div class="enk-row" data-i="${i}">
        ${TABLO_GS.imgTag(c.img,c.imgFb,'enk-ava')}
        <span class="enk-star">${stars}</span>
        <span class="enk-name">${esc(c.name||('ID '+list[i].avatarId+(c.cod?(' · код '+c.cod):'')))}</span>
        <span class="enk-sub">C${c.cons} · ур. ${c.lvl} · ${esc(EL_RU[c.el]||'—')}${c.wpTxt?' · '+esc(c.wpTxt):''}${c.setTxt?' · '+esc(c.setTxt):''}${bound!=null?' · <span class="enk-bound">ростер: '+esc(S.roster[bound]?S.roster[bound].name:'')+'</span>':''}</span>
        <select class="enk-sel" data-i="${i}">
          <option value="">— привязать вручную —</option>
          ${S.roster.map((cc,ci)=>`<option value="${ci}"${bound==ci?' selected':''}>${esc(cc.name)}</option>`).join('')}
        </select></div>`;}).join('');
    rows.querySelectorAll('.enk-sel').forEach(s=>s.addEventListener('change',()=>{
      const c=S.lastInfos[+s.dataset.i];if(!c)return;
      const key=c.name||('ID '+list[+s.dataset.i].avatarId);
      if(s.value==='')delete S.binds[key];else S.binds[key]=+s.value;
      TABLO_GS.save('enkaBinds',S.binds);
      TABLO_GS.renderRoster();
    }));
    TABLO_GS.pushClog('Витрина Enka обновлена ('+list.length+' персонажей)');
    TABLO_GS.renderRoster();
    TABLO_GS.renderCard();
  }catch(e){
    prof.textContent='ДЕМО: агент или Enka недоступны ('+(e.message||'сеть')+')';
    rows.innerHTML='';
  }
};

/* ---------- СБОРКИ // ENKA ---------- */
TABLO_GS.loadBuilds=async function(){
  const box=document.getElementById('buildRows');
  if(!box)return;
  box.innerHTML='<div class="clog-more">загрузка сборок…</div>';
  try{
    if(!S.avDump){try{await TABLO_GS.ensureDumps();}catch(e){}}
    try{await TABLO_GS.ensureLoc();}catch(e){}
    const d=await TABLO_GS.ekJSON(EK+'/builds',false);
    const m=d.builds||{};
    const ids=Object.keys(m).filter(k=>Array.isArray(m[k])&&m[k].length);
    if(!ids.length){
      box.innerHTML='<div class="clog-more">Сборок нет — сохрани хоть одну в редакторе Enka.</div>';
      TABLO_GS.pushClog('Сборки Enka: пусто (hoyo '+(d.hoyo||'?')+')');
      return;
    }
    const charName=id=>{
      const fix=ID_FIX[String(id)];
      const meta=(S.avDump&&S.avDump[String(id)])||{};
      const h=meta.NameTextMapHash!=null?meta.NameTextMapHash:meta.nameTextMapHash;
      const nm=(TABLO_GS.tx(h)||null)||(fix&&fix.name);
      if(nm)return nm;
      const cod=TABLO_GS.codeName(TABLO_GS.findIcon(meta));
      if(cod&&CODE_FIX[String(cod).toLowerCase()])return CODE_FIX[String(cod).toLowerCase()];
      return 'ID '+id+(cod?(' · код '+cod):'');
    };
    S.buildsAv.clear();
    S.buildsInfo.clear();
    let total=0,parsed=0;
    ids.forEach(k=>{total+=m[k].length;});
    TABLO_GS.pushClog('Сборки Enka: '+total+' у '+ids.length+' персонажей (hoyo '+(d.hoyo||'?')+')');
    ids.sort((a,b)=>charName(a).localeCompare(charName(b),'ru'));
    box.innerHTML=ids.map(id=>{
      const arr=m[id].slice().sort((x,y)=>(+x.order||0)-(+y.order||0));
      const ic=TABLO_GS.iconForId(id);
      const nm=charName(id);
      const idx=TABLO_GS.matchChar(nm);
      /* разбираем avatar_data каждой сборки: оружие, сеты, статы, созвездие */
      let bi=null,cons=null;
      arr.forEach(b=>{
        const ad=b.avatar_data;
        if(ad&&typeof ad==='object'){
          try{
            const ci=TABLO_GS.charInfo(ad);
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
      if(idx>=0&&bi)S.buildsInfo.set(idx,bi);
      if(idx>=0&&ic)S.buildsAv.set(idx,ic);
      if(idx>=0&&bi&&bi.lvl&&bi.lvl!=='?'&&!S.enkaInfo[nm]){
        S.enkaInfo[nm]={lvl:bi.lvl,cons:bi.cons,tal:bi.tal};
        TABLO_GS.save('enkaInfo',S.enkaInfo);
      }
      return `<div class="pl-card">
        <div class="pl-head"><span class="pl-avw">${ic?TABLO_GS.imgTag(ic.img,ic.imgFb,'pl-ava'):''}</span>
          <span class="nm">${esc(nm)}${cons?(' · C'+cons):''}
          <span class="upd">${arr.length} сборок</span></span></div>
        ${arr.map(b=>{
          const bn=(typeof b.name==='number')
            ?(TABLO_GS.tx(b.name)||('сборка '+(b.id||'')))
            :(b.name||('сборка '+(b.id||'')));
          const ci=b._ci;
          const eq=(ci&&(ci.wpTxt||ci.setTxt))
            ?`<span class="pl-eq">${esc(ci.wpTxt||'—')}${ci.setTxt?' · '+esc(ci.setTxt):''}</span>`
            :'';
          return `<div class="pl-item"><span class="nmx">${esc(String(bn))}${b.live?' · live':''}${eq}</span></div>`;
        }).join('')}
      </div>`;
    }).join('');
    if(parsed)TABLO_GS.pushClog('Разобрано сборок: '+parsed+'/'+total+
      ' (оружие, сеты, статы — из avatar_data)');
    TABLO_GS.renderRoster();
    TABLO_GS.renderCard();
  }catch(e){
    box.innerHTML='<div class="clog-more">Сборки недоступны: '+esc(e.message||'сеть')+'</div>';
    TABLO_GS.pushClog('Сборки Enka: ошибка — '+(e.message||'сеть'));
  }
};

/* ---------- кнопка обновления ---------- */
const btn=document.getElementById('enkRefresh');
if(btn)btn.addEventListener('click',()=>{
  TABLO_GS.loadEnka(true);
  TABLO_GS.loadBuilds();
});
})();
