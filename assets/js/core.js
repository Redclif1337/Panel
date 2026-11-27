'use strict';
// ============ core.js — ядро TABLO ============
// Утилиты, фон-частицы, темы, навигация (реестр TABLO.pages), часы,
// телеметрия, задачи, заметки, палитра команд, HUD, менеджер ссылок.
// Страницы регистрируют себя в TABLO.pages (media.js / music.js).
// GENSHIN — отдельная страница genshin.html, шапка без его кнопки.
const $=s=>document.querySelector(s);
const LS=k=>'tablo5_'+k;
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(LS(k)))??d}catch(e){return d}};
const save=(k,v)=>localStorage.setItem(LS(k),JSON.stringify(v));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const AGENT=/^https?:$/.test(location.protocol)?location.origin:'http://127.0.0.1:8787';
const TABLO={pages:{},closers:[]};

window.addEventListener('error',e=>{
  const el=$('#jserr');if(!el)return;
  el.style.display='block';el.textContent='JS: '+e.message;
});

/* ---------- фон: сеть частиц ---------- */
const cv=$('#bg'),ctx=cv.getContext('2d');
let W,H,pts=[];
function resize(){W=cv.width=innerWidth;H=cv.height=innerHeight;
  const n=Math.min(70,Math.round(W*H/26000));
  pts=Array.from({length:n},()=>({x:Math.random()*W,y:Math.random()*H,
    vx:(Math.random()-.5)*.25,vy:(Math.random()-.5)*.25}));}
addEventListener('resize',resize);resize();
function themeLight(){return document.body.dataset.theme==='parian'}
function drawBG(){
  const light=themeLight();
  const th=document.body.dataset.theme;
  const cvv=ctx.canvas;
  if(cvv.width!==innerWidth||cvv.height!==innerHeight){
    cvv.width=innerWidth;cvv.height=innerHeight;
    for(const p of pts){p.x=Math.random()*cvv.width;p.y=Math.random()*cvv.height;}
  }
  ctx.clearRect(0,0,cvv.width,cvv.height);
  ctx.fillStyle=th==='gilded'?'rgba(170,192,218,.4)':(th==='necro'?'rgba(210,220,228,.32)':(th==='forest'?'rgba(214,182,120,.32)':(th==='genshin-hud'?'rgba(211,188,142,.35)':(light?'rgba(140,47,47,.35)':'rgba(46,232,139,.4)'))));
  ctx.strokeStyle=th==='gilded'?'rgba(190,206,226,.08)':(th==='necro'?'rgba(220,230,240,.07)':(th==='forest'?'rgba(214,182,120,.09)':(th==='genshin-hud'?'rgba(211,188,142,.09)':(light?'rgba(43,38,32,.08)':'rgba(46,232,139,.08)'))));
  for(const p of pts){p.x+=p.vx;p.y+=p.vy;
    if(p.x<0||p.x>cvv.width)p.vx*=-1;if(p.y<0||p.y>cvv.height)p.vy*=-1;
    ctx.beginPath();ctx.arc(p.x,p.y,1.3,0,7);ctx.fill();}
  for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
    const a=pts[i],b=pts[j],dx=a.x-b.x,dy=a.y-b.y,d=dx*dx+dy*dy;
    if(d<13000){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}}
  requestAnimationFrame(drawBG);
}
drawBG();

/* ---------- темы ---------- */
const THEMES=['gilded','forest','necro','genshin-hud'];
let startTheme=load('theme','gilded');
if(!THEMES.includes(startTheme))startTheme='gilded';
document.body.dataset.theme=startTheme;
function applyTheme(t){document.body.dataset.theme=t;save('theme',t);}
$('#btnTheme').addEventListener('click',()=>{
  const i=(THEMES.indexOf(document.body.dataset.theme)+1)%THEMES.length;
  applyTheme(THEMES[i]);
});

/* ---------- навигация ----------
   GENSHIN всегда — отдельная страница в новой вкладке.
   МЕДИАТЕКА/МУЗЫКА — оверлеи, их регистрируют media.js/music.js.
   Всё работает напрямую, кнопки в шапке не требуются. */
