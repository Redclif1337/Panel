/* TABLO · страница профиля Genshin (логика) */
window.TABLO=window.TABLO||{pages:{},closers:[]};

/* ---------- цепочка картинок ---------- */
window.imgStep=el=>{
  if(el.dataset.log==='1')TABLO_GS.pushClog('Ассет 404: '+el.getAttribute('data-src0'));
  const st=(el.dataset.steps||'').split('|').filter(Boolean);
  if(!st.length){el.remove();return;}
  el.src=st.shift();
  el.dataset.steps=st.join('|');
};
const imgChain=(steps,attr,log)=>{const l=steps.filter(Boolean);if(!l.length)return '';
  return `<img ${attr||''} src="${l[0]}" data-src0="${l[0]}" ${log?'data-log="1"':''} data-steps="${l.slice(1).join('|')}" onerror="window.imgStep(this)" alt="">`;};

/* ---------- карты иконок ---------- */
const IC={
  search:'ui/Icon_Fulminating_Sandstorm.webp',
  gear:'ui/Icon_Ley_Line_Disorder.webp',
  journal:'ui/Icon_Most_Recent_Duel.webp',
  copy:'ui/Icon_Copy.webp',
  share:'ui/Icon_Photo_Mode.webp',
  star:'ui/Icon_Abyssal_Star.webp',
  inv_art:'ui/Icon_Inventory_Artifacts.webp',
  inv_wpn:'ui/Icon_Inventory_Weapons.webp',
  cons:'ui/Icon_Archive_Books.webp'
};
const STI={
  hp:'ui/Icon_Electrogranum_3.webp',
  atk:'ui/Icon_Electrogranum_6.webp',
  def:'ui/Character_Role_On-Field.webp',
  em:'ui/Character_Role_Off-Field.webp',
  cr:'ui/Icon_Electrogranum_5.webp',
  cd:'ui/Icon_Abyssal_Star.webp',
  er:'ui/Icon_Electrogranum_4.webp',
  heal_out:null
};
const iTag=(f,cls)=>f?`<img class="${cls||''}" src="assets/data/genshin/icons/${f}" onerror="this.remove()" alt="">`:'';
const sIcon=k=>STI[k]
  ?iTag(STI[k])
  :(k?`<img src="assets/data/genshin/stat_icons/${k}.svg" onerror="this.onerror=()=>this.remove();this.src='assets/data/genshin/stat_icons/${k}.png'" alt="">`:'');
const EIC={pyro:'Pyro',hydro:'Hydro',anemo:'Anemo',electro:'Electro',dendro:'Dendro',cryo:'Cryo',geo:'Geo'};
const elIcon=k=>EIC[k]?iTag('element/Element_'+EIC[k]+'.webp'):'';
const starTag=n=>n?iTag(IC.star).repeat(n):'';

/* ---------- словари ---------- */
const GRAD={
  pyro:'linear-gradient(0deg,#8a2a1d 0%,#4a0f0a 100%)',
  hydro:'linear-gradient(0deg,#1e86b4 0%,#0e4f78 100%)',
  anemo:'linear-gradient(0deg,#2f6fae 0%,#15527b 100%)',
  electro:'linear-gradient(0deg,#7a4fa8 0%,#42275f 100%)',
  dendro:'linear-gradient(0deg,#5a8a3a 0%,#2f4a1f 100%)',
  cryo:'linear-gradient(0deg,#4aa4c8 0%,#1d5c78 100%)',
  geo:'linear-gradient(0deg,#c08a3e 0%,#7a5420 100%)',
  neutral:'linear-gradient(0deg,#2a3550 0%,#141d33 100%)'
};
const ELC={pyro:'#ff7d5c',hydro:'#54c7f3',electro:'#b08ff2',cryo:'#9df0f0',anemo:'#5fd4b8',geo:'#f2b75a',dendro:'#a7c957'};
const EL_RU={pyro:'Пиро',hydro:'Гидро',anemo:'Анемо',electro:'Электро',dendro:'Дендро',cryo:'Крио',geo:'Гео'};
const EL_ORDER=['Пиро','Гидро','Анемо','Электро','Дендро','Крио','Гео'];
const ELKEY={
  'fire':'pyro','пиро':'pyro','pyro':'pyro','огонь':'pyro',
  'water':'hydro','гидро':'hydro','hydro':'hydro','вода':'hydro',
  'wind':'anemo','анемо':'anemo','anemo':'anemo','ветер':'anemo',
  'electric':'electro','электро':'electro','electro':'electro','electrical':'electro','молния':'electro','электр':'electro',
  'ice':'cryo','крио':'cryo','cryo':'cryo','frozen':'cryo','лёд':'cryo','лед':'cryo',
  'grass':'dendro','дендро':'dendro','dendro':'dendro','nature':'dendro','природа':'dendro',
  'rock':'geo','гео':'geo','geo':'geo','камень':'geo'
};
const elKey=el=>ELKEY[String(el||'').toLowerCase()]||'';

