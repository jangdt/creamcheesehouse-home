// Dated observations from the public KR and US editions.
const stamp=d=>d.replaceAll('-','').replace(/(\d{4})(\d\d)(\d\d)/,'$1. $2. $3');
const dec=(v,n=1)=>v.toLocaleString('ko-KR',{minimumFractionDigits:n,maximumFractionDigits:n});
const pct=(v,suffix='%')=>v==null?'—':(v<0?'−':v>0?'+':'')+dec(Math.abs(v)*100)+suffix;
const tone=v=>v<0?'fall':'gain';
const dshort=n=>n.slice(-4,-2)+'.'+n.slice(-2);
const topLine=(num,name,m,date)=>`<div class="deck"><h2><span>0${num}</span>${name}</h2><small>${m.city} · ${date} <em>모의</em></small></div>`;
function spark(values,uid){
 const lo=Math.min(...values),h=Math.max(...values)-lo||1;
 const path=values.map((v,i)=>(i?'L':'M')+(i/(values.length-1)*280).toFixed(2)+' '+(76-69*(v-lo)/h).toFixed(2)).join('');
 return `<svg class="trend" viewBox="0 0 280 84" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="area${uid}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".23"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/></linearGradient></defs>
 <path stroke="none" fill="url(#area${uid})" d="${path}V84H0Z"/><path vector-effect="non-scaling-stroke" stroke-width="2.1" d="${path}"/></svg>`
}
function splitBar(caption,up,down){
 return `<div class="breadth"><h4>${caption}</h4><div class="counts"><b class="gain">상승 ${up}개</b><b class="fall">하락 ${down}개</b></div><div class="stripe"><i style="width:${up/(up+down)*100}%"></i></div></div>`;
}
// Linked crosshair, axes and labels are redrawn at screen resolution.
const plotOwners=new Map();
const md=d=>d.replaceAll('-','').slice(-4).replace(/(..)(..)/,'$1.$2');
const signed=(v,n=1)=>(v<0?'−':v>0?'+':'')+dec(Math.abs(v),n);
const rateLabel=(v,n=1)=>signed(v,n)+'%';
const col=(n)=>['var(--one)','var(--two)','var(--goldLine)'][n];
const stat=(k,v,c='')=>`<div><dt>${k}</dt><dd class="${c}">${v}</dd></div>`;
const tabSet=(label,opts,idx,attr)=>`<div class="switches" role="group" aria-label="${label}">${opts.map((a,k)=>`<button ${attr}="${k}" aria-pressed="${idx===k}">${a}</button>`).join('')}</div>`;
const keyLine=(n,txt)=>`<span class="seriesKey" style="--color:${col(n)}">${txt}</span>`;
const quoteLine=(name,quote,change,idx=0)=>`<div class="snapshot">${keyLine(idx,name)}<strong>${quote}</strong><b>${change}</b></div>`;
const chartBox=(name,cls='')=>`<div class="lensGraph ${cls}"><svg aria-hidden="true"></svg><input type="range" aria-label="${name}" min="0" step="1"></div>`;
function clearPlot(key){plotOwners.get(key)?.disconnect();plotOwners.delete(key)}
function plotAt(key,root,n,render,readout){
 clearPlot(key);
 const input=root.querySelector('input'),svg=root.querySelector('svg');
 let j=n-1,move;
 function point(value){
  j=Math.max(0,Math.min(n-1,value));
  input.value=j;
  move(j);
  input.setAttribute('aria-valuetext',readout(j));
 }
 function resize(){
  const W=root.clientWidth,H=root.clientHeight;
  if(!root.isConnected){if(plotOwners.get(key)===observer)clearPlot(key);return}
  if(!W||!H)return;
  const small=W<510;
  const font=parseFloat(getComputedStyle(svg).fontSize);
  const candle=root.classList.contains('ohlc');
  const margin=candle?Math.max(9,Math.round(W/46)):small?8:13;
  const right=W-Math.ceil(font*5.95)-(candle?margin:7),bottom=H-29;
  const dx=(right-margin)/(n-1),X=z=>margin+dx*z;
  const line=(x1,y1,x2,y2,color,width=1,extra='')=>`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${color}" stroke-width="${width}" ${extra}/>`;
  const label=(x,y,t,color='var(--muted)',anchor='start',bold=530)=>`<text x="${x}" y="${y}" fill="${color}" stroke="none" text-anchor="${anchor}" font-weight="${bold}">${t}</text>`;
  let art='',dots=[],probePrice=null;
  function grid(y,v){art+=line(margin,y,right,y,'var(--gridLine)')+label(W-1,y+4,v,'var(--muted)','end')}
  function scale(values,fmt,top=19,base=bottom,count=4){
   const lo=Math.min(...values),hi=Math.max(...values),raw=(hi-lo||1)/count;
   const power=10**Math.floor(Math.log10(raw));
   const step=[1,1.25,1.5,2,2.5,3,4,5,6,7.5,8,10].find(v=>v*power>=raw)*power;
   const mn=Math.floor(lo/step)*step,mx=Math.ceil(hi/step)*step;
   const Y=v=>base-7-(base-top-14)*(v-mn)/(mx-mn||1);
   for(let k=0;k<=Math.round((mx-mn)/step);k++){
    const value=+(mn+step*k).toPrecision(11);
    grid(Y(value),fmt(value))
   }
   return Y
  }
  function trace(series,Y,c,shade=false){
   const points=series.map((v,k)=>X(k).toFixed(2)+','+Y(v).toFixed(2)).join(' ');
   if(shade)art+=`<defs><linearGradient id="wash-${key}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".22"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs><polygon points="${margin},${bottom} ${points} ${right},${bottom}" fill="url(#wash-${key})" stroke="none"/>`;
   art+=`<polyline points="${points}" fill="none" stroke="${c}" stroke-width="${small?2:2.5}"/>`;
   dots.push([series,Y,c])
  }
  function axis(ticks,fmt){
   const m=small?3:5;
   for(let k=0;k<m;k++){
    const t=Math.round((n-1)*k/(m-1));
    art+=label(k?X(t):0,H-5,fmt(ticks[t]),'var(--muted)',k===0?'start':k===m-1?'end':'middle')
   }
  }
  render({W,H,small,right,bottom,dx,X,line,label,margin,grid,scale,trace,axis,add:s=>art+=s,priceAt:fn=>probePrice=fn});
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  svg.innerHTML=art+`<g class="probe">${line(0,9,0,bottom,'var(--muted)',1,'stroke-dasharray="3 4" opacity=".75"')}${dots.map(a=>`<circle r="4.4" stroke="var(--surface)" stroke-width="2" fill="${a[2]}"/>`).join('')}</g>`;
  const priceTag=probePrice?document.createElementNS(svg.namespaceURI,'g'):null;
  if(priceTag)svg.append(priceTag);
  const probe=svg.querySelector('.probe'),circles=probe.querySelectorAll('circle');
  move=k=>{
   probe.setAttribute('transform','translate('+X(k)+' 0)');
   dots.forEach(([s,y],z)=>circles[z].setAttribute('cy',y(s[k])));
   if(priceTag){
    const [text,y,ink]=probePrice(k),left=right+margin;
    priceTag.innerHTML=line(X(k),y,left+1,y,ink,1,'stroke-dasharray="2 2"')+
     `<rect x="${left}" y="${y-font*.85}" width="${W-left}" height="${font*1.7}" rx="4" fill="${ink}" stroke="none"/>`+
     label((left+W)/2,y+font*.35,text,'#091929','middle',740);
    svg.querySelectorAll('text[text-anchor=end]').forEach(el=>{
     if(!priceTag.contains(el))el.style.opacity=Math.abs(+el.getAttribute('y')-4-y)<font*1.52?'0':'1'
    });
   }
  };
  input.max=n-1;input.style.left=margin-7+'px';input.style.width=(right-margin+14)+'px';
  input.oninput=()=>point(+input.value);
  input.onpointermove=e=>{if(e.pointerType==='mouse'&&!e.buttons)point(Math.round((e.clientX-root.getBoundingClientRect().left-margin)/dx))};
  input.onpointerleave=e=>{if(e.pointerType==='mouse'&&!e.buttons&&document.activeElement!==input)point(n-1)};
  point(j);
 }
 const observer=new ResizeObserver(resize);
 plotOwners.set(key,observer);observer.observe(root);resize()
}
function curves(root,days,lines,fmt,readout,tick=md,marks=[]){
 plotAt('market',root,days.length,({axis,scale,trace,add,X,bottom,margin,right,line,label,small})=>{
  const y=scale(lines.flat(),fmt,12,bottom,small?3:4);
  if(Math.min(...lines.flat())<0&&Math.max(...lines.flat())>0)add(line(margin,y(0),right,y(0),'var(--muted)',1,'stroke-dasharray="4 5"'));
  lines.forEach((s,j)=>trace(s,y,col(j),lines.length===1));
  for(const [k,m] of marks){
   const a=X(k),b=y(lines[m][k]);
   add(`<circle cx="${a}" cy="${b}" r="4" fill="var(--surface)" stroke="${col(m)}" stroke-width="2.5"/>`)
  }
  axis(days,tick)
 },readout)
}

