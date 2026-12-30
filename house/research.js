// The brief and chart share one dated edition. No network calls are made by this demo.
const stamp=d=>d.replaceAll('-','').replace(/(\d{4})(\d\d)(\d\d)/,'$1. $2. $3');
const dec=(v,n=1)=>v.toLocaleString('ko-KR',{minimumFractionDigits:n,maximumFractionDigits:n});
const pct=(v,suffix='%')=>v==null?'—':(v<0?'−':v>0?'+':'')+dec(Math.abs(v)*100)+suffix;
const tone=v=>v<0?'fall':'gain';
const dshort=n=>n.slice(-4,-2)+'.'+n.slice(-2);
const topLine=(num,name,m,date)=>`<div class="deck"><h2><span>0${num}</span>${name}</h2><small>${m.city} · ${date} <em>예시</em></small></div>`;
function spark(values,uid){
 const lo=Math.min(...values),h=Math.max(...values)-lo||1;
 const path=values.map((v,i)=>(i?'L':'M')+(i/(values.length-1)*280).toFixed(2)+' '+(76-69*(v-lo)/h).toFixed(2)).join('');
 return `<svg class="trend" viewBox="0 0 280 84" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="area${uid}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".23"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/></linearGradient></defs>
 <path stroke="none" fill="url(#area${uid})" d="${path}V84H0Z"/><path vector-effect="non-scaling-stroke" stroke-width="2.1" d="${path}"/></svg>`
}
function twin(a,b,caption,foot=''){
 return `<div class="curves">${[a,b].map(([label,num,line,sign],j)=>`<div class="${tone(sign)}"><span>${label}</span><strong>${num}</strong>${spark(line,'b'+j)}</div>`).join('')}</div>${foot}<p class="ref">${caption}</p>`;
}
function splitBar(caption,up,down){
 return `<div class="breadth"><h4>${caption}</h4><div class="counts"><b class="gain">상승 ${up}개</b><b class="fall">하락 ${down}개</b></div><div class="stripe"><i style="width:${up/(up+down)*100}%"></i></div></div>`;
}
function bars(title,list,note){
 const cap=Math.max(...list.map(a=>Math.abs(a[1])));
 return `<h4>${title}</h4><div class="bars">${list.map(([name,v,label])=>`<div class="${tone(v)}"><span>${name}</span><div><i style="width:${Math.abs(v)/cap*100}%"></i></div><b>${label??((v>0?'+':'')+v+'%')}</b></div>`).join('')}</div><p class="ref">${note}</p>`;
}
function stories(i){
 const {kr,us,flow,semi,credit,exports:ex,rates,sectors}=samples;
 const close=i?'2026. 12. 29':'2026. 12. 30';
 const briefs=i?[
 ['마감','반도체가 밀린 날,<br>에너지는 버텼습니다','반도체 ETF인 SOXX가 1.85% 내린 날, 분석 대상 에너지 종목은 평균 1.39% 올랐습니다.','다음 장에선 하락 종목보다 상승 종목이 많아지는지 확인합니다.',
 twin(['S&P 500 · SPY','−0.31%',us[0],-1],['나스닥 100 · QQQ','−0.58%',us[1],-1],'ETF 전일 대비 등락률과 최근 30거래일 종가 흐름',splitBar('S&P 500 분석 대상 중 등락 종목',136,163))],
 ['모닝','개장 전부터<br>어디가 약했을까?','나스닥 100을 추종하는 QQQ와 소형주 ETF인 IWM이 나란히 약세였습니다. 장전 등락이 잡힌 241개 종목 가운데 하락 종목은 165개였습니다.','정규장에서도 소형주가 대형주보다 더 밀리는지 비교합니다.',
 bars('개장 전 ETF 등락률',[['SPY',-.13],['QQQ',-.37],['IWM',-.40,'−0.40%']],'뉴욕 07시 35분 기준 · 전일 종가 대비')+splitBar('장전 등락 종목',62,165)]
 ]:[
 ['마감 16:00','코스피가 내린 날,<br>오른 종목이 더 많았다','삼성전자와 SK하이닉스가 2% 넘게 내렸지만, 코스피 상승 종목은 하락 종목보다 230개 많았습니다.','바이오와 배터리가 강했던 코스닥에 외국인과 기관의 매수세가 이어질까요?',
 twin(['코스피','−1.16%',kr[0],-1],['코스닥','+2.27%',kr[1],1],'전일 대비 등락률과 최근 30거래일 지수 흐름',splitBar('코스피 상승·하락 종목 수',548,318))],
 ['모닝 07:30','간밤의 반도체 약세,<br>한국장도 따라갈까?','미국 기술주가 약세로 돌아섰습니다. 필라델피아 반도체지수는 나스닥보다 1.33%p 더 내렸습니다. 전날 반등한 국내 반도체주에 시선이 쏠립니다.','제주반도체와 티에스이의 등락률을 코스닥과 비교합니다.',
 twin(['나스닥','−0.61%',kr[2],-1],['필라델피아 반도체','−1.94%',kr[3],-1],'미국 12월 29일 마감 · 전일 대비 등락률과 최근 30거래일 흐름')]
 ];
 const content={
  '브리핑':briefs,
  '실적':[[close,i?'영업이익이 늘어난<br>미국 기업은 몇 곳일까?':'영업이익이 늘어난 곳,<br>115곳 중 82곳',i?'3분기 영업이익을 전년과 비교할 수 있는 376개 종목 중 296개의 이익이 증가했습니다. 같은 기술주 안에서도 기업별로 차이가 컸습니다.':'3분기 잠정 영업이익을 비교할 수 있는 115개 종목 중 82개 종목에서 이익이 늘었습니다. 기업별로는 전년 동기와 직전 분기를 따로 비교합니다.','전년보다 성장한 기업도 바로 전 분기보다 이익이 줄었을 수 있습니다.',
  i?bars('3분기 영업이익 · 전년 동기 대비',[['마이크로소프트',20.95],['알파벳',15.59],['애플',9.88],['메타',-36.75]],'미장 실적 시즌 · 2026년 3분기 사례'):bars('3분기 영업이익 · 직전 분기 대비',[['삼성전자',20,'+20.0%'],['SK하이닉스',37.6],['현대차',-6.1],['LG전자',-50.5]],'국장 실적 시즌 · 2026년 3분기 잠정 실적 사례')]],
  '신용':[['2026. 12. 29','빚으로 산 주식이<br>어디서 더 늘었을까?','15거래일 동안 코스피 신용 잔고는 6.1%, 코스닥은 9.0% 늘었습니다. 전체 규모가 작은 코스닥에서 증가 속도는 더 빨랐습니다.','신용 잔고가 급감했던 날을 지수 급락일과 나란히 살펴봅니다.',twin(['코스피 신용','19.86조',credit[0],1],['코스닥 신용','6.43조',credit[1],1],'단위 조 원 · 15거래일 전부터의 신용 잔고')]],
  '외국인':[[close,'외국인도 기관도<br>두 시장에서 엇갈렸다','코스피에서 외국인은 2,391억 원을 순매도했습니다. 코스닥에서는 외국인과 기관이 함께 사들였습니다.','하루의 매매와 여러 날 이어진 매수 흐름을 구분해 봅니다.',twin(['코스피 외국인','−2,391억',flow[0],-1],['코스닥 외국인','+691억',flow[1],1],'단위 억 원 · 최근 15거래일 일별 순매수액')]],
  '반도체':[[close,'반도체 주가 옆에<br>메모리 가격을 놓다','DDR5 현물가가 49.14달러를 기록했습니다. AI 인프라 수요의 변화를 살피기 위해 메모리 가격과 AI 연산용 GPU 임대료를 추적합니다.','서버용 GPU 네 종의 임대료와 메모리 가격이 같은 방향으로 움직이는지 살펴봅니다.',`<h4>DDR5 16Gb 현물가</h4><strong class="bigValue">$49.14</strong>${spark(semi[i],'dram')}<p class="ref">최근 30개 관측값 · 4800/5600 세션 평균 · 달러</p>`]],
  '수출':[['2026. 12. 21','수출액의 절반 가까이<br>반도체가 차지했다','12월 1일부터 20일까지의 잠정 수출액은 789억 달러입니다. 그중 반도체 수출액은 393억 달러로 약 49.8%를 차지했습니다.','조업일 수가 다른 달은 하루 평균 수출액으로 다시 비교합니다.',`<h4>월별 수출액 · 억 달러</h4><div class="trade">${ex.map(([m,t,s])=>`<div style="height:${t/Math.max(...ex.map(x=>x[1]))*100}%" title="${m} 전체 ${dec(t/100)} · 반도체 ${dec(s/100)}"><i style="height:${s/t*100}%"></i></div>`).join('')}</div><div class="counts"><span>2025. 12</span><span>2026. 11</span></div><p class="ref">진한색은 반도체, 옅은색은 그 외 품목입니다. 12월 잠정치는 월별 차트에서 제외했습니다.</p>`]],
  'FOMC':[['2026. 12. 29','금리 결정 전에<br>시장은 무엇을 반영했나','연방기금 선물에서 추정한 1월 회의까지의 누적 인상 확률은 일주일 사이 82.7%에서 85.0%로 올랐습니다.','선물에서 계산한 시장의 기대치입니다. 실제 FOMC 결정과는 다를 수 있습니다.',`<h4>회의별 예상 금리 · 2027년</h4><div class="rates">${spark(rates.map(r=>r[1]),'rates')}<div class="counts">${rates.map(([d,v])=>`<span>${+d.slice(5,7)}월<b>${dec(v,2)}%</b></span>`).join('')}</div></div><p class="ref">30일 연방기금 선물 기준 · 첫 다섯 회의</p>`]],
  '섹터':[[close,'지수 뒤에 숨은<br>업종별 온도 차','에너지와 부동산 업종의 하루 등락률 차이는 2.33%p였습니다. 같은 날 주식을 보유해도 어떤 업종에 속하느냐에 따라 결과가 달랐습니다.','하루부터 연초 이후까지 기간을 바꿔 주도 업종이 유지되는지 봅니다.',bars('업종별 등락률',[...sectors.slice(0,2),...sectors.slice(-3)],'분석 대상 종목 동일 가중 · 상위 2개와 하위 3개 업종')]],
  'ETF':[['2026. 12. 28','ETF가 담은 종목과<br>덜어낸 종목','27개 ETF의 보유 내역을 비교했습니다. 메타와 알파벳의 보유량은 늘고, 브로드컴과 엔비디아의 보유량은 줄었습니다.','테마별 등락률과 보유 종목 변화를 함께 비교합니다.',bars('ETF 보유 변동 추정액 · 백만 달러',[['META',41,'+41.0'],['GOOGL',20.8,'+20.8'],['AVGO',-58.5,'−58.5'],['NVDA',-53.8,'−53.8']],'12월 24일 대비 28일 · 추정 금액')]],
  '옵션':[['2026. 11. 19','만기 하루 전,<br>어느 가격에 몰렸을까?','11월 20일 만기를 앞두고 S&P 500의 콜과 풋이 모두 7,200선에 집중됐습니다. 당시 지수는 7,175.83으로 마감했습니다.','가까운 만기와 30일 구간을 나눠 행사 가격별로 살펴봅니다.',`<h4>S&P 500 · 11월 20일 만기</h4><strong class="bigValue">7,200</strong><p>콜·풋 집중 가격</p><p class="ref">11월 19일 마감 자료로 구성한 과거 사례입니다.</p>`]],
  '장세 신호':[[close,'지수와 종목은<br>같이 움직였을까?','분석 대상 중 종가가 20일선과 200일선 아래에 있는 종목의 비율을 비교합니다. 단기 반등이 장기 흐름에서도 보이는지 확인할 수 있습니다.','그래프를 움직이거나 방향키로 거래일별 수치를 확인하세요.',null]]
 };
 return (i?['브리핑','실적','섹터','ETF','옵션','반도체','FOMC','장세 신호']:['브리핑','실적','신용','외국인','반도체','수출','FOMC','장세 신호']).map(name=>[name,content[name]]);
}
// Compact names keep the comparison column easy to scan. Show the original title in the open detail.
const strategySummaries={
 rev_1w:['1주 단기 반전','지난주 하락 폭이 가장 컸던 종목을 매주 새로 골라 반등 여부를 살핍니다.'],
 hi52_near:['52주 신고가 근접','현재가가 52주 최고가에 가장 가까운 종목을 매달 골라 매수합니다.'],
 flow_dual_monthly:['외국인·기관 순매수','최근 20거래일간 외국인과 기관이 모두 순매수한 종목 중 시가총액 대비 순매수액이 큰 10개를 뽑습니다.'],
 magic_formula:['그린블랫','이익수익률과 자본수익률 순위를 합산해 분기마다 종목을 고릅니다.'],
 connors_rsi2:['코너스 RSI(2)','주가가 200일선 위에 있고 2일 RSI가 10보다 낮을 때 진입합니다. 주가가 5일선을 회복하면 청산합니다.'],
 minervini:['미너비니 추세','이동평균선이 정배열이고 주가가 52주 고점에 가까운 종목을 매달 고릅니다.'],
 ichimoku_kumo:['일목 구름대 돌파','종가가 26일 전에 형성된 구름대 상단을 넘으면 다음 시가에 사고 하단을 이탈하면 팝니다.'],
 ws_ear_b:['실적 발표 전 10일','전년 동기 실적 발표일로 올해 일정을 추정합니다. 발표 10거래일 전에 사고 발표 전날에 팝니다.'],
 ws_ear_a:['실적 발표월','지난해 같은 달에 실적을 공개한 종목을 이번 달 첫 거래일에 사고 다음 달 첫 거래일에 팝니다.'],
 turn_month_tv20:['월말·월초 효과','20일 평균 거래대금이 가장 큰 10개 종목을 월말과 월초에 같은 비중으로 보유합니다.'],
 clenow_smooth_atr:['클레노우 추세','상승 흐름이 일정한 상위 20% 종목에서 매주 투자 대상을 고르고 변동폭에 따라 비중을 정합니다.'],
 frog_pan:['연속 상승 모멘텀','최근 한 달을 제외한 수익률 상위 20%에서 상승일과 하락일의 차이가 큰 10개 종목을 고릅니다.'],
 golden_cross:['골든크로스','20일 이동평균선이 60일선을 위로 돌파하면 사고 다시 아래로 내려가면 팝니다.'],
 mom_12_1:['12-1 모멘텀','지난 12개월 중 최근 한 달을 뺀 기간의 수익률을 비교해 매달 상위 종목을 고릅니다.'],
 hi52_break:['52주 신고가 돌파','종가가 52주 최고가를 처음 넘으면 다음 거래일 시가에 매수해 20거래일 동안 보유합니다.'],
 donchian20:['돈치안 돌파','지난 20일의 최고가를 돌파하면 사고 지난 10일의 최저가 아래로 내려가면 팝니다.'],
 vol_surge_break:['거래량 급증 돌파','거래량이 평소의 3배를 넘고 양봉으로 20일 최고가를 돌파하면 다음 날 매수해 2주간 보유합니다.'],
 high_volume_premium:['거래대금 급증','평소보다 거래대금이 크게 늘어난 상위 10개 종목을 다음 거래일 시가에 매수합니다.']
};