const SUB={
  'FIGHT_PROP_HP':['hp',0],'FIGHT_PROP_HP_PERCENT':['hp_pct',1],
  'FIGHT_PROP_ATTACK':['atk',0],'FIGHT_PROP_ATTACK_PERCENT':['atk_pct',1],
  'FIGHT_PROP_DEFENSE':['def',0],'FIGHT_PROP_DEFENSE_PERCENT':['def_pct',1],
  'FIGHT_PROP_ELEMENT_MASTERY':['em',0],'FIGHT_PROP_CRITICAL':['cr',1],
  'FIGHT_PROP_CRITICAL_HURT':['cd',1],'FIGHT_PROP_CHARGE_EFFICIENCY':['er',1],
  'FIGHT_PROP_HEAL_ADD':['heal_out',1],
  'FIGHT_PROP_FIRE_ADD_HURT':['dmg_pyro',1],'FIGHT_PROP_HYDRO_ADD_HURT':['dmg_hydro',1],
  'FIGHT_PROP_WIND_ADD_HURT':['dmg_anemo',1],'FIGHT_PROP_ELEC_ADD_HURT':['dmg_electro',1],
  'FIGHT_PROP_GRASS_ADD_HURT':['dmg_dendro',1],'FIGHT_PROP_ICE_ADD_HURT':['dmg_cryo',1],
  'FIGHT_PROP_ROCK_ADD_HURT':['dmg_geo',1],'FIGHT_PROP_PHYSICAL_ADD_HURT':['dmg_physical',1]
};
const MAXROLL={'hp':298.75,'atk':19.45,'def':23.15,'em':23.31,'hp_pct':5.83,'atk_pct':5.83,'def_pct':7.29,'cr':3.89,'cd':7.77,'er':6.48};
const RU={hp:'HP',atk:'Сила атаки',def:'Защита',em:'МС',cr:'Шанс кр.',cd:'Крит. урон',er:'Восст. энергии'};
const ICON_FP={'FIGHT_PROP_BASE_ATTACK':'atk','FIGHT_PROP_CRITICAL_HURT':'cd','FIGHT_PROP_CRITICAL':'cr','FIGHT_PROP_MAX_HP':'hp','FIGHT_PROP_ELEMENT_MASTERY':'em','FIGHT_PROP_CHARGE_EFFICIENCY':'er','FIGHT_PROP_HP':'hp'};
const PO={'EQUIP_BRACER':0,'EQUIP_NECKLACE':1,'EQUIP_SHOES':2,'EQUIP_RING':3,'EQUIP_DRESS':4};
const PO2=['flower','plume','sands','goblet','circlet'];
const ELA={pyro:'FIRE',hydro:'HYDRO',anemo:'WIND',electro:'ELEC',dendro:'GRASS',cryo:'ICE',geo:'ROCK'};
const ROWS=[
  {v:'2000',b:'2000',key:'hp'},{v:'2001',b:'2001',key:'atk'},{v:'2002',b:'2002',key:'def'},
  {v:'28',key:'em'},{v:'20',key:'cr',pct:1},{v:'22',key:'cd',pct:1},{v:'23',key:'er',pct:1}
];

/* ---------- состояние ---------- */
let show=[],selBig=0,buildChars=[],buildFilter='el',profNick='',profUid='';
const profById={},buildEquipById={},buildEquipByName={};
let opts=Object.assign({autoSide:true,hideNames:false,showUid:true,showNick:true,subQ:true,subBreak:false},
  JSON.parse(localStorage.getItem('gsUiOpts')||'{}'));
let custom=JSON.parse(localStorage.getItem('gsCardCustom')||'{}');
let editMode=false,snap=null,WDB={},statDesc={};
const S=()=>TABLO_GS.state, esc=v=>TABLO_GS.esc(v);
const $=id=>document.getElementById(id);
const fmtInt=v=>Math.round(v).toLocaleString('ru-RU');
const fmtPct=v=>v.toFixed(1)+'%';
const fmtKey=(k,v)=>/(_pct|cr|cd|er|dmg|heal)/.test(k)?fmtPct(v):fmtInt(v);
const saveOpts=()=>localStorage.setItem('gsUiOpts',JSON.stringify(opts));
const saveCustom=()=>localStorage.setItem('gsCardCustom',JSON.stringify(custom));

function resolveEl(info,raw){
  let e=elKey(info.el);
  if(e)return e;
  try{
    const idx=TABLO_GS.matchChar(info.name||'');
    if(idx>=0&&S().roster[idx].el){const r2=elKey(S().roster[idx].el);if(r2)return r2;}
  }catch(err){}
  try{
    const id=raw&&raw.avatarId;
    if(id&&S().avDump&&S().avDump[String(id)]){
      const fix=TABLO_GS.ID_FIX?TABLO_GS.ID_FIX[String(id)]:null;
      const r3=elKey(TABLO_GS.parseEl?TABLO_GS.parseEl(S().avDump[String(id)],fix):'');
      if(r3)return r3;
    }
  }catch(err){}
  return '';
}

/* ---------- расстановка иконок по data-атрибутам ---------- */
function applyIcons(){
  document.querySelectorAll('img[data-ic]').forEach(im=>{
    im.src='assets/data/genshin/icons/'+(IC[im.dataset.ic]||'');
    im.onerror=()=>im.remove();
  });
  document.querySelectorAll('img[data-el]').forEach(im=>{
    im.src='assets/data/genshin/icons/element/Element_'+(EIC[im.dataset.el]||'Pyro')+'.webp';
    im.onerror=()=>im.remove();
  });
}

/* ---------- баннер: цепочка ДО src ---------- */
function setBannerChain(urls){
  const ba=$('bnArt');if(!ba)return;
  const l=urls.filter(Boolean);
  if(!l.length)return;
  ba.onload=()=>ba.classList.add('loaded');
  ba.dataset.steps=l.slice(1).join('|');
  ba.dataset.src0=l[0];
  ba.onerror=()=>window.imgStep(ba);
  ba.src=l[0];
}