const chapter=(id,name,m,d)=>`<div class="deck"><h2><span>0${id}</span>${name}</h2><small><a href="${service(m)}" target="_blank" rel="noopener">${m.city} · ${m.name}</a>　${stamp(d)} 기준</small></div>`;
function marketDesk(i,m){
 const S=samples,date=S.dates[i];
 const labels=i?['브리핑','실적','섹터','ETF','옵션','반도체','FOMC','장세 신호']:['브리핑','실적','신용','외국인','반도체','수출','FOMC','장세 신호'];
 const topics=$('.topics'),left=$('.commentary'),right=$('.evidence'),grid=left.parentElement;
 topics.innerHTML=labels.map((t,k)=>`<button data-topic="${k}">${t}</button>`).join('');
 let topic=!i&&location.hash==='#credit'?2:0,settings={};
 function pick(group,names,key,initial=0){
  settings[key]??=initial;
  return tabSet(group,names,settings[key],'data-'+key)
 }
 function note(head,body,tail='',tools=''){
  left.innerHTML=`${tools}<h3>${head}</h3>${body?`<p class="lede">${body}</p>`:''}${tail}`;
 }
 function pane(name,tools,inside,source){
  right.innerHTML=`<div class="vizHead"><h4>${name}</h4>${tools}</div>${inside}<div class="origin">${source}</div>`
 }
 function time(d){$('.researchTop').innerHTML=chapter(1,'시장 리서치',m,d)}
 function delta(prices){return prices.map(v=>100*(v/prices[0]-1))}
 function compare(title,tools,days,lines,names,fmt,foot,tick=md,marks=[]){
  pane(title,tools,`<div class="scrub"></div>${chartBox(title+' 시점 선택')}`,foot);
  curves(right.querySelector('.lensGraph'),days,lines,fmt,j=>{
   const text=names.map((n,t)=>keyLine(t,n+' '+fmt(lines[t][j]))).join('');
   const probe=right.querySelector('.scrub');
   probe.innerHTML=`<time>${tick(days[j])}</time>${text}`;
   return probe.innerText
  },tick,marks)
 }
 function rank(title,tools,rows,unit,foot,n=1){
  const max=Math.max(...rows.map(r=>Math.abs(r[1])),.001);
  pane(title,tools,`<div class="rankList">${rows.map(([name,v])=>`<div class="${tone(v)}"><span>${name}</span><div><i style="width:${50*Math.abs(v)/max}%"></i></div><b>${signed(v,n)}${unit}</b></div>`).join('')}</div>`,foot)
 }
 function brief(){
  const options=pick('브리핑 선택',['마감','모닝'],'issue');
  const am=settings.issue;
  if(i&&am){
   const {day,n,up,down,prices}=S.morning;
   time(day);
   note(up===down?'장전 등락 종목 수 동일':(up>down?'상승':'하락')+' 종목이 더 많은<br>미국 장전 시장',
    '집계한 '+dec(n,0)+'개 종목 중 '+dec(n-up-down,0)+'개는 보합입니다.',
    splitBar('장전 등락 종목',up,down),options);
   rank('장전 ETF 등락률','',['SPY','QQQ','IWM'].map((t,j)=>[t,prices[j]]),'%','장전 시세 · 전일 종가 대비',2);return
  }
  const rows=S.indices[i].slice(am*2,am*2+2);
  const names=i?['S&P 500 · SPY','나스닥 100 · QQQ']:am?['나스닥','필라델피아 반도체']:m.indices;
  const short=i?['SPY','QQQ']:am?['나스닥','반도체 지수']:names;
  const direction=v=>v>0?'상승':v<0?'하락':'보합';
  const gap=Math.abs(rows[1].pct-rows[0].pct);
  const head=short[0]+' '+direction(rows[0].pct)+',<br>'+short[1]+' '+direction(rows[1].pct);
  time(rows[0].date);
  note(head,'전일 대비 등락률 차이는 '+dec(gap,2)+'%p입니다.',
   `<div class="pairRows">${rows.map((r,k)=>quoteLine(names[k],(i?'$':'')+dec(r.value,2),rateLabel(r.pct,2),k)).join('')}</div>`,options);
  const series=rows.map(r=>delta(r.spark)),calendar=S.indexDays[i||am];
  // During a split release the US calendar may be one session ahead of the Korean morning report.
  const same=calendar.at(-1)===rows[0].date;
  const days=same?calendar:series[0].map((_,j)=>j===29?md(rows[0].date):(29-j)+'일 전');
  compare('최근 30거래일 누적 등락률','',days,series,names.map(n=>n.split(' · ').at(-1)),v=>rateLabel(v),
    (am?'미국 '+md(rows[0].date)+' 마감 · ':'')+'첫 거래일 종가 기준'+(same?'':' · 거래일 단위'),same?md:d=>d);
 }
 function margin(){
  const c=S.credit;
  time(c.days.at(-1));
  const range=pick('비교 기간',['15일','60일','120일','전체'],'span');
  const count=[16,61,121,c.days.length][settings.span],days=c.days.slice(-count);
  const switcher=pick('비교할 지표',['증가율','잔고','시총 대비','지수'],'metric');
  const names=['코스피','코스닥'];
  const balances=c.markets.map(v=>v.credit.slice(-count));
  const total=k=>balances[0].at(k)+balances[1].at(k);
  const change=total(-1)-total(0);
  const marks=[];
  c.markets.forEach(({drop},m)=>drop.forEach(r=>{const k=r.i-c.days.length+count;if(k>=0)marks.push([k,m])}));
  const mode=settings.metric;
  const series=[balances.map(delta),balances,c.markets.map(v=>v.ratio.slice(-count)),c.markets.map(v=>delta(v.idx.slice(-count)))][mode];
  const showDay=d=>count>125?d.slice(2,4)+'.'+md(d):md(d);
  const gap=delta(balances[1]).at(-1)-delta(balances[0]).at(-1);
  note('신용융자 잔고', '',`<div class="mainQuote">${dec(total(-1),2)}<small>조 원</small></div>
   <p class="changeLine">${count-1}거래일간 <b class="${tone(change)}">${signed(change,2)}조 원</b></p>
   <div class="pairRows">${balances.map((a,k)=>quoteLine(names[k],dec(a.at(-1),3)+'조',rateLabel(delta(a).at(-1)),k)).join('')}</div>
   <p class="dataNote">${gap>=0?"코스닥":"코스피"} 신용 잔고 증가율이 ${dec(Math.abs(gap))}%p 더 높습니다.</p>`,switcher);
  compare(['신용 잔고 증가율','시장별 잔고','시가총액 대비 신용 잔고','지수 등락률'][mode],range,days,series,names,mode===1?n=>dec(n,3)+'조':mode===2?n=>dec(n,2)+'%':n=>rateLabel(n),`${showDay(days[0])} – ${showDay(days.at(-1))} · ${mode===1?'단위 조 원':mode===2?'잔고 / 시가총액':'첫 거래일 대비'}${marks.length&&mode<2?' · 원 표시는 신용 잔고가 하루 3% 이상 줄어든 날':''}`,showDay,mode>=2?[]:marks)
 }
 function foreign(){
  const f=S.flow,tools=pick('매매 주체',['외국인','기관','개인'],'actor');
  const ranges=pick('누적 기간',['5일','20일','60일'],'span',1),n=[5,20,60][settings.span];
  const a=f[['frgn','inst','ind'][settings.actor]];
  const sum=a.map(v=>{let acc=0;return v.slice(-n).map(x=>acc+=x)});
  const who=['외국인','기관','개인'][settings.actor];
  time(f.days.at(-1));
  note(who+' 순매수','',`<div class="pairRows">${a.map((v,k)=>quoteLine(m.indices[k],signed(v.at(-1),0)+'억',v.at(-1)<0?'순매도':'순매수',k)).join('')}</div><p class="dataNote">${md(f.days.at(-1))} 하루 기준 · 단위 억 원</p>`,tools);
  compare(n+'일 누적 순매수',ranges,f.days.slice(-n),sum,m.indices,n=>signed(n,0)+'억','선택 기간의 순매수액 합계 · 단위 억 원')
 }
 function chips(){
  const chips=S.chips[i],keys=Object.keys(chips);
  const names=['DDR5','B300','B200','H200','RTX PRO 6000'].filter(k=>keys.includes(k));
  const tools=pick('반도체 지표',names,'chip'),k=names[settings.chip],data=chips[k],v=data.at(-1)[1];
  time(data.at(-1)[0]);
  note(k==='DDR5'?'DDR5 현물가':k+' 임대료','',`<div class="mainQuote">$${dec(v,2)}</div><p class="changeLine">직전 관측 대비 ${rateLabel((v/data.at(-2)[1]-1)*100,2)}</p><p class="dataNote">${k==='DDR5'?'16Gb 4800/5600 세션 평균':'GPU 한 대의 시간당 최저 지역 임대료'}</p>`);
  pane('메모리와 GPU',tools,`<div class="scrub"></div>${chartBox('가격 조회')}`,'최근 '+data.length+'개 관측값 · 달러');
  curves(right.querySelector('.lensGraph'),data.map(r=>r[0]),[data.map(r=>r[1])],v=>'$'+dec(v,2),j=>{const t=stamp(data[j][0])+'　$'+dec(data[j][1],3);right.querySelector('.scrub').textContent=t;return t})
 }
 function exportsPanel(){
  const p=S.partial;time(p.pub);
  note('수출액 중 반도체 비중','',`<div class="mainQuote">${dec(p.semi/p.exp*100)}%</div><p class="changeLine">${+p.ym.slice(4)}월 ${p.days} 잠정치</p><div class="pairRows">${quoteLine('전체 수출',dec(p.exp/100,1)+'억 달러',rateLabel(p.exp_yoy))}${quoteLine('반도체',dec(p.semi/100,1)+'억 달러',rateLabel(p.semi_yoy),1)}</div><p class="dataNote">증감률은 전년 동기 대비</p>`);
  compare('월별 수출액','',S.exports.map(r=>r[0]),[1,2].map(k=>S.exports.map(r=>r[k]/100)),['전체','반도체'],v=>dec(v,0)+'억','월간 확정치 · 달러 · 당월 잠정치 제외',m=>m.slice(2,4)+'.'+m.slice(4))
 }
 function fed(){
  const a=S.rates,r=a[0];time(S.fed);
  note('다음 FOMC 금리 인상 확률','',`<div class="mainQuote">${dec(r.hike)}%</div><p class="changeLine">${stamp(r.end)} 회의 · 일주일 전 ${dec(r.hike_wk)}%</p><p class="lede">연방기금 선물 가격에 반영된 시장의 기대입니다. 실제 금리 결정과 다를 수 있습니다.</p>`);
  compare('회의별 예상 금리','',a.map(r=>r.end),['rate','rate_wk'].map(k=>a.map(r=>r[k])),['이번 주','지난주'],v=>dec(v,2)+'%','30일 연방기금 선물 기준')
 }
 function earnings(){
  const quarter=q=>q.slice(0,4)+'년 '+q.at(-1)+'분기';
  const period=quarter(S.quarters[i]);
  time(S.earnDay[i]);
  const [n,up]=S.earnCount[i],options=pick('실적 비교',i?['전년 동기','직전 분기']:S.comparison.map(q=>q.at(-1)+'분기'),'earn',i?0:1);
  note('영업이익이 늘어난 종목','',`<div class="mainQuote">${up}개<small> / ${n}개</small></div><p class="changeLine">${period} · 전년 동기 대비</p><div class="profitMeter"><i style="width:${up/n*100}%"></i></div><p class="dataNote">${m.name} 분석 종목 중 전년 실적과 비교 가능한 종목 기준</p>`);
  rank('영업이익 증감률',options,S.earnings[i].map(row=>[row[0],row[settings.earn+1]]),'%',i?period+' · 선택한 기간 대비':quarter(S.comparison[settings.earn])+' · 직전 분기 대비',i?2:1)
 }
 function sector(){
  const a=S.sectors;time(S.sectorDay);
  note('업종별 등락률','',`<div class="mainQuote">${dec(a[0][1]-a.at(-1)[1],2)}<small>%p</small></div><p class="changeLine">${a[0][0]}와 ${a.at(-1)[0]}의 하루 등락률 차이</p>`);
  rank('미국 11개 업종','',a,'%','분석 대상 종목 동일 가중 · 전일 대비',2)
 }
 function funds(){
  const tools=pick('보유 변동 기간',['하루','1주','1개월'],'fund');
  const f=S.funds[settings.fund];time(S.etfDate);
  note('ETF 보유 종목 변화',f.n+'개 ETF가 보유량을 늘리거나 줄인 종목을 추정 금액순으로 비교합니다.',`<p class="dataNote">${stamp(f.base)} 대비 · 백만 달러</p>`);
  rank('보유 변동 추정액',tools,f.values.map(([t,v])=>[t,v/1e6]),'','증가·감소 상위 각 4종목')
 }
 function options(){
  const o=S.options,tools=pick('옵션 만기',['최근 만기','30일'],'expiry'),q=o.views[settings.expiry];
  time(o.d);
  note('S&P 500 옵션','',`<div class="mainQuote">${dec(o.s,2)}</div><p class="changeLine">지수 종가 · 과거 사례</p><div class="pairRows">${quoteLine('콜 집중',dec(q.cw,0),'',0)}${quoteLine('풋 집중',dec(q.pw,0),'',1)}</div>`);
  const a=q.r.slice().reverse();
  compare('행사가별 감마',tools,a.map(r=>r[0]),[1,2].map(k=>a.map(r=>r[k]/1e8)),['콜','풋'],v=>signed(v,1)+'억',md(o.ev)+' 만기부터 '+q.ne+'개 만기 · 단위 억 달러',v=>dec(v,0))
 }
 function render(key){
  clearPlot('market');time(date);
  const terminal=labels[topic]==='장세 신호';
  for(const el of [left,right])el.hidden=terminal;
  $('.terminal').hidden=!terminal;
  grid.classList.toggle('signals',terminal);
  left.innerHTML='';right.innerHTML='';
  if(terminal){time(historyData[i*2].at(-1)[0]);left.hidden=false;note('이동평균선 아래에 있는 종목','20일선과 200일선 아래에 있는 종목 비율을 거래일별로 비교합니다.')}
  else ({'브리핑':brief,'신용':margin,'외국인':foreign,'실적':earnings,'수출':exportsPanel,'FOMC':fed,'반도체':chips,'섹터':sector,'ETF':funds,'옵션':options})[labels[topic]]();
  grid.querySelectorAll('.switches button').forEach(b=>b.onclick=()=>{
   const name=Object.keys(b.dataset)[0];
   settings[name]=+b.dataset[name];render(name)
  });
  if(key)grid.querySelector('[data-'+key+'][aria-pressed=true]')?.focus({preventScroll:true})
 }
 all('[data-topic]').forEach((el,j)=>el.onclick=()=>{
  topic=j;settings={};all('[data-topic]').forEach((b,k)=>b.setAttribute('aria-pressed',j===k));render()
 });
 all('[data-topic]').forEach((b,k)=>b.setAttribute('aria-pressed',k===topic));
 render()
}