function assembleResearch(i,m){
 const date=i?'2026. 12. 29':'2026. 12. 30';
 const storiesHere=stories(i);
 const buttons=(arr,attr)=>arr.map(([label],k)=>`<button ${attr}="${k}" aria-pressed="false">${label}</button>`).join('');
 $('.topics').innerHTML=buttons(storiesHere,'data-topic');
 const press=(selector,k)=>all(selector).forEach((el,j)=>el.setAttribute('aria-pressed',j===k));
 function read(index,edition=0){
  const list=storiesHere[index][1], [time,head,body,point,figure]=list[edition];
  $('.researchTop').innerHTML=topLine(1,'시장 리서치',m,index?time:date);
  press('[data-topic]',index);
  if(!index && $('.issues')?.dataset.cityKey!==m.key){
   $('.commentary').innerHTML=`<div class="issues" data-city-key="${m.key}" role="group" aria-label="브리핑 선택">${buttons(list,'data-issue')}</div><div class="article"></div>`;
   all('[data-issue]').forEach((el,k)=>el.onclick=()=>read(0,k));
  }
  if(index) $('.commentary').innerHTML='<div class="article"></div>';
  press('[data-issue]',edition);
  $('.article').innerHTML=`<h3>${head}</h3><p>${body}</p><aside><b>${index?'읽는 법':'다음 장에서 볼 것'}</b>${point}</aside>`;
  $('.evidence').innerHTML=figure||'';
  $('.evidence').hidden=!figure;
  $('.terminal').hidden=!!figure;
 }
 all('[data-topic]').forEach((el,k)=>el.onclick=()=>read(k));
 read(0);
 const stock=i?'바이오마린':'삼성전자';
 const te=samples.tech[i];
 $('.method').innerHTML=`<div class="desk">${topLine(2,'종목 분석',m,date)}
  <div class="reading"><div class="case">
  <b>${stock}　·　${i?'BMRN':'005930'}</b>
  <h3>${i?'되돌림 구간 도달,<br>추세도 바뀌었을까?':'실적 1위인데,<br>왜 관심 종목에 남았나?'}</h3>
  <div class="benchmark" style="--progress:${i?(te.bars.at(-1)[4]-te.ote[0])/(te.ote[1]-te.ote[0])*100:41}%">
   ${i?`<div><span>종가 <b>$${dec(te.bars.at(-1)[4],2)}</b></span><span>ICT 되돌림 구간</span></div>
   <div class="meter priceBand" aria-hidden="true"></div>
   <div><span>$${dec(te.ote[0],2)}</span><span>$${dec(te.ote[1],2)}</span></div>`:
   `<div><span>12개월 상대강도 <b>41점</b></span><span>진입 기준 <b>75점</b></span></div>
   <div class="meter" aria-hidden="true"></div>
   <div><span>0</span><span>100</span></div>`}
  </div>
  <aside><b>${i?'ICT 트레이딩':'장기 투자'} · 조건 점검</b>${i?'가격대 도달　/　4시간봉 추세 전환 미확인':'실적 기준 충족　/　상대강도 미달'}</aside>
  </div><div class="instrument"><div class="tools" role="group" aria-label="분석 기법">${buttons([['L2 KDJ'],['ICT 트레이딩']],'data-tool')}</div>
   <div class="analysis" aria-live="polite"></div></div></div></div>`;
 const currency=n=>i?'$'+dec(n,2):dec(n,0)+'원';
 function technical(k){
  const [lo,hi,eq]=te.ote;
  press('[data-tool]',k);
  $('.analysis').innerHTML=`<div class="quotes">${k?`<span>되돌림 구간 <b>${currency(lo)} ~ ${currency(hi)}</b></span><span>종가 <b>${currency(te.bars.at(-1)[4])}</b></span>`:`<span>J <b>${dec(te.j.at(-1))}</b></span><span>K <b>${i?'22.7':'28.8'}</b></span><span>D <b>${i?'35.1':'29.7'}</b></span>`}</div>
  ${drawMarket(te,k)}
  <div class="counts">${(k?te.bars.map(b=>b[0].replaceAll('-','')):te.dates).filter((a,j,list)=>j===0||j===list.length-1||j===Math.floor(list.length/2)).map(d=>`<span>${dshort(d)}</span>`).join('')}</div>
  <p>${k?`금색 띠는 ICT 되돌림 구간(OTE), 점선은 가격 범위의 중간값(${currency(eq)})입니다.`:`J선이 0을 상향 돌파하면 B, 100을 하향 돌파하면 S가 표시됩니다. 노란 막대는 38일 저점에 닿은 강도입니다.`}</p>`;
 }
 all('[data-tool]').forEach((el,k)=>el.onclick=()=>technical(k));technical(i);
 const {dates,rows}=samples.lab[i];
 const order=i?[2,0,3,9,1]:[0,1,2,4,5];
 const sorted=[...order.map(k=>rows[k]),...rows.filter((_,k)=>!order.includes(k))];
 $('.lab').innerHTML=`<div class="desk">${topLine(3,'글로벌 전략 검증',m,date)}
 <div class="reading">
 <div class="testIntro"><div class="trial" aria-live="polite"></div></div>
 <div class="table">
 <div class="compare" role="group" aria-label="전략 비교 기간">${buttons([['모의 추종'],['과거 검증']],'data-period')}</div>
 <div class="tableHead"><span>투자 전략</span><span></span><span></span></div>
 ${sorted.map((a,k)=>`<button data-test="${k}" ${k>4?'hidden':''}><span>${strategySummaries[a.id][0]}</span><span></span><span></span></button>`).join('')}
 <button class="more" aria-expanded="false"></button>
 <p class="ref" aria-live="polite"></p>
 </div></div></div>`;
 let selected=0,historical=false;
 function compare(past){
  historical=!!past;
  press('[data-period]',past);
  const grid=$('.table');
  grid.classList.toggle('past',!!past);
  const cols=past?['연평균 초과','최대 낙폭']:['모의 수익률',m.name+' 대비'];
  const head=$('.tableHead').children;
  head[1].textContent=cols[0];head[2].textContent=cols[1];
  all('[data-test]').forEach((row,k)=>{
   const a=sorted[k],raw=past?[a.y3.ex_ann,a.y3.mdd]:[a.ret_now,a.ex_now];
   const labels=raw.map((value,j)=>{
    const cell=row.children[j+1],label=pct(value,(past?j===0:j===1)?'%p':'%');
    cell.className=value==null?'':tone(value);
    cell.innerHTML=(!past&&!j?spark(a.line,'t'+k):'')+label;
    return cols[j]+' '+(value==null?'자료 없음':label);
   });
   row.setAttribute('aria-label',[a.name,...labels].join(', '));
  });
  $('.table .ref').textContent=past?dates.map(stamp).join(' — ')+' · 연평균 초과는 '+m.name+' 대비 수익률 차이입니다.'+(i?' — 표시는 자료 없음.':''):'전략별 시작일이 다르며 모의 수익률은 실제 투자 성과와 다를 수 있습니다.';
 }
 function showSelection(k){
  inspect(k);
  const trial=$('.trial');
  if(trial.getBoundingClientRect().top<75)trial.scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
 }
 all('[data-period]').forEach((b,k)=>b.onclick=()=>{compare(k);showSelection(selected)});
 compare(0);
 function inspect(k){
  const a=sorted[k],y3=a.y3;
  selected=k;
  press('[data-test]',k);
  if(historical){
   const summary=strategySummaries[a.id];
   $('.trial').innerHTML=`<h3>${summary[0]}</h3>
    <div class="backtest">
     ${y3.ex_ann!=null?`<small>과거 검증　${dates.map(stamp).join(' — ')}</small>
     <dl><div><dt>연평균 ${m.name} 대비</dt><dd class="${tone(y3.ex_ann)}">${pct(y3.ex_ann,'%p')}</dd></div><div><dt>최대 낙폭</dt><dd class="${tone(y3.mdd)}">${pct(y3.mdd)}</dd></div></dl>`:
     '<p>이 전략은 과거 검증 자료가 없습니다.</p>'}
     <p>${summary[1]}</p>
    </div>`;
   return;
  }
  const values=a.line, end=values.length-1, days=samples.lab[i].days.slice(-values.length);
  const min=Math.min(...values),max=Math.max(...values);
  const x=j=>6+488*j/end,y=v=>18+154*(max-v)/(max-min||1);
  const walk=values.map((v,j)=>(j?'L':'M')+x(j).toFixed(1)+' '+y(v).toFixed(1)).join('');
  $('.trial').innerHTML=`<h3>${strategySummaries[a.id][0]}</h3>
  <div class="traceRead"><strong class="traceValue"></strong><span class="traceStamp"></span></div>
  <div class="trace ${tone(a.ret_now)}">
   <svg viewBox="0 0 500 195" aria-hidden="true" preserveAspectRatio="none">
    <defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".24"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
    <path d="${walk}V195H6Z" fill="url(#wash)" stroke="none"/>
    <path d="M6 ${y(0)}H494" stroke="#788590" stroke-width="1.2" stroke-dasharray="3 6"/>
    <path d="${walk}" stroke-width="3.2"/>
    <path class="traceBar" stroke-width="1.2" opacity=".5"/>
    <circle class="tracePoint" fill="currentColor" r="6.5" stroke="#fff" stroke-width="2"/>
   </svg>
   <input type="range" min="0" max="${end}" value="${end}" aria-label="전략별 모의 누적 수익률 조회">
  </div>
  <div class="counts"><span>${dshort(days[0])}</span><span>${dshort(days[Math.round(end/2)])}</span><span>${dshort(days[end])}</span></div>
  <details class="proof"><summary>검증 내역 <i></i></summary>
  <div class="proofBody"><b>${a.name}</b><p>${strategySummaries[a.id][1]}</p>
  <div>${y3.ex_ann!=null?`<span>연평균 시장 대비<b class="${tone(y3.ex_ann)}">${pct(y3.ex_ann,'%p')}</b></span><span>최대 낙폭<b class="fall">${pct(y3.mdd)}</b></span>`:'<span>3년 시험 자료 없음</span>'}</div>
  ${y3.ex_ann!=null?`<small>과거 시험　${dates.map(stamp).join(' — ')}</small>`:''}
  <small>모의 추종　${stamp(a.since)} — ${date}</small></div></details>`;
  const slider=$('.trace input');
  function trace(j){
   $('.traceBar').setAttribute('d',`M${x(j)} 0V195`);
   $('.tracePoint').setAttribute('cx',x(j));$('.tracePoint').setAttribute('cy',y(values[j]));
   $('.traceValue').className='traceValue '+tone(values[j]);
   $('.traceValue').textContent=pct(values[j]);
   $('.traceStamp').textContent=j===end?'모의 추종 '+a.day+'일째':'모의 · '+stamp(days[j]);
   slider.value=j;
   slider.setAttribute('aria-valuetext',stamp(days[j])+' 누적 '+pct(values[j]));
  }
  slider.oninput=()=>trace(+slider.value);
  slider.onpointermove=e=>{if(e.pointerType==='mouse')trace(Math.round(Math.max(0,Math.min(1,e.offsetX/slider.offsetWidth))*end))};
  slider.onpointerleave=()=>{if(!slider.matches(':focus-visible'))trace(end)};
  slider.onblur=()=>trace(end);
  trace(end);
 }
 const more=$('.more');
 function expand(on){
  all('[data-test]').slice(5).forEach(el=>el.hidden=!on);
  more.setAttribute('aria-expanded',on);
  more.textContent=on?'접기 −':'전체 '+sorted.length+'개 전략 보기 ＋';
  if(!on&&$('[data-test][hidden][aria-pressed=true]'))inspect(0);
 }
 more.onclick=()=>expand(more.getAttribute('aria-expanded')!=='true');
 all('[data-test]').forEach((el,k)=>el.onclick=()=>showSelection(k));
 inspect(0);expand(false);
 $('.record').innerHTML=`<div class="desk">${topLine(4,'전략별 운용 기록',m,date)}
 <div class="reading"><div><h3>종목을 고른 기준과<br>그 후의 성적표</h3>
 <p>${m.strategies.length}가지 전략의 선정 기준을 펼쳐 보세요. 모의 기록이 있으면 시장 대비 수익률과 최대 낙폭도 함께 표시합니다.</p>
 <a class="action" href="${service(m)}" target="_blank" rel="noopener">오늘 최고의 ${m.name} 바로가기</a></div>
 <div class="strategies">${m.strategies.map((name,j)=>{
 const a=samples.paper[i][j];
 return `<details name="strategy" ${j===1?'open':''}><summary>${name}<i></i></summary><p>${m.notes[j]}</p>
 ${a?`<small>기본 규칙 모의 추종　${stamp(a.start)} — ${stamp(a.end)}</small>
 <div class="result">${[['누적 수익률',a.ret],['시장 대비',a.ex_ret],['최대 낙폭',a.mdd]].map(([title,v],z)=>`<span>${title}<b class="${tone(v)}">${pct(v,z===1?'%p':'%')}</b></span>`).join('')}</div>`:''}</details>`}).join('')}</div></div></div>`;
}