/* ---------- инициализация ---------- */
async function initPage(){
  applyIcons();
  renderToggles();
  $('optSide').checked=opts.autoSide;
  $('optNames').checked=opts.hideNames;
  $('sidePanel').open=opts.autoSide;
  $('optSide').onchange=()=>{opts.autoSide=$('optSide').checked;saveOpts();$('sidePanel').open=opts.autoSide;};
  $('optNames').onchange=()=>{opts.hideNames=$('optNames').checked;saveOpts();renderShowChips();renderBuildChips();};
  ['gearTop','gearShow'].forEach(id=>$(id).onclick=e=>{e.stopPropagation();$('gearMenu').classList.toggle('hidden');});
  document.addEventListener('click',e=>{if(!e.target.closest('#gearMenu')&&!e.target.closest('#gearTop')&&!e.target.closest('#gearShow'))$('gearMenu').classList.add('hidden');});
  $('btnCopyUid').onclick=()=>{
    const u=profUid||S().uid||'';
    if(navigator.clipboard)navigator.clipboard.writeText(u).catch(()=>{});
    TABLO_GS.pushClog('UID скопирован: '+u);
  };
  $('btnSearch').onclick=()=>{$('searchPanel').classList.toggle('hidden');if(!$('searchPanel').classList.contains('hidden'))$('searchInput').focus();};
  $('searchClose').onclick=()=>$('searchPanel').classList.add('hidden');
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('searchPanel').classList.add('hidden');$('gearMenu').classList.add('hidden');}});
  $('searchInput').oninput=renderSearch;

  $('refChips').onclick=async()=>{await refreshProfile(true);TABLO_GS.pushClog('Витрина обновлена');};
  $('btnShare').onclick=sharePNG;
  $('btnAkasha').onclick=()=>TABLO_GS.pushClog('Вид Академии — Фаза 5: радар, плитки, агрегаты');
  $('btnASPrime').onclick=()=>TABLO_GS.pushClog('Калькулятор ASPrime: уточни, что связываем');
  $('buildFold').onclick=()=>{const w=$('chipsBuilds');w.classList.toggle('hidden');$('buildFold').textContent=w.classList.contains('hidden')?'⌄':'∧';};
  document.querySelectorAll('.fil').forEach(f=>f.onclick=()=>{buildFilter=f.dataset.f;document.querySelectorAll('.fil').forEach(x=>x.classList.remove('act'));f.classList.add('act');renderBuildChips();});

  initEditor();
  try{const r=await fetch('assets/data/genshin/stats.json',{cache:'no-store'});if(r.ok)statDesc=(await r.json()).stats||{};}catch(e){}
  await Promise.all(['weapons_swords','weapons_claymores','weapons_polearms','weapons_catalysts','weapons_bows'].map(async f=>{
    try{const r=await fetch('assets/data/genshin/weapons/'+f+'.json');if(!r.ok)return;const d=await r.json();
      (d.weapons||[]).forEach(w=>{WDB[w.name]=w;});}catch(e){}}));
  await refreshProfile(false);
  await refreshBuilds();
  TABLO_GS.pushClog('Страница профиля: вёрстка разнесена по css/js · фаза 2.1');
}

/* ---------- профиль Enka ---------- */
async function refreshProfile(force){
  try{
    await TABLO_GS.ensureLoc().catch(()=>{});
    await TABLO_GS.ensureDumps().catch(()=>{});
    const d=await TABLO_GS.ekJSON(TABLO_GS.EK+'/profile?uid='+encodeURIComponent(S().uid)+(force?'&refresh=1':''),force);
    const list=d.avatarInfoList||[];
    show=list.map(raw=>{
      const info=TABLO_GS.charInfo(raw);
      if(raw.avatarId!=null)profById[String(raw.avatarId)]={info,raw};
      return {raw,info};
    });
    const pi=d.playerInfo||{};
    profNick=pi.nickname||'';profUid=String(pi.uid||S().uid||'');
    $('pName').textContent=profNick||'Путешественник';
    $('bnName').textContent=profNick||'—';
    $('bnCode').textContent='i3u9u9';
    $('uidTop').textContent=profUid||'—';
    try{
      const hid=pi.showAvatarHeadIcon!=null?String(pi.showAvatarHeadIcon)
        :(pi.headImage&&pi.headImage.id!=null?String(pi.headImage.id):null);
      if(hid&&S().avDump&&S().avDump[hid]){
        const ic=TABLO_GS.findIcon(S().avDump[hid]);
        if(ic)setBannerChain([
          TABLO_GS.EK+'/asset?path='+encodeURIComponent(ic.replace('UI_AvatarIcon_','UI_NameCardPic_')+'_P.png'),
          'https://enka.network/ui/'+encodeURIComponent(ic.replace('UI_AvatarIcon_','UI_NameCardPic_')+'_P.png'),
          TABLO_GS.EK+'/asset?path='+encodeURIComponent(ic+'.png'),
          'assets/data/genshin/icons/avatar/avatar_banner.png',
          'assets/data/genshin/icons/avatar/UI_AvatarIcon_75151_Circle.png'
        ]);
      }
    }catch(e){}
  }catch(e){
    TABLO_GS.pushClog('Профиль Enka: '+(e.message||'сеть')+' (502 — их сервер, данные из кэша)');
    show=[];
  }
  if(selBig>=show.length)selBig=0;
  renderShowChips();renderSearch();renderBigCard();
}

/* ---------- чипсы ПОКАЗ ---------- */
function renderShowChips(){
  const box=$('chipsShow');box.innerHTML='';
  show.forEach((it,i)=>{
    const el=document.createElement('span');
    el.className='chip'+(i===selBig?' act':'')+(opts.hideNames?' only-av':'');
    el.style.borderBottomColor=ELC[resolveEl(it.info,it.raw)]||'transparent';
    el.innerHTML=(it.info.img?TABLO_GS.imgTag(it.info.img,it.info.imgFb):'<img alt="">')+
      (opts.hideNames?'':esc(it.info.name||'ID'));
    el.onclick=()=>{selBig=i;renderShowChips();renderBigCard();};
    box.appendChild(el);
  });
}