function openPage(p){
  if(p==='chars'){window.open('genshin.html','_blank');return;}
  if(TABLO.pages[p]){TABLO.pages[p]();return;}
  if(p==='cmds')openPal();
}
document.querySelectorAll('.tb-nav button,[data-page]').forEach(b=>{
  b.addEventListener('click',()=>{if(b.dataset.page)openPage(b.dataset.page);});
});
TABLO.closers.push(()=>{
  document.querySelectorAll('.page.on').forEach(pg=>pg.classList.remove('on'));
});

/* ---------- часы ---------- */
const MSK={timeZone:'Europe/Moscow',hour12:false};
function tickClock(){
  const d=new Date();
  const h=$('#heroTime'),hd=$('#heroDate');
  if(h)h.textContent=d.toLocaleTimeString('ru-RU',MSK);
  if(hd)hd.textContent=d.toLocaleDateString('ru-RU',{
    timeZone:'Europe/Moscow',weekday:'long',day:'numeric',month:'long'}).toUpperCase();
}
tickClock();setInterval(tickClock,1000);

/* ---------- система ---------- */
async function pollSys(){
  try{
    const r=await fetch(AGENT+'/api/system',{cache:'no-store'});
    if(!r.ok)throw 0;const d=await r.json();
    $('#sysBadge').textContent='ЖИВОЕ';
    const bars=document.querySelectorAll('#tlmHud .sys-item');
    const set=(i,v,txt)=>{const b=bars[i];if(!b)return;
      b.querySelector('.bar-fill').style.width=v+'%';
      b.querySelector('.val').textContent=txt;};
    set(0,d.cpu||0,(d.cpu||0).toFixed(1)+'%');
    set(1,d.mem||0,(d.mem||0).toFixed(1)+'%');
    set(2,Math.min(100,(d.net||0)/100),(d.net||0).toFixed(0)+' KB/s');
  }catch(e){$('#sysBadge').textContent='ДЕМО';}
}
pollSys();setInterval(pollSys,3000);

/* ---------- задачи ---------- */
let tasks=load('tasks',[]);
function renderTasks(){
  const box=$('#mainTasks');if(!box)return;
  box.innerHTML=tasks.map((t,i)=>
    `<div class="task-item${t.done?' done':''}" data-i="${i}"><span>${esc(t.text)}</span><span class="rm">✕</span></div>`).join('');
  $('#taskCount').textContent=tasks.filter(t=>t.done).length+' / '+tasks.length;
}
$('#mainTasks').addEventListener('click',e=>{
  const it=e.target.closest('.task-item');if(!it)return;
  const i=+it.dataset.i;
  if(e.target.classList.contains('rm'))tasks.splice(i,1);
  else tasks[i].done=!tasks[i].done;
  save('tasks',tasks);renderTasks();
});
document.querySelector('.task-input-wrapper input').addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.value.trim()){
    tasks.push({text:e.target.value.trim(),done:false});save('tasks',tasks);
    e.target.value='';renderTasks();
  }
});
renderTasks();

/* ---------- заметки ---------- */
const notes=$('#notesInline');
notes.value=load('notes','');
let nT=null;
notes.addEventListener('input',()=>{clearTimeout(nT);
  nT=setTimeout(()=>save('notes',notes.value),400);});

/* ---------- палитра команд ---------- */
const CMDS=[
  {t:'Переключить тему',k:'тема',run:()=>$('#btnTheme').click()},
  {t:'Открыть медиатеку',k:'медиатека сериалы',run:()=>openPage('media')},
  {t:'Открыть персонажей',k:'персонажи',run:()=>openPage('chars')},
  {t:'Музыкальный сервер',k:'музыка',run:()=>openPage('music')},
  {t:'GitHub',k:'github',run:()=>window.open('https://github.com','_blank')},
  {t:'hh.ru',k:'hh',run:()=>window.open('https://hh.ru','_blank')},
  {t:'Figma',k:'figma',run:()=>window.open('https://figma.com','_blank')},
  {t:'Navidrome',k:'navidrome',run:()=>openPage('music')},
];
const pal=$('#palette'),palIn=pal.querySelector('.pal-input'),palList=pal.querySelector('.pal-list');
let palIdx=0,palFiltered=CMDS;
function openPal(){pal.classList.add('on');palIn.value='';filterPal('');palIn.focus();}
function closePal(){pal.classList.remove('on');}
function filterPal(q){palFiltered=CMDS.filter(c=>(c.t+' '+c.k).toLowerCase().includes(q.toLowerCase()));
  palIdx=0;palList.innerHTML=palFiltered.map((c,i)=>
    `<div class="pal-item${i===0?' sel':''}" data-i="${i}"><span>${esc(c.t)}</span><span class="k">${esc(c.k)}</span></div>`).join('');}
