'use strict';
// ============ music.js — музыкальная страница ============
// Пока: переход на Navidrome. Заготовка под собственный плеер в будущем.
const NAVI_URL='http://192.168.0.203:4533';

TABLO.pages.music=()=>{
  window.open(NAVI_URL,'_blank');
};
