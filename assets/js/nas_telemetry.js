/* TABLO · NAS телеметрия · Synology DS124 «Cerberus» · v1.1
   Подключение: <script src="nas_telemetry.js"></script>
   Смена адреса агента: двойной клик по заголовку виджета. */
(function(){
'use strict';

const LS='tabloNasUrl';
const HOST='CERBERUS';
const MODEL='Synology DS124 · DSM 7.2.2';
const POLL=5000;   // период опроса, мс
const TMO=2500;    // таймаут запроса, мс

/* ---------- форматтеры ---------- */
function fmtB(s){s=+s||0;const u=['Б/с','КБ/с','МБ/с','ГБ/с'];let i=0;while(s>=1024&&i<3){s/=1024;i++;}return (i?s.toFixed(i>1?1:0):Math.round(s))+' '+u[i];}
function fmtGB(b){b=+b||0;const u=['Б','КБ','МБ','ГБ','ТБ'];let i=0;while(b>=1024&&i<4){b/=1024;i++;}return b.toFixed(i>1?1:0)+' '+u[i];}
function fmtUp(s){s=Math.max(0,Math.round(+s||0));const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return (d?d+' д ':'')+h+' ч '+m+' мин';}
function num(v){v=parseFloat(v);return isFinite(v)?v:null;}

/* ---------- адреса агента ---------- */
function endpoints(){
  const list=[];
  const custom=localStorage.getItem(LS);
  if(custom)list.push(String(custom).replace(/\/+$/,''));
  list.push('http://127.0.0.1:8787');      // агент на этом ПК
  list.push('http://192.168.0.203:8787');  // Cerberus в локалке
  return Array.from(new Set(list));
}
const PATHS=['/api/system','/api/telemetry','/telemetry','/stats','/api/stats'];

/* ---------- один запрос ---------- */
function once(url){
  return new Promise(function(res){
    let done=false;
    const ac=('AbortController' in window)?new AbortController():null;
    const t=setTimeout(function(){
      if(!done){done=true;try{if(ac)ac.abort();}catch(e){}res(null);}
    },TMO);
    const opts=ac?{signal:ac.signal,cache:'no-store'}:{cache:'no-store'};
    fetch(url,opts).then(function(r){
      if(done)return;done=true;clearTimeout(t);
      if(!r.ok){res(null);return;}
      r.json().then(function(j){res(j&&typeof j==='object'?j:null);}).catch(function(){res(null);});
    }).catch(function(){
      if(!done){done=true;clearTimeout(t);res(null);}
    });
  });
}

/* ---------- нормализация ответа ----------
   Сеть: байты-накопители (>1e8) пересчитываются в скорость по дельте
   между опросами; маленькие значения принимаются как скорость сразу. */
let prevRx=null,prevTx=null,prevTs=null;

function norm(j){
  if(!j||typeof j!=='object')return null;
  const out={};

  out.cpu=num(j.cpu!=null?j.cpu:(j.cpu_pct!=null?j.cpu_pct:j.cpuLoad));

  const r=(j.ram!==undefined)?j.ram:((j.mem!==undefined)?j.mem:j.memory);
  let ramPct=null,ramTxt=null;
  if(typeof r==='number'){ramPct=r;}
  else if(r&&typeof r==='object'){
    ramPct=num(r.pct!=null?r.pct:r.percent);
    const used=num(r.used),total=num(r.total);
    if(ramPct==null&&used!=null&&total)ramPct=100*used/total;
    if(used!=null&&total)ramTxt=fmtGB(used)+' / '+fmtGB(total);
  }
  if(ramPct==null)ramPct=num(j.ram_pct!=null?j.ram_pct:j.ramPct);
  out.ramPct=ramPct;out.ramTxt=ramTxt;

  const nt=(j.net!==undefined)?j.net:((j.network!==undefined)?j.network:{});
  const rawDown=num(nt.down!=null?nt.down:(nt.rx!=null?nt.rx:j.down));
  const rawUp=num(nt.up!=null?nt.up:(nt.tx!=null?nt.tx:j.up));
  const ts=num(nt.ts!=null?nt.ts:j.ts);
  let down=null,up=null;
  if(rawDown!=null&&rawUp!=null){
    if(rawDown>1e8){
      if(prevRx!=null&&prevTs!=null&&ts!=null&&ts>prevTs){
        const dt=ts-prevTs;
        down=(rawDown-prevRx)/dt;up=(rawUp-prevTx)/dt;
      }
      prevRx=rawDown;prevTx=rawUp;prevTs=ts;
    }else{
      down=rawDown;up=rawUp;
      prevRx=rawDown;prevTx=rawUp;prevTs=ts;
    }
  }
  out.down=down;out.up=up;
  /* агент отдаёт суммарную скорость одним числом (КБ/с) — переводим в байты/с */
  if(out.down==null&&num(j.net)!=null){out.down=num(j.net)*1024;out.up=null;}

  out.temp=num(j.temp!=null?j.temp:(j.temperature!=null?j.temperature:j.sysTemp));
  out.uptime=num(j.uptime!=null?j.uptime:(j.upTime!=null?j.upTime:j.uptimeSec));

  return (out.cpu!=null||out.ramPct!=null||out.temp!=null||out.uptime!=null)?out:null;
}

/* ---------- стили виджета (самодостаточно) ---------- */
const WCSS=
'.nas-tel{padding:14px 16px;border:1px solid rgba(255,255,255,.14);border-radius:12px;'+
'background:rgba(24,27,42,.90);color:var(--text,#ece5d8);font-family:inherit;min-width:0}'+
'.nas-head{display:flex;align-items:center;gap:8px}'+
'.nas-title{font-weight:700;letter-spacing:.4px;font-size:15px;color:var(--gold,#d3bc8e);cursor:pointer;user-select:none}'+
'.nas-dot{width:9px;height:9px;border-radius:50%;margin-left:auto;background:#888;transition:.3s}'+
'.nas-sub{margin:3px 0 10px;color:var(--dim,#9d8f78);font-size:12px;letter-spacing:.4px}'+
'.nas-row{display:flex;align-items:center;gap:8px;margin:7px 0;font-size:13px}'+
'.nas-k{width:56px;flex:none;color:var(--dim,#9d8f78);font-size:11px;letter-spacing:1px;text-transform:uppercase}'+
'.nas-bar{flex:1;height:6px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden;min-width:40px}'+
'.nas-bar>i{display:block;height:100%;width:0%;border-radius:4px;background:linear-gradient(90deg,#7fa8d9,#a9c6ee);transition:width .6s}'+
'.nas-v{width:92px;flex:none;text-align:right;font-variant-numeric:tabular-nums}'+
'.nas-netv{width:130px;flex:none;text-align:right;font-variant-numeric:tabular-nums;font-size:12.5px}'+
'.nas-foot{display:flex;justify-content:space-between;gap:8px;margin-top:10px;color:var(--dim,#9d8f78);font-size:11px}'+
'.nas-foot b{color:inherit;font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:60%}'+
'@media (max-width:420px){.nas-v{width:74px}.nas-netv{width:104px}}';

/* ---------- разметка ---------- */
function row(k){
  const net=(k==='NET');
  return '<div class="nas-row" data-k="'+k+'">'+
    '<span class="nas-k">'+k+'</span>'+
    '<span class="nas-bar"><i></i></span>'+
    '<span class="'+(net?'nas-netv':'nas-v')+'">—</span></div>';
}
function mount(){
  if(document.getElementById('nasTel'))return;
  const probe=document.querySelector('[class*="widget"]');
  const host=document.querySelector('.widgets')
    ||(probe?probe.parentElement:null)
    ||document.querySelector('main')
    ||document.querySelector('.wrap')
    ||document.body;
  const el=document.createElement('div');
  el.id='nasTel';el.className='nas-tel';
  el.innerHTML=
    '<div class="nas-head"><span class="nas-title" title="двойной клик — сменить адрес агента">NAS · '+HOST+'</span>'+
    '<span class="nas-dot" data-st="off"></span></div>'+
    '<div class="nas-sub">'+MODEL+'</div>'+
    row('CPU')+row('RAM')+row('NET')+row('TEMP')+row('UPTIME')+
    '<div class="nas-foot"><b data-src>адрес: не подключён</b><span data-mode>ДЕМО</span></div>';
  host.appendChild(el);
}

/* ---------- рисование ---------- */
function setRow(k,frac,txt){
  const el=document.querySelector('#nasTel .nas-row[data-k="'+k+'"]');
  if(!el)return;
  const bar=el.querySelector('.nas-bar');
  const v=el.querySelector('.nas-v,.nas-netv');
  if(bar){
    bar.style.display=(frac==null)?'none':'';
    bar.querySelector('i').style.width=Math.max(0,Math.min(100,frac))+'%';
  }
  if(v)v.textContent=txt||'—';
}
function paint(s,mode,src){
  const tel=document.getElementById('nasTel');if(!tel)return;
  tel.querySelector('.nas-dot').dataset.st=mode;
  tel.querySelector('[data-mode]').textContent=(mode==='on')?'ЖИВОЙ':((mode==='demo')?'ДЕМО':'ОФФЛАЙН');
  tel.querySelector('[data-src]').textContent='адрес: '+src;
  setRow('CPU',s.cpu!=null?s.cpu:null,s.cpu!=null?s.cpu.toFixed(0)+'%':'—');
  setRow('RAM',s.ramPct!=null?s.ramPct:null,(s.ramPct!=null?s.ramPct.toFixed(0)+'%':'—')+(s.ramTxt?' · '+s.ramTxt:''));
  setRow('NET',null,(s.down!=null)?((s.up!=null)?('↓ '+fmtB(s.down)+' ↑ '+fmtB(s.up)):'Σ '+fmtB(s.down)):'—');
  setRow('TEMP',s.temp!=null?Math.max(0,Math.min(100,(s.temp-20)/60*100)):null,s.temp!=null?s.temp.toFixed(0)+' °C':'—');
  setRow('UPTIME',null,s.uptime!=null?fmtUp(s.uptime):'—');
  /* строки без данных в живом режиме прячем, чтобы не висели прочерки */
  tel.querySelector('.nas-row[data-k="TEMP"]').style.display=(mode==='on'&&s.temp==null)?'none':'';
  tel.querySelector('.nas-row[data-k="UPTIME"]').style.display=(mode==='on'&&s.uptime==null)?'none':'';
}

/* ---------- ДЕМО: живой по виду, честный по подписи ---------- */
const demo={cpu:14,ram:61,down:1.1e6,up:3.4e5,temp:52,uptime:5*86400+12*3600};
function demoStep(){
  demo.cpu=Math.max(3,Math.min(92,demo.cpu+(Math.random()-0.48)*7));
  demo.ram=Math.max(35,Math.min(88,demo.ram+(Math.random()-0.5)*4));
  demo.down=Math.max(8e4,Math.min(9e7,demo.down*(0.85+Math.random()*0.3)));
  demo.up=Math.max(3e4,Math.min(2e7,demo.up*(0.85+Math.random()*0.3)));
  demo.temp=Math.max(41,Math.min(68,demo.temp+(Math.random()-0.5)*1.4));
  demo.uptime+=POLL/1000;
  return {cpu:demo.cpu,ramPct:demo.ram,down:demo.down,up:demo.up,temp:demo.temp,uptime:demo.uptime,ramTxt:null};
}

/* ---------- цикл ---------- */
let stickBase=null,stickPath=null;
async function tick(){
  let s=null,src='агент не отвечает';
  const EPS=endpoints();
  if(stickBase){
    const j=await once(stickBase+stickPath);
    if(j){const n=norm(j);if(n){s=n;src=stickBase+stickPath;}}
    if(!s)stickBase=null;
  }
  if(!s){
    for(let b=0;b<EPS.length&&!s;b++){
      for(let p=0;p<PATHS.length&&!s;p++){
        const j=await once(EPS[b]+PATHS[p]);
        if(j){const n=norm(j);if(n){s=n;stickBase=EPS[b];stickPath=PATHS[p];src=EPS[b]+PATHS[p];}}
      }
    }
  }
  if(s)paint(s,'on',src.replace(/^https?:\/\//,''));
  else paint(demoStep(),'demo',src);
}

/* ---------- смена адреса ---------- */
function bindCfg(){
  const t=document.querySelector('#nasTel .nas-title');
  if(!t)return;
  t.addEventListener('dblclick',function(){
    const cur=localStorage.getItem(LS)||'http://192.168.0.203:8787';
    const u=prompt('Адрес агента NAS (базовый URL, без пути):',cur);
    if(u!==null){localStorage.setItem(LS,String(u).trim().replace(/\/+$/,''));stickBase=null;location.reload();}
  });
}

/* ---------- запуск ---------- */
const st=document.createElement('style');st.textContent=WCSS;document.head.appendChild(st);
function boot(){mount();bindCfg();tick();setInterval(tick,POLL);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
else boot();
})();
