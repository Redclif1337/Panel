/* TABLO · страница профиля Genshin (логика) · v9.38 */
window.TABLO=window.TABLO||{pages:{},closers:[]};

/* ---------- цепочка картинок ---------- */
window.imgStep=el=>{
  if(el.dataset.log==='1')TABLO_GS.pushClog('Ассет 404: '+(el.currentSrc||el.src));
  const st=(el.dataset.steps||'').split('|').filter(Boolean);
  if(!st.length){el.style.display='none';return;}
  el.src=st.shift();
  el.dataset.steps=st.join('|');
};
const imgChain=(steps,attr,log)=>{const l=[...new Set(steps.filter(Boolean))];if(!l.length)return '';
  return `<img ${attr||''} src="${l[0]}" data-src0="${l[0]}" ${log?'data-log="1"':''} data-steps="${l.slice(1).join('|')}" onerror="window.imgStep(this)" alt="">`;};

/* ---------- карты иконок ---------- */
const IC={
  search:'ui/Icon_Fulminating_Sandstorm.webp',
  gear:'ui/Icon_Ley_Line_Disorder.webp',
  journal:'ui/Icon_Most_Recent_Duel.webp',
  copy:null,
  share:'ui/Icon_Photo_Mode.webp',
  star:'ui/Icon_Abyssal_Star.webp',
  inv_art:'ui/Icon_Inventory_Artifacts.webp',
  inv_wpn:'ui/Icon_Inventory_Weapons.webp',
  cons:'ui/Icon_Archive_Books.webp'
};