/* ---------- сборки Enka ---------- */
async function refreshBuilds(){
  try{
    const d=await TABLO_GS.ekJSON(TABLO_GS.EK+'/builds',false);
    const m=d.builds||{};
    buildChars=Object.keys(m).filter(k=>Array.isArray(m[k])&&m[k].length).map(id=>{
      const fromProf=profById[String(id)];
      if(fromProf){
        const idx=TABLO_GS.matchChar(fromProf.info.name);
        const ro=idx>=0?S().roster[idx]:null;
        return {id,name:fromProf.info.name,el:resolveEl(fromProf.info,fromProf.raw),rar:fromProf.info.rar,
          cons:fromProf.info.cons,
          icon:fromProf.info.img?{img:fromProf.info.img,imgFb:fromProf.info.imgFb}:null,
          wpn:ro?ro.weapon:'—'};
      }
      const fix=TABLO_GS.ID_FIX[String(id)];
      const meta=(S().avDump&&S().avDump[String(id)])||{};
      const h=meta.NameTextMapHash!=null?meta.NameTextMapHash:meta.nameTextMapHash;
      let nm=(TABLO_GS.tx(h)||null)||(fix&&fix.name);
      if(!nm){const cod=TABLO_GS.codeName(TABLO_GS.findIcon(meta));if(cod&&TABLO_GS.CODE_FIX[String(cod).toLowerCase()])nm=TABLO_GS.CODE_FIX[String(cod).toLowerCase()];}
      if(!nm)nm='ID '+id;
      const idx2=TABLO_GS.matchChar(nm);
      const ro2=idx2>=0?S().roster[idx2]:null;
      return {id,name:nm,el:ro2?elKey(ro2.el||''):'',rar:ro2?(+ro2.rare||0):0,
        cons:S().enkaInfo[nm]&&S().enkaInfo[nm].cons,
        icon:TABLO_GS.iconForId(id),wpn:ro2?ro2.weapon:'—'};
    });
    Object.keys(m).forEach(id=>{
      m[id].forEach(b=>{
        const ad=b.avatar_data;
        if(!ad||typeof ad!=='object')return;
        const aid=String(ad.avatarId!=null?ad.avatarId:id);
        if(!buildEquipById[aid]){
          buildEquipById[aid]={ad,nm:null};
          try{
            const ci=TABLO_GS.charInfo(ad);
            if(ci&&ci.name){buildEquipById[aid].nm=ci.name;buildEquipByName[ci.name]=buildEquipByName[ci.name]||{ad,nm:ci.name,aid};}
          }catch(e){}
        }
      });
    });
    TABLO_GS.pushClog('Склад экипировки: '+Object.keys(buildEquipById).length+' id / '+
      Object.keys(buildEquipByName).length+' имён; первые имена: '+
      Object.keys(buildEquipByName).slice(0,5).join(', '));
  }catch(e){
    buildChars=[];
    TABLO_GS.pushClog('Сборки не загрузились: '+(e.message||'сеть'));
  }
  renderBuildChips();
  renderBigCard();
}
const eqHas=ad=>Array.isArray(ad.equipList)&&ad.equipList.length>0;

function renderBuildChips(){
  const box=$('chipsBuilds');
  const g={};
  buildChars.forEach(b=>{
    const k=buildFilter==='el'?(EL_RU[b.el]||'')
      :buildFilter==='wpn'?(b.wpn||'')
      :buildFilter==='rar'?((b.rar||0)+'★')
      :'C'+(b.cons||0);
    (g[k]=g[k]||[]).push(b);
  });
  let keys=Object.keys(g);
  if(buildFilter==='el')keys.sort((a,b)=>EL_ORDER.indexOf(a)-EL_ORDER.indexOf(b));
  if(buildFilter==='rar')keys.sort((a,b)=>(+b.replace('★',''))-(+a.replace('★','')));
  if(buildFilter==='cons')keys.sort((a,b)=>(+a.slice(1))-(+b.slice(1)));
  keys=keys.filter(k=>k&&k!=='—'&&k!=='0★');
  let html='';
  if(!buildChars.length)html='<span class="dim-note">Сборки не загрузились</span>';
  else for(const k of keys){
    const col=buildFilter==='el'?(ELC[elKey(k)]||'#9aa7b8'):'var(--dim)';
    const cap=buildFilter==='el'?elIcon(elKey(k))+esc(k):esc(k);
    html+=`<div class="gcap" style="color:${col}">${cap}</div><div class="chips">`+g[k].map(b=>{
      const i=show.findIndex(x=>x.info.name===b.name);
      return `<span class="chipb${opts.hideNames?' only-av':''}" data-i="${i}" data-id="${b.id}">`+
        (b.icon?TABLO_GS.imgTag(b.icon.img,b.icon.imgFb):'<img alt="">')+
        (opts.hideNames?'':esc(b.name))+`</span>`;
    }).join('')+`</div>`;
  }
  box.innerHTML=html;
  box.querySelectorAll('.chipb').forEach(c=>c.onclick=()=>{
    const i=+c.dataset.i;
    if(i>=0){selBig=i;renderShowChips();renderBigCard();return;}
    const pid=profById[String(c.dataset.id)];
    if(pid){const j=show.findIndex(x=>x.info.name===pid.info.name);
      if(j>=0){selBig=j;renderShowChips();renderBigCard();return;}}
    TABLO_GS.pushClog('Персонаж «'+c.textContent.trim()+'» есть только в сборках — живой карточки нет');
  });
}

