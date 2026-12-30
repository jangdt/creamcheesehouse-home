const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const controlIcon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const app=$('#app'),bar=$('#bar'),media=$('#media');
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
let paused=reduce.matches,section='',current='',goFrame,windFrame;
const names={home:'크림치즈하우스',porch:'집으로 가는 길',studio:'두 작업실',about:'연혁과 연락처',invest:'오늘 최고의 국장',us:'오늘 최고의 미장',games:'게임 이야기',legion:'나는 군단이다!',odyssey:'공주를 구하려다 오딧세이한 이야기'};
// Existing product addresses remain valid for direct visits, shared links and browser history.
const urls={
 home:'/',porch:'/#porch',studio:'/#studio',about:'/#about',
 invest:'/today/',us:'/today/#us',games:'/games/',legion:'/legion/',odyssey:'/odyssey/'
};
function pageFromURL(){
 const hash=location.hash.slice(1);
 const folder=location.pathname.split('/')[1];
 const aliases={investment:'invest',today:'invest',kr:'invest',game:'games',contact:'about',products:'studio'};
 if(Object.hasOwn(names,hash))return hash;
 if(Object.hasOwn(aliases,hash))return aliases[hash];
 if(folder==='games'&&new URLSearchParams(location.search).get('game')==='odyssey')return 'odyssey';
 return ({today:'invest',games:'games',legion:'legion',odyssey:'odyssey',products:'studio'})[folder]||'home';
}
function linkPages(){
 for(const a of all('a[href^="#"]')){
  const place=a.hash.slice(1);
  if(!Object.hasOwn(urls,place))continue;
  a.dataset.page=place;
  a.href=urls[place];
 }
}
const positions={home:0,porch:.37,studio:1};
const clamp=t=>Math.max(0,Math.min(1,t));
function between(t,a,b){let v=clamp((t-a)/(b-a));return v*v*(3-2*v)}
history.scrollRestoration='manual';
function footer(){return '<footer><small>© 2026 CREAMCHEESE HOUSE</small><a href="#'+(section==='home'?'home':current)+'">처음으로</a></footer>'}
media.querySelector('.shut').onclick=()=>media.close();
media.onclick=e=>{if(e.target===media)media.close()};
media.onclose=()=>{const v=media.querySelector('video');v.pause();v.removeAttribute('src');v.load()}
function screenFilm(file,label){
 const v=media.querySelector('video');media.setAttribute('aria-label',label);
 v.src='/media/'+file+'.mp4'+(file==='lg-trailer'&&v.dataset.trailer?'?v='+v.dataset.trailer:'');v.setAttribute('aria-label',label);v.muted=file!=='lg-trailer';v.loop=file!=='lg-trailer';media.showModal();v.play().catch(()=>{});
}
let manualMotion=0;
function interrupt(){cancelAnimationFrame(goFrame)}
// The visitor owns scrolling after the first manual gesture, even during font loading.
function manualScroll(){manualMotion++;interrupt()}
for(const ev of ['wheel','touchstart','touchmove','keydown','pointerdown'])
 addEventListener(ev,manualScroll,{passive:true,capture:true});
