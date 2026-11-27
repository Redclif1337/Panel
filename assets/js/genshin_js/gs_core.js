'use strict';
/* ============================================================
   TABLO · gs_core.js — каркас модуля ПЕРСОНАЖИ:
   пространство имён, утилиты, imgTag, восстановление
   состояния, межстраничный счётчик задач
   ============================================================ */
window.TABLO_GS={
  AGENT:/^https?:$/.test(location.protocol)?location.origin:'http://127.0.0.1:8787',

  LS(k){return 'tablo5_'+k},
  load(k,d){
    try{return JSON.parse(localStorage.getItem(this.LS(k)))??d}
    catch(e){return d}
  },
  save(k,v){localStorage.setItem(this.LS(k),JSON.stringify(v))},

  esc(s){
    return String(s).replace(/[&<>"]/g,c=>
      ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  },

  $:s=>document.querySelector(s),

  /* <img> с фолбэком на CDN Enka */
  imgTag(img,fb,cls){
    if(!img)return '';
    return `<img class="${cls}" src="${this.esc(img)}"`+
      (fb?` data-fb="${this.esc(fb)}"`:'')+
      ` alt="" loading="lazy" onerror="if(this.dataset.fb){this.src=this.dataset.fb;this.removeAttribute('data-fb')}else{this.classList.add('noimg')}">`;
  },

  state:{
    roster:[],
    binds:{},
    lastInfos:[],
    buildsAv:new Map(),
    buildsInfo:new Map(),
    enkaInfo:{},
    charMeta:{},
    guide:{},
    setsDb:{},
    clog:[],
    plans:[],
    todo:[],
    uid:'',
    selIdx:0,
    extraChars:[],
    enkaLocRu:null, enkaLocEn:null, avDump:null,
  },
};

/* ---------- восстановление сохранённого состояния ---------- */
(function(){
  const S=TABLO_GS.state;
  S.uid=TABLO_GS.load('uid','737634719');
  S.binds=TABLO_GS.load('enkaBinds',{});
  S.enkaInfo=TABLO_GS.load('enkaInfo',{});
  S.charMeta=TABLO_GS.load('charMeta',{});
  S.plans=TABLO_GS.load('plans',[]);
  S.todo=TABLO_GS.load('todo',[]);
  S.clog=TABLO_GS.load('clog',[]);
  S.selIdx=TABLO_GS.load('selChar',0);

  /* поле UID: подставляем сохранённый (или дефолт), слушаем изменение */
  const uidInput=document.getElementById('enkUid');
  if(uidInput){
    uidInput.value=S.uid;
    uidInput.addEventListener('change',()=>{
      S.uid=String(uidInput.value||'').trim();
      TABLO_GS.save('uid',S.uid);
      if(S.uid&&typeof TABLO_GS.loadEnka==='function'){
        TABLO_GS.loadEnka();
        TABLO_GS.loadBuilds();
      }
    });
  }
})();

/* счётчик задач: читается из общего хранилища */
TABLO_GS.taskCount=()=>{
  try{
    const t=JSON.parse(localStorage.getItem(TABLO_GS.LS('tasks'))||'[]');
    return Array.isArray(t)?t.length:0;
  }catch(e){return 0}
};
addEventListener('storage',()=>{
  const el=document.getElementById('statTasks');
  if(el)el.textContent=TABLO_GS.taskCount();
});

/* ---------- закрытие оверлея персонажей ----------
   Делегировано на сам #charsPage: работает любой крестик
   (id="cpBack" или data-close), плюс клик по затемнению и Esc. */
(function(){
  const cp=document.getElementById('charsPage');
  if(!cp)return;
  cp.addEventListener('click',e=>{
    if(e.target.closest('#cpBack,[data-close]')||e.target===cp)
      cp.classList.remove('on');
  });
})();
addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  const cp=document.getElementById('charsPage');
  if(cp)cp.classList.remove('on');
});