/* ---------- нормализация экипировки ---------- */
function normEquip(ad){
  const out={wp:null,arts:[]};
  if(Array.isArray(ad.equipList)&&ad.equipList.length){
    out.wp=ad.equipList.find(e=>e.flat&&e.flat.itemType==='ITEM_TYPE_WEAPON')||null;
    out.arts=ad.equipList.filter(e=>e.flat&&e.flat.itemType==='ITEM_TYPE_RELIQUARY')
      .sort((a,b)=>(PO[a.flat.equipType]??9)-(PO[b.flat.equipType]??9));
    return out;
  }
  if(ad.weapon&&ad.weapon.id)out.wp={weapon:ad.weapon,id:ad.weapon.id,
    lvl:ad.weapon.level,affix:Math.max(1,...Object.values(ad.weapon.affixMap||{1:1}))};
  if(Array.isArray(ad.reliquaries))
    out.arts=ad.reliquaries.map(r=>({reliquary:r,slot:PO2.indexOf(r.slot||'')}))
      .sort((a,b)=>(a.slot??9)-(b.slot??9));
  return out;
}

/* ---------- карточка ---------- */
const fmtSub=(v,pct)=>pct?(+v).toFixed(1)+'%':fmtInt(+v);
const fmtWProp=s=>{const pct=/PERCENT|CRITICAL|CHARGE/.test(s.appendPropId||'');
  return pct?(+s.propValue*100).toFixed(1)+'%':fmtInt(+s.propValue);};
