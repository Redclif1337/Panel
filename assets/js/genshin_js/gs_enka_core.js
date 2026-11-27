'use strict';
/* ============================================================
   TABLO · gs_enka_core.js — ядро Enka:
   константы API, локаль, дамп, парсинг персонажа (charInfo)
   Хвост (charInfo → autoBind) реконструирован — сверь с оригиналом
   ============================================================ */
(function(){
const S=TABLO_GS.state;
const esc=TABLO_GS.esc;

/* ---------- константы Enka ---------- */
const EK=TABLO_GS.AGENT+'/api/enka';
const CDN='https://enka.network/ui/';
const REPO='https://api.enka.network/api_repo/avatars/latest/';
TABLO_GS.EK=EK; TABLO_GS.CDN=CDN; TABLO_GS.REPO=REPO;

/* нормализация стихии из дампа в ключ ростера */
const EL_MAP={fire:'pyro',water:'hydro',wind:'anemo',electric:'electro',
  electro:'electro',grass:'dendro',ice:'cryo',rock:'geo'};
TABLO_GS.EL_MAP=EL_MAP;

/* названия стихий по-русски */
const EL_RU={pyro:'Пиро',hydro:'Гидро',anemo:'Анемо',electro:'Электро',
  dendro:'Дендро',cryo:'Крио',geo:'Гео'};
TABLO_GS.EL_RU=EL_RU;

/* состояние: локаль, дамп, репозиторий иконок */
S.enkaLocRu=null;
S.enkaLocEn=null;
S.avDump=null;
S.iconRepo=S.iconRepo||{};

/* ---------- низкоуровневый запрос к агенту ---------- */
TABLO_GS.ekJSON=async function(url,fresh){
  const r=await fetch(url,fresh?{cache:'no-store'}:{});
  const d=await r.json().catch(()=>null);
  if(!r.ok||!d||d.ok===false)throw new Error((d&&(d.error||d.err))||('HTTP '+r.status));
  return d;
};

/* ---------- локализация ---------- */
TABLO_GS.ensureLoc=async function(){
  if(S.enkaLocRu||S.enkaLocEn)return;
  const raw=await TABLO_GS.ekJSON(EK+'/loc?lang=ru',false);
  S.enkaLocRu=(raw&&raw.ru)?raw.ru:null;
  S.enkaLocEn=(raw&&raw.en)?raw.en:null;
  if(!S.enkaLocRu&&!S.enkaLocEn)throw new Error('в локали нет ни ru, ни en');
};

/* ---------- дамп аватаров ---------- */
TABLO_GS.ensureDumps=async function(){
  if(S.avDump)return;
  S.avDump=await TABLO_GS.ekJSON(EK+'/dump?file=avatars',false);
};

/* перевод hash → текст: ru → en → ru(+512) → en(+512) */
TABLO_GS.tx=h=>{
  if(h===undefined||h===null)return null;
  const k=String(h);
  return (S.enkaLocRu&&S.enkaLocRu[k])||(S.enkaLocEn&&S.enkaLocEn[k])||
    (S.enkaLocRu&&S.enkaLocRu[String(+h+512)])||
    (S.enkaLocEn&&S.enkaLocEn[String(+h+512)])||null;
};

/* ---------- иконки ---------- */
const dumpGet=(m,needle)=>{
  for(const k of Object.keys(m)){
    if(k.toLowerCase()===needle)return m[k];
  }
  return null;
};

TABLO_GS.findIcon=m=>{
  const side=dumpGet(m,'sideiconname')||dumpGet(m,'sideicon');
  const full=dumpGet(m,'iconname')||dumpGet(m,'icon');
  return (side||full||'');
};

const codeName=s=>{
  const m=String(s||'').match(/(?:Side_|Icon_)?([A-Za-z_]+?)(?:\.png)?$/i);
  return m?m[1]:'';
};
TABLO_GS.codeName=codeName;

TABLO_GS.cleanIcon=s=>String(s||'')
  .replace(/^\//,'').replace(/^ui\//i,'').replace(/^\/+/,'')
  .replace(/\.png$/i,'');

/* ---------- стихия и редкость ---------- */
TABLO_GS.parseEl=(m,repoRec)=>{
  const raw=String(dumpGet(m,'costelemtype')||dumpGet(m,'elementtype')||
    (repoRec&&repoRec.el)||'').replace(/^ELEMENT_/,'').replace(/^COST_ELEM_/i,'')
    .toLowerCase();
  return EL_MAP[raw]||raw;
};

TABLO_GS.parseRar=(m,repoRec)=>{
  const q=dumpGet(m,'qualitytype')||(repoRec&&repoRec.rare);
  return (typeof q==='number')?q:
    ({QUALITY_ORANGE:5,QUALITY_PURPLE:4,QUALITY_BLUE:3,QUALITY_GREEN:2}[q]||0);
};

/* ---------- иконки недостающих персонажей из репозитория ---------- */
TABLO_GS.ensureIcons=async function(list){
  const need=list.filter(ch=>{
    const m=(S.avDump&&S.avDump[String(ch.avatarId)])||{};
    return !TABLO_GS.findIcon(m)&&!S.iconRepo[ch.avatarId];
  });
  if(!need.length)return;
  await Promise.all(need.map(async ch=>{
    try{
      const r=await fetch(REPO+ch.avatarId+'/data.json');
      const d=r.ok?await r.json():null;
      if(!d)return;
      const rawEl=String(d.CostElemType||d.ElementType||'')
        .replace(/^ELEMENT_/,'').replace(/^COST_ELEM_/i,'').toLowerCase();
      S.iconRepo[ch.avatarId]={
        icon:TABLO_GS.cleanIcon(d.SideIconName||d.sideIconName||d.IconName||d.iconName||''),
        el:EL_MAP[rawEl]||rawEl,
        rare:(typeof d.QualityType==='number')?d.QualityType:0,
      };
    }catch(e){}
  }));
};

/* портрет по avatarId: дамп → репозиторий */
TABLO_GS.iconForId=function(id){
  const meta=(S.avDump&&S.avDump[String(id)])||{};
  const ic=TABLO_GS.cleanIcon(TABLO_GS.findIcon(meta))||(S.iconRepo[id]&&S.iconRepo[id].icon)||'';
  if(!ic)return null;
  return {
    img:EK+'/asset?path='+encodeURIComponent(ic+'.png'),
    imgFb:CDN+encodeURIComponent(ic+'.png'),
  };
};

/* ---------- разбор одного персонажа из витрины/сборки ---------- */
TABLO_GS.charInfo=function(ch){
  const m=(S.avDump&&S.avDump[String(ch.avatarId)])||{};
  const fix=TABLO_GS.ID_FIX[String(ch.avatarId)]||null;
  const rec=S.iconRepo[ch.avatarId]||null;
  const ic=TABLO_GS.cleanIcon(TABLO_GS.findIcon(m))||(rec&&rec.icon)||'';
  const cod=codeName(TABLO_GS.findIcon(m))||(rec&&rec.icon?codeName(rec.icon):'');
  const codKey=cod?String(cod).toLowerCase():'';
  let name=TABLO_GS.tx(m.NameTextMapHash!=null?m.NameTextMapHash:m.nameTextMapHash)||null;
  let viaFix=false;
  if(!name&&fix){name=fix.name;viaFix=true;}
  /* CODE_FIX срабатывает даже если локаль дала неверное имя */
  if(!viaFix&&!fix&&codKey&&TABLO_GS.CODE_FIX[codKey]&&TABLO_GS.matchChar(name||'')<0){
    name=TABLO_GS.CODE_FIX[codKey];viaFix=true;
  }
  const el=TABLO_GS.parseEl(m,rec)||(fix?fix.el:'');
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
    wpTxt=(TABLO_GS.tx(wp.flat.nameTextMapHash)||'оружие')+
      ' · ур. '+((wp.weapon&&wp.weapon.level)||'?')+
      (wp.weapon&&wp.weapon.affixMap?' · R'+Math.max(...Object.values(wp.weapon.affixMap)):'');
  }
  const sets={};
  equips.filter(e=>e.flat&&e.flat.itemType==='ITEM_TYPE_RELIQUARY').forEach(a=>{
    const sn=a.flat.setNameTextMapHash;
    if(sn!=null)sets[sn]=(sets[sn]||0)+1;
  });
  const setTxt=Object.entries(sets).filter(([,n])=>n>=2)
    .map(([h,n])=>(TABLO_GS.tx(h)||'сет')+' ×'+n).join(' · ');
  const fname=ic?ic+'.png':'';
  return {name,el,rar,lvl,tal,cons,wpTxt,setTxt,
    img:fname?EK+'/asset?path='+encodeURIComponent(fname):'',
    imgFb:fname?CDN+encodeURIComponent(fname):'',
    ic,cod,viaFix,
    stats:TABLO_GS.finalStats(ch),
    dumpHash:(m.NameTextMapHash!=null?m.NameTextMapHash:m.nameTextMapHash),
    inDump:!!Object.keys(m).length};
};

/* добавление нераспознанного персонажа в ростер (однократно) */
TABLO_GS.appendUnknown=function(c){
  if(!c.name)return false;
  const n=TABLO_GS.normName(c.name);
  if(TABLO_GS.ALIAS[n])return false;
  if(S.roster.some(ch=>TABLO_GS.normName(ch.name)===n))return false;
  S.roster.push({name:c.name,el:c.el||'',elName:TABLO_GS.EL_RU[c.el]||'—',
    rare:String(c.rar||4),weapon:'—',extra:true});
  S.extraChars.push({name:c.name,el:c.el||'',rare:c.rar||4});
  return true;
};

/* автопривязка витрины к ростеру: код иконки → имя → алиас */
TABLO_GS.autoBind=function(infos){
  const binds=S.binds;
  let changed=false,auto=0;
  infos.forEach(c=>{
    if(!c.name)return;
    const ck=c.cod?String(c.cod).toLowerCase():'';
    if(ck&&TABLO_GS.CODE_FIX[ck]){
      const j=TABLO_GS.matchChar(TABLO_GS.CODE_FIX[ck]);
      if(j>=0){
        if(binds[c.name]!==j){binds[c.name]=j;changed=true;}
        auto++;return;
      }
    }
    const idx=TABLO_GS.matchChar(c.name);
    if(idx<0)return;
    if(binds[c.name]!==idx){binds[c.name]=idx;changed=true;}
    auto++;
  });
  if(changed)TABLO_GS.save('enkaBinds',binds);
  return auto;
};
})();