function moveToSection(target){
 const margin=parseFloat(getComputedStyle(target).scrollMarginTop)||0;
 const end=scrollY+target.getBoundingClientRect().top-margin;
 animateTo(end,360)
}
function depth(){return scene.distance}
function measureHouse(){
 const s=scene;
 s.limit=s.path.offsetHeight;
 s.distance=Math.max(1,s.limit-s.stage.offsetHeight);
 s.width=s.stage.clientWidth;
 s.height=s.stage.clientHeight;
 s.progress=-1;
}
function moveTo(place,soft){
 interrupt();let target=0;
 if(section==='home')target=place==='about'?$('#company').offsetTop:depth()*(positions[place]||0);
 if(!soft||reduce.matches||target===scrollY||place==='about'){scrollTo(0,target);paint();return}
 const distance=target-scrollY;
 const dur=section==='home'&&place==='studio'&&distance>0?Math.max(1150,3100*(distance/depth())):section==='home'&&place==='porch'?1200:600;
 animateTo(target,dur)
}
function animateTo(target,dur){
 interrupt();
 if(reduce.matches){scrollTo(0,target);return}
 const origin=scrollY,start=performance.now(),distance=target-origin;
 function frame(now){let r=clamp((now-start)/dur);scrollTo(0,origin+distance*(r*r*(3-2*r)));if(r<1)goFrame=requestAnimationFrame(frame)}
 goFrame=requestAnimationFrame(frame)
}
function change(place,soft=false){
 if(!Object.hasOwn(names,place))place='home';
 const group=place in positions||place==='about'?'home':place==='legion'||place==='odyssey'?'games':place==='us'?'invest':place;
 if(media.open)media.close();
 current=place;document.title=names[place]+(place==='home'?'':' | 크림치즈하우스');
 let swap=group!==section;
 if(!swap&&group!=='home')$('footer a').href='#'+place;
 if(!swap&&group==='games')chooseGame(place==='odyssey'?1:0);
 if(!swap&&group==='invest')chooseCity(place==='us'?1:0);
 if(swap){
  interrupt();cancelAnimationFrame(windFrame);stopMarket();
  section=group;bar.className='';document.body.className=group;
  if(group==='home'){
   app.replaceChildren($('#house').content.cloneNode(true));
   startHouse();
  }else{
   app.innerHTML=makeProduct(place);
   productEvents(place);
  }
  app.insertAdjacentHTML("beforeend",footer());
  app.focus({preventScroll:true});
 }
 linkPages();
 $('link[rel=canonical]').href='https://www.creamcheesehouse.com'+(location.pathname.startsWith('/products/')&&place==='studio'?'/products/':urls[place].split('#')[0]);
 for(let a of all('#bar nav a')){
  let page=place==='about'?'about':section;
  a.toggleAttribute('aria-current',a.dataset.page===page);
  if(a.hasAttribute('aria-current'))a.setAttribute('aria-current','page')
 }
 moveTo(place,!swap&&soft);
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[data-page]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const place=a.dataset.page;if(!Object.hasOwn(names,place))return;
 e.preventDefault();
 if(section==='home'&&scrollY>=depth()*.9&&scrollY<=depth()+40&&place!=='home'&&location.hash!=='#studio')history.replaceState(null,'',urls.studio);
 if(location.href!==a.href)history.pushState(null,'',a.href);
 change(place,place!=='about')
});
addEventListener('popstate',()=>change(pageFromURL()));
let scene={};
function startHouse(){
 const refs={};
 for(const c of ['path','stage','through','field','studio','entrance','ajar','fieldBar','steps','enter','choices','legend','motion'])refs[c]=$('.'+c);
 scene=refs;
 refs.caption=refs.enter.querySelector('span');
 refs.sub=refs.legend.querySelector('p');
 refs.about=$('#bar a[data-page="about"]');
 measureHouse();
 // Real hinge with a transparent opening in the exterior wall; cats stay in front of the threshold.
 const arc=Array.from({length:53},(_,i)=>{
  const r=i/52*Math.PI;
  return (50-12.2*Math.cos(r))+'% '+(37.5-21.5*Math.sin(r))+'%';
 });
 const edge=['37.7% 81.4%',...arc,'62.28% 81.4%','37.7% 81.4%'].join(',');
 $('.outside').style.clipPath='polygon(evenodd,0% 100%,0% 0%,100% 0%,100% 100%,0% 100%,'+edge+')';
 $('.through').style.clipPath='polygon('+edge+')';refs.ajar.style.clipPath='polygon('+edge+')';
 const cn=$('#air'),ctx=cn.getContext('2d');let time=1,prev=0;
 function updateMotion(){
  refs.motion.innerHTML=controlIcon(paused?'play':'pause');
  refs.motion.setAttribute('aria-label',paused?'바람 애니메이션 재생':'바람 애니메이션 멈추기');
 }
 refs.motion.onclick=()=>{paused=!paused;updateMotion();if(!paused){prev=0;windFrame=requestAnimationFrame(wind)}else cancelAnimationFrame(windFrame)};
 updateMotion();
 const waves=Array.from({length:41},(_,i)=>({phase:((i*.6832)%1),h:.31+((i*.3847)%1)*.66,size:2+(i%6),speed:.040+(i%7)*.009}));
 function wind(now){
  if(section!=='home'||paused)return;
  windFrame=requestAnimationFrame(wind);
  if(now-prev<32||scrollY>refs.limit-10)return;
  if(refs.progress>.25&&refs.progress<.86){
   if(!refs.blank)ctx.clearRect(0,0,refs.width,refs.height);
   refs.blank=true;return
  }
  if(now<refs.quietUntil)return;
  refs.blank=false;
  time+=Math.min(.05,(now-prev)/1000);prev=now;
  const w=refs.width,h=refs.height,dpr=Math.min(w<760?1.5:2,devicePixelRatio);
  if(cn.width!==Math.round(w*dpr)||cn.height!==Math.round(h*dpr)){cn.width=Math.round(w*dpr);cn.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
  ctx.clearRect(0,0,w,h);
  let interior=refs.progress>.8;
  // Small independent petals shimmy in the breeze, sunlight glitters on the water.
  for(let i=0;i<(interior?13:w<600?18:30);i++){
   const q=waves[i],t=(time*q.speed+q.phase)%1,x=w*(t*1.16-.08),
    y=h*(q.h+.053*Math.sin(8*t+i)+.012*Math.sin(18*t-i));
   let scale=q.size*(w<600?.76:1)*(interior?.42:1);
   ctx.save();ctx.translate(x,y);ctx.rotate(.7*Math.sin(i+11*t)-.4);
   ctx.globalAlpha= Math.sin(t*Math.PI)*(.59+.24*Math.cos(23*t));
   ctx.fillStyle=i%4===0?'#fce48b':'#fffce9';
   ctx.beginPath();ctx.ellipse(0,0,scale,scale*(.11+.28*Math.abs(Math.cos(time*2+i))),0,0,Math.PI*2);ctx.fill();ctx.restore()
  }
  if(!interior&&w/h>1.38&&w/h<1.88){
   for(let i=0;i<55;i++){
    let x=w*(.279+.253*((i*.36985)%1)),y=h*(.54+.044*((i*.2576)%1));
    let a=Math.max(0,Math.cos(i*3+time*2.6))**5;
    ctx.fillStyle='rgba(255,255,236,'+a+')';ctx.fillRect(x,y,1+7*a,1.5);
   }
  }
 }
 if(!paused)windFrame=requestAnimationFrame(wind);
}
function reveal(el,alpha){
 if(el.lastAlpha===alpha)return;
 el.lastAlpha=alpha;
 el.style.opacity=alpha;
 el.style.visibility=alpha<.005?'hidden':'visible'
}
const compactBar=matchMedia('(max-width:850px), (pointer:coarse)');
function setHeader(name){
 if(bar.className!==name)bar.className=name
}
function paint(){
 if(!section)return;
 const y=scrollY;
 if(section!=='home'){
  setHeader(y>16?'set':section==='games'||current==='us'?'light':'');return;
 }
 const s=scene,t=clamp(y/s.distance),m=reduce.matches,step=t<.245?0:t<.78?1:2;
 const about=y>s.distance+40;
 if(about!==s.activeAbout||about!==s.about.hasAttribute('aria-current')){
  if(about)s.about.setAttribute('aria-current','page');else s.about.removeAttribute('aria-current');
  s.activeAbout=about;
 }
 setHeader(y>s.distance+30?'set':'walking'+(t>.21?' light':'')+(step===1?' doorway':''));
 if(t===s.progress)return;
 s.progress=t;
 if(compactBar.matches)s.quietUntil=performance.now()+110;
 if(step!==s.step){
  s.step=step;
  const label=step===0?'집으로 들어가기':'문 열기';
  if(s.caption.textContent!==label)s.caption.textContent=label;
  Array.from(s.steps.children).forEach((a,i)=>{if(i===step)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current')});
 }
 const v=m?(t>.45?1:0):between(t,.39,.693),doors=m?1:between(t,.57,.886);
 const field=1-between(t,.12,.29);
 reveal(s.field,field);
 if(field>0)s.field.style.transform='scale('+(1+(m?0:between(t,0,.365)*.44))+')';
 const entry=(1-between(t,.771,.89))*(1-between(1-t,.90,.99));
 reveal(s.entrance,entry);
 if(entry>0){
  s.entrance.style.transform='scale('+(1+(m?0:.105*between(t,.24,.57)+3.66*doors**2))+')';
  s.entrance.style.setProperty('--closed',1-between(v,0,.03));
  s.ajar.style.transform='rotateY('+(v*92)+'deg)';
  s.ajar.style.filter=compactBar.matches?'none':'brightness('+(1-v*.54)+')';
  s.through.style.setProperty('--inside',1-between(t,.668,.765));
 }
 s.studio.style.transform='scale('+(m?1:1+.075*(1-between(t,.62,.94)))+')';
 s.studio.style.filter=compactBar.matches||t>.94?'none':'brightness('+(1+(1-between(t,.675,.911))*.18)+')';
 const inside=between(t,.824,.956),tall=s.width<=s.height;
 reveal(s.legend,Math.max(1-between(t,.057,.18),inside));
 s.legend.style.top=t<.5?'':tall?(s.width/s.height>.7?'20%':'21.5%'):'19.6%';
 s.legend.style.transform='scale('+(t<.5?1:tall?.90:.775)+')';
 reveal(s.sub,inside);
 reveal(s.fieldBar,1-between(t,.52,.688));
 reveal(s.choices,inside);s.choices.style.pointerEvents=inside>.25?'auto':'none';
 // Don't relocate the three paw controls while they are visible on narrow screens.
 s.steps.style.opacity=compactBar.matches?1-between(inside,.12,.48)+between(inside,.52,.88):1;
 s.steps.classList.toggle('inside',inside>.5)
}
let painting=0;
function schedulePaint(){
 if(!painting)painting=requestAnimationFrame(()=>{painting=0;paint()})
}
addEventListener('scroll',schedulePaint,{passive:true});
addEventListener('resize',()=>{
 if(section==='home')measureHouse();
 schedulePaint()
});
change(pageFromURL());