function drawMarket(t,ict){
 const items=ict?t.bars:t.j;
 const x=k=>15+570*k/(items.length-1);
 const ticks=ict?[...t.ote,...items.flatMap(b=>[b[2],b[3]])]:[0,100,...items];
 const min=Math.min(...ticks),max=Math.max(...ticks);
 const y=v=>198-156*(v-min)/(max-min);
 const rule=v=>`<path d="M0 ${y(v)}H600" stroke="#95accb" opacity=".45" stroke-dasharray="4 7"/>`;
 let marks='';
 if(ict){
  const [lo,hi,eq]=t.ote;
  marks=rule(eq)+`<rect x="0" y="${y(hi)}" width="600" height="${y(lo)-y(hi)}" fill="#fac155" fill-opacity=".22" stroke="#ffcc5c" stroke-opacity=".55"/>`;
  marks+=items.map(([,o,h,l,c],k)=>`<g style="color:${o<c?'#ff8076':'#71b2ff'}"><path d="M${x(k)} ${y(h)}V${y(l)}" /><rect x="${x(k)-8}" y="${Math.min(y(o),y(c))}" width="16" height="${Math.max(1,Math.abs(y(o)-y(c)))}" fill="currentColor" stroke="none"/></g>`).join('');
 }else{
  marks=t.w.map((v,k)=>v?`<path stroke="#f5b737" stroke-width="4" d="M${x(k)} 206v-${v*142/Math.max(...t.w)}"/>`:'').join('');
  marks+=[0,100].map(v=>rule(v)+`<text x="0" y="${y(v)-7}" stroke="none" fill="#b8cee6">${v}</text>`).join('');
  marks+=`<polyline stroke="#78bdff" stroke-width="3" points="${items.map((v,k)=>x(k)+','+y(v)).join(' ')}"/>`;
  marks+=[...t.b,...t.s].map(k=>`<g transform="translate(${x(k)} ${y(items[k])})"><circle r="6" fill="#55e6b3" stroke="#0e2033"/><text y="-14" fill="#68f4c2" style="paint-order:stroke;stroke:#0c1b2d;stroke-width:5" text-anchor="middle" font-weight="800" stroke="none">${t.b.includes(k)?'B':'S'}</text></g>`).join('');
 }
 return `<svg class="price" viewBox="-3 0 606 221" role="img" aria-label="${ict?'15거래일 일봉과 되돌림 구간':'60거래일 J선과 38일 최저가 접촉 강도'}">${marks}</svg>`;
}