function codeOf(raw,info){
  try{
    const id=raw&&raw.avatarId;
    if(id&&S().avDump&&S().avDump[String(id)]){
      const icon=(TABLO_GS.findIcon(S().avDump[String(id)])||'')
        .replace('UI_AvatarIcon_Side_','').replace('UI_AvatarIcon_','');
      if(!icon)return null;
      const cod=TABLO_GS.codeName?TABLO_GS.codeName(icon):null;
      return (cod&&cod.indexOf('UI_')<0&&cod.indexOf('Side')<0&&cod.length<24)?cod:icon;
    }
  }catch(e){}
  return null;
}
function namecardChain(raw,info){
  const code=codeOf(raw,info);
  const steps=[];
  if(code){
    steps.push(TABLO_GS.EK+'/asset?path='+encodeURIComponent('UI_NameCardPic_'+code+'_P.png'));
    steps.push('https://enka.network/ui/UI_NameCardPic_'+code+'_P.png');
  }
  steps.push(info.img||'');
  return imgChain(steps,'');
}
function splashChain(raw,info){
  const code=codeOf(raw,info);
  const steps=[];
  if(code){
    steps.push(TABLO_GS.EK+'/asset?path='+encodeURIComponent('UI_Gacha_AvatarIcon_'+code+'.png'));
    steps.push('https://enka.network/ui/UI_Gacha_AvatarIcon_'+code+'.png');
  }
  steps.push(info.img||'');
  return imgChain(steps,'');
}
function artTileImg(icon){
  return imgChain([
    TABLO_GS.EK+'/asset?path='+encodeURIComponent(icon+'.png'),
    'assets/data/genshin/icons/relic/'+icon+'.webp'
  ]);
}
function consCircle(cod,i,on){
  const local=cod?`assets/data/genshin/icons/constellations/UI_Talent_S_${cod}_0${i+1}.png`:null;
  if(local)return `<span class="ccir${on?' on':''}"><img src="${local}" onerror="this.onerror=()=>this.remove();this.parentElement.classList.add('empty')" alt=""></span>`;
  return `<span class="ccir${on?' on':''}"></span>`;
}
function skillBadge(cod,idx,v){
  const maps=[
    [`Skill_A_${cod}_01.png`,'Skill_A_03.png'],
    [`Skill_E_${cod}_01.png`],
    [`Skill_S_${cod}_01.png`]
  ];
  const steps=(maps[idx]||[]).map(f=>'assets/data/genshin/icons/skills/'+f);
  const inner=steps.length?imgChain(steps,''):esc(v);
  return `<span class="tbadge">${inner}<span class="lv">${v}</span></span>`;
}
function fetterOf(raw){
  const c=[
    ['fetterInfo.fetterLevel',raw&&raw.fetterInfo&&raw.fetterInfo.fetterLevel],
    ['fetter.expLevel',raw&&raw.fetter&&raw.fetter.expLevel],
    ['fetter.fetterLevel',raw&&raw.fetter&&raw.fetter.fetterLevel]
  ].find(([,v])=>v!=null&&+v>0);
  return c?{src:c[0],val:+c[1]}:null;
}
let equipWarned=false;
function warnEquip(info,raw){
  if(equipWarned)return;equipWarned=true;
  TABLO_GS.pushClog('Экипировка «'+info.name+'» не найдена; avatarId='+(raw&&raw.avatarId!=null?raw.avatarId:'—')+
    '; склад(id)='+Object.keys(buildEquipById).length+'; склад(имена): '+Object.keys(buildEquipByName).slice(0,5).join(', ')+'…');
}
function renderBigCard(){
  const it=show[selBig];
  const card=$('bigCard');
  if(!it){card.classList.add('hidden');return;}
  card.classList.remove('hidden');
  const info=it.info;
  let raw=it.raw;
  if(!raw||!eqHas(raw)){
    const byId=(buildEquipById[String(raw&&raw.avatarId)]||{}).ad;
    const byName=(buildEquipByName[info.name]||{}).ad;
    if(byId||byName)raw=byId||byName;
    else warnEquip(info,raw);
  }
  raw=raw||{};
  const f=raw.fightPropMap||{},p=raw.propMap||{};
  const pv=k=>p[k]!=null?(parseFloat(p[k].val)||0):null;
  const el=resolveEl(info,raw);
  custom[info.name||'']=custom[info.name||'']||{};
  const cu=custom[info.name||''];
  card.style.setProperty('--accentColor',(cu.adaptive===false)?GRAD.neutral:(GRAD[el]||GRAD.neutral));

  const {wp,arts}=normEquip(raw);
  const cod=codeOf(raw,info);
  const ft=fetterOf(raw);
  if(ft)TABLO_GS.pushClog('Дружба «'+info.name+'»: '+ft.val+' (поле '+ft.src+')');

  const skills=Object.values(raw.skillLevelMap||{}).map(v=>+v||0).slice(0,3);
  const cons=info.cons!=null?info.cons:0;
  const maxL=(info.lvl!=='?'&&+info.lvl>=91)?100:90;
  $('secL').innerHTML=`
    <div class="c-name">${esc(info.name||'ID')}${(opts.showNick&&profNick)?`<span class="c-nick">${esc(cu.caption||profNick)}</span>`:''}</div>
    <div class="c-lvl">Ур. <b>${info.lvl}</b> / ${maxL}${ft?`<span class="fet">♥ Дружба <b>${ft.val}</b></span>`:''}</div>
    <div class="c-cons">❖ <b>${cons}</b></div>
    <div class="constcol">${Array.from({length:6},(_,i)=>consCircle(cod,i,i<cons)).join('')}</div>
    <div class="tbadges">${skills.map((v,i)=>skillBadge(cod,i,v)).join('')}</div>
    ${opts.showUid?`<span class="c-uid">${esc(profUid||S().uid||'')}</span>`:''}`;

  if(cu.img){
    $('cardBg').innerHTML=`<img src="${esc(cu.img)}" alt="">`;
    $('cardSplash').innerHTML=`<img id="artImg" src="${esc(cu.img)}" alt="">`;
    const img=$('cardSplash').firstElementChild;
    img.style.setProperty('--dx',(cu.dx||0)+'px');
    img.style.setProperty('--dy',(cu.dy||0)+'px');
  }else{
    $('cardBg').innerHTML=namecardChain(raw,info);
    $('cardSplash').innerHTML=splashChain(raw,info);
  }

  let wHtml='<div class="dim-note">Оружие не надето</div>';
  if(wp){
    let wStats=[],wRar=0,wName='',wLvl=wp.lvl!=null?wp.lvl:(wp.weapon&&wp.weapon.level),wAff=wp.affix;
    if(wp.flat){
      wStats=wp.flat.weaponStats||[];
      wRar=wp.flat.rankLevel||0;
      wName=TABLO_GS.tx(wp.flat.nameTextMapHash)||'';
      wAff=wp.weapon&&wp.weapon.affixMap?Math.max(...Object.values(wp.weapon.affixMap)):0;
    }else if(wp.weapon&&S().wpDump&&S().wpDump[String(wp.id)]){
      const wm=S().wpDump[String(wp.id)];
      wName=TABLO_GS.tx(wm.NameTextMapHash!=null?wm.NameTextMapHash:wm.nameTextMapHash)||'';
      wRar=wm.RankLevel||wm.rankLevel||0;
    }
    const pill=s=>s?`<span class="pill">${sIcon(ICON_FP[s.appendPropId]||'')}${fmtWProp(s)}</span>`:'';
    const db=WDB[wName];
    const tip=db&&db.passive?` title="${esc(db.passive.name+': '+db.passive.description)}"`:'';
    wHtml=`<div class="w-head" ${tip}>
      <div class="w-name">${esc(wName||'—')}</div>
      <div class="w-pills">${wp.flat?(pill(wStats[0])+pill(wStats[1])):''}<span class="pill pr">R${wAff||1}</span><span class="pill pr">Ур. ${wLvl||'?'} / 90</span></div>
      <div class="w-rar">${starTag(wRar)}</div></div>`;
  }
  const rows=ROWS.map(r=>{
    const v=+f[r.v]||0,b=r.b!=null?pv(r.b):null;
    const st=statDesc[r.key]||{};
    const delta=(b!=null&&v>b)?`<span class="sd"><em>${fmtInt(b)}</em><u>+${fmtInt(v-b)}</u></span>`:'';
    return `<div class="statrow" title="${esc(st.desc||'')}"><span class="si">${sIcon(r.key)}</span><span class="sn">${esc(st.ru||RU[r.key])}</span><span class="sv">${r.pct?fmtPct(v):fmtInt(v)}${delta}</span></div>`;
  });
  if(el&&ELA[el]){
    const fpId='FIGHT_PROP_'+ELA[el]+'_ADD_HURT';
    const v=+f[fpId]||0;
    if(v>0){
      const bs=statDesc['dmg_bonus_'+el]||{};
      rows.push(`<div class="statrow" title="${esc(bs.desc||'')}"><span class="si">${elIcon(el)}</span><span class="sn">Бонус ${esc(EL_RU[el])} урона</span><span class="sv">${fmtPct(v)}</span></div>`);
    }
  }
  let setTxt='';
  if(arts.length&&arts[0].flat){
    const sets={};arts.forEach(a=>{const h=a.flat.setNameTextMapHash;if(h!=null)sets[h]=(sets[h]||0)+1;});
    const top=Object.entries(sets).filter(([,n])=>n>=2)[0];
    if(top)setTxt=`<div class="setfoot">${iTag(IC.inv_art)}<b>${esc(TABLO_GS.tx(top[0])||'сет')}</b><span class="cnt">${top[1]}</span></div>`;
  }
  $('secM').innerHTML=wHtml+`<div class="stats">${rows.join('')}</div>`+setTxt;

  $('secR').innerHTML=arts.map(a=>{
    let main,subs=[],lvl='?',rar=0,icon;
    if(a.flat){
      const r=a.reliquary||{};
      main=r.reliquaryMainstat;subs=r.reliquarySubstats||[];
      lvl='+'+(r.level||'?');
      rar=a.flat.rankLevel||0;icon=a.flat.icon;
    }else if(a.reliquary){
      const r=a.reliquary;
      main=r.mainPropId!=null?{mainPropId:r.mainPropId,statValue:r.mainValue}:{};
      lvl='+'+(r.level||0);
      rar=r.rar||0;
      subs=(r.appendPropIds||[]).map((pid,j)=>({appendPropId:pid,statValue:(r.appendPropValues||[])[j]}));
      icon=null;
    }
    const mi=main&&main.mainPropId?SUB[main.mainPropId]:null;
    const subHtml=(subs||[]).map(s=>{const m=SUB[s.appendPropId];
      return m?`<span class="ts">${sIcon(m[0])}${fmtSub(s.statValue,m[1])}</span>`:'';}).join('');
    return `<div class="tile"><div class="t-l">
      ${icon?artTileImg(icon):''}
      <div class="t-mv"><span class="ml">${mi?esc(RU[mi[0]]||''):'—'}</span><b>${mi?fmtKey(mi[0],+main.statValue||0):'—'}</b></div>
      <span class="t-rl">${lvl}</span><span class="t-st">${starTag(rar)}</span></div>
      <div class="t-subs">${subHtml}</div></div>`;
  }).join('')||'<div class="dim-note">Артефактов нет</div>';

  const tot={};
  arts.forEach(a=>{
    let subs=[];
    if(a.flat)subs=a.reliquary&&a.reliquary.reliquarySubstats||[];
    else if(a.reliquary)subs=(a.reliquary.appendPropIds||[]).map((pid,j)=>({appendPropId:pid,statValue:(a.reliquary.appendPropValues||[])[j]}));
    subs.forEach(s=>{tot[s.appendPropId]=(tot[s.appendPropId]||0)+(+s.statValue||0);});
  });
  const artsOf=id=>arts.filter(a=>{
    let subs=[];
    if(a.flat)subs=a.reliquary&&a.reliquary.reliquarySubstats||[];
    else if(a.reliquary)subs=(a.reliquary.appendPropIds||[]).map((pid,j)=>({appendPropId:pid}));
    return subs.some(s=>s.appendPropId===id);
  });
  $('subCount').innerHTML=Object.entries(tot).map(([id,v])=>{
    const m=SUB[id];if(!m)return '';
    const [key,pct]=m,x=v/(MAXROLL[key]||1);
    return `<span class="sc"><i>${x.toFixed(1)}/${artsOf(id).length*6}</i>${sIcon(key)}<b>${pct?v.toFixed(1)+'%':fmtInt(v)}</b></span>`;
  }).join('');

  startFx(el);
  renderSearch();
}

