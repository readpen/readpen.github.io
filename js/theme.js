/* Chế độ giao diện: 'sang' | 'toi' | (không lưu = theo thiết bị). Nạp ở <head>, chạy trước khi trình duyệt vẽ trang nên không bị chớp trắng. */
(function(){
  var K='rp_theme',d=document.documentElement,mq=window.matchMedia?matchMedia('(prefers-color-scheme: dark)'):null;
  function mode(){try{var v=localStorage.getItem(K);return v==='sang'||v==='toi'?v:'auto'}catch(e){return'auto'}}
  function eff(m){return m==='auto'?(mq&&mq.matches?'toi':'sang'):m}
  function apply(){
    var t=eff(mode()),dark=t==='toi';
    d.setAttribute('data-theme',dark?'dark':'light');d.style.colorScheme=dark?'dark':'light';
    var m=document.querySelector('meta[name=theme-color]');if(m&&!window.RP_OWN_THEME_COLOR)m.setAttribute('content',dark?'#17171A':'#FDFBF4');
    try{document.dispatchEvent(new CustomEvent('rp-theme',{detail:{mode:mode(),dark:dark}}))}catch(e){}
  }
  window.RPTheme={
    mode:mode,
    dark:function(){return eff(mode())==='toi'},
    set:function(m){try{if(m==='sang'||m==='toi')localStorage.setItem(K,m);else localStorage.removeItem(K)}catch(e){}apply()}
  };
  addEventListener('storage',function(e){if(e.key===K)apply()});
  if(mq){var f=function(){if(mode()==='auto')apply()};mq.addEventListener?mq.addEventListener('change',f):mq.addListener&&mq.addListener(f)}
  document.addEventListener('DOMContentLoaded',apply);
  d.setAttribute('data-theme',eff(mode())==='toi'?'dark':'light');d.style.colorScheme=eff(mode())==='toi'?'dark':'light';
})();