function runPal(i){if(palFiltered[i]){closePal();palFiltered[i].run();}}
palIn.addEventListener('input',()=>filterPal(palIn.value));
palIn.addEventListener('keydown',e=>{
  const items=[...palList.children];
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();
    palIdx=(palIdx+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;
    items.forEach((it,i)=>it.classList.toggle('sel',i===palIdx));
    items[palIdx]?.scrollIntoView({block:'nearest'});}
  else if(e.key==='Enter')runPal(palIdx);
  else if(e.key==='Escape')closePal();
});
palList.addEventListener('click',e=>{const it=e.target.closest('.pal-item');if(it)runPal(+it.dataset.i);});
pal.addEventListener('click',e=>{if(e.target===pal)closePal();});

/* ============ HUD CORE: параллакс, слайдер, навигация, reveal ============ */
(function(){
  const hero=document.querySelector('.hero');
  const heroBg=hero?hero.querySelector('.hero-bg'):null;
  const heroInner=hero?hero.querySelector('.hero-inner'):null;
  let t=false;
  addEventListener('scroll',()=>{
    if(t)return;t=true;
    requestAnimationFrame(()=>{
      const y=scrollY;
      if(hero&&y<innerHeight*1.3){
        if(heroBg)heroBg.style.transform='translateY('+(y*.32)+'px) scale(1.08)';
        if(heroInner){
          heroInner.style.transform='translateY('+(y*.14)+'px)';
          heroInner.style.opacity=Math.max(0,1-y/(innerHeight*.85));
        }
      }
      t=false;
    });
  },{passive:true});

  const wrap=document.getElementById('hudSlider');
  if(wrap){
    const track=document.getElementById('hsTrack');
    const dots=document.getElementById('hsDots');
    const slides=[...track.querySelectorAll('.hs-slide')];
    let idx=0,auto=null;
    const go=i=>{
      idx=(i+slides.length)%slides.length;
      track.style.transform='translateX(-'+idx*100+'%)';
      [...dots.children].forEach((d,j)=>d.classList.toggle('act',j===idx));
    };
    const restart=()=>{if(auto)clearInterval(auto);auto=setInterval(()=>go(idx+1),6500);};
    slides.forEach((s,i)=>{
      const d=document.createElement('button');
      d.addEventListener('click',()=>{go(i);restart();});
      dots.appendChild(d);
    });
    wrap.querySelector('.hs-btn.prev').addEventListener('click',()=>{go(idx-1);restart();});
    wrap.querySelector('.hs-btn.next').addEventListener('click',()=>{go(idx+1);restart();});
    wrap.addEventListener('mouseenter',()=>{if(auto)clearInterval(auto);});
    wrap.addEventListener('mouseleave',restart);
    /* клик по слайду — напрямую через openPage,
       без поиска кнопок в шапке */
    slides.forEach(s=>s.addEventListener('click',()=>{
      const p=s.dataset.page;if(!p)return;
      openPage(p);
    }));
    go(0);restart();
  }

  const secs=[...document.querySelectorAll('main section[id]')];
  const bar=document.getElementById('sideDots');
  if(bar&&secs.length){
    const dots=secs.map(s=>{
      const b=document.createElement('button');
      b.title=s.dataset.sec||s.id;
      b.addEventListener('click',()=>s.scrollIntoView({behavior:'smooth'}));
      bar.appendChild(b);
      return b;
    });
    const io=new IntersectionObserver(es=>{
      es.forEach(e=>{
        if(!e.isIntersecting)return;
        const i=secs.indexOf(e.target);
        dots.forEach((d,j)=>d.classList.toggle('act',j===i));
      });
    },{rootMargin:'-42% 0px -42% 0px'});
    secs.forEach(s=>io.observe(s));
  }

  const rio=new IntersectionObserver(es=>es.forEach(e=>{
    if(e.isIntersecting){e.target.classList.add('in');rio.unobserve(e.target);}
  }),{threshold:.12});
  document.querySelectorAll('.rv').forEach(el=>rio.observe(el));

  document.querySelectorAll('.scroll-hint').forEach(b=>b.addEventListener('click',()=>{
    const t2=document.getElementById(b.dataset.target);
    if(t2)t2.scrollIntoView({behavior:'smooth'});
  }));
})();