/* ---------- редактор ---------- */
function initEditor(){
  const card=$('bigCard');
  $('btnEdit').onclick=()=>{
    const info=show[selBig]&&show[selBig].info;if(!info)return;
    const nm=info.name||'';custom[nm]=custom[nm]||{};
    snap=JSON.parse(JSON.stringify(custom[nm]));
    editMode=true;card.classList.add('editing');
    $('editBar').classList.remove('hidden');
    $('capInput').value=custom[nm].caption||'';
    $('chkAdaptive').classList.toggle('on',custom[nm].adaptive!==false);
    renderBigCard();
  };
  $('btnCancel').onclick=()=>{
    const nm=show[selBig]&&show[selBig].info&&show[selBig].info.name||'';
    custom[nm]=snap||{};saveCustom();exitEdit();renderBigCard();
  };
  $('btnApply').onclick=()=>{
    const nm=show[selBig]&&show[selBig].info&&show[selBig].info.name||'';
    custom[nm]=custom[nm]||{};
    custom[nm].caption=$('capInput').value.trim()||undefined;
    custom[nm].adaptive=$('chkAdaptive').classList.contains('on');
    saveCustom();exitEdit();renderBigCard();
    TABLO_GS.pushClog('Карточка обновлена: '+nm);
  };
  $('chkAdaptive').onclick=()=>$('chkAdaptive').classList.toggle('on');
  $('imgInput').onchange=e=>{
    const file=e.target.files[0];if(!file)return;
    const rd=new FileReader();
    rd.onload=()=>{const nm=show[selBig]&&show[selBig].info&&show[selBig].info.name||'';
      custom[nm]=custom[nm]||{};custom[nm].img=rd.result;saveCustom();renderBigCard();};
    rd.readAsDataURL(file);
  };
  card.addEventListener('pointerdown',e=>{
    if(!editMode||!e.target.closest('#cardSplash'))return;
    const nm=show[selBig].info.name||'',cu=custom[nm]||{};
    let sx=e.clientX-(cu.dx||0),sy=e.clientY-(cu.dy||0);
    const mv=ev=>{
      cu.dx=Math.max(-60,Math.min(60,ev.clientX-sx));
      cu.dy=Math.max(-40,Math.min(40,ev.clientY-sy));
      const img=document.querySelector('#cardSplash img');
      if(img){img.style.setProperty('--dx',cu.dx+'px');img.style.setProperty('--dy',cu.dy+'px');}
    };
    const up=()=>{saveCustom();window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);};
    window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up);
  });
}
function exitEdit(){editMode=false;$('bigCard').classList.remove('editing');$('editBar').classList.add('hidden');}

