const games=[
 {key:'legion',genre:'던전경영×실시간디펜스',name:'나는 군단이다!',thumb:'legion-r54.png',
  line:'던전경영×실시간디펜스',detail:'몬스터를 모아 마을을 키우고,<br>전투가 시작되면 부대를 직접 지휘하세요.',
  gallery:[
   ['마을 경영','벽을 깨고 만난 첫 동료, 고블린 보리. 농장을 맡기면 마을에 식량이 쌓여요.','lg-dungeon','lg-dungeon','보리야, 농장을 부탁해!'],
   ['부대 지휘','보리가 밭을 떠나면 식량 생산이 줄어요. 대신 인간들이 몰려오는 길목을 막을 수 있죠.','lg-legion','lg-legion','농장에 남길까, 길목을 막을까?'],
   ['보스 영입','신전을 지키는 거대 그리핀을 쓰러뜨리세요. 다음 전투에선 그리핀이 우리 편에서 싸워요.','lg-griffin','','그리핀, 오늘부터 우리 편!']
  ]},
 {key:'odyssey',genre:'군단 익스트랙션 RPG',name:'공주를 구하려다 오딧세이한 이야기',logo:'od-title.svg',thumb:'od-key.webp',
  line:'공주는 동쪽인데, 여긴 어디지?',detail:'공주를 구하러 나선 첫날, 네비가 지도를 거꾸로 들었다.<br>길을 잃은 세 친구 앞에 펼쳐진 무한 미궁.',
  heading:'던전을 더 돌까, 지금 탈출할까?',
  clips:[
   ['감시탑 탈환','od-tower','od-tower'],
   ['추격대','od-chase','od-chase'],
   ['미궁의 왕','od-1','od-1'],
   ['불길 돌파','od-blaze','od-2']
  ]}
];
const chapters=[
 ['friend','풍뎅이 대장이 첫 동료에게 손을 내민다. “나도… 같이 가도 돼?” “물론이지! 네 자리는 늘 비워 뒀어.”','농장 영상 보기'],
 ['invasion','동서남북에서 횃불을 든 인간들이 마을로 밀려온다.','수비 영상 보기'],
 ['griffin','풍뎅이 대장에게 고개를 숙인 거대 그리핀. “내 등에 타. 하늘길은 내가 알아.”','']
];
const panels=[
 ['01','축제의 밤','성에서 생일을 맞은 공주와 아래에서 올려다보는 주인공','빛의 왕국. 공주님 생일 밤.'],
 ['04','사라진 공주','케이크를 든 공주 뒤에 날개 달린 마왕군이 나타난다','“잠깐만요! 촛불도 안 껐어요!!” 그날 밤, 공주님이 사라졌다.'],
 ['06','셋이서 출발','네비가 길을 가리키고 두 친구가 그를 바라본다','“야, 혼자 가게? 섭섭하다 진짜.” “길은 제 등불이 비춰 드릴게요.”'],
 ['10','첫 번째 난관','거꾸로 든 지도를 발견한 일행','“이쪽이야! 나만 믿어! 들판으로 가자!” “……. 지도 거꾸로인데…”']
];
function prologue(){
 return `<section class="story" tabindex="-1" hidden>
  <div class="dev">무한 미궁편　 /　 프롤로그</div>
  <h2>“이쪽이야! 나만 믿어!”</h2>
  <div class="strips">${panels.map(([id,title,alt,text],k)=>`<figure><img src="/media/WT-00-${id}.png" alt="${alt}"><figcaption><b>0${k+1}　${title}</b>${text}</figcaption></figure>`).join('')}</div>
  <button class="learn" data-expedition>미궁 원정 보기</button>
 </section>`;
}
function logo(g){return '<img class="gameTitle" src="/media/'+g.logo+'" alt="'+g.name+'">'}

