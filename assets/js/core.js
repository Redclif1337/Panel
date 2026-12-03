'use strict';
/* ============================================================
   TABLO — core.js · ЧИСТАЯ СБОРКА v36.3
   Голова: утилиты, часы, телеметрия, задачи, заметки, палитра
   команд, HUD, менеджер ссылок.
   Середина: темы (9 шт.), wano/zoro/raiden(арт)/nodus,
   медиа-фоны, диспетчер drawBG, клавиши 1–9.
   NODUS UI — тема 9 как полноэкранная сцена (слайды,
   параллакс, прицел-компас, хроники, вести, сообщество).
   MOBILE v36.3: NAS-карточка скрыта сканером, фокус кадров
   видео necro/zoro, крупные часы (тема 6), шапка nodus
   перестроена колонкой, «Далее» поднята над переключателем.
   Хвост: GLITCH (oshi) + MUSIC v19 (трек на каждую тему).
   ============================================================ */
const $=s=>document.querySelector(s);
const LS=k=>'tablo5_'+k;
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(LS(k)))??d}catch(e){return d}};
const save=(k,v)=>localStorage.setItem(LS(k),JSON.stringify(v));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const AGENT=/^https?:$/.test(location.protocol)
  ?location.origin+location.pathname.replace(/[^/]*$/,'')
  :'http://127.0.0.1:8787';
const TABLO={pages:{},closers:[]};

window.addEventListener('error',e=>{
  const el=$('#jserr');if(!el)return;
  el.style.display='block';el.textContent='JS: '+e.message;
});

/* ---------- фон-canvas: общее состояние ---------- */
const cv=$('#bg'),ctx=cv.getContext('2d');
let W,H,pts=[];
function themeLight(){return document.body.dataset.theme==='parian'}
function resize(){W=cv.width=innerWidth;H=cv.height=innerHeight;
  pts=Array.from({length:Math.min(70,Math.round(W*H/26000))},()=>({
    x:Math.random()*W,y:Math.random()*H,
    vx:(Math.random()-.5)*.25,vy:(Math.random()-.5)*.25}));}
addEventListener('resize',resize);resize();

/* ---------- темы: финальный набор (порядок = клавиши 1–9) ---------- */
const THEMES=['gilded','forest','necro','raiden','zoro','clock','oshi','wano','nodus'];
let startTheme=load('theme','gilded');
if(!THEMES.includes(startTheme))startTheme='gilded';
document.body.dataset.theme=startTheme;
function applyTheme(t){document.body.dataset.theme=t;save('theme',t);}
$('#btnTheme').addEventListener('click',()=>{
  const i=(THEMES.indexOf(document.body.dataset.theme)+1)%THEMES.length;
  applyTheme(THEMES[i]);
});

/* ---------- навигация ---------- */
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

/* ---------- телеметрия ---------- */
async function pollSys(){
  try{
    const r=await fetch(AGENT+'api/system',{cache:'no-store'});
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

/* ---------- HUD: параллакс, слайдер, навигация, reveal ---------- */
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

/* ---------- HUD: боковые виджеты ---------- */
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

/* ---------- менеджер ссылок ---------- */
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

/* ============================================================
   ФОН: общее время анимации + сеть частиц (gilded/forest/necro)
   ============================================================ */
var gsT=0;
function drawNet(cvv,th,light){
  ctx.fillStyle=th==='gilded'?'rgba(170,192,218,.4)':(th==='necro'?'rgba(210,220,228,.32)':(th==='forest'?'rgba(214,182,120,.32)':(light?'rgba(140,47,47,.35)':'rgba(46,232,139,.4)')));
  ctx.strokeStyle=th==='gilded'?'rgba(190,206,226,.08)':(th==='necro'?'rgba(220,230,240,.07)':(th==='forest'?'rgba(214,182,120,.09)':(light?'rgba(43,38,32,.08)':'rgba(46,232,139,.08)')));
  for(const p of pts){p.x+=p.vx;p.y+=p.vy;
    if(p.x<0||p.x>cvv.width)p.vx*=-1;if(p.y<0||p.y>cvv.height)p.vy*=-1;
    ctx.beginPath();ctx.arc(p.x,p.y,1.3,0,7);ctx.fill();}
  for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
    const a=pts[i],b=pts[j],dx=a.x-b.x,dy=a.y-b.y,d=dx*dx+dy*dy;
    if(d<13000){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}}
}

/* ============================================================
   ТЕМА wano: сакура, угли, золотые росчерки
   ============================================================ */
var wanP,wanE,wanS,wInit=false;
function newPetal(cv,anyY){
  return {x:Math.random()*cv.width,y:anyY?Math.random()*cv.height:-16,
    s:2.6+Math.random()*3.8,rot:Math.random()*6.28,
    vr:(Math.random()<.5?-1:1)*(.3+Math.random()*.8),
    vy:.4+Math.random()*.85,sw:Math.random()*6.28,sws:.5+Math.random()*.9,
    a:.4+Math.random()*.4,ph:Math.random()*6.28,deep:Math.random()<.4};
}
function newEmber(cv,anyY){
  return {x:Math.random()*cv.width,y:anyY?Math.random()*cv.height:cv.height+10,
    r:.7+Math.random()*1.7,vy:.3+Math.random()*.65,
    a:.2+Math.random()*.4,tw:.8+Math.random()*1.8,ph:Math.random()*6.28,
    sws:.3+Math.random()*.6,swp:Math.random()*6.28};
}
function wanInit(cv){
  wInit=true;wanP=[];wanE=[];wanS=[];
  const n=Math.min(60,Math.round(cv.width*cv.height/28000));
  for(let i=0;i<n;i++)wanP.push(newPetal(cv,true));
  const ne=Math.min(30,Math.round(cv.width*cv.height/90000));
  for(let i=0;i<ne;i++)wanE.push(newEmber(cv,true));
}
function drawPetal(p){
  const fl=.85+.15*Math.sin(gsT*1.3+p.ph);
  const w=p.s*2,h=p.s;
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);
  const g=ctx.createLinearGradient(-w*.5,0,w*.5,0);
  g.addColorStop(0,(p.deep?'rgba(214,118,142,':'rgba(242,184,198,')+(p.a*fl).toFixed(3)+')');
  g.addColorStop(1,(p.deep?'rgba(168,84,110,':'rgba(214,138,160,')+(p.a*fl).toFixed(3)+')');
  ctx.fillStyle=g;
  ctx.beginPath();
  ctx.moveTo(w*.5,0);
  ctx.bezierCurveTo(w*.2,-h*.9,-w*.3,-h*.5,-w*.5,0);
  ctx.bezierCurveTo(-w*.3,h*.5,w*.2,h*.9,w*.5,0);
  ctx.closePath();ctx.fill();
  ctx.restore();
}
function drawWano(cv){
  if(!wanP||!wInit)wanInit(cv);
  for(const p of wanP){
    p.y+=p.vy;p.x+=Math.sin(gsT*p.sws+p.sw)*.7;p.rot+=p.vr/60;
    if(p.y>cv.height+16){p.x=Math.random()*cv.width;p.y=-16;}
    if(p.x<-20)p.x=cv.width+20;if(p.x>cv.width+20)p.x=-20;
    drawPetal(p);
  }
  ctx.globalCompositeOperation='lighter';
  for(const e of wanE){
    e.y-=e.vy;e.x+=Math.sin(gsT*e.sws+e.swp)*.35;
    if(e.y<-10){e.y=cv.height+10;e.x=Math.random()*cv.width;}
    const a=e.a*(.55+.45*Math.sin(gsT*e.tw+e.ph));
    const g=ctx.createRadialGradient(e.x,e.y,0,e.x,e.y,e.r*7);
    g.addColorStop(0,'rgba(255,186,120,'+(a*.9).toFixed(3)+')');
    g.addColorStop(.4,'rgba(217,90,60,'+(a*.4).toFixed(3)+')');
    g.addColorStop(1,'rgba(217,90,60,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(e.x,e.y,e.r*7,0,7);ctx.fill();
    ctx.fillStyle='rgba(255,214,160,'+a.toFixed(3)+')';
    ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,7);ctx.fill();
  }
  if(Math.random()<.005&&wanS.length<2)
    wanS.push({x:Math.random()*cv.width,y:-20,vx:.4+Math.random()*.6,
      vy:1.6+Math.random()*1.4,life:1});
  for(let i=wanS.length-1;i>=0;i--){
    const s=wanS[i];s.x+=s.vx;s.y+=s.vy;s.life-=.01;
    if(s.life<=0||s.y>cv.height+60){wanS.splice(i,1);continue;}
    const tx=s.x-s.vx*60,ty=s.y-s.vy*60;
    const g2=ctx.createLinearGradient(s.x,s.y,tx,ty);
    g2.addColorStop(0,'rgba(240,195,122,'+(.65*s.life).toFixed(3)+')');
    g2.addColorStop(1,'rgba(217,164,101,0)');
    ctx.strokeStyle=g2;ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(tx,ty);ctx.stroke();
  }
  ctx.globalCompositeOperation='source-over';
}

