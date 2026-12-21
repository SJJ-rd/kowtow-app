(function(){
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', function(){
    navigator.serviceWorker.register('./sw.js').catch(function(e){console.warn('離線功能未啟用',e.message)});
  });
})();