/* ============ HUD: боковые виджеты ============ */
(function(){
  const widgets=[...document.querySelectorAll('.side-widget')];
  widgets.forEach(w=>{
    const pill=w.querySelector('.sw-pill');
    if(!pill)return;
    pill.addEventListener('click',e=>{
      e.stopPropagation();
      const wasOpen=w.classList.contains('open');
      widgets.forEach(o=>o.classList.remove('open'));
      if(!wasOpen)w.classList.add('open');
    });
  });
  document.addEventListener('click',e=>{
    if(!widgets.some(w=>w.contains(e.target)))widgets.forEach(w=>w.classList.remove('open'));
  });
  addEventListener('keydown',e=>{
    if(e.key==='Escape')widgets.forEach(w=>w.classList.remove('open'));
  });
})();

/* ============ Менеджер ссылок (панель Яндекса) ============ */
(function(){
  const KEY='tablo_links';
  const list=document.getElementById('lkList');if(!list)return;
  const inpU=document.getElementById('lkUrl'),inpN=document.getElementById('lkName'),btn=document.getElementById('lkAdd');
  let links=[];
  try{links=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){links=[]}
  const sv=()=>localStorage.setItem(KEY,JSON.stringify(links));
  const hostName=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return u}};
  const cap=s=>s?s.charAt(0).toUpperCase()+s.slice(1):'';
  const mono=(l)=>(l.name||hostName(l.url)).replace(/^https?:\/\//,'').slice(0,2).toUpperCase();
  function render(){
    list.innerHTML='';
    if(!links.length){
      const d=document.createElement('div');d.className='lk-empty';
      d.textContent='Пусто — добавь первую ссылку ниже';
      list.appendChild(d);return;
    }
    links.forEach((l,i)=>{
      const a=document.createElement('a');
      a.className='lk-item';a.href=l.url;a.target='_blank';a.rel='noopener';
      const ico=document.createElement('span');ico.className='lk-ico';
      const img=document.createElement('img');
      img.src='https://www.google.com/s2/favicons?domain='+encodeURIComponent(hostName(l.url))+'&sz=64';
      img.alt='';img.loading='lazy';
      img.onerror=()=>{ico.textContent=mono(l);img.remove();};
      ico.appendChild(img);
      const nm=document.createElement('span');
      nm.textContent=l.name||cap(hostName(l.url).split('.')[0]);
      const del=document.createElement('button');
      del.className='lk-del';del.textContent='✕';del.title='Удалить';
      del.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();links.splice(i,1);sv();render();});
      a.append(ico,nm,del);
      list.appendChild(a);
    });
  }
  function add(){
    let u=inpU.value.trim();if(!u)return;
    if(!/^https?:\/\//i.test(u))u='https://'+u;
    if(links.some(l=>l.url===u)){inpU.value='';inpN.value='';return;}
    links.push({url:u,name:inpN.value.trim()});
    sv();render();inpU.value='';inpN.value='';
  }
  btn.addEventListener('click',add);
  inpU.addEventListener('keydown',e=>{if(e.key==='Enter')inpN.focus();});
  inpN.addEventListener('keydown',e=>{if(e.key==='Enter')add();});
  render();
})();