/* ============================================================
   ТЕМА zoro: глубокая сцена + разрез Райден
   ============================================================ */
var zorF,zorP,zorA,zorD,zorO,zorBase,zorVig,zInit=false;
var rdB=[],rdS=[],rdK=[],rdQ=[],rdR=[];
var rdCool=60+Math.round(Math.random()*180);
var rdFreeze=0,rdDark=0;
function zorInit(cv){
  zInit=true;
  zorF=[];zorP=[];zorA=[];zorD=[];zorO=[];
  zorBase=ctx.createRadialGradient(cv.width*.5,cv.height*1.18,0,
    cv.width*.5,cv.height*1.18,cv.height*1.25);
  zorBase.addColorStop(0,'rgba(26,96,60,.5)');
  zorBase.addColorStop(.38,'rgba(12,48,30,.26)');
  zorBase.addColorStop(1,'rgba(0,0,0,0)');
  zorVig=ctx.createRadialGradient(cv.width/2,cv.height/2,Math.min(cv.width,cv.height)*.32,
    cv.width/2,cv.height/2,Math.max(cv.width,cv.height)*.78);
  zorVig.addColorStop(0,'rgba(0,0,0,0)');
  zorVig.addColorStop(1,'rgba(1,5,3,.6)');
  for(let i=0;i<4;i++)
    zorA.push({y0:cv.height*(.25+Math.random()*.55),
      amp:30+Math.random()*70,fq:1.2+Math.random()*1.6,
      sp:(Math.random()<.5?-1:1)*(.15+Math.random()*.25),
      ph:Math.random()*6.28,w:60+Math.random()*90,a:.02+Math.random()*.035});
  for(let i=0;i<6;i++)
    zorF.push({x:Math.random()*cv.width,y:Math.random()*cv.height,
      r:cv.width*(.16+Math.random()*.22),
      vx:(Math.random()-.5)*.12,vy:(Math.random()-.5)*.08,
      a:.07+Math.random()*.08,ph:Math.random()*6.28});
  for(let i=0;i<16;i++)
    zorD.push({x:Math.random()*cv.width,y:Math.random()*cv.height,
      s:4+Math.random()*9,rot:Math.random()*6.28,
      vr:(Math.random()<.5?-1:1)*(.2+Math.random()*.6),
      vy:.15+Math.random()*.45,sw:Math.random()*6.28,sws:.4+Math.random()*.7,
      a:.2+Math.random()*.4,ph:Math.random()*6.28});
  for(let i=0;i<5;i++)
    zorO.push({x:Math.random()*cv.width,y:Math.random()*cv.height,
      r:1.6+Math.random()*2.2,vy:.1+Math.random()*.3,
      a:.35+Math.random()*.35,tw:.5+Math.random()*1.2,ph:Math.random()*6.28});
  const np=Math.min(110,Math.round(cv.width*cv.height/15000));
  for(let i=0;i<np;i++)
    zorP.push({x:Math.random()*cv.width,y:Math.random()*cv.height,
      r:.6+Math.random()*1.7,vy:.2+Math.random()*.7,
      a:.2+Math.random()*.5,tw:.8+Math.random()*2,
      ph:Math.random()*6.28,sws:.3+Math.random()*.7,swp:Math.random()*6.28});
}
function rdStrike(cv){
  const W=cv.width,H=cv.height;
  const ang=(Math.random()*40-20)*Math.PI/180;
  const cx=W*(.25+Math.random()*.5),cy=H*(.2+Math.random()*.6);
  const dx=Math.cos(ang),dy=Math.sin(ang);
  rdB.push({x:cx,y:cy,dx:dx,dy:dy,
    len:Math.max(W,H)*1.25,bend:(Math.random()-.5)*.2,life:1,fl:1,froz:true});
  const ns=10+Math.round(Math.random()*8);
  for(let i=0;i<ns;i++){
    const t=Math.random()-.5;
    const a2=ang+(Math.random()<.5?-1:1)*(.5+Math.random()*.9);
    rdS.push({x:cx+dx*t*900,y:cy+dy*t*900,a:a2,
      len:0,max:40+Math.random()*150,w:1+Math.random()*2.2,life:1,froz:true});
  }
  const nk=14+Math.round(Math.random()*8);
  for(let i=0;i<nk;i++){
    const sp=2+Math.random()*4.5;
    rdK.push({x:cx,y:cy,
      vx:dx*sp*(Math.random()<.5?-1:1)+(Math.random()-.5)*1.6,
      vy:dy*sp*(Math.random()<.5?-1:1)+(Math.random()-.5)*1.6,
      r:.6+Math.random()*1.4,life:1,froz:true});
  }
  rdR.push({x:cx,y:cy,r:12,a:.5,froz:true});
  if(rdFreeze>0)rdFreeze+=4; else rdFreeze=10+Math.round(Math.random()*6);
  rdDark=.5;
  rdQ=[];
  if(Math.random()<.55)rdQ.push(2+Math.round(Math.random()*5));
  if(Math.random()<.3)rdQ.push(4+Math.round(Math.random()*6));
}
function drawBlade(b){
  const L=b.len,x1=b.x-b.dx*L/2,y1=b.y-b.dy*L/2;
  const x2=b.x+b.dx*L/2,y2=b.y+b.dy*L/2;
  const cxm=b.x-b.dy*b.bend*L,cym=b.y+b.dx*b.bend*L;
  ctx.lineCap='round';
  ctx.strokeStyle='rgba(61,220,132,'+(.3*b.life).toFixed(3)+')';
  ctx.lineWidth=44;ctx.beginPath();ctx.moveTo(x1,y1);
  ctx.quadraticCurveTo(cxm,cym,x2,y2);ctx.stroke();
  ctx.strokeStyle='rgba(169,245,207,'+(.75*b.life).toFixed(3)+')';
  ctx.lineWidth=14;ctx.beginPath();ctx.moveTo(x1,y1);
  ctx.quadraticCurveTo(cxm,cym,x2,y2);ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,'+(.95*b.life).toFixed(3)+')';
  ctx.lineWidth=4.5;ctx.beginPath();ctx.moveTo(x1,y1);
  ctx.quadraticCurveTo(cxm,cym,x2,y2);ctx.stroke();
}
function drawZoro(cv){
  if(!zInit)zorInit(cv);
  const frozen=rdFreeze>0;
  ctx.globalCompositeOperation='source-over';
  ctx.fillStyle=zorBase;ctx.fillRect(0,0,cv.width,cv.height);
  ctx.globalCompositeOperation='lighter';
  for(const a of zorA){
    ctx.beginPath();
    const n=9;
    for(let k=0;k<=n;k++){
      const t=k/n,x=t*cv.width;
      const y=a.y0+Math.sin(t*a.fq*6.283+a.ph+gsT*a.sp)*a.amp;
      if(k)ctx.lineTo(x,y);else ctx.moveTo(x,y);
    }
    ctx.strokeStyle='rgba(61,220,132,'+a.a.toFixed(3)+')';
    ctx.lineWidth=a.w;ctx.lineCap='round';ctx.stroke();
    ctx.strokeStyle='rgba(150,255,190,'+(a.a*.45).toFixed(3)+')';
    ctx.lineWidth=a.w*.28;ctx.stroke();
  }
  for(const f of zorF){
    if(!frozen){f.x+=f.vx;f.y+=f.vy;
      if(f.x<-f.r)f.x=cv.width+f.r;if(f.x>cv.width+f.r)f.x=-f.r;
      if(f.y<-f.r)f.y=cv.height+f.r;if(f.y>cv.height+f.r)f.y=-f.r;}
    const a=f.a*(.7+.3*Math.sin(gsT*.3+f.ph));
    const g=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,f.r);
    g.addColorStop(0,'rgba(61,220,132,'+a.toFixed(3)+')');
    g.addColorStop(1,'rgba(61,220,132,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,7);ctx.fill();
  }
  for(const p of zorP){
    if(!frozen){p.y-=p.vy;p.x+=Math.sin(gsT*p.sws+p.swp)*.4;
      if(p.y<-10){p.y=cv.height+10;p.x=Math.random()*cv.width;}}
    const a=p.a*(.55+.45*Math.sin(gsT*p.tw+p.ph));
    const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*6);
    g.addColorStop(0,'rgba(150,255,190,'+(a*.85).toFixed(3)+')');
    g.addColorStop(.4,'rgba(61,220,132,'+(a*.35).toFixed(3)+')');
    g.addColorStop(1,'rgba(61,220,132,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,p.r*6,0,7);ctx.fill();
    ctx.fillStyle='rgba(210,255,228,'+a.toFixed(3)+')';
    ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();
  }
  for(const o of zorO){
    if(!frozen){o.y-=o.vy;if(o.y<-20){o.y=cv.height+20;o.x=Math.random()*cv.width;}}
    const a=o.a*(.5+.5*Math.sin(gsT*o.tw+o.ph));
    const g=ctx.createRadialGradient(o.x,o.y,0,o.x,o.y,o.r*9);
    g.addColorStop(0,'rgba(200,255,225,'+(a*.7).toFixed(3)+')');
    g.addColorStop(.35,'rgba(61,220,132,'+(a*.3).toFixed(3)+')');
    g.addColorStop(1,'rgba(61,220,132,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(o.x,o.y,o.r*9,0,7);ctx.fill();
    ctx.fillStyle='rgba(225,255,240,'+a.toFixed(3)+')';
    ctx.beginPath();ctx.arc(o.x,o.y,o.r,0,7);ctx.fill();
  }
  for(const d of zorD){
    if(!frozen){d.y-=d.vy;d.x+=Math.sin(gsT*d.sws+d.sw)*.3;d.rot+=d.vr/60;
      if(d.y<-20){d.y=cv.height+20;d.x=Math.random()*cv.width;}}
    const fl=.7+.3*Math.sin(gsT*1.1+d.ph);
    ctx.save();ctx.translate(d.x,d.y);ctx.rotate(d.rot);
    ctx.fillStyle='rgba(61,220,132,'+(d.a*fl).toFixed(3)+')';
    ctx.beginPath();ctx.moveTo(0,-d.s);ctx.lineTo(d.s*.35,0);
    ctx.lineTo(0,d.s);ctx.lineTo(-d.s*.35,0);ctx.closePath();ctx.fill();
    ctx.restore();
  }
  ctx.globalCompositeOperation='source-over';
  ctx.fillStyle=zorVig;ctx.fillRect(0,0,cv.width,cv.height);
  if(!frozen){
    rdCool--;
    if(rdCool<=0)rdStrike(cv);
    if(rdDark>0){rdDark*=.75;if(rdDark<.02)rdDark=0;}
  }else{
    for(let i=rdQ.length-1;i>=0;i--){
      rdQ[i]--;
      if(rdQ[i]<=0){rdQ.splice(i,1);rdStrike(cv);}
    }
    rdFreeze--;
    if(rdFreeze<=0){
      for(const b of rdB)b.froz=false;
      for(const s of rdS)s.froz=false;
      for(const k of rdK)k.froz=false;
      for(const r of rdR)r.froz=false;
      rdCool=240+Math.round(Math.random()*300);
    }
  }
  if(rdDark>0){
    ctx.fillStyle='rgba(2,12,8,'+rdDark.toFixed(3)+')';
    ctx.fillRect(0,0,cv.width,cv.height);
  }
  ctx.globalCompositeOperation='lighter';
  for(let i=rdR.length-1;i>=0;i--){
    const r=rdR[i];
    if(!r.froz){r.r+=9;r.a*=.86;}
    if(r.a<.02){rdR.splice(i,1);continue;}
    ctx.strokeStyle='rgba(169,245,207,'+r.a.toFixed(3)+')';
    ctx.lineWidth=2+r.r*.02;
    ctx.beginPath();ctx.arc(r.x,r.y,r.r,0,7);ctx.stroke();
  }
  for(let i=rdB.length-1;i>=0;i--){
    const b=rdB[i];
    if(b.fl>0){
      b.fl-=.09;
      const g=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,300);
      g.addColorStop(0,'rgba(240,255,248,'+(.75*Math.max(0,b.fl)).toFixed(3)+')');
      g.addColorStop(.35,'rgba(61,220,132,'+(.45*Math.max(0,b.fl)).toFixed(3)+')');
      g.addColorStop(1,'rgba(61,220,132,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(b.x,b.y,300,0,7);ctx.fill();
    }
    drawBlade(b);
    if(!b.froz){b.life-=.07;if(b.life<=0)rdB.splice(i,1);}
  }
  for(let i=rdS.length-1;i>=0;i--){
    const s=rdS[i];
    if(s.froz){if(s.len<s.max)s.len+=10+Math.random()*14;}
    else s.life-=.12;
    if(s.life<=0){rdS.splice(i,1);continue;}
    const x2=s.x+Math.cos(s.a)*s.len,y2=s.y+Math.sin(s.a)*s.len;
    ctx.strokeStyle='rgba(235,255,244,'+(.85*s.life).toFixed(3)+')';
    ctx.lineWidth=s.w;
    ctx.beginPath();ctx.moveTo(s.x,s.y);
    ctx.lineTo(x2+(Math.random()-.5)*6,y2+(Math.random()-.5)*6);
    ctx.stroke();
  }
  for(let i=rdK.length-1;i>=0;i--){
    const k=rdK[i];
    if(!k.froz){k.x+=k.vx;k.y+=k.vy;k.vx*=.94;k.vy*=.94;k.life-=.07;}
    if(k.life<=0){rdK.splice(i,1);continue;}
    const g=ctx.createRadialGradient(k.x,k.y,0,k.x,k.y,k.r*7);
    g.addColorStop(0,'rgba(210,255,228,'+(.8*k.life).toFixed(3)+')');
    g.addColorStop(.4,'rgba(61,220,132,'+(.35*k.life).toFixed(3)+')');
    g.addColorStop(1,'rgba(61,220,132,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(k.x,k.y,k.r*7,0,7);ctx.fill();
  }
  ctx.globalCompositeOperation='source-over';
}

/* ============================================================
   ТЕМА raiden: АРТ (assets/bg/raiden.jpg) + живые фиолетовые
   всполохи, искры и молнии. Нет файла — градиент.
   ============================================================ */
var rnB=[],rnM=[],rnC=[],rnInit=false,rnBase=null;
var rfB=[],rfK=[],rfCool=100+Math.round(Math.random()*150);
var rnImg=new Image(),rnImgOK=false;
rnImg.onload=function(){rnImgOK=true;};
rnImg.src=AGENT+'assets/bg/raiden.jpg';
function rnInitFn(cv){
  rnInit=true;rnB=[];rnM=[];rnC=[];
  rnBase=ctx.createLinearGradient(0,0,0,cv.height);
  rnBase.addColorStop(0,'#07040e');
  rnBase.addColorStop(.55,'#150926');
  rnBase.addColorStop(1,'#2a0f3e');
  for(let i=0;i<7;i++)rnB.push({
    x:Math.random()*cv.width,y:cv.height*(.25+Math.random()*.7),
    r:cv.width*(.18+Math.random()*.28),
    vx:(Math.random()-.5)*.22,vy:(Math.random()-.5)*.1,
    hue:Math.random()<.5,ph:Math.random()*6.28});
  const n=Math.min(120,Math.round(cv.width*cv.height/12000));
  for(let i=0;i<n;i++)rnM.push({x:Math.random()*cv.width,y:Math.random()*cv.height,
    r:.6+Math.random()*1.8,vy:.15+Math.random()*.6,
    a:.2+Math.random()*.5,tw:.7+Math.random()*1.8,ph:Math.random()*6.28,
    sws:.3+Math.random()*.7,swp:Math.random()*6.28});
  for(let i=0;i<10;i++)rnC.push({x:Math.random()*cv.width,y:Math.random()*cv.height,
    r:1.2+Math.random()*2.4,vy:.2+Math.random()*.5,
    a:.3+Math.random()*.4,tw:.5+Math.random()*1.4,ph:Math.random()*6.28});
}
function drawRaiden(cv){
  if(!rnInit)rnInitFn(cv);
  ctx.globalCompositeOperation='source-over';
  if(rnImgOK){
    const iw=rnImg.naturalWidth,ih=rnImg.naturalHeight;
    const s=Math.max(cv.width/iw,cv.height/ih);
    const dw=iw*s,dh=ih*s;
    ctx.drawImage(rnImg,(cv.width-dw)/2,(cv.height-dh)/2,dw,dh);
    ctx.fillStyle='rgba(5,2,14,.45)';
    ctx.fillRect(0,0,cv.width,cv.height);
  }else{
    ctx.fillStyle=rnBase;ctx.fillRect(0,0,cv.width,cv.height);
  }
  ctx.globalCompositeOperation='lighter';
  for(const b of rnB){
    b.x+=b.vx;b.y+=b.vy;
    if(b.x<-b.r)b.x=cv.width+b.r;if(b.x>cv.width+b.r)b.x=-b.r;
    if(b.y<-b.r)b.y=cv.height+b.r;if(b.y>cv.height+b.r)b.y=-b.r;
    const a=.05+.04*Math.sin(gsT*.4+b.ph);
    const col=b.hue?'168,85,247':'217,70,160';
    const g=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,b.r);
    g.addColorStop(0,'rgba('+col+','+a.toFixed(3)+')');
    g.addColorStop(1,'rgba('+col+',0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.fill();
  }
  for(const p of rnM){
    p.y-=p.vy;p.x+=Math.sin(gsT*p.sws+p.swp)*.4;
    if(p.y<-10){p.y=cv.height+10;p.x=Math.random()*cv.width;}
    const a=p.a*(.55+.45*Math.sin(gsT*p.tw+p.ph));
    const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*6);
    g.addColorStop(0,'rgba(233,213,255,'+(a*.85).toFixed(3)+')');
    g.addColorStop(.4,'rgba(168,85,247,'+(a*.35).toFixed(3)+')');
    g.addColorStop(1,'rgba(168,85,247,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,p.r*6,0,7);ctx.fill();
    ctx.fillStyle='rgba(245,235,255,'+a.toFixed(3)+')';
    ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();
  }
  for(const o of rnC){
    o.y-=o.vy;if(o.y<-20){o.y=cv.height+20;o.x=Math.random()*cv.width;}
    const a=o.a*(.5+.5*Math.sin(gsT*o.tw+o.ph));
    const g=ctx.createRadialGradient(o.x,o.y,0,o.x,o.y,o.r*9);
    g.addColorStop(0,'rgba(216,180,254,'+(a*.7).toFixed(3)+')');
    g.addColorStop(.35,'rgba(147,51,234,'+(a*.3).toFixed(3)+')');
    g.addColorStop(1,'rgba(147,51,234,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(o.x,o.y,o.r*9,0,7);ctx.fill();
  }
  ctx.globalCompositeOperation='source-over';
  drawRaidenFx(cv);
}
function drawRaidenFx(cv){
  if(--rfCool<=0){
    rfCool=180+Math.round(Math.random()*240);
    const ang=(Math.random()*50-25)*Math.PI/180;
    const cx=cv.width*(.25+Math.random()*.5),cy=cv.height*(.2+Math.random()*.6);
    const dx=Math.cos(ang),dy=Math.sin(ang),L=Math.max(cv.width,cv.height)*1.15;
    rfB.push({x:cx,y:cy,dx:dx,dy:dy,len:L,bend:(Math.random()-.5)*.18,life:1});
    for(let i=0;i<12;i++){
      const sp=2+Math.random()*4;
      rfK.push({x:cx,y:cy,
        vx:dx*sp*(Math.random()<.5?-1:1)+(Math.random()-.5)*1.4,
        vy:dy*sp*(Math.random()<.5?-1:1)+(Math.random()-.5)*1.4,
        r:.6+Math.random()*1.3,life:1});
    }
  }
  ctx.globalCompositeOperation='lighter';
  for(let i=rfB.length-1;i>=0;i--){
    const b=rfB[i];b.life-=.055;
    if(b.life<=0){rfB.splice(i,1);continue;}
    const L=b.len,x1=b.x-b.dx*L/2,y1=b.y-b.dy*L/2,
      x2=b.x+b.dx*L/2,y2=b.y+b.dy*L/2,
      cxm=b.x-b.dy*b.bend*L,cym=b.y+b.dx*b.bend*L;
    ctx.lineCap='round';
    ctx.strokeStyle='rgba(168,85,247,'+(.3*b.life).toFixed(3)+')';
    ctx.lineWidth=38;ctx.beginPath();ctx.moveTo(x1,y1);
    ctx.quadraticCurveTo(cxm,cym,x2,y2);ctx.stroke();
    ctx.strokeStyle='rgba(216,180,254,'+(.7*b.life).toFixed(3)+')';
    ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(x1,y1);
    ctx.quadraticCurveTo(cxm,cym,x2,y2);ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,'+(.95*b.life).toFixed(3)+')';
    ctx.lineWidth=3.5;ctx.beginPath();ctx.moveTo(x1,y1);
    ctx.quadraticCurveTo(cxm,cym,x2,y2);ctx.stroke();
  }
  for(let i=rfK.length-1;i>=0;i--){
    const k=rfK[i];k.x+=k.vx;k.y+=k.vy;k.vx*=.95;k.vy*=.95;k.life-=.05;
    if(k.life<=0){rfK.splice(i,1);continue;}
    const g=ctx.createRadialGradient(k.x,k.y,0,k.x,k.y,k.r*7);
    g.addColorStop(0,'rgba(233,213,255,'+(.8*k.life).toFixed(3)+')');
    g.addColorStop(.4,'rgba(168,85,247,'+(.35*k.life).toFixed(3)+')');
    g.addColorStop(1,'rgba(168,85,247,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(k.x,k.y,k.r*7,0,7);ctx.fill();
  }
  ctx.globalCompositeOperation='source-over';
}

/* ============================================================
   ТЕМА nodus (9): атмосфера под текущий слайд (ndSlide
   задаёт NODUS UI ниже). Палитры: кузня / пепел / нити-
   хроники / вести / сообщество. Пепел, угли, дождь,
   световые нити, виньетка.
   ============================================================ */
var ndSlide=0,ndCurPal=-1;
var ndA=[],ndE=[],ndR=[],ndTh=[],ndBase2=null,ndVig2=null,ndInit=false;
var ndPal=[
 {top:'#0a0603',mid:'#1b0d05',bot:'#38140a',gl:'255,150,70'},
 {top:'#0d0f10',mid:'#22262a',bot:'#3f454a',gl:'205,210,215'},
 {top:'#04121a',mid:'#0c2b33',bot:'#16404a',gl:'150,225,235'},
 {top:'#05070a',mid:'#101418',bot:'#1d2226',gl:'185,195,205'},
 {top:'#020303',mid:'#0a0b0c',bot:'#151617',gl:'130,135,140'}
];
function ndInitFn(cv){
  ndInit=true;ndA=[];ndE=[];ndR=[];ndTh=[];ndCurPal=-1;
  for(let i=0;i<9;i++)ndTh.push({x:Math.random(),amp:14+Math.random()*36,
    fq:.5+Math.random()*.9,sp:(Math.random()<.5?-1:1)*(.05+.15*Math.random()),
    ph:Math.random()*6.28,w:.6+Math.random()*1.2,a:.04+Math.random()*.07});
  const n=Math.min(90,Math.round(cv.width*cv.height/20000));
  for(let i=0;i<n;i++)ndA.push({x:Math.random()*cv.width,y:Math.random()*cv.height,
    s:1+Math.random()*2.6,vy:.12+Math.random()*.4,sw:Math.random()*6.28,
    sws:.2+Math.random()*.5,a:.1+Math.random()*.28,ph:Math.random()*6.28});
  const ne=Math.min(26,Math.round(cv.width*cv.height/52000));
  for(let i=0;i<ne;i++)ndE.push(newEmber(cv,true));
  for(let i=0;i<130;i++)ndR.push({x:Math.random()*cv.width,y:Math.random()*cv.height,
    l:10+Math.random()*22,v:5+Math.random()*7});
}
function drawNodus(cv){
  const p=ndPal[ndSlide]||ndPal[0];
  if(!ndInit)ndInitFn(cv);
  if(!ndBase2||ndCurPal!==ndSlide){
    ndCurPal=ndSlide;
    ndBase2=ctx.createLinearGradient(0,0,0,cv.height);
    ndBase2.addColorStop(0,p.top);ndBase2.addColorStop(.55,p.mid);ndBase2.addColorStop(1,p.bot);
    ndVig2=ctx.createRadialGradient(cv.width/2,cv.height/2,Math.min(cv.width,cv.height)*.3,
      cv.width/2,cv.height/2,Math.max(cv.width,cv.height)*.8);
    ndVig2.addColorStop(0,'rgba(0,0,0,0)');ndVig2.addColorStop(1,'rgba(0,2,3,.7)');
  }
  ctx.globalCompositeOperation='source-over';
  ctx.fillStyle=ndBase2;ctx.fillRect(0,0,cv.width,cv.height);
  ctx.globalCompositeOperation='lighter';
  const gl=ctx.createRadialGradient(cv.width*.5,cv.height*1.05,0,
    cv.width*.5,cv.height*1.05,cv.height*.75);
  gl.addColorStop(0,'rgba('+p.gl+','+(ndSlide===0?.22:.12)+')');
  gl.addColorStop(1,'rgba('+p.gl+',0)');
  ctx.fillStyle=gl;ctx.fillRect(0,0,cv.width,cv.height);
  for(const t of ndTh){
    ctx.beginPath();
    for(let k=0;k<=8;k++){
      const yy=k/8*cv.height;
      const xx=t.x*cv.width+Math.sin(yy*t.fq*.012+gsT*t.sp+t.ph)*t.amp;
      if(k)ctx.lineTo(xx,yy);else ctx.moveTo(xx,yy);
    }
    ctx.strokeStyle='rgba('+p.gl+','+t.a.toFixed(3)+')';
    ctx.lineWidth=t.w;ctx.stroke();
  }
  for(const a of ndA){
    a.y-=a.vy;a.x+=Math.sin(gsT*a.sws+a.sw)*.5;
    if(a.y<-10){a.y=cv.height+10;a.x=Math.random()*cv.width;}
    const al=a.a*(.5+.5*Math.sin(gsT*.6+a.ph));
    ctx.fillStyle='rgba(190,196,192,'+al.toFixed(3)+')';
    ctx.beginPath();ctx.ellipse(a.x,a.y,a.s,a.s*.6,0,0,7);ctx.fill();
  }
  if(ndSlide<2){
    for(const e of ndE){
      e.y-=e.vy;e.x+=Math.sin(gsT*e.sws+e.swp)*.35;
      if(e.y<-10){e.y=cv.height+10;e.x=Math.random()*cv.width;}
      const al=e.a*(.55+.45*Math.sin(gsT*e.tw+e.ph));
      const g=ctx.createRadialGradient(e.x,e.y,0,e.x,e.y,e.r*7);
      g.addColorStop(0,'rgba(255,190,120,'+(al*.85).toFixed(3)+')');
      g.addColorStop(.4,'rgba(226,112,54,'+(al*.4).toFixed(3)+')');
      g.addColorStop(1,'rgba(226,112,54,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(e.x,e.y,e.r*7,0,7);ctx.fill();
    }
  }
  if(ndSlide===2){
    ctx.strokeStyle='rgba(190,225,235,.16)';ctx.lineWidth=1;
    for(const d of ndR){
      d.y+=d.v;if(d.y>cv.height+d.l){d.y=-d.l;d.x=Math.random()*cv.width;}
      ctx.beginPath();ctx.moveTo(d.x,d.y);ctx.lineTo(d.x-2,d.y+d.l);ctx.stroke();
    }
  }
  ctx.globalCompositeOperation='source-over';
  ctx.fillStyle=ndVig2;ctx.fillRect(0,0,cv.width,cv.height);
}

/* ============================================================
   Медиа-фоны: только рабочие (necro, zoro, clock, oshi)
   ============================================================ */
var BGMEDIA={
  necro:{type:'video',src:'assets/bg/towers.mp4'},
  zoro:{type:'video',src:'assets/bg/zoro.mp4'},
  clock:{type:'iframe',src:'assets/bg/clock/Clock.html'},
  oshi:{type:'video',src:'assets/bg/oshi.mp4'}
};
var bgWrap=null,bgShade=null,bgEls={};
function bgLayer(){
  if(!document.body||!BGMEDIA)return;
  if(!bgWrap){
    bgWrap=document.createElement('div');
    document.body.insertBefore(bgWrap,document.body.firstChild);
    bgShade=document.createElement('div');
    bgShade.className='bg-shade';
    document.body.insertBefore(bgShade,document.body.firstChild);
  }
  const th=document.body.dataset.theme,m=BGMEDIA[th];
  for(const k in bgEls)bgEls[k].style.display='none';
  if(!m)return;
  let el=bgEls[th];
  if(!el){
    if(m.type==='video'){
      el=document.createElement('video');
      el.src=AGENT+m.src;el.muted=true;el.loop=true;
      el.setAttribute('muted','');el.playsInline=true;
      el.className='bg-media';el.play().catch(()=>{});
    }else if(m.type==='img'){
      el=document.createElement('div');
      el.className='bg-media bg-img';
      el.style.backgroundImage='url('+AGENT+m.src+')';
    }else{
      el=document.createElement('iframe');
      el.className='bg-media bg-iframe';el.src=AGENT+m.src;
      el.setAttribute('scrolling','no');
    }
    bgWrap.appendChild(el);bgEls[th]=el;
  }
  el.style.display='block';
}

/* ============================================================
   Диспетчер фона (единственный drawBG в файле)
   ============================================================ */
function drawBG(){
  if(!document.body){requestAnimationFrame(drawBG);return;}
  const th=document.body.dataset.theme,light=themeLight();
  const cvv=ctx.canvas;
  if(cvv.width!==innerWidth||cvv.height!==innerHeight){
    cvv.width=innerWidth;cvv.height=innerHeight;
    pts=Array.from({length:Math.min(70,Math.round(cvv.width*cvv.height/26000))},
      ()=>({x:Math.random()*cvv.width,y:Math.random()*cvv.height,
        vx:(Math.random()-.5)*.25,vy:(Math.random()-.5)*.25}));
    wInit=false;zInit=false;rnInit=false;ndInit=false;
    rdB=[];rdS=[];rdK=[];rdQ=[];rdR=[];rdFreeze=0;rdDark=0;
    rfB=[];rfK=[];rfCool=100+Math.round(Math.random()*150);
  }
  bgLayer();
  ctx.clearRect(0,0,cvv.width,cvv.height);
  if(!(th==='zoro'&&rdFreeze>0))gsT+=1/60;
  const m=BGMEDIA&&BGMEDIA[th];
  if(m&&(m.type==='video'||m.type==='iframe')){
    requestAnimationFrame(drawBG);return;
  }
  if(th==='wano')drawWano(cvv);
  else if(th==='zoro')drawZoro(cvv);
  else if(th==='raiden')drawRaiden(cvv);
  else if(th==='nodus')drawNodus(cvv);
  else drawNet(cvv,th,light);
  requestAnimationFrame(drawBG);
}
drawBG();

/* ---------- горячие клавиши тем: 1–9 ---------- */
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const tag=(e.target&&e.target.tagName)||'';
  if(/INPUT|TEXTAREA|SELECT/.test(tag)||e.target.isContentEditable)return;
  if(!e.code||!e.code.startsWith('Digit'))return;
  const n=+e.code.slice(5);
  if(n>=1&&n<=THEMES.length)applyTheme(THEMES[n-1]);
});

/* ============================================================
   MOBILE: NAS-карточка скрыта на телефонах, кнопки тем ‹ ›
   v36.3: сканер карточки NAS (v36.2) + фокус кадров видео
   necro/zoro (object-position) + увеличение часов (тема 6).
   ============================================================ */
(function(){
  function hideNas(){
    if(innerWidth>820)return;
    let el=null;
    document.querySelectorAll('*').forEach(n=>{
      const t=n.textContent||'';
      if(/CERBERUS/i.test(t)&&t.length<400){
        if(!el||t.length<el.textContent.length)el=n;
      }
    });
    if(!el)return;
    const va=innerWidth*innerHeight;
    let best=el;
    for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){
      const r=p.getBoundingClientRect();
      if(r.width*r.height>va*.25)break;
      best=p;
    }
    best.classList.add('mob-nas');
    best.style.setProperty('display','none','important');
  }
  hideNas();
  setInterval(hideNas,1500);
  new MutationObserver(hideNas)
    .observe(document.body,{childList:true,subtree:true});

  const nav=document.createElement('div');
  nav.className='mob-themenav';
  const prev=document.createElement('button');prev.textContent='‹';
  prev.title='Предыдущая тема';prev.type='button';
  const name=document.createElement('span');name.className='mtn-name';
  const next=document.createElement('button');next.textContent='›';
  next.title='Следующая тема';next.type='button';
  nav.append(prev,name,next);
  document.body.appendChild(nav);
  const cname=()=>{name.textContent=document.body.dataset.theme.toUpperCase();};
  cname();
  new MutationObserver(cname)
    .observe(document.body,{attributes:true,attributeFilter:['data-theme']});
  const go=d=>{const i=THEMES.indexOf(document.body.dataset.theme);
    applyTheme(THEMES[(i+d+THEMES.length)%THEMES.length]);};
  prev.addEventListener('click',()=>go(-1));
  next.addEventListener('click',()=>go(1));

  const st=document.createElement('style');
  st.textContent=
    '.mob-themenav{display:none}'+
    '@media(max-width:820px){'+
    '#tlmHud,.mob-nas{display:none!important}'+
    /* фокус кадра видео на мобиле: крути проценты под себя */
    'body[data-theme="necro"] .bg-media{object-position:70% 50%!important}'+
    'body[data-theme="zoro"] .bg-media{object-position:65% 50%!important}'+
    /* часы (тема 6): крупнее и чуть выше центра */
        '.bg-media.bg-iframe{transform:scale(3.6);transform-origin:50% 50%}'+
    '.mob-themenav{display:flex;position:fixed;bottom:12px;left:50%;'+
    'transform:translateX(-50%);gap:8px;z-index:9500;align-items:center}'+
    '.mob-themenav button{width:44px;height:44px;border-radius:50%;'+
    'background:rgba(10,12,14,.72);border:1px solid rgba(255,255,255,.25);'+
    'color:#fff;font-size:1.3rem;line-height:1;cursor:pointer;'+
    'backdrop-filter:blur(6px);transition:.2s}'+
    '.mob-themenav button:active{transform:scale(.92)}'+
    '.mtn-name{font:600 .62rem/1 Oxanium,monospace;letter-spacing:.16em;'+
    'color:rgba(255,255,255,.78);background:rgba(10,12,14,.6);'+
    'border:1px solid rgba(255,255,255,.16);padding:9px 12px;'+
    'border-radius:18px;text-transform:uppercase}}';
  document.head.appendChild(st);
})();

/* ============================================================
   NODUS UI · тема 9 — полноэкранная сцена.
   Оригинальный дизайн в духе тёмного кинематографичного
   референса: топ-меню, логотип-разрядка, 5 слайдов с
   перелистыванием (колесо / стрелки / свайп / шеврон),
   параллакс, прицел-компас, посимвольное проявление
   заголовков, таймлайн хроник, карточка новостей.
   Тексты — свои. Графика HoYoverse не используется.
   ============================================================ */
(function(){
  const ND_SLIDES=[
    {pal:0,
     bg:'radial-gradient(70% 60% at 50% 88%, rgba(255,120,40,.30), rgba(255,120,40,0) 70%), linear-gradient(180deg,#070402 0%,#180b04 55%,#2c1106 100%)',
     t:'Оплети божественное. Сруби Узел',
     s:['Мир расплетается по швам — верни нити порядка.','Пробуждение уже близко.']},
    {pal:1,
     bg:'radial-gradient(80% 70% at 50% 100%, rgba(210,215,220,.14), rgba(210,215,220,0) 70%), linear-gradient(180deg,#0b0d0e,#202427 60%,#3a4045)',
     t:'Руби · Куй · Строй',
     s:['Меняй роль и снаряжение на ходу,','срезая нити судьбы одним взмахом.']},
    {pal:2,
     bg:'radial-gradient(60% 50% at 50% 20%, rgba(120,200,215,.10), rgba(120,200,215,0) 65%), linear-gradient(180deg,#02090e,#0a2530 60%,#123a42)',
     t:'Переплетай чудо заново',
     s:['Смотри в лицо грозам и колоссам,','рождённым из распавшихся нитей.'],chron:true},
    {pal:3,
     bg:'radial-gradient(70% 60% at 50% 90%, rgba(120,130,140,.10), transparent 70%), linear-gradient(180deg,#040506,#0e1113 60%,#191d20)',
     t:'Вести с Порога',
     s:['Развёртки, отчёты и летопись Порога.'],news:true},
    {pal:4,
     bg:'linear-gradient(180deg,#010102,#070708 60%,#0e0f10)',
     t:'Вместе',
     s:['Найди соратников — и плети нити общими руками.'],comm:true}
  ];
  const MENU=['Обзор','Возможности','Хроники','Вести','Сообщество'];
  const CHAPS=['Заперто','Заперто','Первозданный миф','Заперто','Заперто'];

  const st=document.createElement('style');
  st.textContent=`
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&display=swap');
body[data-theme="nodus"]{overflow:hidden!important}
body[data-theme="nodus"] main,
body[data-theme="nodus"] .topbar,
body[data-theme="nodus"] .side-widget,
body[data-theme="nodus"] #tlmHud,
body[data-theme="nodus"] footer{display:none!important}
body[data-theme="nodus"] .snd-toggle{position:fixed;top:26px;right:34px;margin-left:0;z-index:9700}
.nodus-root{position:fixed;inset:0;z-index:8000;display:none;color:#eae5d9;
 font-family:'Cormorant Garamond',Georgia,'Times New Roman',serif;user-select:none}
body[data-theme="nodus"] .nodus-root{display:block}
.nd-top{position:absolute;top:0;left:0;right:0;z-index:30;display:flex;align-items:center;
 padding:26px clamp(18px,4vw,52px)}
.nd-menu{display:flex;gap:clamp(12px,3vw,42px)}
.nd-menu button{background:none;border:none;color:rgba(234,229,217,.6);cursor:pointer;
 font:500 clamp(.8rem,1.1vw,1.05rem)/1 'Cormorant Garamond',Georgia,serif;
 letter-spacing:.08em;padding:6px 2px;position:relative;transition:color .4s;white-space:nowrap}
.nd-menu button::after{content:'';position:absolute;left:0;right:0;bottom:-2px;height:1px;
 background:linear-gradient(90deg,transparent,rgba(240,236,226,.9),transparent);
 transform:scaleX(0);transition:transform .5s}
.nd-menu button.act{color:#f4f0e6;text-shadow:0 0 12px rgba(255,255,255,.35)}
.nd-menu button.act::after{transform:scaleX(1)}
.nd-menu button:hover{color:#f4f0e6}
.nd-logo{position:absolute;left:50%;top:30px;transform:translateX(-50%);
 color:#f4f0e6;pointer-events:none;letter-spacing:.85em;padding-left:.85em;
 font:500 clamp(1rem,1.6vw,1.5rem)/1 'Cormorant Garamond',Georgia,serif}
.nd-logo::after{content:'';position:absolute;left:50%;top:-10px;bottom:-10px;width:1px;
 background:linear-gradient(180deg,transparent,rgba(255,255,255,.55),transparent)}
.nd-stage{position:absolute;inset:0;overflow:hidden}
.nd-slide{position:absolute;inset:0;opacity:0;visibility:hidden;
 transition:opacity 1.1s ease,visibility 1.1s}
.nd-slide.act{opacity:1;visibility:visible}
.nd-bg{position:absolute;inset:-6%;transform:scale(1.08);will-change:transform}
.nd-fg{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;
 align-items:center;justify-content:flex-end;padding-bottom:13vh;text-align:center;
 will-change:transform}
.nd-cap{font:600 clamp(2rem,4.6vw,4rem)/1.15 'Cormorant Garamond',Georgia,serif;
 letter-spacing:.05em;color:#f2eee3;text-shadow:0 2px 24px rgba(0,0,0,.65);margin:0 16px}
.nd-subs{margin-top:18px}
.nd-l{display:block;font:400 clamp(.9rem,1.4vw,1.2rem)/1.8 'Cormorant Garamond',Georgia,serif;
 color:rgba(232,228,218,.75);letter-spacing:.04em;opacity:0;transform:translateY(12px)}
.nd-ch{display:inline-block;opacity:0;transform:translateY(14px)}
.nd-act{animation:ndIn .8s cubic-bezier(.2,.6,.2,1) forwards}
.nd-aim{position:absolute;left:50%;top:50%;width:min(320px,58vw);aspect-ratio:1;
 transform:translate(-50%,-50%);z-index:4;pointer-events:none;opacity:.5}
.nd-aim::before{content:'';position:absolute;inset:0;border-radius:50%;
 border:1px solid rgba(255,255,255,.16);animation:ndSpin 46s linear infinite}
.nd-aim::after{content:'';position:absolute;inset:15%;border-radius:50%;
 border:1px dashed rgba(255,255,255,.12);animation:ndSpin 70s linear infinite reverse}
.nd-aim i{position:absolute;background:rgba(255,255,255,.28)}
.nd-aim i:nth-child(1){left:50%;top:8%;bottom:8%;width:1px}
.nd-aim i:nth-child(2){top:50%;left:8%;right:8%;height:1px}
.nd-aim b{position:absolute;left:50%;top:50%;font-size:.9rem;color:rgba(255,255,255,.6);
 transform:translate(-50%,-50%);font-weight:400}
.nd-foot{position:absolute;left:0;right:0;bottom:0;z-index:30;display:flex;
 align-items:center;justify-content:center;padding:26px 40px}
.nd-more{background:none;border:none;cursor:pointer;color:rgba(240,236,226,.85);
 font:500 .95rem/1 'Cormorant Garamond',Georgia,serif;letter-spacing:.22em;padding:8px 6px;
 position:relative;transition:opacity .5s}
.nd-more::after{content:'';position:absolute;left:20%;right:20%;bottom:0;height:1px;
 background:linear-gradient(90deg,transparent,rgba(240,236,226,.6),transparent)}
.nd-prog{position:absolute;right:40px;bottom:34px;font:400 .8rem/1 Georgia,serif;
 letter-spacing:.3em;color:rgba(240,236,226,.5)}
.nd-num{position:absolute;left:40px;bottom:34px;font:400 .8rem/1 Georgia,serif;
 letter-spacing:.3em;color:rgba(240,236,226,.5)}
.nd-chaps{position:absolute;left:0;right:0;bottom:8vh;z-index:6;
 display:flex;justify-content:space-around;align-items:flex-end;padding:0 4vw;opacity:0;
 transition:opacity 1s .4s}
.nd-chron .nd-chaps{opacity:1}
.nd-chron .nd-more{opacity:0;pointer-events:none}
.nd-chap{position:relative;text-align:center;font:500 clamp(.85rem,1.4vw,1.3rem)/1
 'Cormorant Garamond',Georgia,serif;letter-spacing:.1em;color:rgba(232,228,218,.42)}
.nd-chap::before{content:'';position:absolute;left:50%;bottom:calc(100% + 26px);
 width:1px;height:26px;background:rgba(255,255,255,.35)}
.nd-chap.on{color:#f4f0e6;font-size:clamp(1.05rem,1.8vw,1.7rem);text-shadow:0 0 18px rgba(255,255,255,.3)}
.nd-card{display:grid;grid-template-columns:1.2fr 1fr;max-width:1080px;width:min(1080px,88vw);
 margin-top:34px;text-align:left;border:1px solid rgba(255,255,255,.08);
 background:linear-gradient(120deg,rgba(20,18,14,.88),rgba(34,30,24,.72));
 box-shadow:0 20px 60px rgba(0,0,0,.5)}
.nd-card .ph{position:relative;min-height:220px;
 background:radial-gradient(60% 60% at 50% 40%, rgba(255,150,60,.35), rgba(255,150,60,0) 70%), linear-gradient(180deg,#120a05,#241007)}
.nd-card .ph::after{content:'❖';position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);
 font-size:3rem;color:rgba(255,220,170,.5)}
.nd-card .bd{padding:26px 30px}
.nd-date{color:#c9a86a;letter-spacing:.22em;font-size:.95rem}
.nd-card h3{margin:10px 0 12px;font:600 clamp(1.05rem,1.6vw,1.4rem)/1.4
 'Cormorant Garamond',Georgia,serif;color:#f2eee3}
.nd-card p{margin:0;font:400 .95rem/1.7 Georgia,serif;color:rgba(232,228,218,.65)}
.nd-read{display:inline-block;margin-top:20px;padding:10px 24px;
 border:1px solid rgba(240,236,226,.35);color:#f2eee3;font-size:.9rem;
 letter-spacing:.16em;background:rgba(0,0,0,.25);cursor:pointer;transition:.3s}
.nd-read:hover{border-color:rgba(240,236,226,.8)}
.nd-soc{display:flex;gap:26px;margin-top:26px}
.nd-soc span{width:52px;height:52px;border:1px solid rgba(255,255,255,.25);border-radius:50%;
 display:grid;place-items:center;font:500 1rem/1 Georgia,serif;color:rgba(240,236,226,.8);
 transition:.3s}
.nd-soc span:hover{border-color:rgba(240,236,226,.8);background:rgba(255,255,255,.06)}
@keyframes ndIn{to{opacity:1;transform:translateY(0)}}
@keyframes ndSpin{to{transform:rotate(360deg)}}
@media(max-width:820px){
 .nd-top{flex-direction:column;align-items:center;gap:10px;padding-top:16px}
 .nd-logo{position:static;transform:none;order:1;
  letter-spacing:.55em;padding-left:.55em;font-size:1.05rem}
 .nd-menu{order:2;gap:14px;flex-wrap:wrap;justify-content:center}
 .nd-menu button{font-size:.78rem}
 .nd-card{grid-template-columns:1fr}
 .nd-prog,.nd-num{display:none}
 .nd-fg{padding-bottom:20vh}
 .nd-foot{bottom:70px}
}`;
  document.head.appendChild(st);

  const root=document.createElement('div');
  root.className='nodus-root';
  root.innerHTML=`
   <div class="nd-top">
    <nav class="nd-menu">${MENU.map((m,i)=>'<button data-s="'+i+'"'+(i===0?' class="act"':'')+'>'+m+'</button>').join('')}</nav>
    <div class="nd-logo">TABLO</div>
   </div>
   <div class="nd-stage">${ND_SLIDES.map((sl,i)=>`
    <section class="nd-slide${i===0?' act':''}">
     <div class="nd-bg" style="background:${sl.bg}"></div>
     <div class="nd-aim"><i></i><i></i><b>◈</b></div>
     <div class="nd-fg">
      <h2 class="nd-cap"></h2>
      <div class="nd-subs"></div>
      ${sl.news?`<div class="nd-card"><div class="ph"></div><div class="bd">
        <div class="nd-date">[ 2026 · 12 ]</div>
        <h3>Nodus: сцена Порога открылась в TABLO</h3>
        <p>Пять экранов, параллакс и хроники — теперь тема живёт как отдельная сцена. Листайте колесом или шевроном внизу.</p>
        <span class="nd-read">Читать</span></div></div>`:''}
      ${sl.comm?`<div class="nd-soc"><span title="X">Х</span><span title="Видео">▶</span><span title="Музыка">♪</span></div>`:''}
     </div>
     ${sl.chron?`<div class="nd-chaps">${CHAPS.map((c,j)=>'<span class="nd-chap'+(j===2?' on':'')+'">'+c+'</span>').join('')}</div>`:''}
    </section>`).join('')}
   </div>
   <div class="nd-foot"><button class="nd-more">Далее</button></div>
   <div class="nd-num">ПОРОГ</div>
   <div class="nd-prog">01 / ${String(ND_SLIDES.length).padStart(2,'0')}</div>`;
  document.body.appendChild(root);

  const slides=[...root.querySelectorAll('.nd-slide')];
  const mbt=[...root.querySelectorAll('.nd-menu button')];
  const prog=root.querySelector('.nd-prog');
  const more=root.querySelector('.nd-more');
  let cur=0,lock=false;

  function fillSlide(sec,sl){
    const cap=sec.querySelector('.nd-cap');
    const subs=sec.querySelector('.nd-subs');
    cap.innerHTML=sl.t.split('').map((ch,i)=>ch===' '
      ?'<span class="nd-ch">&nbsp;</span>'
      :'<span class="nd-ch" style="animation-delay:'+(i*34)+'ms">'+ch+'</span>').join('');
    subs.innerHTML=sl.s.map((ln,i)=>
      '<span class="nd-l" style="animation-delay:'+(250+i*180)+'ms">'+ln+'</span>').join('');
  }
  slides.forEach(s=>fillSlide(s,ND_SLIDES[slides.indexOf(s)]));

  function go(i){
    i=(i+ND_SLIDES.length)%ND_SLIDES.length;
    if(i===cur)return;
    cur=i;ndSlide=i;
    slides.forEach((s,j)=>s.classList.toggle('act',j===i));
    mbt.forEach((b,j)=>b.classList.toggle('act',j===i));
    root.classList.toggle('nd-chron',!!ND_SLIDES[i].chron);
    prog.textContent=(i+1<10?'0':'')+(i+1)+' / '+String(ND_SLIDES.length).padStart(2,'0');
  }

  mbt.forEach(b=>b.addEventListener('click',()=>go(+b.dataset.s)));
  more.addEventListener('click',()=>go(cur+1));

  addEventListener('wheel',e=>{
    if(document.body.dataset.theme!=='nodus'||lock)return;
    lock=true;go(cur+(e.deltaY>0?1:-1));
    setTimeout(()=>lock=false,950);
  },{passive:true});

  let ty=null;
  addEventListener('touchstart',e=>{ty=e.touches[0].clientY;},{passive:true});
  addEventListener('touchend',e=>{
    if(ty===null||document.body.dataset.theme!=='nodus')return;
    const dy=e.changedTouches[0].clientY-ty;ty=null;
    if(Math.abs(dy)>50)go(cur+(dy<0?1:-1));
  },{passive:true});

  addEventListener('keydown',e=>{
    if(document.body.dataset.theme!=='nodus')return;
    if(e.key==='ArrowDown'||e.key==='PageDown')go(cur+1);
    else if(e.key==='ArrowUp'||e.key==='PageUp')go(cur-1);
  });

  addEventListener('mousemove',e=>{
    if(document.body.dataset.theme!=='nodus')return;
    const dx=e.clientX/innerWidth-.5,dy=e.clientY/innerHeight-.5;
    root.querySelectorAll('.nd-slide .nd-bg').forEach(b=>{
      b.style.transform='translate('+(dx*-18)+'px,'+(dy*-12)+'px) scale(1.08)';});
    root.querySelectorAll('.nd-slide .nd-fg').forEach(f=>{
      f.style.transform='translate('+(dx*8)+'px,'+(dy*6)+'px)';});
  });

  /* кнопка ♪: в nodus живёт поверх сцены, вне nodus — в топбаре */
  function placeSnd(){
    const snd=document.querySelector('.snd-toggle');if(!snd)return;
    if(document.body.dataset.theme==='nodus')document.body.appendChild(snd);
    else{const tb=document.querySelector('.topbar');
      if(tb&&snd.parentElement!==tb)tb.appendChild(snd);}
  }
  new MutationObserver(placeSnd)
    .observe(document.body,{attributes:true,attributeFilter:['data-theme']});
})();

/* ============================================================
   GLITCH · тема 7 (oshi · Арлекино)
   ============================================================ */
(function(){
  const st=document.createElement('style');
  st.textContent=
    '.glitch-layer{position:fixed;inset:0;pointer-events:none;z-index:9000;display:none;'+
    'background:repeating-linear-gradient(0deg,rgba(255,255,255,.03) 0 1px,transparent 1px 3px);'+
    'mix-blend-mode:overlay}'+
    'body[data-theme="oshi"] .glitch-layer{display:block}'+
    '.glitch-sweep{position:fixed;left:0;width:100%;height:0;pointer-events:none;z-index:9001;'+
    'display:none;opacity:0;'+
    'background:linear-gradient(180deg,transparent,rgba(200,30,40,.55) 45%,'+
    'rgba(255,90,90,.85) 50%,rgba(200,30,40,.55) 55%,transparent);'+
    'box-shadow:0 0 24px rgba(200,30,40,.5)}'+
    'body[data-theme="oshi"] .glitch-sweep{display:block}'+
    'body[data-theme="oshi"].gl-a main,body[data-theme="oshi"].gl-a .topbar'+
    '{animation:glJitter .16s steps(2) 1}'+
    'body[data-theme="oshi"].gl-a main h1,body[data-theme="oshi"].gl-a main h2,'+
    'body[data-theme="oshi"].gl-a .hero-inner'+
    '{text-shadow:2px 0 rgba(220,30,60,.75),-2px 0 rgba(60,220,255,.6)}'+
    'body[data-theme="oshi"].gl-b main'+
    '{animation:glSlice .22s steps(3) 1;filter:contrast(1.15) saturate(1.25)}'+
    'body[data-theme="oshi"].gl-b .glitch-layer'+
    '{opacity:.5;animation:glBars .22s steps(4) 1}'+
    'body[data-theme="oshi"].gl-e main{animation:glErase .45s steps(1) 1}'+
    '@keyframes glJitter{0%{transform:translate(0,0)}'+
    '33%{transform:translate(-3px,1px) skewX(.4deg)}'+
    '66%{transform:translate(2px,-1px)}100%{transform:translate(0,0)}}'+
    '@keyframes glSlice{0%{clip-path:inset(0)}'+
    '30%{clip-path:inset(12% 0 64% 0)}'+
    '31%{clip-path:none;transform:translateX(-6px)}'+
    '55%{clip-path:inset(58% 0 12% 0);transform:translateX(5px)}'+
    '56%{clip-path:none}'+
    '80%{transform:translateX(-2px) skewX(-.6deg)}'+
    '100%{clip-path:none;transform:none}}'+
    '@keyframes glBars{0%{background-position:0 0}'+
    '50%{background-position:0 -7px}100%{background-position:0 3px}}'+
    '@keyframes glErase{0%{filter:none}'+
    '30%{filter:invert(1) hue-rotate(160deg)}'+
    '45%{filter:none}'+
    '70%{filter:invert(1) contrast(1.4)}'+
    '100%{filter:none}}';
  document.head.appendChild(st);

  const layer=document.createElement('div');
  layer.className='glitch-layer';
  const sweep=document.createElement('div');
  sweep.className='glitch-sweep';
  document.body.appendChild(layer);
  document.body.appendChild(sweep);

  function burst(){
    if(document.body.dataset.theme==='oshi'){
      document.body.classList.add('gl-a');
      const r=Math.random();
      if(r>.55)document.body.classList.add('gl-b');
      if(r>.9){
        document.body.classList.add('gl-e');
        sweep.style.transition='none';
        sweep.style.height='3px';
        sweep.style.top=(Math.random()*90)+'%';
        sweep.style.opacity='1';
        sweep.style.transform='none';
        requestAnimationFrame(()=>{
          sweep.style.transition='transform .4s cubic-bezier(.7,0,.2,1)';
          const dir=Math.random()<.5?1:-1;
          sweep.style.transform='translateY('+(dir*10)+'vh) scaleY(14)';
          setTimeout(()=>{sweep.style.opacity='0';
            sweep.style.height='0';},420);
        });
      }
      setTimeout(()=>{
        document.body.classList.remove('gl-a','gl-b','gl-e');
        sweep.style.opacity='0';sweep.style.height='0';
      },160+Math.random()*340);
    }
    setTimeout(burst,2200+Math.random()*5200);
  }
  burst();
})();

/* ═══════════════════════════════════════════════════════════════
   MUSIC · v19 — свой трек на каждую тему
   Файлы в assets/music/<имя_темы>.mp3:
     gilded / forest / necro / raiden / zoro / clock / oshi /
     wano / nodus — по одному треку на тему.
   Нет файла — тема молчит. Смена темы = плавный кроссфейд.
   Кнопка ♪: × / ♪. Запоминается.
   ═══════════════════════════════════════════════════════════════ */
(function(){
  const MUSIC_VOL=.35;
  let on=load('snd','off')==='on';
  let cur=null,curTheme=null;

  function stopTrack(){
    if(!cur)return;
    const a=cur;cur=null;
    const iv=setInterval(()=>{
      a.volume=Math.max(0,a.volume-.08);
      if(a.volume<=0.001){clearInterval(iv);a.pause();}
    },50);
  }
  function playTrack(th){
    if(!th)return;
    if(curTheme===th&&cur)return;
    curTheme=th;
    const a=new Audio(AGENT+'assets/music/'+th+'.mp3');
    a.loop=true;a.volume=0;
    a.play().then(()=>{
      const old=cur;cur=a;
      const iv=setInterval(()=>{
        if(cur!==a){clearInterval(iv);return;}
        if(old){old.volume=Math.max(0,old.volume-.08);
          if(old.volume<=0.001)old.pause();}
        a.volume=Math.min(MUSIC_VOL,a.volume+.05);
        if(a.volume>=MUSIC_VOL&&(!old||old.volume<=0))clearInterval(iv);
      },50);
    }).catch(()=>{curTheme=null;});
  }
  function apply(){
    if(on)playTrack(document.body.dataset.theme);
    else stopTrack();
  }

  document.addEventListener('pointerdown',function once(){
    document.removeEventListener('pointerdown',once);
    apply();
  });

  new MutationObserver(apply)
    .observe(document.body,{attributes:true,attributeFilter:['data-theme']});

  const btn=document.createElement('button');
  btn.className='snd-toggle';btn.type='button';
  function label(){btn.textContent=on?'♪':'♪ ×';
    btn.dataset.mode=on?'on':'off';}
  btn.addEventListener('click',()=>{
    on=!on;save('snd',on?'on':'off');label();apply();
  });
  label();
  const tb=document.querySelector('.topbar');
  if(tb)tb.appendChild(btn);
  else{btn.style.cssText='position:fixed;right:18px;bottom:18px;z-index:9600';
    document.body.appendChild(btn);}
  const st=document.createElement('style');
  st.textContent=
    '.snd-toggle{cursor:pointer;font:600 .72rem/1 Oxanium,monospace;'+
    'letter-spacing:.14em;color:var(--txt2,#8d939d);'+
    'background:transparent;border:1px solid var(--line,rgba(255,255,255,.2));'+
    'padding:10px 15px;margin-left:14px;transition:.3s}'+
    '.snd-toggle:hover{color:var(--accent2,#fff);border-color:var(--line2,#fff)}'+
    '.snd-toggle[data-mode="on"]{color:var(--accent2,#fff);'+
    'box-shadow:0 0 14px rgba(255,255,255,.12)}';
  document.head.appendChild(st);
})();
