'use strict';
/* ============================================================
   TABLO · gs_radar.js — радар статов:
   расчёт финальных характеристик и SVG-визуализация
   ============================================================ */
(function(){
  const S=TABLO_GS.state;

  /* константы пределов для радара */
  const RADAR_CAPS=[
    ['НР',40000],['Атака',3000],['Защита',2000],['МС',400],
    ['ШК',100],['КУ',200],['ВЭ',200],['Бонус',100]
  ];
  const RADAR_KEYS=['hp','atk','def','em','cr','cd','er','bonus'];

  /* расчёт финальных статов из fightPropMap */
  TABLO_GS.finalStats=function(ch){
    const f=ch.fightPropMap||{};
    const n=k=>+f[k]||0;
    let bonus=0;
    for(let k=40;k<=49;k++){
      const v=n(k);
      if(v>bonus)bonus=v;
    }
    return {
      hp:n('2000'),atk:n('2001'),def:n('2002'),em:n('28'),
      cr:n('20')*100,cd:n('22')*100,er:n('23')*100,bonus:bonus*100
    };
  };

  /* генерация SVG радара + таблица значений */
  TABLO_GS.radarSVG=function(st){
    const CX=110,CY=110,R=86,N=RADAR_CAPS.length;

    const pt=(i,r)=>{
      const a=Math.PI*2*i/N-Math.PI/2;
      return [CX+r*Math.cos(a),CY+r*Math.sin(a)];
    };

    let web='',lab='',dots='',circ='';

    for(let ring=1;ring<=4;ring++){
      const r=R*ring/4;
      web+=`<polygon points="${
        RADAR_CAPS.map((_,i)=>pt(i,r).join(',')).join(' ')
      }" class="rd-web"/>`;
    }

    RADAR_CAPS.forEach((c,i)=>{
      const [x,y]=pt(i,R);
      web+=`<line x1="${CX}" y1="${CY}" x2="${x}" y2="${y}" class="rd-web"/>`;

      const [lx,ly]=pt(i,R+14);
      lab+=`<text x="${lx}" y="${ly}" class="rd-lab" text-anchor="middle" dominant-baseline="middle">${TABLO_GS.esc(c[0])}</text>`;

      const v=Math.min(1,(st[RADAR_KEYS[i]]||0)/c[1]);
      const [px,py]=pt(i,R*v);
      dots+=`${px},${py} `;
      circ+=`<circle cx="${px}" cy="${py}" r="2.5" class="rd-dot"/>`;
    });

    const fmt=v=>{
      if(v>=10000)return Math.round(v).toLocaleString('ru');
      if(v>=100)return v.toFixed(0);
      return v.toFixed(1);
    };

    const lines=RADAR_CAPS.map((c,i)=>{
      const v=st[RADAR_KEYS[i]]||0;
      return `<div class="rd-row"><span>${TABLO_GS.esc(c[0])}</span><b>${fmt(v)}</b></div>`;
    }).join('');

    return `<div class="rd-wrap">
      <svg viewBox="0 0 220 220" class="rd-svg">
        ${web}
        <polygon points="${dots}" class="rd-fill"/>
        ${circ}
        ${lab}
      </svg>
    </div>
    <div class="rd-stats">${lines}</div>`;
  };
})();
