'use strict';
/* прелоадер сайта: прячем после полной загрузки страницы */
(function(){
  const l=document.getElementById('siteLoader');
  if(!l)return;
  const hide=()=>{l.classList.add('off');setTimeout(()=>l.remove(),600);};
  window.addEventListener('load',()=>setTimeout(hide,350));
  setTimeout(hide,3000); /* страховка */
})();