let picked=0,cityTimer;
const isMarket=p=>p==='invest'||p==='us';
const makeProduct=p=>isMarket(p)?marketsView():gameView();
function productEvents(p){
 if(isMarket(p)) initMarket(p==='us'?1:0);
 else initGames(p==='odyssey'?1:0);
}
function bindChooser(container,buttons,getIndex){
 const picks=all(buttons);
 picks.forEach((el,i)=>el.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();picks[1-i].click();picks[1-i].focus({preventScroll:true})
 });
 const panel=$(container);
 let start=null;
 panel.addEventListener('touchstart',e=>{
  const pt=e.touches[0];
  start=e.touches.length===1?{x:pt.clientX,y:pt.clientY,scroll:scrollY}:null
 },{passive:true});
 panel.addEventListener('touchmove',e=>{
  if(!start)return;
  const pt=e.touches[0],dy=Math.abs(pt.clientY-start.y);
  if(e.touches.length!==1||dy>22||(dy>8&&dy*2>Math.abs(pt.clientX-start.x)))start=null
 },{passive:true});
 panel.addEventListener('touchend',e=>{
  const end=e.changedTouches[0];
  if(start&&Math.abs(start.scroll-scrollY)<2&&Math.abs(start.x-end.clientX)>64&&Math.abs(start.y-end.clientY)<=22)
   picks[1-getIndex()].click();
  start=null
 },{passive:true});
 panel.addEventListener('touchcancel',()=>{start=null},{passive:true});
}
function jump(sel){
 const target=$(sel);
 target.focus({preventScroll:true});
 moveToSection(target);
}
function gameView(){
 return `<article class="feature">
 <section class="library" aria-label="게임 이야기">
  <nav class="selector" aria-label="프로젝트 선택">
   ${games.map((g,i)=>`<a href="#${g.key}" data-pick="${i}"><img src="/media/${g.thumb}" alt=""><span><b>${g.name}</b><small>${i?g.genre:'모바일 전략 게임'}</small></span></a>`).join('')}
  </nav>
  ${games.map((g,i)=>`<div class="cover ${g.key}" inert>
   <div class="poster"></div>${!i?'<div class="titleScene"><img src="/media/legion-r54.png" alt="붉은 망토의 풍뎅이 대장과 동료들"></div>':''}
   <div class="heroCopy">
    <h1>${i?logo(g):g.name}</h1>
    <h2>${i?g.line:g.line.replace('×','<span class="times">×</span><wbr>')}</h2>
    <p>${g.detail}</p>
    <div class="heroActions">
     <button class="action" data-film="${i?'od-1':'lg-trailer'}">${controlIcon('play')}${i?'전투 영상 보기':'홍보 영상 보기'}</button>
     <button class="learn" data-jump>${i?"프롤로그":"플레이 장면"}</button>
    </div>
   </div>
  </div>`).join('')}
 </section>
 ${prologue()}
 <section class="scenes" tabindex="-1" aria-labelledby="playHeading"></section>
 <div class="other"></div></article>`;
}
let titleLayout;
function fitCover(){
 const stage=$('.library'),tabs=$('.selector'),copy=$('.legion .heroCopy'),art=$('.titleScene');
 const top=tabs.offsetTop+tabs.offsetHeight;
 const narrow=getComputedStyle(art).getPropertyValue('--stack').trim()==='1';
 const bottom=narrow?copy.offsetTop:stage.clientHeight;
 const gap=Math.max(10,stage.clientHeight*.018);
 const size=Math.min((bottom-top-gap*2)*540/545,stage.clientWidth*(narrow?1:.48));
 art.style.width=size+'px';
 art.style.top=(top+bottom)/2+'px';
}
function initGames(i){
 titleLayout=new ResizeObserver(fitCover);
 for(const elem of all('.library,.selector,.legion .heroCopy'))titleLayout.observe(elem);
 fitCover();
 bindChooser('.library','[data-pick]',()=>picked);
 all('[data-jump]').forEach((b,j)=>b.onclick=()=>jump(j?'.story':'.scenes'));
 $('[data-expedition]').onclick=()=>jump('.scenes');
 all('[data-film]').forEach((b,j)=>b.onclick=()=>screenFilm(b.dataset.film,games[j].name));
 chooseGame(i);
}
function chooseGame(i){
 const g=games[i],next=games[1-i];picked=i;
 document.body.dataset.game=g.key;
 all('.cover').forEach((a,j)=>a.inert=j!==i);
 all('[data-pick]').forEach((a,j)=>j===i?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
 $('.story').hidden=!i;
 $('.other').innerHTML=`<a href="#${next.key}">${next.name}</a><a href="#studio">두 작업실로</a>`;
 if(i)showExpedition(g);
 else showLegion(g);
}
function showExpedition(g){
 $('.scenes').id='expedition';
 $('.scenes').innerHTML=`<div class="sceneCopy">
  <div class="dev">${g.genre}　·　개발 중</div>
  <h2 id="playHeading">${g.heading}</h2>
 </div>
 <div class="expeditionClips">
  ${g.clips.map(([name,poster,file])=>`<button type="button" data-clip="${file}" aria-label="${name} 영상 보기" aria-haspopup="dialog">
   <img src="/media/${poster}.webp" loading="lazy" alt="">
   <span>${controlIcon('play')}${name}</span>
  </button>`).join('')}
 </div>`;
 all('[data-clip]').forEach(btn=>btn.onclick=()=>screenFilm(btn.dataset.clip,btn.textContent.trim()));
}
function showLegion(g){
 $('.scenes').removeAttribute('id');
 $('.scenes').innerHTML=`<figure class="chapterArt"></figure>
  <div class="sceneCopy"><div class="dev">${g.name}　·　개발 중</div><h2 id="playHeading">플레이 장면</h2>
   <div class="sceneSelect" role="group" aria-label="게임 장면 선택"></div>
   <p aria-live="polite" id="synopsis"></p>
  </div>
  <div id="sceneView"></div>`;
 $('.sceneSelect').innerHTML=g.gallery.map(([name],k)=>`<button data-scene="${k}" aria-controls="synopsis sceneView">${name}</button>`).join('');
 function still(k){
  const [label,text,img,movie,heading]=g.gallery[k];
  $('.sceneCopy h2').textContent=heading;
  const art=`<img src="/media/${img}.webp" alt="">`;
  $('#synopsis').textContent=text;
  $('#sceneView').innerHTML=movie?`<button aria-label="${label} 영상 보기">${art}<span>${controlIcon('play')}</span></button>`:`<img src="/media/${img}.webp" alt="신전의 수호자 그리핀">`;
  const [frame,description,cta]=chapters[k];
  const panel=$('.chapterArt');
  panel.dataset.frame=frame;
  panel.innerHTML=`<img src="/media/r54-${frame}.png" alt="${description}" width="540" height="960">`;
  if(movie){
   const btn=$('#sceneView button');
   btn.setAttribute('aria-label',cta);
   btn.querySelector('span').insertAdjacentText('beforeend',cta);
   btn.onclick=()=>screenFilm(movie,label);
  }
  all('[data-scene]').forEach((b,j)=>b.setAttribute('aria-pressed',k===j));
 }
 const buttons=all('[data-scene]');
 buttons.forEach((b,k)=>{
  b.onclick=()=>still(k);
  b.onkeydown=e=>{
   const step={ArrowLeft:-1,ArrowRight:1}[e.key];
   if(!step)return;
   e.preventDefault();
   const target=buttons[(k+step+buttons.length)%buttons.length];
   target.focus({preventScroll:true});target.click();
  };
 });
 still(0);
}

const markets=[
 {key:'invest',name:'국장',city:'서울',zone:'Asia/Seoul',art:'seoul',host:'kr',indices:['코스피','코스닥'],
  intro:'아침의 전망을 마감 뒤 되짚고,<br>실적과 수급으로 국내 150종목을 살핍니다.',
  strategies:['공포 투자','스윙 투자','장기 투자','배당 투자','그린블랫'],
  notes:['주가가 크게 내린 뒤에도 실적이 유지되는 기업을 찾고, 투자자본수익률을 비교합니다.','주가가 상승 추세에 있는 종목 중에서 수급과 실적, 기업 가치를 함께 봅니다.','매출과 이익이 성장하는 기업의 최근 1년 주가 흐름을 살핍니다.','배당 기준일이 가까운 기업의 배당률과 성장성, 안정성을 비교합니다.','이익수익률과 자본수익률로 각각 순위를 매긴 뒤 두 순위를 합쳐 비교합니다.']},
 {key:'us',name:'미장',city:'뉴욕',zone:'America/New_York',art:'ny',host:'us',indices:['S&P 500','나스닥 100'],
  intro:'섹터와 ETF로 자금의 흐름을 읽고,<br>종목별 신호와 전략 성과를 살핍니다.',
  strategies:['공포 투자','ICT 트레이딩','유망주 투자','주도주 투자','장기 투자','배당 투자','그린블랫'],
  notes:['주가가 크게 떨어진 성장주에서 반등 신호를 살핍니다.','최근 가격이 움직인 범위 안에서 되돌림이 발생한 위치를 살핍니다.','최근 매출의 성장 속도와 거래대금에 주목해 성장 초기의 기업을 탐색하세요.','매출과 주당순이익이 늘고 주가 흐름도 강한 기업을 찾아보세요.','대형 기술주와 우량주가 성장 기준을 계속 충족하는지 분기마다 확인합니다.','S&P 500 기업의 배당률과 배당 성장률, 배당 유지력을 살핍니다.','이익수익률과 자본수익률의 순위를 합쳐 분기마다 종목을 비교합니다.']}
];
const service=m=>'https://'+m.host+'.creamcheesehouse.com/?src=home';
let city=0;
function marketsView(){
 return `<section class="market" aria-label="투자 이야기">
  <div class="horizon" aria-hidden="true">${markets.map(m=>`<div class="sky ${m.art}"><img src="/media/${m.art}.webp" alt=""></div>`).join('')}</div>
  <nav class="cities" aria-label="시장 선택">
   ${markets.map((m,i)=>`<a href="#${m.key}" data-city="${i}"><span class="clock" aria-hidden="true"></span><span><b>${m.city} · ${m.name}</b><time aria-label="${m.city} 현지 시각"></time></span></a>`).join('')}
  </nav>
  <div class="edition" aria-live="polite"></div>
  <nav class="marketPaths" aria-label="투자 이야기 둘러보기">
   <button data-section="research" class="marketJump"><svg aria-hidden="true" viewBox="0 0 28 28"><path d="M4 5h20v18H4zM9 10h10M9 14h10M9 18h5"/></svg>리서치</button>
   <button data-section="method"><svg aria-hidden="true" viewBox="0 0 28 28"><path d="M6 10v12M14 4v15M22 7v16M4 14h4v5H4zM12 8h4v7h-4zM20 10h4v8h-4z" fill="#152135"/></svg>종목 분석</button>
   <button data-section="lab"><svg aria-hidden="true" viewBox="0 0 28 28"><path d="M4 5v18h20M8 16l5-6 4 3 6-8M8 20l5-5 4 4 6-4"/></svg>전략 검증</button>
   <button data-section="record"><svg aria-hidden="true" viewBox="0 0 28 28"><path d="M4 23h20M6 19v-7h3v7M13 19V5h3v14M20 19V9h3v10"/></svg>운용 기록</button>
  </nav>
 </section>
 <section class="research" tabindex="-1">
  <div class="desk">
   <div class="researchTop"></div>
   <div class="topics" role="group" aria-label="리서치 주제"></div>
   <div class="reading">
    <div class="commentary"></div>
    <div class="evidence"></div>
  <div class="terminal" hidden>
   <div class="indices" aria-label="시장 지수" role="group"></div>
   <div class="chartHead"><time></time><div role="group" aria-label="차트 범위"><button data-range="20">20거래일</button><button data-range="60">60거래일</button></div></div>
   <div class="legendRows" aria-live="polite"><span>20일선 아래 <strong></strong></span><span>200일선 아래 <strong></strong></span></div>
   <div class="plot"><div aria-hidden="true" class="scale"><span>100%</span><span>75</span><span>50</span><span>25</span><span>0</span></div><svg aria-hidden="true" viewBox="0 0 640 246" preserveAspectRatio="none"></svg><input type="range" aria-label="조회할 거래일" min="0" max="59" step="1" value="59"></div>
   <div class="axis"></div><p class="source"></p>
  </div>
   </div>
  </div>
 </section>
 <section class="method" tabindex="-1"></section>
 <section class="lab" tabindex="-1"></section>
 <section class="record" tabindex="-1"></section>
 <div class="other"></div>`;
}
const formats=markets.map(m=>new Intl.DateTimeFormat('en-GB',{timeZone:m.zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}));
function stopMarket(){titleLayout?.disconnect();clearTimeout(cityTimer);delete document.body.dataset.game;delete document.body.dataset.market}
function clocks(){
 if(section!=='invest')return;
 const now=new Date();
 all('.cities a').forEach((elem,j)=>{
  const text=formats[j].format(now),[hr,min]=text.split(':').map(Number);
  const time=elem.querySelector('time');time.textContent=text;time.dateTime=now.toISOString();
  elem.style.setProperty('--hour',(hr%12*30+min*.5)+'deg');
  elem.style.setProperty('--minute',min*6+'deg');
 });
 cityTimer=setTimeout(clocks,60030-Date.now()%60000);
}
function initMarket(i){
 bindChooser('.market','[data-city]',()=>city);
 all('[data-section]').forEach(b=>b.onclick=()=>jump('.'+b.dataset.section));
 clocks();chooseCity(i);
}
function chooseCity(i){
 city=i;
 const m=markets[i],other=markets[1-i];
 document.body.dataset.market=m.art;
 all('[data-city]').forEach((a,k)=>k===i?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
 $('.edition').innerHTML=`<h1>오늘 최고의 ${m.name}</h1><p>${m.intro}</p><a href="${service(m)}" target="_blank" rel="noopener" class="action">${m.name} 바로가기</a>`;
 assembleResearch(i,m);
 $('.indices').innerHTML=m.indices.map((n,j)=>`<button data-index="${j}">${n}</button>`).join('');
 $('.other').innerHTML=`<a href="#${other.key}">${other.city} · 오늘 최고의 ${other.name}</a><a href="#studio">두 작업실로</a>`;
 setupChart(i);
}

function setupChart(i){
 const plot=$('.plot svg'),day=$('.plot input');
 let idx=0,range=60,rows=[];
 const label=d=>d.slice(0,4)+'. '+d.slice(4,6)+'. '+d.slice(-2);
 const px=j=>j/(rows.length-1)*640,py=v=>240-v*2.32;
 function point(j){
  const [date,v1,v2]=rows[j];
  day.value=j;
  const time=$('.chartHead time');
  time.textContent=label(date);time.dateTime=date.slice(0,4)+'-'+date.slice(4,6)+'-'+date.slice(-2);
  day.setAttribute('aria-valuetext',label(date)+' 20일선 아래 '+v1.toFixed(1)+'%, 200일선 아래 '+v2.toFixed(1)+'%');
  all('.legendRows strong').forEach((el,n)=>el.textContent=rows[j][n+1].toFixed(1)+'%');
  $('.cross').setAttribute('transform','translate('+px(j)+' 0)');
  all('.cross ellipse').forEach((el,n)=>el.setAttribute('cy',py(rows[j][n+1])));
 }
 function render(){
  all('[data-index]').forEach((b,n)=>b.setAttribute('aria-pressed',n===idx));
  all('[data-range]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.range===range));
  rows=historyData[i*2+idx].slice(-range);
  day.max=range-1;
  plot.innerHTML=[0,25,50,75,100].map(n=>`<path d="M0 ${py(n)}H640" class="grid"/>`).join('')+
   [1,2].map(c=>`<polyline class="line${c}" points="${rows.map((r,j)=>px(j)+','+py(r[c])).join(' ')}"/>`).join('')+
   `<g class="cross"><path d="M0 8V240"/><ellipse rx="6" ry="6" class="line1"/><ellipse rx="6" ry="6" class="line2"/></g>`;
  $('.axis').innerHTML=[0,1,2,3,4].map(k=>{const d=rows[Math.round(k*(range-1)/4)][0];return '<span>'+d.slice(4,6)+'.'+d.slice(6)+'</span>'}).join('');
  $('.source').textContent=label(rows.at(-1)[0])+' 기준 · '+markets[i].indices[idx]+' 대상 종목 · 장세 판단 자료';
  point(range-1);
 }
 day.oninput=()=>point(+day.value);
 day.onpointermove=e=>{
  if(e.pointerType!=='mouse'||e.buttons)return;
  const rect=day.getBoundingClientRect();
  point(Math.round(clamp((e.clientX-rect.left)/rect.width)*(range-1)));
 };
 all('[data-index]').forEach((b,n)=>b.onclick=()=>{idx=n;render()});
 all('[data-range]').forEach(b=>b.onclick=()=>{range=+b.dataset.range;render()});
 render();
}
