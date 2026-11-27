'use strict';
/* ============================================================
   TABLO · gs_guides.js — рекомендованные билды:
   загрузка guide_builds.json + artifact_sets.json (словарь
   наборов), сверка экипировки (live-витрина → сборки Enka),
   рендер блока «Рекомендованный билд»
   v6.4: иконки оружий из гайдов через /api/gi/asset
   ============================================================ */
(function(){
const S=TABLO_GS.state;
const esc=TABLO_GS.esc;

/* ---------- иконки оружий (v6.4) ---------- */
TABLO_GS.WPN_SLUG={
  'лук амос':'amos-bow',
  'небесное крыло':'skyward-harp',
  'охотничья тропа':'hunters-path',
  'полярная звезда':'polar-star',
  'элегия погибели':'elegy-for-the-end',
  'громовой пульс':'thundering-pulse',
  'аква симулякрум':'aqua-simulacra',
  'алое перо звёздного грифа':'astral-vultures-crimson-plumage',
  'облик алой луны':'crimson-moons-semblance',
  'очертания алой луны':'crimson-moons-semblance',
  'посох хомы':'staff-of-homa',
  'нефритовый коршун':'primordial-jade-winged-spear',
  'посох алых песков':'staff-of-the-scarlet-sands',
  'копьё фавония':'favonius-lance',
  'бесструнный':'the-stringless',
  'боевой лук фавония':'favonius-warbow',
  'прототип полумесяц':'prototype-crescent',
  'ржавый лук':'rust',
  'составной лук':'compound-bow',
  'церемониальный лук':'sacrificial-bow',
  'королевский лук':'royal-bow',
  'черногорский боевой лук':'blackcliff-warbow',
  'ода анемонии':'windblume-ode',
  'приближённый короля':'kings-squire',
  'клюв ибиса':'ibis-piercer',
  'хамаюми':'hamayumi',
  'хищник':'predator',
  'рогатка':'slingshot',
  'клятва стрелка':'sharpshooters-oath',
  'лук ворона':'raven-bow',
  'посыльный':'messenger',
  'изогнутый лук':'recurve-bow',
};
TABLO_GS.normWpn=s=>String(s||'').toLowerCase()
  .replace(/[«»":;.,!]/g,' ')
  .replace(/\s+/g,' ')
  .trim();
TABLO_GS.wslug=function(name){
  const n=TABLO_GS.normWpn(name);
  return n&&TABLO_GS.WPN_SLUG[n]||null;
};
TABLO_GS.wimgs=function(wpnStr){
  if(!wpnStr)return '';
  const seen=new Set(),out=[];
  String(wpnStr).split('/').forEach(part=>{
    const slug=TABLO_GS.wslug(part);
    if(slug&&!seen.has(slug)){
      seen.add(slug);
      out.push(`<img class="gi-wicon" src="/api/gi/asset?name=${slug}&kind=weapon" alt="" loading="lazy" onerror="this.remove()">`);
    }
  });
  return out.join('');
};

/* ---------- загрузка данных ---------- */
const GUIDE_URL='assets/data/genshin/guide_builds.json';
const SETS_URL='assets/data/genshin/artifact_sets.json';

(async()=>{
  try{
    const r=await fetch(GUIDE_URL,{cache:'no-store'});
    if(r.ok)S.guide=await r.json();
    if(S.guide&&Object.keys(S.guide).length&&
       typeof TABLO_GS.renderCard==='function'&&
       document.getElementById('cpCard'))TABLO_GS.renderCard();
  }catch(e){}
  try{
    const r=await fetch(SETS_URL,{cache:'no-store'});
    if(r.ok)S.setsDb=await r.json();
  }catch(e){}
})();

/* нормализация имени набора */
TABLO_GS.normSet=s=>String(s||'').toLowerCase()
  .replace(/[«»"']/g,'')
  .replace(/[×xх]?\s*\d+\s*шт\.?/g,'')
  .replace(/[×xх]/g,'×')
  .replace(/\s+/g,' ')
  .trim();

TABLO_GS.canonSet=function(name){
  const n=TABLO_GS.normSet(name);
  if(!n)return null;
  if(S.setsDb[n])return n;
  for(const k of Object.keys(S.setsDb)){
    const kn=TABLO_GS.normSet(k);
    if(kn===n||(kn.length>=5&&n.startsWith(kn))||
       (n.length>=5&&kn.startsWith(n)))return k;
  }
  return null;
};

/* ---------- сверка экипировки ---------- */
TABLO_GS.eqInfoFor=function(name){
  const li=S.lastInfos.find(x=>x&&x.name===name);
  if(li&&(li.wpTxt||li.setTxt))return li;
  const idx=TABLO_GS.matchChar(name);
  const bi=idx>=0?S.buildsInfo.get(idx):null;
  if(bi&&(bi.wpTxt||bi.setTxt))return bi;
  return null;
};

function wpnOK(recWpn,eqWpn){
  if(!eqWpn)return null;
  const variants=String(recWpn||'').toLowerCase().split('/')
    .map(s=>s.trim()).filter(Boolean);
  if(!variants.length)return null;
  const e=eqWpn.toLowerCase();
  return variants.some(v=>e.includes(v.split(' ')[0]));
}

function setsOK(recSets,eqSets){
  if(!eqSets)return null;
  const recNames=String(recSets||'').split('/')
    .map(s=>TABLO_GS.canonSet(s)).filter(Boolean);
  if(!recNames.length)return null;
  const eqParts=String(eqSets).split(/[·,;]+/)
    .map(p=>TABLO_GS.canonSet(p));
  return recNames.some(rn=>eqParts.some(p=>p===rn));
}

/* ---------- рендер блока ---------- */
TABLO_GS.reccHTML=function(name,rec){
  let sway='';
  const info=TABLO_GS.eqInfoFor(name);
  if(info&&(info.wpTxt||info.setTxt)){
    const w=wpnOK(rec.wpn,info.wpTxt);
    const st=setsOK(rec.sets,info.setTxt);
    if(w!==null||st!==null){
      const wTxt=w===null?'оружие: нет данных для сверки'
        :(w?'✓ оружие совпадает с гайдом':'⚠ оружие отличается от гайда');
      const stTxt=st===null?'сеты: нет данных для сверки'
        :(st?'✓ сет совпадает':'⚠ сет отличается');
      sway=`<div class="rc-check">${wTxt} · ${stTxt}</div>`;
    }
  }
  const t=rec.talents||null;
  const talLines=t?
    [['Атака',t.attack],['Навык',t.skill],['Взрыв стихий',t.burst]]:
    [['Таланты',rec.talent]];
  const wim=TABLO_GS.wimgs(rec.wpn);
  return `<div class="rc-role">${esc(rec.role||'')}</div>
    ${rec.howto?`<div class="rc-howto">${esc(rec.howto)}</div>`:''}
    <div class="rc-line"><b>Статы</b><span>${esc(rec.stat||'—')}</span></div>
    <div class="rc-line"><b>Оружие</b><span>${wim}${esc(rec.wpn||'—')}</span></div>
    <div class="rc-line"><b>Артефакты</b><span>${esc(rec.sets||'—')}</span></div>
    ${talLines.map(([lb,v])=>`<div class="rc-line"><b>${esc(lb)}</b><span>${esc(v||'—')}</span></div>`).join('')}
    ${rec.note?`<div class="rc-note">${esc(rec.note)}</div>`:''}
    ${sway}`;
};
})();
