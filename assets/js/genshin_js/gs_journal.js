'use strict';
/* ============================================================
   TABLO · gs_journal.js — журнал событий, глобальный TODO,
   синхронизация планов и общий запуск модуля персонажей
   ============================================================ */
(function(){
const S=TABLO_GS.state;
const $=TABLO_GS.$;
const esc=TABLO_GS.esc;

/* ================= ЖУРНАЛ ================= */
S.clog=TABLO_GS.load('clog',[]);

TABLO_GS.pushClog=function(msg){
  S.clog.unshift({ts:Date.now(),msg});
  S.clog=S.clog.slice(0,50);
  TABLO_GS.save('clog',S.clog);
  TABLO_GS.renderClog();
};

TABLO_GS.renderClog=function(){
  const box=$('#clogRows');
  if(!box)return;
  box.innerHTML=S.clog.slice(0,8).map(c=>
    `<div class="clog-row"><span class="ts">${new Date(c.ts).toLocaleString('ru')}</span><span>${esc(c.msg)}</span></div>`).join('');
  const more=$('#clogMore');
  if(more)more.textContent=S.clog.length>8?'…и ещё '+(S.clog.length-8)+' записей':'';
};

/* ================= ГЛОБАЛЬНЫЙ TODO ================= */
S.todo=TABLO_GS.load('todo',[]);

TABLO_GS.renderTodo=function(){
  const box=$('#todoRows');
  if(!box)return;
  box.innerHTML=S.todo.length?S.todo.map((t,i)=>
    `<div class="todo-row" data-i="${i}"><span>${esc(t.text)}</span><b>${t.done?'✓':'—'}</b></div>`).join('')
    :'<div class="clog-more">Пусто.</div>';
};

const todoBox=$('#todoRows');
if(todoBox)todoBox.addEventListener('click',e=>{
  const r=e.target.closest('.todo-row');
  if(!r)return;
  const i=+r.dataset.i;
  if(!S.todo[i])return;
  S.todo[i].done=!S.todo[i].done;
  TABLO_GS.save('todo',S.todo);
  TABLO_GS.renderTodo();
});

/* планы прокачки попадают в глобальный список задач */
TABLO_GS.syncTodoFromPlans=function(){
  const names=(S.plans||[]).map(p=>p.name+' (прокачка)');
  const have=new Set(S.todo.map(t=>t.src));
  let add=0;
  names.forEach(n=>{
    if(!have.has(n)){S.todo.push({text:n,done:false,src:n});add++;}
  });
  if(add){
    TABLO_GS.save('todo',S.todo);
    TABLO_GS.renderTodo();
  }
};

/* ================= ИНИЦИАЛИЗАЦИЯ =================
   Порядок: статика → рендеры → сетевые загрузки.
   Все вызовы с проверкой на случай обрыва одного из модулей. */
TABLO_GS.boot=function(){
  /* UID с Enka — в декоративную карточку профиля вверху страницы */
  const uc=document.querySelector('.uidcard b');
  if(uc)uc.textContent=S.uid||'—';
  if(typeof TABLO_GS.renderRoster==='function')TABLO_GS.renderRoster();
  if(typeof TABLO_GS.renderCard==='function')TABLO_GS.renderCard();
  if(typeof TABLO_GS.renderPlans==='function')TABLO_GS.renderPlans();
  TABLO_GS.renderTodo();
  TABLO_GS.renderClog();
  TABLO_GS.syncTodoFromPlans();
  TABLO_GS.pushClog('Сессия запущена · тема: '+(document.body.dataset.theme||'gilded'));
  if(typeof TABLO_GS.loadEnka==='function')TABLO_GS.loadEnka();
  if(typeof TABLO_GS.loadBuilds==='function')TABLO_GS.loadBuilds();
};

if(document.readyState==='loading')
  document.addEventListener('DOMContentLoaded',TABLO_GS.boot);
else TABLO_GS.boot();
})();