/* ---------- тумблеры ---------- */
const TOGGLES=[['showUid','Показать UID'],['showNick','Показать никнейм'],['subQ','Качество сабстатов'],['subBreak','Разбивка сабстатов']];
function renderToggles(){
  const box=$('toggles');box.innerHTML='';
  TOGGLES.forEach(([id,label])=>{
    const el=document.createElement('label');
    el.className='tgl'+(opts[id]?' on':'');
    el.innerHTML=`<span class="dia">◆</span>${label}`;
    el.onclick=()=>{opts[id]=!opts[id];saveOpts();el.classList.toggle('on',opts[id]);
      if(id==='subQ'||id==='subBreak')TABLO_GS.pushClog('«'+label+'» — эффект отрисовки в Фазе 2');
      renderBigCard();};
    box.appendChild(el);
  });
}

/* ---------- поиск ---------- */
function renderSearch(){
  const box=$('searchBody');if(!box)return;
  const q=($('searchInput').value||'').toLowerCase();
  const rows=(arr,cap,src)=>{const m=arr.filter(x=>(x.name||'').toLowerCase().includes(q)).slice(0,12);
    return m.length?`<div class="s-cap">${cap}</div>`+m.map(x=>
      `<div class="s-row" data-src="${src}" data-i="${x.i}">${x.icon?TABLO_GS.imgTag(x.icon.img,x.icon.imgFb):''}<span>${esc(x.name)}</span></div>`).join(''):'';};
  const s=show.map((x,i)=>({name:x.info.name,i,icon:x.info.img?{img:x.info.img,imgFb:x.info.imgFb}:null}));
  const b=buildChars.map((x,i)=>({name:x.name,i,icon:x.icon}));
  const r=(S().roster||[]).map((c,i)=>({name:c.name,i,icon:null}));
  box.innerHTML=rows(s,'ПОКАЗ','show')+rows(b,'СОХРАНЁННЫЕ СБОРКИ','build')+
    (q?rows(r,'РОСТЕР','roster'):'')||'<div class="s-cap">Ничего не найдено</div>';
  box.querySelectorAll('.s-row').forEach(rw=>rw.onclick=()=>{
    const i=+rw.dataset.i;
    if(rw.dataset.src==='show'){selBig=i;renderShowChips();renderBigCard();}
    else if(rw.dataset.src==='build'){const bc=buildChars[i];if(bc){const j=show.findIndex(x=>x.info.name===bc.name);
      if(j>=0){selBig=j;renderShowChips();renderBigCard();}
      else TABLO_GS.pushClog('«'+bc.name+'»: только сборка, живой карточки нет');}}
    else{const rc=S().roster[i];if(rc)TABLO_GS.pushClog('«'+rc.name+'»: персонаж из ростера — карточка появится после привязки к витрине или сборке');}
    $('searchPanel').classList.add('hidden');
  });
}

/* ---------- частицы ---------- */
let fxRun=false;
function startFx(el){
  const cv=$('cardFx'),card=$('bigCard');
  if(!cv||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const g=cv.getContext('2d');
  const col=ELC[el]||'#8fa8cc';
  let W=cv.width=card.clientWidth,H=cv.height=card.clientHeight;
  const P=Array.from({length:44},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.8+.6,s:Math.random()*.5+.2,w:Math.random()*6.28}));
  if(fxRun)return;fxRun=true;
  (function loop(){
    if(!document.body.contains(cv))return;
    if(cv.width!==card.clientWidth){W=cv.width=card.clientWidth;H=cv.height=card.clientHeight;}
    g.clearRect(0,0,W,H);g.fillStyle=col;g.globalAlpha=.55;
    P.forEach(p=>{p.y-=p.s;if(p.y<0)p.y=H;p.x+=Math.sin((p.y/40)+p.w)*.3;
      g.beginPath();g.arc(p.x,p.y,p.r,0,6.28);g.fill();});
    requestAnimationFrame(loop);
  })();
}

/* ---------- SHARE ---------- */
function sharePNG(){
  const it=show[selBig];if(!it||!it.raw){TABLO_GS.pushClog('SHARE: нет данных карточки');return;}
  const f=it.raw.fightPropMap||{},c=document.createElement('canvas');
  c.width=1200;c.height=640;const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,c.height,0,0);
  gr.addColorStop(0,'#141d33');gr.addColorStop(1,'#2a3550');
  g.fillStyle=gr;g.fillRect(0,0,c.width,c.height);
  g.fillStyle='#fff';g.font='bold 42px serif';g.fillText(it.info.name||'',30,60);
  g.font='16px sans-serif';g.fillStyle='rgba(255,255,255,.8)';
  g.fillText('Ур. '+(it.info.lvl||'?')+' · C'+(it.info.cons??'?')+' · UID '+profUid,30,92);
  let y=150;g.font='15px sans-serif';g.fillStyle='#fff';
  ROWS.forEach(r=>{const v=+f[r.v]||0;g.fillText((RU[r.key]||'')+': '+(r.pct?fmtPct(v):fmtInt(v)),30,y);y+=28;});
  const a=document.createElement('a');a.download='card_'+(it.info.name||'char')+'.png';a.href=c.toDataURL('image/png');a.click();
  TABLO_GS.pushClog('Экспорт PNG выполнен (упрощённый)');
}

/* ---------- старт ---------- */
if(window.TABLO_GS)initPage();
else document.addEventListener('DOMContentLoaded',()=>{ if(window.TABLO_GS) initPage(); });