// The vertical scale uses the same reference price for both percentage legs.
// Labels move independently of their price marks when two levels are close.
function priceLadder(root,stock,fmt,ref){
 const [low,high,eq,from,to]=stock.zone;
 const {target,stop,entry,ma,zones,time}=stock.plan;
 const green='#55e2b4',red='#ff8c90',amber='#ffd074',white='#f6fbff',ink='#b4c9e1',blue='#7abaff';
 const svg=root.querySelector('svg');
 clearPlot('stock');
 function draw(){
  if(!root.isConnected){if(plotOwners.get('stock')===observer)clearPlot('stock');return}
  const W=root.clientWidth,H=root.clientHeight;
  if(!W||!H)return;
  const narrow=W<485,small=W<333;
  const fs=Math.min(18,Math.max(11,Math.min(14,W/28.5),W/43));
  const bx=Math.round(W*(narrow?.305:.33)),bw=Math.round(W*(narrow?.19:.194)),ex=bx+bw;
  const left=bx-(narrow?9:20),right=ex+(narrow?12:22),rail=W-fs*2.24;
  const min=Math.min(low,stop,ref,entry??ref,...zones.map(z=>z[1]));
  const max=Math.max(high,target,ref,entry??ref,...zones.map(z=>z[2]));
  const pad=fs*1.7;
  const Y=v=>pad+(max-v)/(max-min)*(H-2*pad);
  const label=(x,y,txt,anchor,fill=ink,weight=550,size=fs,attr='')=>
   `<text x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="central" font-size="${size}" fill="${fill}" font-weight="${weight}" stroke="none" ${attr}>${txt}</text>`;
  const path=(d,c,width=1,dash='')=>`<path d="${d}" stroke="${c}" stroke-width="${width}" stroke-dasharray="${dash||'none'}" fill="none"/>`;
  const bar=(a,b,c,attrs='')=>`<rect x="${bx}" y="${Y(a)}" width="${bw}" height="${Y(b)-Y(a)}" fill="${c}" stroke="none" ${attrs}/>`;
  let art=bar(high,eq,'#42232f')+bar(eq,low,'#123c36')+bar(to,from,'#226055');
  const L=[],R=[],cuts=[];
  for(const [kind,lo,hi] of zones){
   const type=kind==='오더블록'?'OB':kind;
   const pair=fmt(lo)+'~'+fmt(hi);
   const rows=!narrow&&pair.length<=15?[type+' '+pair]:pair.length<14?[type,pair]:[type,fmt(lo)+'~',fmt(hi)];
   L.push({y:Y((lo+hi)/2),rows,c:blue});
   art+=`<rect x="${bx+3}" y="${Y(hi)}" width="${bw-6}" height="${Y(lo)-Y(hi)}" fill="#529efc" fill-opacity=".16" stroke="#61aafc" stroke-dasharray="4 3" stroke-width="1.3"/>`
  }
  for(const [name,v] of [['고점',high],['EQ',eq],['저점',low]]){
   const y=Y(v);
   L.push({y,rows:[name+' '+fmt(v)],c:ink});
   if(name==='EQ')art+=path(`M${bx} ${y}H${ex}`,ink,1,'3 4')
  }
  function level(key,v,c,bold=false,dashed=false){
   if(!Number.isFinite(v))return;
   const y=Y(v);
   const title=key+' '+fmt(v);
   R.push({y,rows:[title],c,bold});
   cuts.push(y);
   art+=path(`M${bx-(bold?7:3)} ${y}H${ex+5}`,c,bold?2.7:1.4,dashed?'3 3':'');
   if(bold)art+=`<circle cx="${ex+5}" cy="${y}" r="${fs*.32}" fill="${c}" stroke="none"/>`
  }
  for(const [n,v] of Object.entries(ma)){
   if(v>=min&&v<=max)level('MA'+n,v,'#9db4d0',false,true)
  }
  level('목표',target,green,true);
  level('손절',stop,red,true);
  if(entry!==ref)level('진입',entry,amber);
  level(time?'현재가':entry===ref?'종가·진입':'종가',ref,white,true);
  function place(items,isLeft){
   const space=fs*1.16;
   const anchor=isLeft?'end':'start',x=isLeft?left:right;
   items.sort((a,b)=>a.y-b.y);
   let pos=1;
   items.forEach(it=>{
    it.h=it.rows.length*space;it.at=Math.max(it.y,pos+it.h/2);
    pos=it.at+it.h/2+fs*.33
   });
   pos=H-1;
   for(let k=items.length-1;k>=0;k--){
    const it=items[k];it.at=Math.min(it.at,pos-it.h/2);pos=it.at-it.h/2-fs*.33
   }
   for(const {y,at,rows,c,bold} of items){
    if(isLeft||Math.abs(y-at)>1){
     const a=isLeft?bx:ex+5,b=isLeft?x+3:x-3;
     art+=path(`M${a} ${y}L${b} ${at}`,c,.85)
    }
    rows.forEach((txt,j)=>{
     const size=Math.min(fs,(isLeft?left:rail-fs*1.82-right)/(txt.length*.58+(txt.includes('종가·')?1.6:txt.search(/[가-힣]/)>=0?.8:0)));
     art+=label(x,at+(j-(rows.length-1)/2)*space,txt,anchor,c,bold?800:c===amber?730:560,size)
    })
   }
  }
  place(L,true);place(R,false);
  function zone(name,a,b,color){
   const y0=Y(a),y1=Y(b),center=(y0+y1)/2;
   const edges=[y0,...cuts.filter(y=>y>y0&&y<y1).sort((x,y)=>x-y),y1];
   let best=center,room=0;
   for(let k=1;k<edges.length;k++){
    const height=edges[k]-edges[k-1];
    if(height>room){room=height;best=(edges[k]+edges[k-1])/2}
   }
   const size=Math.min(fs*.93,bw/5.35);
   if(room>size*1.16)art+=label(bx+bw/2,best,name,'middle',color,740,size,'style="paint-order:stroke;stroke:'+(name==='프리미엄'?'#42232f':name==='OTE'?'#226055':'#123c36')+';stroke-width:2.5"');
   else if(name==='OTE')art+=label(bx+bw/2,center,name,'middle',white,770,size,'style="paint-order:stroke;stroke:#204e50;stroke-width:3"')
  }
  zone('프리미엄',high,eq,'#ffa9ab');zone('디스카운트',from,low,'#87e6c9');zone('OTE',to,from,'#9bf0dc');
  for(const [v,c] of [[target,green],[stop,red]]){
   const y=Y(v),r=Y(ref);
   art+=path(`M${rail} ${y}V${r}`,c,1.7,'3 4');
   const value=rateLabel(100*(v/ref-1));
   art+=label(rail,(y+r)/2,value,'middle',c,820,fs*(small?.92:1),'style="stroke:var(--surface);paint-order:stroke;stroke-width:6"')
  }
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  svg.innerHTML=art
 }
 const observer=new ResizeObserver(draw);
 plotOwners.set('stock',observer);observer.observe(root);draw()
}
function instrumentDesk(i,m){
 const lastCode=i?'BMRN':'080220';
 const batch=samples.stocks[i].slice().sort((a,b)=>Number(a.code===lastCode)-Number(b.code===lastCode));
 const price=(n,unit=true)=>i?'$'+dec(n,2):dec(n,0)+(unit?'원':'');
 const fmt=n=>dec(n,i?2:0);
 let which=0,tool=location.hash==='#kdj'?0:1,chart=0;
 $('.method').innerHTML=`<div class="desk">${chapter(2,'종목 분석',m,batch[0].days.at(-1))}
  <div class="controls">${tabSet('종목 선택',batch.map(s=>s.name),which,'data-equity')}${tabSet('분석 기법',['L2 KDJ','ICT 트레이딩'],tool,'data-tool')}</div>
  <div class="technical"></div></div>`;
 const host=$('.technical');
 const trend=t=>({bearish:'하락',bullish:'상승',neutral:'중립'})[t]||'자료 없음';
 function paintChart(){
  const s=batch[which],close=s.price.at(-1),diff=close-s.price.at(-2);
  $('.method .deck').outerHTML=chapter(2,'종목 분석',m,s.days.at(-1));
  const [lo,hi,eq,lower,upper]=s.zone;
  const showMap=tool&&!chart,pl=s.plan,quoted=showMap&&pl.time;
  const ref=quoted?pl.quote:close;
  const base=quoted?'현재가':'종가';
  const flags=[...s.b,...s.s].sort((a,b)=>a-b);
  const last=flags.at(-1),kind=s.b.includes(last)?'B':'S';
  const band=ref<lower?'하단보다 '+price(lower-ref)+' 아래':ref>upper?'상단보다 '+price(ref-upper)+' 위':'구간 안';
  const pos=Math.max(0,Math.min(100,100*(ref-lo)/(hi-lo)));
  const dates=s.days.slice(tool?-15:-60);
  const stats=tool?
   `<div class="indicator"><span>되돌림 구간 · OTE <b>${base} · ${band}</b></span><strong>${price(lower,false)} – ${price(upper)}</strong>
    ${showMap?'':`<div class="zoneRule" aria-hidden="true"><i style="left:${pos}%"></i></div>
    <div class="extremes"><span>저점 ${price(lo)}</span><span>고점 ${price(hi)}</span></div>`}</div>
    <dl class="metrics">${stat('가격 위치',ref<eq?'디스카운트':'프리미엄')}${stat('ICT 등급',s.grade)}${stat('일봉 구조',trend(s.daily))}${s.h4?stat('4시간봉 구조',trend(s.h4)):''}</dl>`:
   `<div class="indicator"><span>L2 KDJ · 일봉 <b>18 · 4 · 4</b></span><dl class="kdjValues">${stat('J',dec(s.j.at(-1)))}${stat('K',dec(s.k))}${stat('D',dec(s.d))}</dl></div>
    <dl class="metrics">${stat('최근 신호',last==null?'60일 내 없음':md(s.days[last])+'　'+kind)}${stat('38일 최저가',price(s.low38))}${stat('거래량 / 20일 평균',dec(s.vol,2)+'배')}</dl>`;
  const priceLine=quoted?`<div class="daily">${pl.time} 시세 <span>정규장 종가 ${price(close)}</span></div>`:
   `<div class="daily ${tone(diff)}">${signed(diff,i?2:0)} (${rateLabel(diff/s.price.at(-2)*100,2)}) <span>전일 대비</span></div>`;
  const mapControls=tool?tabSet('차트 선택',['가격 지도','일봉'],chart,'data-view'):'';
  const explanation=pl.derived?'스윙 저점과 고점으로 추정한 목표·손절 예시입니다.':(quoted?pl.time+' 시세':'기준일 종가')+' 대비 목표·손절까지의 등락률입니다.';
  host.innerHTML=`<div class="security">
   <h3>${s.name} <small>${s.code}</small></h3>
   <div class="mainQuote">${price(ref)}</div>
   ${priceLine}
   ${stats}${mapControls}</div>
   <div class="chartShelf">
    ${showMap?`<div class="levelMap"><svg role="img" aria-label="${s.name} ICT 가격 지도 · ${base} ${price(ref)}${pl.entry?' · 진입 '+price(pl.entry):''} · 목표 ${price(pl.target)} · 손절 ${price(pl.stop)}"></svg></div>
    <p class="origin mapNote">${explanation}</p>`:`<div class="chartLabels">${tool?keyLine(2,'되돌림 구간')+'<span class="dashed">중간값</span>':keyLine(0,'종가')+keyLine(1,'J선')+keyLine(2,'38일 저점 지표')}</div>
    <div class="scrub"></div>
    ${chartBox(s.name+' '+(tool?'시가·고가·저가·종가':'종가와 J값')+' 거래일 선택',tool?'stockGraph ohlc':'stockGraph')}
    <p class="origin">${tool?'최근 15거래일 · 금색 띠는 고점에서 상승폭의 62~79%를 되돌린 구간입니다.':'B는 J선이 0을 위로, S는 100을 아래로 통과한 날입니다.'}</p>
   `}</div>`;
  host.querySelectorAll('[data-view]').forEach((b,k)=>b.onclick=()=>{
   chart=k;paintChart();host.querySelector('[data-view][aria-pressed=true]').focus({preventScroll:true})
  });
  if(showMap){priceLadder(host.querySelector('.levelMap'),s,fmt,ref);return}
  const cursor=host.querySelector('.scrub');
  plotAt('stock',host.querySelector('.stockGraph'),dates.length,({add,X,margin,right,bottom,small,scale,axis,label,trace,line,dx,priceAt})=>{
   axis(dates,md);
   if(!tool){
    const top=Math.round(bottom*.5);
    const y=scale(s.price,fmt,9,top-5,2);
    trace(s.price,y,col(0));
    const max=Math.max(...s.j,100),min=Math.min(...s.j,0),amp=Math.max(1,...s.w);
    const osc=v=>bottom-6-(v-min)*(bottom-top-32)/(max-min);
    [0,100].forEach(v=>add(line(margin,osc(v),right,osc(v),'#6e89a6',1,'stroke-dasharray="4 4"')+label(right+10,osc(v)+4,v)));
    s.w.forEach((v,k)=>{if(v>0)add(line(X(k),bottom,X(k),bottom-v/amp*(bottom-top-29),col(2),Math.max(1.8,dx*.4),'opacity=".75"'))});
    trace(s.j,osc,col(1));
    const badges=[];
    flags.forEach(k=>{
     const buy=s.b.includes(k),x=X(k),color=buy?'#58dfba':'#ff9088',Y=y(s.price[k]);
     const r=small?7.4:10;
     const direction=Y<32?1:-1;
     const pos=[direction,-direction,2*direction,-2*direction,3*direction,-3*direction].map(v=>Y+v*(r+11)).find(p=>p>=r+1&&p<=top+2&&badges.every(([a,b])=>Math.hypot(x-a,p-b)>r*2+2))??Y+direction*20;
     badges.push([x,pos]);
     add(line(x,top+9,x,bottom,color,1,'opacity=".42" stroke-dasharray="3 4"')+line(x,Y,x,pos,color,1.5)+
     `<circle cx="${x}" cy="${Y}" r="3.5" fill="${color}"/><circle cx="${x}" cy="${pos}" r="${r}" fill="${color}"/>`+label(x,pos+(small?3.3:4),buy?'B':'S','#0c1b2d','middle',840));
    })
   }else{
    const y=scale([...s.candles.flat(),lower,upper,eq],fmt,10,bottom,small?4:5);
    add(`<rect x="${margin}" width="${right-margin}" y="${y(upper)}" height="${y(lower)-y(upper)}" fill="#f2b339" fill-opacity=".18" stroke="none"/>`);
    [lower,upper].forEach(v=>add(line(margin,y(v),right,y(v),col(2),1,'opacity=".85"')));
    add(line(margin,y(eq),right,y(eq),'#e4ecfc',1.2,'stroke-dasharray="5 4"'));
    priceAt(k=>{
     const [o,,,c]=s.candles[k];
     return [fmt(c),y(c),o===c?'#dfebfb':o<c?'#ff938d':'#87caff']
    });
    s.candles.forEach(([o,h,l,c],k)=>{
     const ink=o===c?'#dfebfb':o<c?'#ff837d':'#70b6ff',x=X(k);
     add(line(x,y(h),x,y(l),ink,1.5)+`<rect x="${x-dx*.27}" y="${Math.min(y(o),y(c))}" width="${dx*.54}" height="${Math.max(1.5,Math.abs(y(o)-y(c)))}" fill="${ink}" stroke="none"/>`)
    });
   }
  },j=>{
   const values=tool?s.candles[j].map((n,k)=>['시가','고가','저가','종가'][k]+' '+fmt(n)):['종가 '+price(s.price[j]),'J '+dec(s.j[j])+(flags.includes(j)?(s.b.includes(j)?' · B':' · S'):'')];
   cursor.innerHTML=`<time>${md(dates[j])}</time>${values.map(v=>'<span>'+v+'</span>').join('')}`;
   return stamp(dates[j])+' '+values.join(', ')
  })
 }
 for(const [attr,set] of [['equity',k=>which=k],['tool',k=>{tool=k;chart=0}]]){
  const buttons=all('[data-'+attr+']');
  buttons.forEach((b,k)=>b.onclick=()=>{
   set(k);buttons.forEach((a,j)=>a.setAttribute('aria-pressed',j===k));paintChart()
  })
 }
 paintChart();
 const hash=location.hash;
 const section={'#ict':'.method','#kdj':'.method','#credit':'.research'}[hash];
 if(!i&&section){
  const el=$(section);
  document.fonts.ready.then(()=>requestAnimationFrame(()=>{
   if(el.isConnected&&location.hash===hash)el.scrollIntoView({block:'start',behavior:'instant'})
  }))
 }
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
 const date=stamp(samples.lab[i].days.at(-1));
 const ends=samples.paper[i].filter(Boolean).map(r=>stamp(r.end)).sort();
 const recordDate=ends.length?ends.at(-1):stamp(samples.dates[i]);
 const buttons=(arr,attr)=>arr.map(([label],k)=>`<button ${attr}="${k}" aria-pressed="false">${label}</button>`).join('');
 const press=(selector,k)=>all(selector).forEach((el,j)=>el.setAttribute('aria-pressed',j===k));
 marketDesk(i,m);
 instrumentDesk(i,m);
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
 $('.record').innerHTML=`<div class="desk">${topLine(4,'전략별 운용 기록',m,recordDate)}
 <div class="reading"><div><h3>종목을 고른 기준과<br>그 후의 성적표</h3>
 <p>${m.strategies.length}가지 전략의 선정 기준을 펼쳐 보세요. 모의 기록이 있으면 시장 대비 수익률과 최대 낙폭도 함께 표시합니다.</p>
 <a class="action" href="${service(m)}" target="_blank" rel="noopener">오늘 최고의 ${m.name} 바로가기</a></div>
 <div class="strategies">${m.strategies.map((name,j)=>{
 const a=samples.paper[i][j];
 return `<details name="strategy" ${j===1?'open':''}><summary>${name}<i></i></summary><p>${m.notes[j]}</p>
 ${a?`<small>기본 규칙 모의 추종　${stamp(a.start)} — ${stamp(a.end)}</small>
 <div class="result">${[['누적 수익률',a.ret],['시장 대비',a.ex_ret],['최대 낙폭',a.mdd]].map(([title,v],z)=>`<span>${title}<b class="${tone(v)}">${pct(v,z===1?'%p':'%')}</b></span>`).join('')}</div>`:''}</details>`}).join('')}</div></div></div>`;
}
