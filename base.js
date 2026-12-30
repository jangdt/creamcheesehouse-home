const onHome=document.body.classList.contains('home'), root=onHome?'./':'../';
const params=new URLSearchParams(location.search), fixed=params.has('t'), time=Number(params.get('t'))||0, low=matchMedia('(prefers-reduced-motion: reduce)');
const roomName=['today','legion','odyssey'].find(name=>document.body.classList.contains(name));
document.querySelector('header').innerHTML=`<a href="${root}" class="logo" aria-label="크림치즈하우스 홈"><span>CREAMCHEESE<br>HOUSE</span></a>`+(onHome?'<button class="menu" aria-haspopup="dialog" aria-controls="menu" aria-expanded="false">메뉴</button>':`<a class="back" href="../${roomName?'#'+roomName:''}"><i></i> 집으로</a>`);

// fromWindow is consumed by today.js. Keep a separate value for the return trip.
function lastMarket(){
 try{return sessionStorage.getItem('houseMarket')==='us'?'us':'kr'}catch{return 'kr'}
}
function rememberMarket(value){
 try{sessionStorage.setItem('houseMarket',value)}catch{}
}
if(roomName==='today'){
 const homeLink=document.querySelector('footer .home-link');
 if(homeLink)homeLink.href='../#today';
}
if(roomName==='today'&&!fixed){
 const save=()=>rememberMarket(document.body.classList.contains('us')?'us':'kr');
 new MutationObserver(save).observe(document.body,{attributes:true,attributeFilter:['class']});
 addEventListener('pageshow',save);
 addEventListener('pagehide',save);
}
if(onHome){
 // Paint the saved view before the 3D module has loaded on a return trip.
 if(location.hash==='#today'){
  const us=fixed?time%14>=7:lastMarket()==='us';
  const market=document.querySelector('.market');
  document.body.dataset.arrival='';
  market.style.setProperty('--night',Number(us));
  market.querySelectorAll('img')[+us].src='media/td-'+(us?'ny':'seoul')+'.webp';
  market.hidden=false;
 }
 const panel=document.createElement('dialog'),button=document.querySelector('.menu');
 panel.id='menu';panel.setAttribute('aria-label','메뉴');
 panel.innerHTML=`<div class="menu-head"><span class="logo" aria-hidden="true"><span>CREAMCHEESE<br>HOUSE</span></span>
 <button class="close" aria-label="닫기" autofocus></button></div><nav>
 <a href="today/"><span class="mini"><img alt=""></span><span>오늘 최고의<br>국장 · 미장</span><i></i></a>
 <a href="legion/"><span class="mini"><img alt="" data-art="lg-key"></span><span>나는 군단이다!</span><i></i></a>
 <a href="odyssey/"><span class="mini"><img alt="" data-art="od-key"></span><span>공주를 구하려다<br>오딧세이한 이야기</span><i></i></a>
 <a href="#about">문의<i></i></a></nav>`;
 document.body.append(panel);
 button.onclick=()=>{
  const [city,...games]=panel.querySelectorAll('img');
  city.src='media/td-'+(document.body.dataset.market==='us'?'ny':'seoul')+'.webp';
  for(const img of games)img.src='media/'+img.dataset.art+'.webp';
  panel.showModal();button.setAttribute('aria-expanded','true')
 };
 panel.onclose=()=>button.setAttribute('aria-expanded','false');
 panel.onclick=e=>{if(e.target===panel||e.target.closest('button,a'))panel.close()};
 addEventListener('pageshow',e=>{
  if(e.persisted)panel.close();
  else if(params.get('menu')==='1')button.click();
 })
}
