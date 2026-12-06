(function(){
  try{if(localStorage.getItem('rg-cookie-ok'))return}catch(e){}
  function show(){
    var d=document.createElement('div');d.className='cookie-note';d.setAttribute('role','dialog');
    d.innerHTML='<div>Сайт использует cookies и Яндекс Метрику, чтобы понимать, какие страницы читают. Подробнее в <a href="/politika/">политике обработки персональных данных</a>.</div><button type="button">Понятно</button>';
    d.querySelector('button').onclick=function(){try{localStorage.setItem('rg-cookie-ok','1')}catch(e){}d.remove()};
    document.body.appendChild(d);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',show);else show();
})();