const EIC={pyro:'Pyro',hydro:'Hydro',anemo:'Anemo',electro:'Electro',dendro:'Dendro',cryo:'Cryo',geo:'Geo'};
const elIcon=k=>EIC[k]?iTag('element/Element_'+EIC[k]+'.webp'):'';
const iTag=(f,cls)=>{if(!f)return '';
  const bare=f.replace(/\.webp$/,'.png').replace(/^ui\//,'');
  const withUi=/^UI_/i.test(bare)?bare:('UI_'+bare);
  return imgChain([
    'assets/data/genshin/icons/'+f,
    TABLO_GS.EK+'/asset?path='+encodeURIComponent(withUi),
    'https://enka.network/ui/'+encodeURIComponent(withUi),
    'https://api.ambr.top/assets/UI/'+encodeURIComponent(withUi),
    'https://gi.yatta.moe/assets/UI/'+encodeURIComponent(withUi),
    TABLO_GS.EK+'/asset?path='+encodeURIComponent(bare)
  ],`class="${cls||''}"`);
};

const STAR_SVG='<svg class="st-ic" width="12" height="12" viewBox="0 0 20 20" fill="currentColor"><path d="M10 1.6l2.55 5.17 5.71.83-4.13 4.02.98 5.68L10 14.62l-5.09 2.68.98-5.68-4.13-4.02 5.71-.83L10 1.6z"/></svg>';
const starTag=n=>(n>0?STAR_SVG.repeat(n):'');

const COPY_SVG='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
const LOCK_SVG='<svg class="lock" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const FETTER_SVG='<svg class="fet-ic" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25"><circle cx="12" cy="12" r="9.4"/><path d="M12 16.5c-.2 0-3.9-2.4-4.9-4.7-.6-1.4.2-3 1.8-3 1 0 1.7.5 2.2 1.2l.9 1 .9-1c.5-.7 1.2-1.2 2.2-1.2 1.6 0 2.4 1.6 1.8 3-1 2.3-4.7 4.7-4.9 4.7z"/></svg>';

const mkStatSvg=inner=>`<svg class="st-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

const STATCOL={
  hp:'#5ec8f8',
  atk:'#f39c4b',
  def:'#82c96b',
  em:'#46d6c8',
  cr:'#ff7b6b',
  cd:'#ff9e5e',
  er:'#9be15d',
  dmg_pyro:'#ff6b4a',
  dmg_hydro:'#4dc4f7',
  dmg_anemo:'#58d6b7',
  dmg_electro:'#b589ff',
  dmg_dendro:'#9fd45b',
  dmg_cryo:'#8ce8f0',
  dmg_geo:'#f0b84b',
  dmg_physical:'#e2b47c',
  heal_out:'#7de28d'
};
STATCOL.hp_pct=STATCOL.hp;
STATCOL.atk_pct=STATCOL.atk;
STATCOL.def_pct=STATCOL.def;

const STAT_SVGS={
  hp:mkStatSvg('<path d="M12 20.5s-7.5-4.7-9.2-9.5C1.5 7.4 4.2 4 7.8 4c2.1 0 3.5 1 4.2 2.1C12.7 5 14.1 4 16.2 4c3.6 0 6.3 3.4 5 7-1.7 4.8-9.2 9.5-9.2 9.5z"/>'),
  atk:mkStatSvg('<path d="M14.5 4.5l5 5L9 20H4v-5L14.5 4.5z"/><path d="M12.5 6.5l5 5"/><path d="M4 20l4-4"/>'),
  def:mkStatSvg('<path d="M12 3l8 3.5v5.5c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10V6.5L12 3z"/>'),
  em:mkStatSvg('<path d="M12 3C7.8 8.2 5.5 11.7 5.5 15a6.5 6.5 0 0 0 13 0c0-3.3-2.3-6.8-6.5-12z"/><circle cx="12" cy="14.8" r="2.2"/>'),
  cr:mkStatSvg('<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  cd:mkStatSvg('<path d="M12 2l2.4 5.8L20 10l-4.2 3.8L17 20l-5-3.2L7 20l1.2-6.2L4 10l5.6-2.2L12 2z"/>'),
  er:mkStatSvg('<path d="M13 2L4.5 13.5H12L11 22l8.5-11.5H12L13 2z"/>'),
  dmg_pyro:mkStatSvg('<path d="M12 2.5c1.8 3.2 1.2 5.4-.4 7 2.4-.3 4.2-2 4.6-4.4 2.1 2 3.3 4.8 3.3 7.9A8.5 8.5 0 1 1 3.5 13c0-3.8 2.4-7.6 8.5-10.5z"/><path d="M12 18.5a3 3 0 0 0 2.2-5c-1.8.4-2.8 1.7-3.4 2.8-.5.9-.2 2.2 1.2 2.2z"/>'),
  dmg_hydro:mkStatSvg('<path d="M12 3C7.2 8.6 5 12 5 15.2a7 7 0 0 0 14 0C19 12 16.8 8.6 12 3z"/>'),
  dmg_anemo:mkStatSvg('<path d="M3 9h12.5a3 3 0 1 0-3-3"/><path d="M3 14h15.5a3 3 0 1 1-3 3"/><path d="M4 18.5h7"/>'),
  dmg_electro:mkStatSvg('<polygon points="12,3 19,12 12,21 5,12"/><circle cx="12" cy="12" r="2"/>'),
  dmg_dendro:mkStatSvg('<path d="M5 19C5 10.5 11.5 5 19.5 5c0 8-5.5 14-14.5 14z"/><path d="M5 19L15 9"/>'),
  dmg_cryo:mkStatSvg('<path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9"/>'),
  dmg_geo:mkStatSvg('<polygon points="12,3 20,9 17,20 7,20 4,9"/><path d="M12 3v17"/>'),
  dmg_physical:mkStatSvg('<path d="M14.5 4.5l5 5L9 20H4v-5L14.5 4.5z"/>'),
  heal_out:mkStatSvg('<path d="M12 7v10M7 12h10"/><circle cx="12" cy="12" r="9"/>')
};
STAT_SVGS.hp_pct=STAT_SVGS.hp;
STAT_SVGS.atk_pct=STAT_SVGS.atk;
STAT_SVGS.def_pct=STAT_SVGS.def;

const mkWpSvg=inner=>`<svg class="wp-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

const WPN_PILL_SVGS={
  atk:mkWpSvg('<path d="M5 19L19 5"/><path d="M12 5h7v7"/>'),
  cd:mkWpSvg('<circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/>'),
  cr:mkWpSvg('<path d="M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/>'),
  er:mkWpSvg('<path d="M13 3L5 14h6l-1 7 8-11h-6l1-7z"/>'),
  em:mkWpSvg('<path d="M12 3.5C8 8.5 6 11.8 6 15a6 6 0 0 0 12 0c0-3.2-2-6.5-6-11.5z"/>'),
  hp:mkWpSvg('<path d="M12 20s-7-4.4-8.6-8.9C2.2 7.7 4.7 4.5 8 4.5c2 0 3.3.9 4 2 .7-1.1 2-2 4-2 3.3 0 5.8 3.2 4.6 6.6C19.6 15.6 12 20 12 20z"/>')
};

const sIcon=k=>{
  const key=k||'atk';
  const svg=STAT_SVGS[key]||STAT_SVGS.atk;
  const col=STATCOL[key];
  return col?`<span class="s-ic" style="color:${col}">${svg}</span>`:svg;
};
const wPillIcon=k=>WPN_PILL_SVGS[k]||sIcon(k);

/* ---------- словари ---------- */
const BGMAP_IDX={
  geo:0,
  anemo:1,
  hydro:2,
  cryo:3,
  electro:4,
  pyro:5,
  dendro:6
};
const ELC={pyro:'#ff6b4a',hydro:'#4dc4f7',electro:'#b589ff',cryo:'#8ce8f0',anemo:'#58d6b7',geo:'#f0b84b',dendro:'#9fd45b'};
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
const elKey=el=>{
  const s=String(el||'').toLowerCase().replace(/^element_/,'').replace(/^cost_elem_/,'').trim();
  return ELKEY[s]||'';
};
const ROMAN=['I','II','III','IV','V','VI'];
const TALENT_TYPES=['Обычная атака','Элементальный навык','Взрыв стихии'];

const PLAYER_EL_SUFFIX={
  anemo:'PlayerWind',
  geo:'PlayerRock',
  electro:'PlayerElectric',
  dendro:'PlayerGrass',
  hydro:'PlayerWater',
  pyro:'PlayerFire',
  cryo:'PlayerIce'
};

const SKILL_DEPOT_EL={
  '502':'pyro','702':'pyro',
  '503':'hydro','703':'hydro',
  '504':'anemo','704':'anemo',
  '505':'cryo','705':'cryo',
  '506':'geo','706':'geo',
  '507':'electro','707':'electro',
  '508':'dendro','708':'dendro'
};

/* --- запасные карты по кодам иконок/ID --- */
const WPN_ICON_FIX={
  'sword_weaponquestsnezhnaya':'Клинок озарения',
  'weaponquestsnezhnaya':'Клинок озарения'
};
const REL_SET_ID_FIX={
  '15048':'Сердце горна',
  '15046':'Застывшее в тени разочарование'
};
const SILENT_MISS_SKILLS=new Set([]);
const BLOCKED_API_KEYS=new Set([]);
const deadApiKeys=new Set();

/* --- нормализация имён и канон --- */
const normName=n=>String(n||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/g,'');
const NAME_CANON={
  'рейзор':'Рэйзор','сара':'Кудзё Сара','кудзесара':'Кудзё Сара',
  'райден':'Райдэн Сёгун','райденсегун':'Райдэн Сёгун','кукисинобу':'Куки Синобу'
};
const EL_FIX={
  'рейзор':'electro','тома':'pyro','кудзесара':'electro','яэмико':'electro',
  'хейдзо':'anemo','кирара':'dendro','альхайтам':'dendro','дэхья':'pyro',
  'шарлотта':'cryo','тиори':'geo','ситлали':'cryo','иансан':'electro',
  'ифа':'anemo','далия':'hydro','дурин':'pyro','ягода':'anemo','кукисинобу':'electro',
  'чжунли':'geo','чжун ли':'geo','zhongli':'geo'
};
function isFemaleTraveler(raw,info){
  const aid=String((raw&&raw.avatarId)!=null?raw.avatarId:(info&&info.id)!=null?info.id:'');
  const icStr=String((info&&(info.img||info.imgFb))||'').toLowerCase();
  const meta=(aid&&S().avDump&&S().avDump[aid])||{};
  const metaIcon=String((TABLO_GS.findIcon&&TABLO_GS.findIcon(meta))||meta.iconName||meta.sideIconName||'').toLowerCase();
  return aid==='10000007'||aid==='7'||icStr.includes('playergirl')||metaIcon.includes('playergirl');
}
function resolveTravelerName(name,raw,info){
  const aid=String((raw&&raw.avatarId)!=null?raw.avatarId:(info&&info.id)!=null?info.id:'');
  const icStr=String((info&&(info.img||info.imgFb))||'').toLowerCase();
  const meta=(aid&&S().avDump&&S().avDump[aid])||{};
  const metaIcon=String((TABLO_GS.findIcon&&TABLO_GS.findIcon(meta))||meta.iconName||meta.sideIconName||'').toLowerCase();
  if(aid==='10000005'||aid==='5'||icStr.includes('playerboy')||metaIcon.includes('playerboy'))return 'Путешественник';
  if(aid==='10000007'||aid==='7'||icStr.includes('playergirl')||metaIcon.includes('playergirl'))return 'Путешественница';
  return name||'';
}
const canonName=(n,raw,info)=>{
  const base=NAME_CANON[normName(n)]||String(n||'');
  if(/путешественник|путешественница|traveler|aether|lumine/i.test(base)||/путешественник|путешественница/i.test(String(n||''))){
    return resolveTravelerName(base,raw,info);
  }
  return base;
};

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
const ROWKEY={'hp':'2000','hp_pct':'2000','atk':'2001','atk_pct':'2001','def':'2002','def_pct':'2002',
  'em':'28','cr':'20','cd':'22','er':'23',
  'dmg_pyro':'dmg_pyro','dmg_hydro':'dmg_hydro','dmg_anemo':'dmg_anemo',
  'dmg_electro':'dmg_electro','dmg_dendro':'dmg_dendro','dmg_cryo':'dmg_cryo','dmg_geo':'dmg_geo','dmg_physical':'dmg_physical'};
const WPN_K={'FIGHT_PROP_BASE_ATTACK':'2001','FIGHT_PROP_CRITICAL':'20','FIGHT_PROP_CRITICAL_HURT':'22',
  'FIGHT_PROP_CHARGE_EFFICIENCY':'23','FIGHT_PROP_ELEMENT_MASTERY':'28','FIGHT_PROP_HP':'2000'};
const kOfProp=p=>{const m=SUB[p];if(m){const k=ROWKEY[m[0]];if(k)return k;}
  if(WPN_K[p])return WPN_K[p];return p;};
const MAXROLL={'hp':298.75,'atk':19.45,'def':23.15,'em':23.31,'hp_pct':5.83,'atk_pct':5.83,'def_pct':7.29,'cr':3.89,'cd':7.77,'er':6.48};
const RU={
  hp:'HP',hp_pct:'HP',
  atk:'Сила атаки',atk_pct:'Сила атаки',
  def:'Защита',def_pct:'Защита',
  em:'Мастерство стихий',
  cr:'Шанс крит. попадания',
  cd:'Крит. урон',
  er:'Восст. энергии',
  dmg_pyro:'Бонус Пиро урона',
  dmg_hydro:'Бонус Гидро урона',
  dmg_anemo:'Бонус Анемо урона',
  dmg_electro:'Бонус Электро урона',
  dmg_dendro:'Бонус Дендро урона',
  dmg_cryo:'Бонус Крио урона',
  dmg_geo:'Бонус Гео урона',
  dmg_physical:'Физ. бонус',
  heal_out:'Бонус лечения'
};
const RU2={'FIGHT_PROP_PHYSICAL_ADD_HURT':'Физ. бонус','FIGHT_PROP_HEAL_ADD':'Бонус лечения',
  'FIGHT_PROP_FIRE_ADD_HURT':'Бонус Пиро','FIGHT_PROP_HYDRO_ADD_HURT':'Бонус Гидро',
  'FIGHT_PROP_WIND_ADD_HURT':'Бонус Анемо','FIGHT_PROP_ELEC_ADD_HURT':'Бонус Электро',
  'FIGHT_PROP_GRASS_ADD_HURT':'Бонус Дендро','FIGHT_PROP_ICE_ADD_HURT':'Бонус Крио','FIGHT_PROP_ROCK_ADD_HURT':'Бонус Гео'};
const statRu=id=>{
  const m=SUB[id];
  if(m&&RU[m[0]])return RU[m[0]];
  if(RU2[id])return RU2[id];
  const low=String(id||'').toLowerCase();
  if(low.includes('defense')||low.includes('def'))return 'Защита';
  if(low.includes('attack')||low.includes('atk'))return 'Сила атаки';
  if(low.includes('hp'))return 'HP';
  if(low.includes('mastery')||low.includes('em'))return 'Мастерство стихий';
  if(low.includes('critical_hurt')||low.includes('cd'))return 'Крит. урон';
  if(low.includes('critical')||low.includes('cr'))return 'Шанс крит. попадания';
  if(low.includes('charge')||low.includes('er'))return 'Восст. энергии';
  return String(id||'').replace('FIGHT_PROP_','');
};
const ICON_FP={
  'FIGHT_PROP_BASE_ATTACK':'atk',
  'FIGHT_PROP_ATTACK_PERCENT':'atk_pct',
  'FIGHT_PROP_CRITICAL_HURT':'cd',
  'FIGHT_PROP_CRITICAL':'cr',
  'FIGHT_PROP_MAX_HP':'hp',
  'FIGHT_PROP_HP_PERCENT':'hp_pct',
  'FIGHT_PROP_ELEMENT_MASTERY':'em',
  'FIGHT_PROP_CHARGE_EFFICIENCY':'er',
  'FIGHT_PROP_HP':'hp'
};
const PO={'EQUIP_BRACER':0,'EQUIP_NECKLACE':1,'EQUIP_SHOES':2,'EQUIP_RING':3,'EQUIP_DRESS':4};
const PO2=['flower','plume','sands','goblet','circlet'];
const ELA={pyro:'FIRE',hydro:'HYDRO',anemo:'WIND',electro:'ELEC',dendro:'GRASS',cryo:'ICE',geo:'ROCK'};
const BASE_FP={'2000':'1','2001':'4','2002':'7'};
const ROWS=[
  {v:'2000',key:'hp'},{v:'2001',key:'atk'},{v:'2002',key:'def'},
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
const assetName=f=>{let b=String(f||'');return /\.[a-z0-9]+$/i.test(b)?b.replace(/\.webp$/i,'.png'):b+'.png';};

/* --- Ambr + резервный источник --- */
const DATA_BASES=['https://api.ambr.top/v2/ru/','https://gi.yatta.moe/api/v2/ru/'];
const loggedErrs=new Set();
function clogOnce(key,msg){
  if(loggedErrs.has(key))return;
  loggedErrs.add(key);
  TABLO_GS.pushClog(msg);
}
let ambrCache={};
try{ambrCache=JSON.parse(localStorage.getItem('ambrCache')||'{}');}catch(e){}
const ambrSave=()=>{try{localStorage.setItem('ambrCache',JSON.stringify(ambrCache));}catch(e){}};
async function ambrGet(kind,id,force){
  const key=kind+'/'+(id||'');
  if(BLOCKED_API_KEYS.has(key))return null;
  if(!force&&ambrCache[key])return ambrCache[key];
  if(!force&&deadApiKeys.has(key))return null;
  const silentMiss=(kind==='skill'&&id&&SILENT_MISS_SKILLS.has(String(id)));
  let lastErr='';
  for(const base of DATA_BASES){
    try{
      const r=await fetch(base+kind+(id?'/'+encodeURIComponent(id):''),{cache:force?'reload':'no-store'});
      if(!r.ok){lastErr='HTTP '+r.status;continue;}
      const j=await r.json();
      const d=(j&&j.data!==undefined)?j.data:j;
      if(d&&typeof d==='object'){
        deadApiKeys.delete(key);
        ambrCache[key]=d;
        ambrSave();
        return d;
      }
    }catch(e){
      lastErr=(e&&e.message)||'сеть';
    }
  }
  if(id){
    deadApiKeys.add(key);
    if(!silentMiss)clogOnce('api:'+key,'Данные '+key+' недоступны ('+(lastErr||'сеть')+')');
  }
  return null;
}

function resolveGenderTags(str,preferFemale){
  let s=String(str||'');
  let prev='';
  while(prev!==s){
    prev=s;
    s=s.replace(/\{F#([^{}]*)\}\s*\{M#([^{}]*)\}/gi,(_,f,m)=>preferFemale?f:m);
    s=s.replace(/\{M#([^{}]*)\}\s*\{F#([^{}]*)\}/gi,(_,m,f)=>preferFemale?f:m);
    s=s.replace(/\{F#([^{}]*)\}/gi,(_,f)=>preferFemale?f:'');
    s=s.replace(/\{M#([^{}]*)\}/gi,(_,m)=>!preferFemale?m:'');
  }
  return s;
}

function cleanPlainText(t,preferFemale){
  if(t==null)return '';
  if(typeof t==='object'){
    if(t.desc||t.description||t.name||t.title||t.info||t.effect)
      return cleanPlainText(t.desc||t.description||t.name||t.title||t.info||t.effect,preferFemale);
    return '';
  }
  let s=String(t);
  if(s==='[object Object]')return '';
  s=resolveGenderTags(s,preferFemale);
  s=s.replace(/\\n/g,'\n').replace(/\\r/g,'');
  s=s.replace(/\{LINK[^}]*\}/gi,'').replace(/\{\/LINK\}/gi,'');
  s=s.replace(/<\/?color[^>]*>/gi,'');
  s=s.replace(/<\/?(?:i|b|u|em|strong|span|p|div)[^>]*>/gi,'');
  s=s.replace(/<br\s*\/?>/gi,'\n');
  s=s.replace(/#?\{[^}]*param\d+[^}]*\}/gi,'');
  s=s.replace(/#+/g,'');
  s=s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&quot;/g,'"');
  s=s.replace(/[ \t]{2,}/g,' ');
  s=s.replace(/\n{3,}/g,'\n\n').trim();
  return s;
}

const SUBHEADS=['Обычная атака','Заряженная атака','Атака в падении','Маска Красной Смерти','Долг жизни'];

function fmtDesc(t,preferFemale){
  const plain=cleanPlainText(t,preferFemale);
  if(!plain)return '';
  return plain.split('\n').map(line=>{
    const tr=line.trim();
    if(!tr)return '<div class="ti-gap"></div>';
    const isSubhead=SUBHEADS.some(h=>tr===h||tr===h+':');
    if(isSubhead)return `<div class="ti-sh">${esc(tr.replace(/:$/,''))}</div>`;
    return `<div class="ti-p">${esc(tr)}</div>`;
  }).join('');
}

/* --- безопасный тег иконки персонажа с fallback-цепочкой --- */
function avatarIconHtml(info,raw,id){
  const steps=[];
  if(info){
    if(info.img)steps.push(info.img);
    if(info.imgFb)steps.push(info.imgFb);
  }
  const aid=String(id||(raw&&raw.avatarId)||(info&&info.id)||'');
  if(aid&&S().avDump&&S().avDump[aid]){
    const fi=TABLO_GS.findIcon&&TABLO_GS.findIcon(S().avDump[aid]);
    if(fi){
      const an=assetName(fi);
      steps.push(TABLO_GS.EK+'/asset?path='+encodeURIComponent(an));
      steps.push('https://enka.network/ui/'+encodeURIComponent(an));
      steps.push('https://api.ambr.top/assets/UI/'+encodeURIComponent(an));
      steps.push('https://gi.yatta.moe/assets/UI/'+encodeURIComponent(an));
    }
  }
  const cod=codeOf(raw,info);
  if(cod){
    const ui=`UI_AvatarIcon_${cod}.png`;
    steps.push(TABLO_GS.EK+'/asset?path='+encodeURIComponent(ui));
    steps.push('https://enka.network/ui/'+encodeURIComponent(ui));
    steps.push('https://api.ambr.top/assets/UI/'+encodeURIComponent(ui));
  }
  return steps.length?imgChain(steps,''):'';
}

/* --- поиск в ростере --- */
const nmLast=n=>{const w=String(n||'').trim().split(/\s+/);return w.length>1?w[w.length-1]:String(n||'');};
function rosterOf(name){
  const R=S().roster||[];
  let i;
  try{i=TABLO_GS.matchChar(name);}catch(e){i=-1;}
  if(i>=0&&R[i])return R[i];
  let c=R.find(x=>x.name===name);
  if(c)return c;
  const last=nmLast(name);
  if(last&&last!==String(name||'')){
    c=R.find(x=>x.name===last);
    if(c)return c;
    c=R.find(x=>String(x.name||'').includes(last));
    if(c)return c;
  }
  return null;
}
function dumpEl(id,fix){
  try{
    const meta=S().avDump&&S().avDump[String(id)];
    if(!meta)return '';
    const pe=TABLO_GS.parseEl?TABLO_GS.parseEl(meta,fix||null):'';
    return elKey(pe||'');
  }catch(e){return '';}
}
function elOfName(name,id){
  let e=elKey((rosterOf(name)||{}).el||'');
  if(e)return e;
  e=EL_FIX[normName(name)];
  if(e)return e;
  return dumpEl(id,TABLO_GS.ID_FIX?TABLO_GS.ID_FIX[String(id||'')]:null);
}
function dumpIcon(id){
  try{
    const meta=S().avDump&&S().avDump[String(id)];
    if(!meta)return null;
    const fi=TABLO_GS.findIcon&&TABLO_GS.findIcon(meta);
    if(!fi)return null;
    return {img:TABLO_GS.EK+'/asset?path='+encodeURIComponent(assetName(fi)),
      imgFb:'https://enka.network/ui/'+encodeURIComponent(assetName(fi))};
  }catch(e){return null;}
}
function inferElFromRaw(raw){
  if(!raw||typeof raw!=='object')return '';
  const depot=raw.skillDepotId!=null?String(raw.skillDepotId):'';
  if(depot&&SKILL_DEPOT_EL[depot])return SKILL_DEPOT_EL[depot];
  const sids=Object.keys(raw.skillLevelMap||{});
  for(const sid of sids){
    if(/^10055|^10056|^10057|^10058/.test(sid))return 'dendro';
  }
  const fp=raw.fightPropMap||{};
  const map=[
    ['pyro','40','FIGHT_PROP_FIRE_ADD_HURT'],
    ['hydro','42','FIGHT_PROP_HYDRO_ADD_HURT'],
    ['anemo','44','FIGHT_PROP_WIND_ADD_HURT'],
    ['electro','41','FIGHT_PROP_ELEC_ADD_HURT'],
    ['dendro','43','FIGHT_PROP_GRASS_ADD_HURT'],
    ['cryo','45','FIGHT_PROP_ICE_ADD_HURT'],
    ['geo','46','FIGHT_PROP_ROCK_ADD_HURT']
  ];
  for(const [k,numId,fpName] of map){
    if((+fp[fpName]||0)>0||(+fp[numId]||0)>0)return k;
  }
  return '';
}
function resolveEl(info,raw){
  if(isTraveler(raw,info)){
    const byRaw=inferElFromRaw(raw);
    if(byRaw)return byRaw;
  }
  let e=elKey(info.el);
  if(e)return e;
  try{const r2=rosterOf(info.name||'');if(r2&&r2.el){const k=elKey(r2.el);if(k)return k;}}catch(err){}
  const f=EL_FIX[normName(info.name)];
  if(f)return f;
  try{
    const r3=dumpEl(raw&&raw.avatarId,TABLO_GS.ID_FIX?TABLO_GS.ID_FIX[String(raw&&raw.avatarId)]:null);
    if(r3)return r3;
  }catch(err){}
  return inferElFromRaw(raw);
}

const foldSync=w=>{
  if(!w)return;
  if(w.classList.contains('expanded')){w.style.maxHeight='';return;}
  const c=w.querySelector('.chipb');
  const wr=w.getBoundingClientRect();
  const bottom=c?c.getBoundingClientRect().bottom:(wr.top+60);
  w.style.maxHeight=Math.ceil(bottom-wr.top+10)+'px';
};

/* ---------- тултипы и подсветка статов (data-k) ---------- */
function initTips(){
  if(document.getElementById('gsTip'))return;
  const tip=document.createElement('div');
  tip.id='gsTip';tip.className='hidden';
  document.body.appendChild(tip);

  let activeAnchor=null;

  const positionTip=(clientX,clientY)=>{
    const w=tip.offsetWidth||390;
    const h=tip.offsetHeight||320;
    let x=(clientX!=null?clientX:120)+18;
    let y=(clientY!=null?clientY:120)-Math.min(48,h*0.2);
    if(x+w>window.innerWidth-10)x=Math.max(8,(clientX!=null?clientX:120)-w-18);
    if(y+h>window.innerHeight-10)y=Math.max(8,window.innerHeight-h-10);
    tip.style.left=Math.max(8,x)+'px';
    tip.style.top=Math.max(8,y)+'px';
  };

  document.addEventListener('pointerover',e=>{
    const t=e.target.closest&&e.target.closest('[data-tip]');
    if(!t||!t.dataset.tip)return;
    const isNew=activeAnchor!==t;
    activeAnchor=t;
    tip.innerHTML=t.dataset.tip;
    tip.classList.remove('hidden');
    if(isNew){
      tip.scrollTop=0;
      positionTip(e.clientX,e.clientY);
    }
  });
  document.addEventListener('pointermove',e=>{
    if(tip.classList.contains('hidden'))return;
    positionTip(e.clientX,e.clientY);
  });
  document.addEventListener('pointerout',e=>{
    const fromAnchor=e.target.closest&&e.target.closest('[data-tip]');
    const toAnchor=e.relatedTarget&&e.relatedTarget.closest&&e.relatedTarget.closest('[data-tip]');
    if(fromAnchor&&!toAnchor){
      activeAnchor=null;
      tip.classList.add('hidden');
    }
  });

  window.addEventListener('wheel',e=>{
    if(tip.classList.contains('hidden'))return;
    const canScroll=tip.scrollHeight>tip.clientHeight+1;
    if(!canScroll)return;
    const dy=e.deltaY;
    const atTop=tip.scrollTop<=0&&dy<0;
    const atBottom=tip.scrollTop+tip.clientHeight>=tip.scrollHeight-1&&dy>0;
    if(!atTop&&!atBottom){
      e.preventDefault();
      tip.scrollTop+=dy;
    }
  },{passive:false});

  const card=()=>document.getElementById('bigCard');
  document.addEventListener('pointerover',e=>{
    const t=e.target.closest&&e.target.closest('[data-k]');
    if(!t||!card())return;
    card().querySelectorAll('.k-lit').forEach(x=>x.classList.remove('k-lit'));
    card().querySelectorAll('[data-k="'+t.dataset.k+'"]').forEach(x=>x.classList.add('k-lit'));
  });
  document.addEventListener('pointerout',e=>{
    if(!card())return;
    if(e.target.closest&&e.target.closest('[data-k]'))
      card().querySelectorAll('.k-lit').forEach(x=>x.classList.remove('k-lit'));
  });
}

/* ---------- расстановка иконок по data-атрибутам ---------- */
function applyIcons(){
  const setSteps=(im,f)=>{
    if(!f)return;
    const bare=f.replace(/\.webp$/,'.png').replace(/^ui\//,'');
    const withUi=/^UI_/i.test(bare)?bare:('UI_'+bare);
    const steps=[
      'assets/data/genshin/icons/'+f,
      TABLO_GS.EK+'/asset?path='+encodeURIComponent(withUi),
      'https://enka.network/ui/'+encodeURIComponent(withUi),
      TABLO_GS.EK+'/asset?path='+encodeURIComponent(bare)
    ];
    im.dataset.src0=steps[0];
    im.dataset.steps=steps.slice(1).join('|');
    im.onerror=()=>window.imgStep(im);
    im.src=steps[0];
  };
  document.querySelectorAll('img[data-ic]').forEach(im=>{const f=IC[im.dataset.ic];if(f)setSteps(im,f);});
  document.querySelectorAll('img[data-el]').forEach(im=>setSteps(im,'element/Element_'+(EIC[im.dataset.el]||'Pyro')+'.webp'));
}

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

function setBannerAvChain(urls){
  const baAv=$('bnAv');if(!baAv)return;
  const l=urls.filter(Boolean);
  if(!l.length)return;
  baAv.dataset.steps=l.slice(1).join('|');
  baAv.dataset.src0=l[0];
  baAv.onerror=()=>window.imgStep(baAv);
  baAv.src=l[0];
}

/* ---------- инициализация ---------- */
async function initPage(){
  applyIcons();
  initTips();
  renderToggles();
  $('optSide').checked=opts.autoSide;
  $('optNames').checked=opts.hideNames;
  $('sidePanel').open=opts.autoSide;
  $('optSide').onchange=()=>{opts.autoSide=$('optSide').checked;saveOpts();$('sidePanel').open=opts.autoSide;};
  $('optNames').onchange=()=>{opts.hideNames=$('optNames').checked;saveOpts();renderShowChips();renderBuildChips();};
  ['gearTop','gearShow'].forEach(id=>$(id).onclick=e=>{e.stopPropagation();$('gearMenu').classList.toggle('hidden');});
  document.addEventListener('click',e=>{if(!e.target.closest('#gearMenu')&&!e.target.closest('#gearTop')&&!e.target.closest('#gearShow'))$('gearMenu').classList.add('hidden');});
  const cim=$('btnCopyUid')&&$('btnCopyUid').querySelector('img');
  if(cim)cim.outerHTML=COPY_SVG;
  $('btnCopyUid').onclick=()=>{
    const u=profUid||S().uid||'';
    if(navigator.clipboard)navigator.clipboard.writeText(u).catch(()=>{});
    TABLO_GS.pushClog('UID скопирован: '+u);
  };
  $('btnSearch').onclick=()=>{$('searchPanel').classList.toggle('hidden');if(!$('searchPanel').classList.contains('hidden'))$('searchInput').focus();};
  $('searchClose').onclick=()=>$('searchPanel').classList.add('hidden');
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('searchPanel').classList.add('hidden');$('gearMenu').classList.add('hidden');$('gsTip')&&$('gsTip').classList.add('hidden');}});
  $('searchInput').oninput=renderSearch;

  $('refChips').onclick=async()=>{await refreshProfile(true);TABLO_GS.pushClog('Витрина обновлена');};
  $('btnShare').onclick=sharePNG;
  $('btnAkasha').onclick=()=>TABLO_GS.pushClog('Вид Академии — Фаза 5: радар, плитки, агрегаты');
  $('btnASPrime').onclick=()=>TABLO_GS.pushClog('Калькулятор ASPrime: уточни, что связываем');
  $('buildFold').onclick=()=>{const w=$('chipsBuilds');w.classList.toggle('expanded');$('buildFold').textContent=w.classList.contains('expanded')?'∧':'⌄';foldSync(w);};
  document.querySelectorAll('.fil').forEach(f=>f.onclick=()=>{buildFilter=f.dataset.f;document.querySelectorAll('.fil').forEach(x=>x.classList.remove('act'));f.classList.add('act');renderBuildChips();});

  initEditor();
  try{const r=await fetch('assets/data/genshin/stats.json',{cache:'no-store'});if(r.ok)statDesc=(await r.json()).stats||{};}catch(e){}
  await Promise.all(['weapons_swords','weapons_claymores','weapons_polearms','weapons_catalysts','weapons_bows'].map(async f=>{
    try{const r=await fetch('assets/data/genshin/weapons/'+f+'.json');if(!r.ok)return;const d=await r.json();
      (d.weapons||[]).forEach(w=>{WDB[w.name]=w;});}catch(e){}}));
  await refreshProfile(false);
  await refreshBuilds();
  TABLO_GS.pushClog('Страница профиля: вёрстка разнесена по css/js · фаза 2.8');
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
      info.name=canonName(info.name,raw,info);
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
      const pp=pi.profilePicture||{};
      const pfpId=(pp.id!=null?String(pp.id):null)
        ||(pi.showAvatarHeadIcon!=null?String(pi.showAvatarHeadIcon):null)
        ||(pi.headImage&&pi.headImage.id!=null?String(pi.headImage.id):null)
        ||(pp.avatarId!=null?String(pp.avatarId):null);

      const meta=(pfpId&&S().avDump&&S().avDump[pfpId])
        ||(pp.avatarId!=null&&S().avDump&&S().avDump[String(pp.avatarId)])
        ||null;

      let ic=meta?TABLO_GS.findIcon(meta):'';
      if(!ic&&pp.avatarId!=null&&S().avDump&&S().avDump[String(pp.avatarId)]){
        ic=TABLO_GS.findIcon(S().avDump[String(pp.avatarId)])||'';
      }

      const ncId=pi.nameCardId;
      const ncMeta=(ncId!=null&&S().ncDump&&S().ncDump[String(ncId)])||null;
      const ncRaw=ncMeta?(TABLO_GS.findIcon(ncMeta)||ncMeta.iconName||ncMeta.picPath||''):'';
      const nc=ncRaw
        ?assetName(ncRaw)
        :(ic&&ic.startsWith('UI_AvatarIcon_')&&!/_Circle\.png$/i.test(ic)
          ?ic.replace('UI_AvatarIcon_','UI_NameCardPic_')+'_P.png'
          :null);

      const artSteps=[];
      if(nc){
        artSteps.push(TABLO_GS.EK+'/asset?path='+encodeURIComponent(nc));
        artSteps.push('https://enka.network/ui/'+encodeURIComponent(nc));
      }
      if(ic){
        const an=assetName(ic);
        artSteps.push(TABLO_GS.EK+'/asset?path='+encodeURIComponent(an));
        artSteps.push('https://enka.network/ui/'+encodeURIComponent(an));
      }
      artSteps.push('assets/data/genshin/icons/avatar/avatar_banner.png');
      setBannerChain(artSteps);

      const avSteps=[];
      if(ic){
        const an=assetName(ic);
        avSteps.push(TABLO_GS.EK+'/asset?path='+encodeURIComponent(an));
        avSteps.push('https://enka.network/ui/'+encodeURIComponent(an));
      }
      avSteps.push('assets/data/genshin/icons/avatar/avatar_banner.png');
      setBannerAvChain(avSteps);
    }catch(e){}
  }catch(e){
    clogOnce('profile:err','Профиль Enka: '+(e.message||'сеть')+' (502 — их сервер, данные из кэша)');
    show=[];
  }
  if(selBig>=show.length)selBig=0;
  renderShowChips();renderSearch();renderBigCard();
}

/* ---------- чипсы ПОКАЗ ---------- */
function renderShowChips(){
  const box=$('chipsShow');box.innerHTML='';
  show.forEach((it,i)=>{
    const cname=canonName(it.info.name,it.raw,it.info);
    it.info.name=cname;
    const el=document.createElement('span');
    el.className='chip'+(i===selBig?' act':'')+(opts.hideNames?' only-av':'');
    el.style.borderBottomColor=ELC[resolveEl(it.info,it.raw)]||'transparent';
    el.innerHTML=avatarIconHtml(it.info,it.raw,it.raw&&it.raw.avatarId)+
      (opts.hideNames?'':esc(cname||'ID'));
    el.onclick=()=>{selBig=i;renderShowChips();renderBigCard();};
    box.appendChild(el);
  });
}

/* ---------- сборки Enka + ростер (со слиянием дублей) ---------- */
async function refreshBuilds(){
  const byKey=new Map();
  const pushChar=(b,isRoster)=>{
    b.name=canonName(b.name,null,b);
    const k=normName(b.name);
    const ex=byKey.get(k);
    if(!ex){byKey.set(k,b);return;}
    if(isRoster&&b.name)ex.name=b.name;
    ['icon','el','wpn','cons','rar'].forEach(f=>{
      const bad=(ex[f]==null||ex[f]===''||ex[f]==='—'||(ex[f]===0&&f!=='cons'));
      if(bad&&b[f]!=null&&b[f]!==''&&b[f]!=='—')ex[f]=b[f];
    });
    if(!ex.id&&b.id)ex.id=b.id;
  };
  try{
    const d=await TABLO_GS.ekJSON(TABLO_GS.EK+'/builds',false);
    const m=d.builds||{};
    Object.keys(m).filter(k=>Array.isArray(m[k])&&m[k].length).forEach(id=>{
      const fromProf=profById[String(id)];
      if(fromProf){
        const ro=rosterOf(fromProf.info.name);
        pushChar({id,name:fromProf.info.name,el:resolveEl(fromProf.info,fromProf.raw),rar:fromProf.info.rar,
          cons:fromProf.info.cons,
          icon:fromProf.info.img?{img:fromProf.info.img,imgFb:fromProf.info.imgFb}:null,
          wpn:ro?ro.weapon:'—'},true);
        return;
      }
      const fix=TABLO_GS.ID_FIX?TABLO_GS.ID_FIX[String(id)]:null;
      const meta=(S().avDump&&S().avDump[String(id)])||{};
      const h=meta.NameTextMapHash!=null?meta.NameTextMapHash:meta.nameTextMapHash;
      let nm=(TABLO_GS.tx(h)||null)||(fix&&fix.name);
      if(!nm){const cod=TABLO_GS.codeName(TABLO_GS.findIcon(meta));if(cod&&TABLO_GS.CODE_FIX[String(cod).toLowerCase()])nm=TABLO_GS.CODE_FIX[String(cod).toLowerCase()];}
      if(!nm)nm='ID '+id;
      nm=canonName(nm,{avatarId:id},null);
      const elv=elOfName(nm,id);
      let icon=TABLO_GS.iconForId?TABLO_GS.iconForId(id):null;
      if(!icon||!icon.img)icon=dumpIcon(id)||icon;
      const ro2=rosterOf(nm);
      pushChar({id,name:nm,el:elv,rar:ro2?(+ro2.rare||0):0,
        cons:S().enkaInfo[nm]&&S().enkaInfo[nm].cons,
        icon:icon||null,wpn:ro2?ro2.weapon:'—'},false);
    });
    (S().roster||[]).forEach(c=>{
      if(!c||!c.name)return;
      const eid=c.id!=null?String(c.id):null;
      const cname=canonName(c.name,{avatarId:eid},c);
      pushChar({id:eid,name:cname,el:elKey(c.el||'')||elOfName(cname,eid),rar:+c.rare||0,
        cons:S().enkaInfo[cname]&&S().enkaInfo[cname].cons,
        icon:eid?((TABLO_GS.iconForId&&TABLO_GS.iconForId(eid))||dumpIcon(eid)):null,
        wpn:c.weapon||'—'},true);
    });
    buildChars=[...byKey.values()];
    Object.keys(m).forEach(id=>{
      m[id].forEach(b=>{
        const ad=b.avatar_data;
        if(!ad||typeof ad!=='object')return;
        const aid=String(ad.avatarId!=null?ad.avatarId:id);
        if(!buildEquipById[aid]){
          buildEquipById[aid]={ad,nm:null};
          try{
            const ci=TABLO_GS.charInfo(ad);
            if(ci&&ci.name){
              const cn=canonName(ci.name,ad,ci);
              buildEquipById[aid].nm=cn;
              buildEquipByName[cn]=buildEquipByName[cn]||{ad,nm:cn,aid};
            }
          }catch(e){}
        }
      });
    });
    clogOnce('builds:ok','Склад экипировки: '+Object.keys(buildEquipById).length+' id / '+
      Object.keys(buildEquipByName).length+' имён; лента: '+buildChars.length+' персонажей (сборки + ростер)');
  }catch(e){
    buildChars=[];
    clogOnce('builds:err','Сборки не загрузились: '+(e.message||'сеть'));
  }
  renderBuildChips();
  renderBigCard();
}
const eqHas=ad=>!!(ad&&(Array.isArray(ad.equipList)&&ad.equipList.length||Array.isArray(ad.reliquaries)&&ad.reliquaries.length||(ad.weapon&&ad.weapon.id)));

function mergeEquipSource(baseRaw,fallbackAd){
  if(!fallbackAd||typeof fallbackAd!=='object')return baseRaw;
  const out=Object.assign({},baseRaw);
  if((!Array.isArray(out.equipList)||!out.equipList.length)&&Array.isArray(fallbackAd.equipList)&&fallbackAd.equipList.length){
    out.equipList=fallbackAd.equipList;
  }
  if((!out.weapon||!out.weapon.id)&&fallbackAd.weapon&&fallbackAd.weapon.id){
    out.weapon=fallbackAd.weapon;
  }
  if((!Array.isArray(out.reliquaries)||!out.reliquaries.length)&&Array.isArray(fallbackAd.reliquaries)&&fallbackAd.reliquaries.length){
    out.reliquaries=fallbackAd.reliquaries;
  }
  return out;
}

function renderBuildChips(){
  const box=$('chipsBuilds');
  const g={};
  buildChars.forEach(b=>{
    const k=buildFilter==='el'?(EL_RU[b.el]||'Прочее')
      :buildFilter==='wpn'?(b.wpn||'Неизвестно')
      :buildFilter==='rar'?((b.rar||0)+'★')
      :'C'+(b.cons||0);
    (g[k]=g[k]||[]).push(b);
  });
  let keys=Object.keys(g);
  if(buildFilter==='el')keys.sort((a,b)=>(EL_ORDER.indexOf(a)+1||9)-(EL_ORDER.indexOf(b)+1||9));
  if(buildFilter==='rar')keys.sort((a,b)=>(+b.replace('★',''))-(+a.replace('★','')));
  if(buildFilter==='cons')keys.sort((a,b)=>(+a.slice(1))-(+b.slice(1)));
  let html='';
  if(!buildChars.length)html='<span class="dim-note">Сборки не загрузились</span>';
  else for(const k of keys){
    const col=buildFilter==='el'?(ELC[elKey(k)]||'#9aa7b8'):'var(--dim)';
    const cap=buildFilter==='el'?elIcon(elKey(k))+esc(k):esc(k);
    html+=`<div class="gcap" style="color:${col}">${cap}</div><div class="chips">`+g[k].map(b=>{
      const i=show.findIndex(x=>x.info.name===b.name);
      return `<span class="chipb${opts.hideNames?' only-av':''}" data-i="${i}" data-id="${b.id||''}">`+
        avatarIconHtml(b.icon,null,b.id)+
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
    TABLO_GS.pushClog('Персонаж «'+c.textContent.trim()+'» есть только в ростере — живой карточки нет (нужна витрина или сборка)');
  });
  requestAnimationFrame(()=>foldSync(box));
}

/* ---------- нормализация экипировки ---------- */
function normEquip(ad){
  const out={wp:null,arts:[]};
  if(Array.isArray(ad.equipList)&&ad.equipList.length){
    out.wp=ad.equipList.find(e=>e.flat&&/WEAPON/.test(e.flat.itemType||''))||null;
    out.arts=ad.equipList.filter(e=>e.flat&&/RELIQUARY/.test(e.flat.itemType||''))
      .sort((a,b)=>(PO[a.flat.equipType]??9)-(PO[b.flat.equipType]??9));
    return out;
  }
  if(ad.weapon&&ad.weapon.id){
    const vals=Object.values(ad.weapon.affixMap||{}).map(Number).filter(n=>!Number.isNaN(n)&&n>=0);
    out.wp={weapon:ad.weapon,id:ad.weapon.id,
      lvl:ad.weapon.level,affix:vals.length?Math.max(1,...vals):1};
  }
  if(Array.isArray(ad.reliquaries))
    out.arts=ad.reliquaries.map(r=>({reliquary:r,slot:PO2.indexOf(r.slot||'')}))
      .sort((a,b)=>(a.slot??9)-(b.slot??9));
  return out;
}

/* ---------- карточка ---------- */
const fmtSub=(v,pct)=>pct?'+'+(+v).toFixed(1)+'%':'+'+fmtInt(+v);
const fmtWProp=s=>{const pct=/PERCENT|CRITICAL|CHARGE/.test(s.appendPropId||'');
  const v=(s.statValue!=null?+s.statValue:+(s.propValue||0));
  return pct?v.toFixed(1)+'%':fmtInt(v);};

function iconStem(icon){
  return String(icon||'')
    .replace(/^UI_(?:EquipIcon|RelicIcon)_/i,'')
    .replace(/_[0-9]+(?=\.(?:png|webp)$)/i,'')
    .replace(/\.(?:png|webp)$/i,'')
    .toLowerCase();
}

function relicSetIdOf(a){
  if(!a||!a.flat)return '';
  const f=a.flat;
  if(f.setId!=null||f.suitId!=null)return String(f.setId||f.suitId);
  const m=String(f.icon||'').match(/UI_RelicIcon_(\d+)_/i);
  return m?m[1]:'';
}

function resolveWeaponName(wp,wStats,wRar){
  if(wp&&wp.flat){
    const f=wp.flat;
    const h=f.nameTextMapHash!=null?f.nameTextMapHash:(f.name&&f.name.textMapHash);
    const txName=h!=null?TABLO_GS.tx(h):'';
    if(txName)return txName;
    if(typeof f.name==='string'&&f.name&&!/^UI_/i.test(f.name))return f.name;
    const stem=iconStem(f.icon);
    if(stem&&WPN_ICON_FIX[stem])return WPN_ICON_FIX[stem];
  }
  const wid=String((wp&&(wp.id||(wp.weapon&&(wp.weapon.id||wp.weapon.weaponId))))||'');
  if(wid&&S().wpDump&&S().wpDump[wid]){
    const wm=S().wpDump[wid];
    const h=wm.NameTextMapHash!=null?wm.NameTextMapHash:(wm.nameTextMapHash!=null?wm.nameTextMapHash:wm.hash);
    const tx=h!=null?TABLO_GS.tx(h):'';
    if(tx)return tx;
    if(typeof wm.name==='string'&&wm.name)return wm.name;
  }
  if(Array.isArray(wStats)&&wStats.length){
    const s0=wStats[0]||{};
    const s1=wStats[1]||{};
    const v0=s0.statValue!=null?+s0.statValue:+(s0.propValue||0);
    const v1=s1.statValue!=null?+s1.statValue:+(s1.propValue||0);
    const allW=Object.values(WDB||{}).filter(w=>w&&w.stats);
    const exact=allW.find(w=>Math.abs((w.stats.baseAtk||0)-v0)<1.5&&Math.abs((w.stats.subVal||0)-v1)<1.0);
    if(exact)return exact.name;
    const byAtk=allW.filter(w=>Math.abs((w.stats.baseAtk||0)-v0)<1.5);
    if(byAtk.length===1)return byAtk[0].name;
  }
  if(wp&&wp.flat){
    const f=wp.flat;
    clogOnce('wp:miss:'+String(f.nameTextMapHash||f.icon||''),
      'Оружие без имени: hash='+String(f.nameTextMapHash||'—')+', rar='+String(f.rankLevel||wRar||'?')+', icon='+String(f.icon||'—'));
  }
  return '';
}

function resolveArtSetName(a){
  if(a&&a.flat){
    const f=a.flat;
    const h=f.setNameTextMapHash!=null?f.setNameTextMapHash:(f.setName&&f.setName.textMapHash);
    const tx=h!=null?TABLO_GS.tx(h):'';
    if(tx)return tx;
    if(typeof f.setName==='string'&&f.setName)return f.setName;
    if(typeof f.equipSetName==='string'&&f.equipSetName)return f.equipSetName;
    const sid=relicSetIdOf(a);
    if(sid){
      if(REL_SET_ID_FIX[sid])return REL_SET_ID_FIX[sid];
      if(S().relDump&&S().relDump[sid]){
        const rm=S().relDump[sid];
        const rh=rm.NameTextMapHash!=null?rm.NameTextMapHash:(rm.nameTextMapHash||rm.hash);
        const rtx=rh!=null?TABLO_GS.tx(rh):'';
        if(rtx)return rtx;
        if(typeof rm.name==='string'&&rm.name)return rm.name;
      }
      const cachedRel=ambrCache['reliquary/'];
      if(cachedRel&&typeof cachedRel==='object'){
        const list=Array.isArray(cachedRel)?cachedRel:Object.values(cachedRel);
        const hit=list.find(r=>r&&String(r.id||r.setId||'')===sid&&r.name);
        if(hit)return hit.name;
      }
    }
    clogOnce('set:miss:'+String(h||f.icon||''),
      'Сет без имени: setHash='+String(h||'—')+', setId='+String(sid||'—')+', icon='+String(f.icon||'—'));
  }
  return '';
}

function isTraveler(raw,info){
  const aid=String((raw&&raw.avatarId)!=null?raw.avatarId:(info&&info.id)!=null?info.id:'');
  const nm=String((info&&info.name)||'');
  return aid==='10000005'||aid==='10000007'||aid==='5'||aid==='7'||
    /путешественник|путешественница|traveler|aether|lumine|player(boy|girl)/i.test(nm);
}

function codeOf(raw,info){
  try{
    const id=raw&&raw.avatarId;
    if(id&&S().avDump&&S().avDump[String(id)]){
      const meta=S().avDump[String(id)];
      const rawIcon=(TABLO_GS.findIcon(meta)||meta.iconName||meta.sideIconName||'')
        .replace('UI_AvatarIcon_Side_','').replace('UI_AvatarIcon_','');
      if(rawIcon){
        const cod=TABLO_GS.codeName?TABLO_GS.codeName(rawIcon):null;
        if(cod&&cod.indexOf('UI_')<0&&cod.indexOf('Side')<0&&cod.length<24)return cod;
        return rawIcon.replace(/\.(png|webp)$/i,'');
      }
    }
  }catch(e){}
  const nm=normName(info&&info.name);
  if(nm==='путешественник')return 'PlayerBoy';
  if(nm==='путешественница')return 'PlayerGirl';
  if(nm==='райдэнсёгун'||nm==='райден')return 'Shougun';
  return null;
}

function talentCode(raw,info,el){
  const candidates=[];
  if(isTraveler(raw,info)&&el&&PLAYER_EL_SUFFIX[el]){
    candidates.push(PLAYER_EL_SUFFIX[el]);
  }
  try{
    const id=raw&&raw.avatarId;
    const meta=id&&S().avDump&&S().avDump[String(id)];
    if(meta){
      [meta.codename,meta.codeName,meta.sideIconName,meta.iconName].forEach(v=>{
        if(!v)return;
        const cl=String(v)
          .replace(/^UI_AvatarIcon_Side_/,'')
          .replace(/^UI_AvatarIcon_/,'')
          .replace(/^AvatarIcon_Side_/,'')
          .replace(/^AvatarIcon_/,'')
          .replace(/\.(png|webp)$/i,'');
        if(cl&&!cl.includes('/'))candidates.push(cl);
      });
    }
  }catch(e){}
  const c=codeOf(raw,info);
  if(c)candidates.push(String(c).replace(/^AvatarIcon_/,''));
  const ro=rosterOf(info&&info.name);
  if(ro&&ro.code)candidates.push(String(ro.code));
  const nm=normName(info&&info.name);
  if(nm==='арлекино')candidates.unshift('Arlecchino');
  if(nm==='линнея')candidates.unshift('Linnea');
  if(nm==='навия')candidates.unshift('Navia');
  if(nm==='путешественник')candidates.push('PlayerBoy');
  if(nm==='путешественница')candidates.push('PlayerGirl');
  return [...new Set(candidates.filter(Boolean))][0]||'';
}

function splashChain(raw,info){
  const code=codeOf(raw,info);
  const steps=[];
  if(code){
    steps.push(TABLO_GS.EK+'/asset?path='+encodeURIComponent('UI_Gacha_AvatarImg_'+code+'.png'));
    steps.push('https://enka.network/ui/UI_Gacha_AvatarImg_'+code+'.png');
    steps.push(TABLO_GS.EK+'/asset?path='+encodeURIComponent('UI_Gacha_AvatarIcon_'+code+'.png'));
    steps.push('https://enka.network/ui/UI_Gacha_AvatarIcon_'+code+'.png');
  }
  steps.push(info.img||'');
  return imgChain(steps,'');
}
function artTileImg(icon){
  const b=assetName(icon);
  return imgChain([
    TABLO_GS.EK+'/asset?path='+encodeURIComponent(b),
    'https://api.ambr.top/assets/UI/'+encodeURIComponent(b),
    'https://gi.yatta.moe/assets/UI/'+encodeURIComponent(b),
    'assets/data/genshin/icons/relic/'+b,
    'https://enka.network/ui/'+encodeURIComponent(b)
  ],'',true);
}
function weaponTileImg(icon){
  const b=assetName(icon);
  return imgChain([
    TABLO_GS.EK+'/asset?path='+encodeURIComponent(b),
    'https://api.ambr.top/assets/UI/'+encodeURIComponent(b),
    'https://gi.yatta.moe/assets/UI/'+encodeURIComponent(b),
    'assets/data/genshin/icons/weapon/'+b,
    'assets/data/genshin/icons/weapon/'+icon,
    'assets/data/genshin/icons/relic/'+b,
    'https://enka.network/ui/'+encodeURIComponent(b)
  ],'',true);
}
function consCircle(cod,i,on,el){
  const names=[];
  const elCod=(el&&PLAYER_EL_SUFFIX[el])||'';
  if(elCod){
    names.push(`UI_Talent_S_${elCod}_0${i+1}.png`);
  }
  if(cod){
    names.push(`UI_Talent_S_${cod}_0${i+1}.png`);
    if(/^Player(Boy|Girl)$/i.test(cod)){
      Object.values(PLAYER_EL_SUFFIX).forEach(suf=>{
        const f=`UI_Talent_S_${suf}_0${i+1}.png`;
        if(!names.includes(f))names.push(f);
      });
    }
  }
  const steps=[];
  names.forEach(name=>{
    steps.push(TABLO_GS.EK+'/asset?path='+encodeURIComponent(name));
    steps.push('https://enka.network/ui/'+encodeURIComponent(name));
    steps.push('https://api.ambr.top/assets/UI/'+encodeURIComponent(name));
    steps.push('https://gi.yatta.moe/assets/UI/'+encodeURIComponent(name));
    steps.push('assets/data/genshin/icons/constellations/'+name);
  });
  const ic=steps.length?imgChain(steps,''):'';
  const lock=on?'':LOCK_SVG;
  return `<span class="ccir${on?' on':' off'}"><span class="ci">${ic}</span>${lock}</span>`;
}
function skillBadge(cod,idx,v,el){
  const prefixes=['Skill_A_','Skill_E_','Skill_S_'];
  const generic=['Skill_A_01.png','Skill_E_01.png','Skill_S_01.png'];
  const pfx=prefixes[idx]||'Skill_A_';
  const gen=generic[idx]||'Skill_A_01.png';
  const names=[];
  const elCod=(el&&PLAYER_EL_SUFFIX[el])||'';
  if(elCod){
    names.push(`${pfx}${elCod}_01.png`);
    names.push(`${pfx}${elCod}.png`);
  }
  if(cod){
    names.push(`${pfx}${cod}_01.png`);
    names.push(`${pfx}${cod}.png`);
    if(/^Player(Boy|Girl)$/i.test(cod)){
      Object.values(PLAYER_EL_SUFFIX).forEach(suf=>{
        const f1=`${pfx}${suf}_01.png`;
        const f2=`${pfx}${suf}.png`;
        if(!names.includes(f1))names.push(f1);
        if(!names.includes(f2))names.push(f2);
      });
    }
  }
  if(!names.includes(gen))names.push(gen);
  const uniq=[...new Set(names)];
  const steps=[
    ...uniq.map(f=>TABLO_GS.EK+'/asset?path='+encodeURIComponent(f)),
    ...uniq.map(f=>'https://enka.network/ui/'+encodeURIComponent(f)),
    ...uniq.map(f=>'https://api.ambr.top/assets/UI/'+encodeURIComponent(f)),
    ...uniq.map(f=>'https://gi.yatta.moe/assets/UI/'+encodeURIComponent(f)),
    ...uniq.map(f=>'assets/data/genshin/icons/skills/'+f)
  ];
  const inner=steps.length?imgChain(steps,''):esc(v);
  return `<span class="tbadge">${inner}<span class="lv">${v}</span></span>`;
}
function fetterOf(raw){
  const c=[
    ['fetterInfo.expLevel',raw&&raw.fetterInfo&&raw.fetterInfo.expLevel],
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
function renderConsTipHTML(charName,idx,title,desc,unlocked,elLabel,preferFemale){
  const badge=`Созвездие ${ROMAN[idx]||(idx+1)}`+(elLabel?` · ${elLabel}`:'');
  const cleanT=cleanPlainText(title,preferFemale);
  const quoted=cleanT?`«${esc(cleanT)}»`:`Созвездие ${idx+1}`;
  const stateNote=unlocked?'':`<div class="ti-row" style="color:#9aa7b8">Не активировано</div>`;
  const body=fmtDesc(desc,preferFemale);
  return (
    `<div class="ti-row" style="opacity:.82">${esc(charName||'')}</div>`+
    `<div class="ti-name">${quoted}</div>`+
    `<div class="ti-pill">${badge}</div>`+
    (body?`<div class="ti-sub">${body}</div>`:'')+
    stateNote
  );
}
function normalizeConstObj(cand,fallbackIdx){
  if(!cand)return null;
  if(typeof cand==='string'||typeof cand==='number'){
    return {id:String(cand),name:'',desc:'',idx:fallbackIdx};
  }
  if(typeof cand==='object'){
    const name=cand.name||cand.title||'';
    const desc=cand.desc||cand.description||cand.info||cand.effect||'';
    const id=cand.id!=null?String(cand.id):(cand.constellationId!=null?String(cand.constellationId):null);
    const pos=cand.pos!=null?+cand.pos:(cand.order!=null?+cand.order:(cand.index!=null?+cand.index:null));
    if(name||desc||id)return {id,name:String(name),desc,pos,idx:fallbackIdx};
  }
  return null;
}
function pickConstFromContainer(pool,idx){
  if(!pool||typeof pool!=='object')return null;
  const keyVariants=[
    ['c'+(idx+1),'C'+(idx+1)],
    [String(idx+1)],
    [String(idx),idx]
  ];
  for(const group of keyVariants){
    for(const k of group){
      if(Object.prototype.hasOwnProperty.call(pool,k)){
        const hit=normalizeConstObj(pool[k],idx);
        if(hit&&(hit.name||hit.desc||hit.id))return hit;
      }
    }
  }
  if(Array.isArray(pool)){
    const items=pool.map((x,i)=>normalizeConstObj(x,i)).filter(Boolean);
    const byPos=items.find(x=>x.pos===(idx+1)||x.pos===idx);
    if(byPos)return byPos;
    const sorted=[...items].sort((a,b)=>(+a.id||0)-(+b.id||0));
    if(sorted[idx])return sorted[idx];
  }
  return null;
}
function collectCandidateBranches(av,depotId,isTrav){
  const out=[];
  if(!av||typeof av!=='object')return out;
  const seen=new Set();
  const push=obj=>{
    if(obj&&typeof obj==='object'&&!seen.has(obj)){
      seen.add(obj);
      out.push(obj);
    }
  };
  if(depotId){
    const depStr=String(depotId);
    const containers=[av.other,av.talent,av.talents,av.skillDepot,av.skillDepots,av.depot,av.upgrade];
    for(const c of containers){
      if(!c||typeof c!=='object')continue;
      if(c[depStr]&&typeof c[depStr]==='object')push(c[depStr]);
      if(Array.isArray(c)){
        for(const item of c){
          if(item&&typeof item==='object'){
            const iid=String(item.id||item.skillDepotId||item.depotId||'');
            if(iid===depStr||iid.endsWith('-'+depStr))push(item);
          }
        }
      }else{
        for(const [k,item] of Object.entries(c)){
          if(item&&typeof item==='object'&&(String(k)===depStr||String(k).endsWith('-'+depStr))){
            push(item);
          }
        }
      }
    }
    const deepDepot=deepFindById(av,depStr);
    if(deepDepot)push(deepDepot);
  }
  if(!isTrav||!out.length||!depotId){
    push(av);
  }
  return out;
}
function extractConstItemFromBranch(branch,idx){
  if(!branch||typeof branch!=='object')return null;
  const pools=[
    branch.constellation,
    branch.constellations,
    branch.talent&&branch.talent.constellation,
    branch.talent&&branch.talent.constellations,
    branch.talents&&branch.talents.constellation,
    branch.talents&&branch.talents.constellations,
    branch.talent,
    branch.talents
  ];
  for(const p of pools){
    const hit=pickConstFromContainer(p,idx);
    if(hit&&(hit.name||hit.desc||hit.id))return hit;
  }
  return null;
}
function extractConstItem(av,idx,depotId,isTrav){
  const branches=depotId?collectCandidateBranches(av,depotId,isTrav):[av];
  let best=null;
  for(const b of branches){
    const hit=extractConstItemFromBranch(b,idx);
    if(!hit)continue;
    if(hit.name&&hit.desc)return hit;
    if(!best||(!best.desc&&hit.desc)||(!best.name&&hit.name))best=hit;
  }
  return best;
}
function getTalentList(av){
  if(!av||typeof av!=='object')return [];
  const src=av.talent||av.talents||av.skill||av.skills||null;
  if(!src||typeof src!=='object')return [];
  const entries=Array.isArray(src)?src.map((v,i)=>[String(i),v]):Object.entries(src);
  return entries.filter(([,v])=>v&&typeof v==='object'&&(v.name||v.title||v.desc||v.description||v.promote||v.skillId))
    .sort((a,b)=>{
      const ta=a[1]&&a[1].type!=null?+a[1].type:99;
      const tb=b[1]&&b[1].type!=null?+b[1].type:99;
      if(ta!==tb)return ta-tb;
      return (+a[0]||0)-(+b[0]||0);
    });
}
function orderedSkillEntries(skillLevelMap,av){
  const map=skillLevelMap||{};
  const entries=Object.entries(map);
  if(!entries.length)return [];
  const tList=getTalentList(av).map(([,v])=>v);
  const orderOf=(sid)=>{
    const idx=tList.findIndex(x=>x&&String(x.skillId||x.id||'')===String(sid));
    if(idx>=0)return idx;
    return +sid||0;
  };
  return entries.sort((a,b)=>orderOf(a[0])-orderOf(b[0])).slice(0,3);
}
function deepFindById(root,targetId,seen){
  if(!root||typeof root!=='object'||!targetId)return null;
  seen=seen||new Set();
  if(seen.has(root))return null;
  seen.add(root);
  const tid=String(targetId);
  if(root[tid]&&typeof root[tid]==='object'&&(root[tid].name||root[tid].desc||root[tid].promote||root[tid].talent||root[tid].constellation))return root[tid];
  if(String(root.id||root.skillId||root.constellationId||root.skillDepotId||'')===tid&&(root.name||root.desc||root.promote||root.talent||root.constellation))return root;
  for(const v of Object.values(root)){
    if(v&&typeof v==='object'){
      const found=deepFindById(v,tid,seen);
      if(found)return found;
    }
  }
  return null;
}
function findSkillInBranches(branches,sid,idx){
  const idStr=String(sid||'');
  let best=null;
  for(const b of branches){
    if(!b||typeof b!=='object')continue;
    const tList=getTalentList(b);
    if(tList.length){
      if(idStr){
        const byId=tList.find(([,x])=>x&&String(x.skillId||x.id||'')===idStr);
        if(byId&&byId[1]){
          const sk=byId[1];
          if(sk.desc||sk.description||sk.promote)return sk;
          if(!best)best=sk;
        }
      }
      if(tList[idx]&&tList[idx][1]){
        const skByIdx=tList[idx][1];
        if(!best&&(skByIdx.desc||skByIdx.description||skByIdx.name||skByIdx.title))best=skByIdx;
      }
    }
    if(idStr&&!best){
      const byDeep=deepFindById(b,idStr);
      if(byDeep)best=byDeep;
    }
  }
  return best;
}

/* Извлечение текстов навыков/созвездий из raw (если Enka уже прислала их в профиле/сборке) */
function extractEnkaInlineTexts(raw,isTrav){
  const out={skills:[],constellations:[]};
  if(!raw||typeof raw!=='object')return out;
  const depotId=raw.skillDepotId!=null?String(raw.skillDepotId):'';
  const branches=collectCandidateBranches(raw,depotId,isTrav);
  const ordered=orderedSkillEntries(raw.skillLevelMap||{},branches[0]||raw);
  ordered.forEach(([sid],idx)=>{
    const sk=findSkillInBranches(branches,sid,idx);
    if(sk){
      out.skills[idx]={
        name:sk.name||sk.title||'',
        desc:sk.desc||sk.description||sk.info||sk.effect||''
      };
    }
  });
  for(let i=0;i<6;i++){
    const cItem=extractConstItem(raw,i,depotId,isTrav);
    if(cItem){
      out.constellations[i]={
        name:cItem.name||'',
        desc:cItem.desc||''
      };
    }
  }
  return out;
}

function evalParamToken(expr,params){
  if(!Array.isArray(params)||!params.length)return null;
  const m=String(expr||'').trim().match(/^\{?param(\d+)(?::([A-Za-z0-9_]+))?\}?$/i);
  if(!m)return null;
  const idx=+m[1];
  const fmt=(m[2]||'').toUpperCase();
  const rawVal=params[idx];
  if(rawVal==null||(typeof rawVal==='number'&&Number.isNaN(rawVal)))return null;
  const num=+rawVal;
  if(Number.isNaN(num))return String(rawVal);

  if(fmt==='F2P'||fmt==='P2')return (num*100).toFixed(2)+'%';
  if(fmt==='F1P'||fmt==='P1'||fmt==='P')return (num*100).toFixed(1)+'%';
  if(fmt==='F0P'||fmt==='I')return Math.round(num*100)+'%';
  if(fmt==='F1')return num.toFixed(1);
  if(fmt==='F2')return num.toFixed(2);
  if(fmt==='F0')return String(Math.round(num));

  if(Math.abs(num)>0&&Math.abs(num)<1)return (num*100).toFixed(1)+'%';
  return String(num);
}

function resolveTemplateLine(tpl,params){
  let s=String(tpl||'');
  if(!s.trim())return '';
  s=s.replace(/\{?param\d+(?::[A-Za-z0-9_]+)?\}?/gi,tok=>{
    const v=evalParamToken(tok,params);
    return v!=null?v:tok;
  });
  return s.trim();
}

function renderSkillTableHTML(sk,lvl){
  if(!sk||typeof sk!=='object')return '';
  const lvNum=Math.max(1,Math.min(15,+lvl||1));
  const promo=sk.promote||sk.levelData||null;
  if(!promo||typeof promo!=='object')return '';
  const lvEntry=promo[lvNum]||promo[String(lvNum)]||promo['9']||promo[9]||{};
  const lines=Array.isArray(lvEntry.description)
    ?lvEntry.description
    :(Array.isArray(sk.descList)?sk.descList:[]);
  const params=Array.isArray(lvEntry.params)&&lvEntry.params.length
    ?lvEntry.params
    :(Array.isArray(sk.params)?sk.params:null);
  if(!params||!params.length||!lines.length)return '';

  const rows=[];
  for(const rawLine of lines){
    if(typeof rawLine!=='string'||!rawLine.trim())continue;
    let label='';
    let rhsTpl='';
    const pipeIdx=rawLine.indexOf('|');
    if(pipeIdx>=0){
      label=cleanPlainText(rawLine.slice(0,pipeIdx)).trim();
      rhsTpl=rawLine.slice(pipeIdx+1).trim();
    }else{
      const m=rawLine.match(/^([^:]+?)\s*:\s*(\{?param\d+.*)$/i);
      if(m){
        label=cleanPlainText(m[1]).trim();
        rhsTpl=m[2].trim();
      }
    }
    if(!label||!rhsTpl)continue;
    const resolved=resolveTemplateLine(rhsTpl,params);
    if(!resolved||/\{?param\d+/i.test(resolved))continue;
    rows.push(`<div class="ti-trow"><span>${esc(label)}</span><b>${esc(resolved)}</b></div>`);
  }
  return rows.length?`<div class="ti-table">${rows.join('')}</div>`:'';
}

function renderSkillTipHTML(charName,idx,nm,lv,desc,sk,elLabel,preferFemale){
  const tType=TALENT_TYPES[idx]||`Талант ${idx+1}`;
  const title=cleanPlainText(nm,preferFemale)||tType;
  const body=fmtDesc(desc,preferFemale);
  return (
    `<div class="ti-row" style="opacity:.82">${esc(charName||'')}</div>`+
    `<div class="ti-name">${esc(title)}</div>`+
    `<div class="ti-badges"><span class="ti-pill">${esc(tType)}</span><span class="ti-pill">Уровень ${esc(String(lv??'—'))}</span>${elLabel?`<span class="ti-pill">${esc(elLabel)}</span>`:''}</div>`+
    (body?`<div class="ti-sub">${body}</div>`:'')+
    renderSkillTableHTML(sk,lv)
  );
}

function hasUsablePromoteParams(sk){
  const p=sk&&sk.promote;
  if(!p||typeof p!=='object')return false;
  const e9=p['9']||p[9]||p['1']||p[1]||null;
  return !!(e9&&Array.isArray(e9.params)&&e9.params.length);
}

async function enrichTips(raw,cons){
  const card=$('bigCard');
  const aid=raw&&raw.avatarId;
  if(!card||aid==null)return;
  const curInfo=(show[selBig]&&show[selBig].info)||{};
  const charName=curInfo.name||'';
  const trav=isTraveler(raw,curInfo);
  const preferFemale=isFemaleTraveler(raw,curInfo);
  const depotId=raw&&raw.skillDepotId!=null?String(raw.skillDepotId):'';
  const avKey=depotId?`${aid}-${depotId}`:String(aid);
  const baseAvKey=String(aid);
  const elKeyNow=resolveEl(curInfo,raw);
  const elLabel=trav?(EL_RU[elKeyNow]||''):'';
  const inline=extractEnkaInlineTexts(raw,trav);

  let av=(!deadApiKeys.has('avatar/'+avKey))?await ambrGet('avatar',avKey,false):null;
  if(!av&&!trav&&avKey!==baseAvKey&&!deadApiKeys.has('avatar/'+baseAvKey)){
    av=await ambrGet('avatar',baseAvKey,false);
  }
  if(av&&av[avKey])av=av[avKey];
  if(av&&av[baseAvKey])av=av[baseAvKey];

  let branches=av?collectCandidateBranches(av,depotId,trav):[];
  const sampleSk=findSkillInBranches(branches,null,0);
  const sampleC0=av?extractConstItem(av,0,depotId,trav):null;
  if(av&&!deadApiKeys.has('avatar/'+avKey)&&(!sampleC0||(!sampleC0.name&&!sampleC0.desc)||!hasUsablePromoteParams(sampleSk))){
    let fresh=await ambrGet('avatar',avKey,true);
    if(fresh){
      av=fresh[avKey]||fresh[baseAvKey]||fresh;
      branches=collectCandidateBranches(av,depotId,trav);
    }
  }

  const cc=card.querySelectorAll('.ccir');
  for(let i=0;i<cc.length&&i<6;i++){
    const unlocked=i<cons;
    const baseC=inline.constellations[i]||{};
    let conTitle=baseC.name||'';
    let conDesc=baseC.desc||'';
    let item=av?extractConstItem(av,i,depotId,trav):null;
    if((!item||(!item.name&&!item.desc))&&(!conTitle||!conDesc)&&!trav&&depotId!=='505'){
      const allCons=await ambrGet('constellation','',false);
      if(allCons&&typeof allCons==='object'){
        const vals=Object.values(allCons).filter(x=>x&&typeof x==='object');
        const byDepot=depotId
          ?vals.filter(x=>String(x.id||x.constellationId||'').startsWith(depotId))
          :[];
        const byPrefix=(byDepot.length?byDepot:vals.filter(x=>String(x.id||x.constellationId||'').startsWith(String(aid))))
          .sort((a,b)=>(+a.id||0)-(+b.id||0));
        if(byPrefix[i]){
          item={
            id:byPrefix[i].id!=null?String(byPrefix[i].id):null,
            name:String(byPrefix[i].name||byPrefix[i].title||''),
            desc:byPrefix[i].desc||byPrefix[i].description||''
          };
        }
      }
    }
    if(item){
      conTitle=conTitle||item.name||'';
      conDesc=conDesc||item.desc||'';
      if((!conTitle||!conDesc)&&item.id&&!deadApiKeys.has('constellation/'+item.id)){
        let con=await ambrGet('constellation',item.id,false);
        if(con&&con[item.id])con=con[item.id];
        if(con){
          conTitle=conTitle||String(con.name||con.title||'');
          conDesc=conDesc||(con.desc||con.description||'');
        }
      }
    }
    if(!conTitle&&!conDesc&&trav){
      conDesc=depotId==='505'
        ?'Ветка 505 (Крио · Снежная) пока не опубликована в Ambr / Yatta.'
        :`Данные созвездия для ветки ${depotId||'—'} пока недоступны.`;
    }
    cc[i].dataset.tip=renderConsTipHTML(charName,i,conTitle,conDesc,unlocked,elLabel,preferFemale);
  }

  const ordered=orderedSkillEntries(raw.skillLevelMap||{},branches[0]||raw);
  const badges=card.querySelectorAll('.tbadge');
  for(let i=0;i<badges.length&&i<ordered.length;i++){
    const [sid,lv]=ordered[i];
    const baseS=inline.skills[i]||{};
    let sk=findSkillInBranches(branches,sid,i);
    if(!sk&&(!baseS.name||!baseS.desc)&&!deadApiKeys.has('skill/'+String(sid))){
      const rawSk=await ambrGet('skill',String(sid),false);
      sk=(rawSk&&(rawSk[String(sid)]||rawSk))||null;
    }
    const nm=baseS.name||(sk&&(sk.name||sk.title))||(TALENT_TYPES[i]||('Талант '+(i+1)));
    let desc=baseS.desc||(sk&&(sk.desc||sk.description||sk.info||sk.effect))||'';
    if(!desc&&trav){
      desc=depotId==='505'
        ?`Навык ID ${sid} в ветке 505 (Крио) пока не опубликован в Ambr / Yatta.`
        :`Данные навыка ID ${sid} для ветки ${depotId||'—'} пока недоступны.`;
    }
    badges[i].dataset.tip=renderSkillTipHTML(charName,i,nm,lv,desc,sk,elLabel,preferFemale);
  }
}

function formatSetBonusTip(setName,count,ent){
  let rows='';
  if(ent&&typeof ent==='object'){
    const rawFx=ent.setEffects||ent.bonus||ent.affixList||ent.suitBonus||null;
    if(rawFx&&typeof rawFx==='object'){
      const list=Array.isArray(rawFx)
        ?rawFx.map((val,idx)=>({idx,val}))
        :Object.entries(rawFx).map(([k,val],idx)=>({idx:+k||idx,val}));
      rows=list.map(({idx,val})=>{
        if(!val)return '';
        const txt=typeof val==='object'?cleanPlainText(val.desc||val.description||val.text||''):cleanPlainText(val);
        if(!txt)return '';
        const pcs=(typeof val==='object'&&(val.count||val.need||val.num))||(2+idx*2);
        const active=count>=pcs?' style="opacity:1"':' style="opacity:.65"';
        return `<div class="ti-set-b"${active}><b>${pcs}</b><span>${esc(txt)}</span></div>`;
      }).filter(Boolean).join('');
    }
  }
  return `<div class="ti-set-title">${esc(setName)}</div>`+
    `<div class="ti-set-sub">Экипировано предметов: ${count}</div>`+
    (rows||`<div class="ti-row" style="opacity:.78">Описание бонуса набора загружается…</div>`);
}

async function enrichSet(setName,count){
  const sf=document.querySelector('#secM .setfoot');
  if(!sf)return;
  sf.dataset.tip=formatSetBonusTip(setName,count,null);
  let rel=await ambrGet('reliquary','',false);
  if(!rel)return;
  let list=Array.isArray(rel)?rel:Object.values(rel);
  if(list.length===1&&list[0]&&typeof list[0]==='object'&&!list[0].name&&!list[0].setEffects){
    list=Object.values(list[0]);
  }
  let ent=list.find(r=>r&&r.name&&normName(r.name)===normName(setName));
  if(!ent){
    rel=await ambrGet('reliquary','',true);
    if(rel){
      let freshList=Array.isArray(rel)?rel:Object.values(rel);
      if(freshList.length===1&&freshList[0]&&typeof freshList[0]==='object'&&!freshList[0].name&&!freshList[0].setEffects){
        freshList=Object.values(freshList[0]);
      }
      ent=freshList.find(r=>r&&r.name&&normName(r.name)===normName(setName));
    }
  }
  sf.dataset.tip=formatSetBonusTip(setName,count,ent||null);
}

/* Полоса из bgmap.jpg: 7 одинаковых полос по высоте контейнера */
function bgmapHtml(el){
  const key=elKey(el)||el||'geo';
  const idx=BGMAP_IDX[key]??0;
  return (
    `<div class="bgmap-wrap" style="position:absolute;inset:0;overflow:hidden;pointer-events:none;">`+
      `<img src="assets/img/bgmap.jpg" alt="" style="position:absolute;left:0;top:${-idx*100}%;width:100%;height:700%;max-width:none;object-fit:fill;opacity:.92;">`+
    `</div>`
  );
}

function renderBigCard(){
  const it=show[selBig];
  const card=$('bigCard');
  if(!card)return;
  if(!it){card.classList.add('hidden');return;}
  card.classList.remove('hidden');
  try{
    const info=it.info||{};
    info.name=canonName(info.name,it.raw,info);
    const preferFemale=isFemaleTraveler(it.raw||info,info);
    let raw=it.raw;
    if(!raw||!eqHas(raw)){
      const byId=(buildEquipById[String(raw&&raw.avatarId)]||{}).ad;
      const byName=(buildEquipByName[info.name]||{}).ad;
      const fb=byId||byName;
      if(fb)raw=mergeEquipSource(raw,fb);
      else warnEquip(info,raw);
    }
    raw=raw||{};
    const f=raw.fightPropMap||{};
    const el=resolveEl(info,raw);
    const elLabel=isTraveler(raw,info)?(EL_RU[el]||''):'';
    custom[info.name||'']=custom[info.name||'']||{};
    const cu=custom[info.name||''];
    const useAdaptive=(cu.adaptive!==false);
    const activeElCol=useAdaptive?(ELC[el]||'#d3bc8e'):'#d3bc8e';
    const activeBgEl=useAdaptive?(el||'geo'):'geo';
    card.style.setProperty('--elColor',activeElCol);

    const {wp,arts}=normEquip(raw);
    const cod=codeOf(raw,info);
    const tCod=talentCode(raw,info,el);
    const ft=fetterOf(raw);
    if(ft)clogOnce('fetter:'+info.name,'Дружба «'+info.name+'»: '+ft.val+' (поле '+ft.src+')');

    const orderedSkills=orderedSkillEntries(raw.skillLevelMap||{},raw);
    const skills=orderedSkills.map(([,v])=>+v||0);
    const cons=info.cons!=null?info.cons:0;
    const maxL=(info.lvl!=='?'&&+info.lvl>=91)?100:90;
    $('secL').innerHTML=`
      <div class="c-name">${esc(info.name||'ID')}${(opts.showNick&&profNick)?`<span class="c-nick">${esc(cu.caption||profNick)}</span>`:''}</div>
      <div class="c-lvl">Ур. <b>${info.lvl}</b> / <span class="dim-lvl">${maxL}</span></div>
      ${ft?`<div class="c-lvl fet">${FETTER_SVG} Дружба <b>${ft.val}</b></div>`:''}
      <div class="constcol">${Array.from({length:6},(_,i)=>consCircle(cod,i,i<cons,el)).join('')}</div>
      <div class="tbadges">${skills.map((v,i)=>skillBadge(tCod,i,v,el)).join('')}</div>
      ${opts.showUid?`<span class="c-uid">${esc(profUid||S().uid||'')}</span>`:''}`;
    $('secL').querySelectorAll('.ccir').forEach((c,i)=>{
      c.dataset.tip=renderConsTipHTML(info.name||'',i,'','',i<cons,elLabel,preferFemale);
    });
    $('secL').querySelectorAll('.tbadge').forEach((b,i)=>{
      const lv=skills[i]??'—';
      b.dataset.tip=renderSkillTipHTML(info.name||'',i,TALENT_TYPES[i]||`Талант ${i+1}`,lv,'',null,elLabel,preferFemale);
    });

    if(cu.img){
      $('cardBg').innerHTML=`<img src="${esc(cu.img)}" alt="">`;
      $('cardSplash').innerHTML=`<img id="artImg" src="${esc(cu.img)}" alt="">`;
      const img=$('cardSplash').firstElementChild;
      if(img){
        img.style.setProperty('--dx',(cu.dx||0)+'px');
        img.style.setProperty('--dy',(cu.dy||0)+'px');
      }
    }else{
      $('cardBg').innerHTML=bgmapHtml(activeBgEl);
      $('cardSplash').innerHTML=splashChain(raw,info);
    }

    let wHtml='<div class="dim-note">Оружие не надето</div>';
    let wTip='';
    if(wp){
      let wStats=[],wRar=0,wName='',wLvl=wp.lvl!=null?wp.lvl:(wp.weapon&&wp.weapon.level),wAff=wp.affix,wIcon='';
      if(wp.flat){
        wStats=wp.flat.weaponStats||[];
        wRar=wp.flat.rankLevel||0;
        if(wp.weapon&&wp.weapon.affixMap){
          const vals=Object.values(wp.weapon.affixMap).map(Number).filter(n=>!Number.isNaN(n)&&n>=0);
          wAff=vals.length?Math.max(1,...vals):1;
        }
        if(wp.flat.icon)wIcon=`<div class="w-ic">${weaponTileImg(wp.flat.icon)}</div>`;
      }
      wName=resolveWeaponName(wp,wStats,wRar);
      if(!wRar&&wp.weapon&&(wp.weapon.id||wp.weapon.weaponId)&&S().wpDump){
        const wm=S().wpDump[String(wp.id||wp.weapon.id||wp.weapon.weaponId)];
        if(wm)wRar=wm.RankLevel||wm.rankLevel||0;
      }
      const pill=s=>{
        if(!s)return '';
        const ik=ICON_FP[s.appendPropId]||'atk';
        return `<span class="pill" data-k="${kOfProp(s.appendPropId)}">${wPillIcon(ik)}${fmtWProp(s)}</span>`;
      };
      const db=WDB[wName];
      wTip=`<div class="ti-name">${esc(wName||'')}</div>`+
        `<div class="ti-row">Ур. ${wLvl||'?'} / 90 · R${wAff||1} · ${'★'.repeat(wRar||0)}</div>`+
        wStats.map(s=>`<div class="ti-row">${fmtWProp(s)}</div>`).join('')+
        (db&&db.passive?`<div class="ti-sub"><b>${esc(db.passive.name)}</b><br>${esc(db.passive.description)}</div>`:'');
      wHtml=`<div class="w-head">
        ${wIcon}
        <div class="w-main">
          <div class="w-name">${esc(wName||'—')}</div>
          <div class="w-meta-row">
            <div class="w-pills">${wp.flat?(pill(wStats[0])+pill(wStats[1])):''}<span class="pill pr">R${wAff||1}</span><span class="pill pr">Ур. ${wLvl||'?'} / 90</span></div>
            <div class="w-rar">${starTag(wRar)}</div>
          </div>
        </div>
      </div>`;
    }
    const rows=ROWS.map(r=>{
      const rawV=+f[r.v]||0;
      const v=r.pct?(rawV*100):rawV;
      const b=BASE_FP[r.v]?(+f[BASE_FP[r.v]]||0):null;
      const st=statDesc[r.key]||{};
      const delta=(b!=null&&v>b)?`<span class="sd"><em>${fmtInt(b)}</em><u>+${fmtInt(v-b)}</u></span>`:'';
      return `<div class="statrow" data-k="${r.v}"><span class="si">${sIcon(r.key)}</span><span class="sn">${esc(st.ru||RU[r.key])}</span><span class="sv">${r.pct?fmtPct(v):fmtInt(v)}${delta}</span></div>`;
    });
    if(el&&ELA[el]){
      const fpId='FIGHT_PROP_'+ELA[el]+'_ADD_HURT';
      const numId={pyro:'40',electro:'41',hydro:'42',dendro:'43',anemo:'44',cryo:'45',geo:'46'}[el];
      const v=(+(f[fpId]||f[numId]||0))*100;
      if(v>0){
        const bs=statDesc['dmg_bonus_'+el]||{};
        rows.push(`<div class="statrow" data-k="dmg_${el}"><span class="si">${sIcon('dmg_'+el)}</span><span class="sn">${esc(bs.ru||('Бонус '+EL_RU[el]+' урона'))}</span><span class="sv">${fmtPct(v)}</span></div>`);
      }
    }
    let setTxt='',setName='',setCnt=0;
    if(arts.length&&arts[0].flat){
      const sets={};
      arts.forEach(a=>{
        const sid=relicSetIdOf(a);
        const nm=resolveArtSetName(a)||(sid?('Сет #'+sid):'');
        if(nm){
          sets[nm]=(sets[nm]||0)+1;
        }
      });
      const pairs=Object.entries(sets).filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1]);
      if(pairs.length){
        setName=pairs[0][0];setCnt=pairs[0][1];
        if(pairs.length>=2&&pairs[0][1]===2&&pairs[1][1]===2){
          setTxt=`<div class="setfoot">${iTag(IC.inv_art)}<b>${esc(pairs[0][0])}</b><span class="cnt">2</span><b>${esc(pairs[1][0])}</b><span class="cnt">2</span></div>`;
        }else{
          setTxt=`<div class="setfoot">${iTag(IC.inv_art)}<b>${esc(setName)}</b><span class="cnt">${setCnt}</span></div>`;
        }
      }
    }
    $('secM').innerHTML=wHtml+`<div class="stats">${rows.join('')}</div>`+setTxt;
    const wic=$('secM').querySelector('.w-ic');
    if(wic&&wTip)wic.dataset.tip=wTip;
    if(setName&&setCnt>=2&&!/^Сет #\d+$/.test(setName))enrichSet(setName,setCnt);

    $('secR').innerHTML=arts.map(a=>{
      let main,subs=[],lvl='?',rar=0,icon;
      if(a.flat){
        const r=a.reliquary||{};
        main=r.reliquaryMainstat||a.flat.reliquaryMainstat||null;
        subs=r.reliquarySubstats||a.flat.reliquarySubstats||[];
        const rLv=r.level!=null?Math.max(0,(+r.level)-1):null;
        lvl=rLv!=null?('+'+rLv):'?';
        rar=a.flat.rankLevel||0;icon=a.flat.icon;
      }else if(a.reliquary){
        const r=a.reliquary;
        main=r.mainPropId!=null?{mainPropId:r.mainPropId,statValue:r.mainValue}:{};
        lvl='+'+Math.max(0,(+r.level||1)-1);
        rar=r.rar||0;
        subs=(r.appendPropIds||[]).map((pid,j)=>({appendPropId:pid,statValue:(r.appendPropValues||[])[j]}));
        icon=null;
      }
      const mainPropId=main&&main.mainPropId;
      const mi=mainPropId?SUB[mainPropId]:null;
      if(mainPropId&&!mi)TABLO_GS.pushClog('Неопознанный мейн: '+mainPropId+' (значение '+main.statValue+')');
      const setNameT=resolveArtSetName(a)||(relicSetIdOf(a)?('Сет #'+relicSetIdOf(a)):'');
      const mvMain=mi?fmtKey(mi[0],+main.statValue||0):'—';
      const mainName=mainPropId?esc(statRu(mainPropId)):'—';
      const mainKey=mainPropId?kOfProp(mainPropId):'';
      const subHtml=(subs||[]).map(s=>{const m=SUB[s.appendPropId];
        return m?`<span class="ts" data-k="${kOfProp(s.appendPropId)}">${sIcon(m[0])}${fmtSub(s.statValue,m[1])}</span>`:'';}).join('');
      return `<div class="tile" data-tip="${esc(setNameT)+' · улучшение '+esc(lvl)+' · мейн: '+mainName+' '+mvMain}">
        <div class="t-art">${icon?artTileImg(icon):''}<div class="t-foot"><span class="t-st">${starTag(rar)}</span><span class="t-rl">${lvl}</span></div></div>
        <div class="t-mv"${mainKey?` data-k="${mainKey}"`:''}><span class="mi">${mi?sIcon(mi[0]):''}<b>${mvMain}</b></span><em>${mainName}</em></div>
        <div class="t-subs">${subHtml}</div></div>`;
    }).join('')||'<div class="dim-note">Артефактов нет</div>';

    const subsOf=a=>a.flat
      ?(a.flat.reliquarySubstats||(a.reliquary&&a.reliquary.reliquarySubstats)||[])
      :(()=>{const r=a.reliquary||{};return (r.appendPropIds||[]).map((pid,j)=>({appendPropId:pid,statValue:(r.appendPropValues||[])[j]}));})();
    const tot={};
    arts.forEach(a=>subsOf(a).forEach(s=>{tot[s.appendPropId]=(tot[s.appendPropId]||0)+(+s.statValue||0);}));
    const artsOf=id=>arts.filter(a=>subsOf(a).some(s=>s.appendPropId===id));
    $('subCount').innerHTML=Object.entries(tot).map(([id,v])=>{
      const m=SUB[id];if(!m)return '';
      const [key,pct]=m,x=v/(MAXROLL[key]||1);
      return `<span class="sc" data-k="${kOfProp(id)}"><i>${x.toFixed(1)}/${artsOf(id).length*6}</i><span class="scv">${sIcon(key)}<b>${pct?v.toFixed(1)+'%':fmtInt(v)}</b></span></span>`;
    }).join('');

    startFx(activeBgEl);
    renderSearch();
    enrichTips(raw,cons).catch(()=>{});
  }catch(err){
    TABLO_GS.pushClog('Ошибка отрисовки карточки: '+(err&&err.message?err.message:err));
  }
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
    el.innerHTML=`<span class="dia"></span>${label}`;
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

/* ---------- живые частицы ---------- */
let fxState={el:'',P:null,W:0,H:0,raf:0};
function startFx(el){
  const cv=$('cardFx'),card=$('bigCard');
  if(!cv||!card||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const g=cv.getContext('2d');
  const W=cv.width=Math.max(1,card.clientWidth||0);
  const H=cv.height=Math.max(1,card.clientHeight||0);
  if(!fxState.P||fxState.W!==W||fxState.H!==H){
    fxState.W=W;fxState.H=H;
    fxState.P=Array.from({length:64},(_,i)=>({
      x:Math.random()*W,
      y:Math.random()*H,
      r:(i%7===0)?(Math.random()*2.4+1.6):(Math.random()*1.7+.7),
      vy:Math.random()*.65+.22,
      vx:(Math.random()-.5)*.28,
      ph:Math.random()*Math.PI*2,
      tw:Math.random()*.045+.018,
      al:Math.random()*.55+.35
    }));
  }
  fxState.el=el||'';
  if(fxState.raf)return;
  let tick=0;
  const step=()=>{
    if(!document.body.contains(cv)){fxState.raf=0;return;}
    const curW=card.clientWidth||0,curH=card.clientHeight||0;
    if(curW&&curH&&(cv.width!==curW||cv.height!==curH)){
      cv.width=fxState.W=curW;
      cv.height=fxState.H=curH;
    }
    tick++;
    const col=ELC[fxState.el]||'#d3bc8e';
    g.clearRect(0,0,cv.width,cv.height);
    g.save();
    g.globalCompositeOperation='lighter';
    for(const p of fxState.P){
      p.y-=p.vy;
      if(p.y<-12){p.y=cv.height+10;p.x=Math.random()*cv.width;}
      p.x+=p.vx+Math.sin(tick*0.018+p.ph)*0.32;
      const pulse=0.55+0.45*Math.sin(tick*p.tw+p.ph);
      const a=Math.min(1,p.al*pulse);

      const rad=g.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*4.2);
      rad.addColorStop(0,col);
      rad.addColorStop(1,'transparent');
      g.globalAlpha=a*0.42;
      g.fillStyle=rad;
      g.beginPath();
      g.arc(p.x,p.y,p.r*4.2,0,Math.PI*2);
      g.fill();

      g.globalAlpha=a;
      g.fillStyle='#ffffff';
      g.beginPath();
      g.arc(p.x,p.y,p.r*0.65,0,Math.PI*2);
      g.fill();

      g.fillStyle=col;
      g.beginPath();
      g.arc(p.x,p.y,p.r,0,Math.PI*2);
      g.fill();
    }
    g.restore();
    fxState.raf=requestAnimationFrame(step);
  };
  fxState.raf=requestAnimationFrame(step);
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
  ROWS.forEach(r=>{const rawV=+f[r.v]||0;const v=r.pct?(rawV*100):rawV;g.fillText((RU[r.key]||'')+': '+(r.pct?fmtPct(v):fmtInt(v)),30,y);y+=28;});
  const a=document.createElement('a');a.download='card_'+(it.info.name||'char')+'.png';a.href=c.toDataURL('image/png');a.click();
  TABLO_GS.pushClog('Экспорт PNG выполнен (упрощённый)');
}

/* ---------- старт ---------- */
if(window.TABLO_GS)initPage();
else document.addEventListener('DOMContentLoaded',()=>{ if(window.TABLO_GS) initPage(); });