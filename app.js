(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const fmt=(n,d=2)=>Number(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const money=n=>(n<0?'−':'')+'$'+fmt(Math.abs(n),2);
let coreScanDone=false,coreScanBusy=false;
const state={balance:10000,positions:[],history:[],signals:[],candles:[],analysis:null,prices:{},source:'--',charts:{},series:{},symbol:'BTCUSDT',interval:'15m',tradeSide:'LONG',lastSignalKey:'',priceLines:{}};
const STORAGE='club91_v2_demo';
try{const saved=JSON.parse(localStorage.getItem(STORAGE)||'{}');state.balance=Number(saved.balance??10000);state.positions=Array.isArray(saved.positions)?saved.positions:[];state.history=Array.isArray(saved.history)?saved.history:[];state.signals=Array.isArray(saved.signals)?saved.signals:[]}catch{}
const save=()=>{try{localStorage.setItem(STORAGE,JSON.stringify({balance:state.balance,positions:state.positions,history:state.history,signals:state.signals}))}catch{}};
function toast(message){const el=$('#toast');if(!el)return;el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2600)}
function text(id,value){const el=$(id);if(el)el.textContent=value}
function price(n){return Number(n)>100?fmt(n,2):fmt(n,4)}
const labels={overview:'Обзор',terminal:'Терминал',core:'AI Core',intelligence:'Интеллект рынка',journal:'Журнал сигналов',performance:'Результаты',academy:'Академия',lab:'Strategy Lab'};
let currentPage='overview';
function navigate(page,animate=true){if(!labels[page])return;const old=$('.page.active');if(old&&old.id!=='page-'+page&&animate){const overlay=$('#transitionScreen');overlay?.classList.add('active');setTimeout(()=>overlay?.classList.remove('active'),360)}$$('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+page));$$('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.page===page));text('#pageTitle',labels[page]);currentPage=page;if(page==='terminal'){drawChart('terminalChart');renderPositions('#terminalPositions')}if(page==='overview'){drawChart('overviewChart');renderOverviewPositions()}if(page==='journal')renderJournal();if(page==='performance')renderPerformance();if(page==='core'){if(!coreScanDone)resetCoreScan();else paintCore();}if(page==='intelligence')paintIntelligence();if(page==='lab')paintLabStatus();if(location.hash!=='#'+page)history.replaceState(null,'','#'+page)}
$$('.nav-link').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.page)));
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.go)));
const initialRoute=location.hash.slice(1);if(labels[initialRoute])navigate(initialRoute,false);const brand=$('.brand');brand?.addEventListener('click',e=>{e.preventDefault();navigate('overview')});
const welcomeScreen=$('#welcomeScreen'),welcomeGreeting=$('#welcomeGreeting'),welcomeMotto=$('#welcomeMotto'),royalRings=$('#royalRings');
function splitWelcomeLetters(el){
 if(!el||el.dataset.split==='1')return;
 const walk=node=>{
  [...node.childNodes].forEach(child=>{
   if(child.nodeType===3){
    const frag=document.createDocumentFragment();
    [...child.textContent].forEach(char=>{if(char===' '){frag.append(document.createTextNode(' '));return}const span=document.createElement('span');span.className='welcome-letter';span.textContent=char;frag.append(span)});
    child.replaceWith(frag);
   }else if(child.nodeType===1)walk(child);
  });
 };
 walk(el);el.dataset.split='1';
}
if(welcomeScreen&&welcomeGreeting&&welcomeMotto&&royalRings){
 royalRings.querySelectorAll('.ring').forEach((ring,index)=>ring.style.setProperty('--ring-index',index));
 splitWelcomeLetters(welcomeGreeting);splitWelcomeLetters(welcomeMotto.querySelector('h1'));
 setTimeout(()=>welcomeScreen.classList.add('sequence-start'),350);
 setTimeout(()=>welcomeScreen.classList.add('greeting-show'),3300);
 setTimeout(()=>{
  welcomeGreeting.classList.add('evaporating');
  welcomeGreeting.querySelectorAll('.welcome-letter').forEach((letter,index)=>letter.style.setProperty('--letter-index',index));
  setTimeout(()=>{
   welcomeGreeting.hidden=true;
   welcomeScreen.classList.add('motto-show');
   welcomeMotto.querySelectorAll('.welcome-letter').forEach((letter,index)=>letter.style.setProperty('--letter-index',index));
  },1050);
 },6500);
}
$('#welcomeEnter')?.addEventListener('click',(event)=>{event.preventDefault();const screen=$('#welcomeScreen');if(!screen)return;screen.classList.add('exit');setTimeout(()=>{screen.remove();document.body.classList.add('club-entered')},780)});
$('#mobileMenu')?.addEventListener('click',()=>$('#sidebar')?.classList.toggle('open'));
function ema(values,period){if(!values.length)return[];const k=2/(period+1);let v=values[0];return values.map((x,i)=>{v=i?x*k+v*(1-k):x;return v})}
function rsi(values,period=14){if(values.length<=period)return 50;let gain=0,loss=0;for(let i=values.length-period;i<values.length;i++){const diff=values[i]-values[i-1];if(diff>0)gain+=diff;else loss-=diff}if(loss===0)return 100;if(gain===0)return 0;return 100-100/(1+(gain/period)/(loss/period))}
function compute(c,fast=20,slow=50,threshold=55){const close=c.map(x=>x.close),eFast=ema(close,fast),eSlow=ema(close,slow),rv=rsi(close),last=close.at(-1),atr=c.slice(-14).reduce((s,x)=>s+x.high-x.low,0)/Math.min(14,c.length);const trend=eFast.at(-1)>eSlow.at(-1)?1:-1,momentum=rv>threshold?1:rv<(100-threshold)?-1:0;let score=Math.max(0,Math.min(100,Math.round(50+trend*20+momentum*12)));const decision=score>=68?'LONG':score<=32?'SHORT':'WAIT';const distance=Math.max(atr*1.5,last*.003);return{last,e20:eFast.at(-1),e50:eSlow.at(-1),rsi:rv,atr,score,decision,entry:last,stop:decision==='SHORT'?last+distance:last-distance,take:decision==='SHORT'?last-distance*2:last+distance*2,trend,momentum}}
const intervalMap={'15m':'15m','1h':'1H','4h':'4H','1d':'1D'};
async function fetchJSON(url,timeout=6500){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);try{const res=await fetch(url,{cache:'no-store',signal:controller.signal});if(!res.ok)throw Error('HTTP '+res.status);return await res.json()}finally{clearTimeout(timer)}}
async function getCandles(symbol,interval){
 const url='https://api.bybit.com/v5/market/kline?category=spot&symbol='+encodeURIComponent(symbol)+'&interval='+({'15m':'15','1h':'60','4h':'240','1d':'D'}[interval]||'15')+'&limit=180';
 const j=await fetchJSON(url,8000);
 if(j.retCode!==0||!Array.isArray(j.result?.list))throw Error('Bybit не вернул свечи: '+(j.retMsg||'пустой ответ'));
 const candles=j.result.list.slice().reverse().map(x=>({time:Math.floor(Number(x[0])/1000),open:+x[1],high:+x[2],low:+x[3],close:+x[4],volume:+x[5]})).filter(x=>Number.isFinite(x.time)&&x.close>0&&x.high>0&&x.low>0);
 if(candles.length<30)throw Error('Bybit вернул недостаточно свечей');
 state.source='Bybit Spot';
 return candles;
}
async function getTicker(symbol){
 const j=await fetchJSON('https://api.bybit.com/v5/market/tickers?category=spot&symbol='+encodeURIComponent(symbol),6000);
 const item=j.retCode===0?j.result?.list?.[0]:null,v=Number(item?.lastPrice);
 if(!(v>0))return null;
 return{value:v,source:'Bybit Spot',change:Number(item.price24hPcnt)*100};
}
function makeChart(id){const host=$('#'+id);if(!host||!window.LightweightCharts)return null;if(state.charts[id])return state.charts[id];try{const chart=LightweightCharts.createChart(host,{width:host.clientWidth||600,height:host.clientHeight||280,layout:{background:{color:'#10110e'},textColor:'#918b7d',fontFamily:'DM Sans'},grid:{vertLines:{color:'#211f18'},horzLines:{color:'#211f18'}},rightPriceScale:{borderColor:'#393222'},timeScale:{borderColor:'#393222',timeVisible:true,secondsVisible:false},crosshair:{vertLine:{color:'#8d7447',labelBackgroundColor:'#6f552c'},horzLine:{color:'#8d7447',labelBackgroundColor:'#6f552c'}}});const series=chart.addCandlestickSeries({upColor:'#77c99a',downColor:'#e27b75',borderUpColor:'#77c99a',borderDownColor:'#e27b75',wickUpColor:'#77c99a',wickDownColor:'#e27b75'});state.charts[id]=chart;state.series[id]=series;new ResizeObserver(()=>{if(host.clientWidth>0)chart.applyOptions({width:host.clientWidth,height:host.clientHeight||280})}).observe(host);return chart}catch(e){host.textContent='График недоступен в этом браузере.';return null}}
function drawChart(id){const chart=makeChart(id),series=state.series[id];if(!chart||!series||!state.candles.length)return;try{series.setData(state.candles.map(c=>({time:c.time,open:c.open,high:c.high,low:c.low,close:c.close})));(state.priceLines[id]||[]).forEach(line=>{try{series.removePriceLine(line)}catch{}});state.priceLines[id]=[];const activePosition=id==='terminalChart'?state.positions.find(p=>p.status==='OPEN'&&p.symbol===state.symbol):null;if(activePosition){[['ENTRY',activePosition.entry,'#d8b46b'],['STOP',activePosition.stop,'#e27b75'],['TARGET',activePosition.take,'#77c99a']].forEach(([title,value,color])=>state.priceLines[id].push(series.createPriceLine({price:value,color,lineWidth:1,lineStyle:LightweightCharts.LineStyle.Dashed,axisLabelVisible:true,title}))) }chart.timeScale().fitContent()}catch(e){console.warn('chart update',e)}}
function paintMarketCards(){const host=$('#marketCards');if(!host)return;const symbols=['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT'];host.innerHTML=symbols.map(s=>{const p=state.prices[s],name=s.replace('USDT',''),change=state.marketChanges?.[s];return '<article class="market-card"><div class="market-card-top"><span class="market-symbol">'+name+' / USDT</span><span>SPOT</span></div><div class="market-price">'+(p?'$'+price(p):'--')+'</div><div class="market-change '+(change==null?'':change>=0?'positive':'negative')+'">'+(change==null?'Изменение не загружено':(change>=0?'+':'')+fmt(change,2)+'% / 24H')+'</div><small>'+(state.priceSources?.[s]||'Источник не подтверждён')+'</small></article>'}).join('')}
let liveSocket=null,liveRetryTimer=null,liveHeartbeatTimer=null,lastLiveUi=0;
function intervalSeconds(value){return ({'15m':900,'1h':3600,'4h':14400,'1d':86400}[value]||900)}
function intervalSeconds(value){return ({'15m':900,'1h':3600,'4h':14400,'1d':86400}[value]||900)}
function updateLiveTick(symbol,priceValue,eventTime){
 if(!(priceValue>0))return;
 state.prices[symbol]=priceValue;state.priceSources=state.priceSources||{};state.priceSources[symbol]='Bybit WebSocket · live';
 if(symbol===state.symbol&&state.candles.length){
  const seconds=intervalSeconds(state.interval),bucket=Math.floor(eventTime/1000/seconds)*seconds,last=state.candles[state.candles.length-1];
  if(bucket>last.time){state.candles.push({time:bucket,open:priceValue,high:priceValue,low:priceValue,close:priceValue,volume:0});if(state.candles.length>240)state.candles.shift()}
  else if(bucket===last.time){last.high=Math.max(last.high,priceValue);last.low=Math.min(last.low,priceValue);last.close=priceValue}
  const candle=state.candles[state.candles.length-1];
  ['terminalChart','overviewChart'].forEach(id=>{const series=state.series[id];if(series){try{series.update({time:candle.time,open:candle.open,high:candle.high,low:candle.low,close:candle.close})}catch{}}});
  text('#terminalPrice','$'+price(priceValue));
 }
 for(const p of state.positions.slice())if(p.symbol===symbol)checkPosition(p,priceValue);
 const now=Date.now();if(now-lastLiveUi>900){lastLiveUi=now;paintMarketCards();text('#lastUpdated','BYBIT LIVE · '+new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',second:'2-digit'}));paintBalance()}
}
function startLiveFeed(){
 if(liveSocket&&(liveSocket.readyState===WebSocket.OPEN||liveSocket.readyState===WebSocket.CONNECTING))return;
 clearTimeout(liveRetryTimer);clearInterval(liveHeartbeatTimer);
 try{
  liveSocket=new WebSocket('wss://stream.bybit.com/v5/public/spot');
  liveSocket.onopen=()=>{text('#marketSource','LIVE MARKET DATA · BYBIT SPOT');liveSocket.send(JSON.stringify({op:'subscribe',args:['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT'].map(s=>'publicTrade.'+s)}));liveHeartbeatTimer=setInterval(()=>{if(liveSocket?.readyState===WebSocket.OPEN)liveSocket.send(JSON.stringify({op:'ping'}))},20000)};
  liveSocket.onmessage=event=>{try{const packet=JSON.parse(event.data);if(packet.topic?.startsWith('publicTrade.')&&Array.isArray(packet.data)){for(const trade of packet.data)updateLiveTick(trade.s,Number(trade.p),Number(trade.T)||Date.now())}}catch{}};
  liveSocket.onerror=()=>{try{liveSocket.close()}catch{}};
  liveSocket.onclose=()=>{clearInterval(liveHeartbeatTimer);text('#marketSource','BYBIT FEED RECONNECTING');liveRetryTimer=setTimeout(startLiveFeed,2500)};
 }catch{clearInterval(liveHeartbeatTimer);liveRetryTimer=setTimeout(startLiveFeed,4000)}
}
async function loadMarket(){
 const symbols=['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT'];
 const results=await Promise.all(symbols.map(async s=>{try{const t=await getTicker(s);if(t){state.prices[s]=t.value;state.marketChanges=state.marketChanges||{};state.marketChanges[s]=t.change;state.priceSources=state.priceSources||{};state.priceSources[s]='Bybit Spot';return true}}catch{}return false}));
 paintMarketCards();text('#marketSource',results.some(Boolean)?'BYBIT SPOT · PUBLIC DATA':'BYBIT DATA UNAVAILABLE');
 text('#lastUpdated','Обновлено: '+new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',second:'2-digit'}));
 for(const p of state.positions.slice())if(state.prices[p.symbol])checkPosition(p,state.prices[p.symbol]);paintBalance();
}
async function loadAnalysis(){const symbol=$('#terminalSymbol')?.value||$('#overviewSymbol')?.value||state.symbol,interval=$('#terminalInterval')?.value||$('#overviewInterval')?.value||state.interval;state.symbol=symbol;state.interval=interval;text('#terminalChartStatus','Загрузка свечей…');text('#chartStatus','Загрузка свечей…');try{const candles=await getCandles(symbol,interval);state.candles=candles;state.analysis=compute(candles);state.prices[symbol]=state.analysis.last;paintAnalysis();drawChart('overviewChart');drawChart('terminalChart');text('#terminalChartStatus','ДАННЫЕ ПОЛУЧЕНЫ');text('#chartStatus','Источник: '+state.source+' · '+candles.length+' свечей');text('#terminalSource','Источник: '+state.source);text('#terminalChartTitle',symbol.replace('USDT',' / USDT'));text('#terminalPrice','$'+price(state.analysis.last));prepareTrade();recordSignal()}catch(e){text('#terminalChartStatus','НЕТ ДАННЫХ');text('#chartStatus',e.message);text('#terminalSource',e.message);text('#signalHint','Нет подтверждённых данных. Сигнал не формируется.');text('#signalDecision','НЕДОСТУПНО');text('#coreHint',e.message);text('#coreDecision','WAIT');toast('Рынок временно недоступен. Повторим подключение позже.')} }
function paintAnalysis(){const a=state.analysis;if(!a)return;const decision=a.decision;const score=a.score;['#signalRing','#coreRing'].forEach(id=>$(id)?.style.setProperty('--score',score+'%'));text('#signalScore',score);text('#signalDecision',decision);text('#signalHint',decision==='WAIT'?'Правила не дают согласованного направления.':decision==='LONG'?'Бычьи условия совпали по текущим правилам.':'Медвежьи условия совпали по текущим правилам.');text('#factorEma',a.trend>0?'BULLISH':'BEARISH');text('#factorRsi',a.rsi.toFixed(1));text('#factorAtr',price(a.atr));text('#coreScore',score);text('#coreDecision',decision);text('#coreHint','Score = совпадение EMA и momentum, не вероятность прибыли.');text('#coreSymbol',state.symbol.replace('USDT',' / USDT'));text('#coreTrend',a.trend>0?'EMA 20 ABOVE 50':'EMA 20 BELOW 50');text('#coreRsi',a.rsi.toFixed(1));text('#coreAtr',price(a.atr));text('#coreMomentum',a.momentum>0?'POSITIVE':a.momentum<0?'NEGATIVE':'NEUTRAL');text('#coreSource',state.source);text('#coreEntry',price(a.entry));text('#coreStop',price(a.stop));text('#coreTake',price(a.take));text('#intelRegime',a.trend>0?'UPTREND':'DOWNTREND');text('#intelAtr',price(a.atr));text('#intelRsi',a.rsi.toFixed(1));text('#intelRsiLabel',a.rsi>70?'Высокий импульс':a.rsi<30?'Низкий импульс':'Средний диапазон');text('#intelProvider',state.source);text('#intelEma20',price(a.e20));text('#intelEma50',price(a.e50));paintLabStatus();prepareTrade()}
const scanSteps=[{at:8,label:'CONNECTING MARKET DATA',copy:'Подключаем подтверждённые публичные данные.'},{at:29,label:'MAPPING EMA STRUCTURE',copy:'Проверяем положение EMA 20 и EMA 50.'},{at:52,label:'READING RSI MOMENTUM',copy:'Оцениваем силу и направление импульса.'},{at:74,label:'MEASURING VOLATILITY',copy:'Рассчитываем ATR и диапазон движения.'},{at:91,label:'CROSS-CHECKING SIGNAL',copy:'Сопоставляем правила и проверяем согласованность.'}];
function resetCoreScan(){const scan=$('#coreScan'),result=$('#coreResult');if(!scan||!result)return;coreScanDone=false;coreScanBusy=false;scan.hidden=false;result.hidden=true;scan.classList.remove('scanning','complete');text('#scanTitle','Исследуй рынок глубже.');text('#scanCopy','Запусти комплексную проверку BTC / USDT по выбранному таймфрейму.');text('#scanStage','READY TO ANALYZE');text('#scanPercent','0%');$('#scanProgressBar')?.style.setProperty('width','0%');$('#scanProgressRing')?.style.setProperty('--progress','0deg');$('#launchCoreScan')?.removeAttribute('disabled')}
async function startCoreScan(){if(coreScanBusy)return;coreScanBusy=true;const scan=$('#coreScan'),button=$('#launchCoreScan');scan?.classList.add('scanning');button?.setAttribute('disabled','');text('#scanTitle','Исследование запущено');text('#scanCopy','CLUB 91 анализирует структуру рынка. Не закрывай экран.');let progress=0;let stepIndex=0;const ticker=setInterval(()=>{progress=Math.min(94,progress+1);const step=[...scanSteps].reverse().find(x=>progress>=x.at)||scanSteps[0];text('#scanStage',step.label);text('#scanCopy',step.copy);text('#scanPercent',progress+'%');$('#scanProgressBar')?.style.setProperty('width',progress+'%');$('#scanProgressRing')?.style.setProperty('--progress',(progress*3.6)+'deg')},55);try{await loadAnalysis();clearInterval(ticker);if(!state.analysis||!state.candles.length)throw new Error('Нет подтверждённых рыночных данных');while(progress<100){progress=Math.min(100,progress+1);await new Promise(r=>setTimeout(r,55));const step=[...scanSteps].reverse().find(x=>progress>=x.at)||scanSteps[0];text('#scanStage',progress===100?'ANALYSIS COMPLETE':step.label);text('#scanCopy',progress===100?'Проверки завершены. Ниже показаны факторы, уровни и текущий вердикт.':step.copy);text('#scanPercent',progress+'%');$('#scanProgressBar')?.style.setProperty('width',progress+'%');$('#scanProgressRing')?.style.setProperty('--progress',(progress*3.6)+'deg')}text('#scanStage','ANALYSIS COMPLETE');text('#scanTitle','Картина рынка собрана.');text('#scanCopy','Проверки завершены. Ниже показаны факторы, уровни и текущий вердикт.');scan?.classList.add('complete');await new Promise(r=>setTimeout(r,850));scan?.classList.add('revealing');await new Promise(r=>setTimeout(r,700));scan.hidden=true;$('#coreResult').hidden=false;$('#coreResult').classList.add('result-enter');coreScanDone=true;paintCore()}catch(e){clearInterval(ticker);coreScanBusy=false;button?.removeAttribute('disabled');scan?.classList.remove('scanning');text('#scanStage','DATA NOT AVAILABLE');text('#scanTitle','Исследование приостановлено');text('#scanCopy','Не удалось получить подтверждённые данные. Проверь соединение и повтори запуск.');toast('Нет данных для завершения анализа.')}} 
$('#launchCoreScan')?.addEventListener('click',startCoreScan);
function paintCore(){if(state.analysis)paintAnalysis()}
function paintIntelligence(){if(state.analysis)paintAnalysis();updateSessions()}
function prepareTrade(){const a=state.analysis;if(!a)return;const entry=state.prices[state.symbol]||a.last,dist=Math.max(a.atr*1.5,entry*.003),riskPct=Number($('#riskPercent')?.value||1),riskCash=state.balance*riskPct/100,side=state.tradeSide,stop=side==='LONG'?entry-dist:entry+dist,take=side==='LONG'?entry+dist*2:entry-dist*2,qty=riskCash/dist;state.tradePlan={symbol:state.symbol,side,entry,stop,take,qty,risk:riskCash,riskPct};text('#entryLevel',price(entry));text('#stopLevel',price(stop));text('#takeLevel',price(take));text('#positionSize',qty.toFixed(5));text('#riskNote','Расчётный риск: '+money(riskCash)+' ('+riskPct+'%). Виртуальный сценарий.');$$('.trade-side').forEach(b=>b.classList.toggle('active',b.dataset.side===side));const btn=$('#openDemo');if(btn)btn.disabled=!(entry>0&&qty>0&&Number.isFinite(qty));if(currentPage==='terminal')drawChart('terminalChart')}
$$('.trade-side').forEach(b=>b.addEventListener('click',()=>{state.tradeSide=b.dataset.side;prepareTrade()}));$('#riskPercent')?.addEventListener('change',prepareTrade);
function recordSignal(){const a=state.analysis;if(!a)return;const key=[state.symbol,state.interval,a.decision,Math.round(a.entry*100)/100].join(':');if(key===state.lastSignalKey)return;state.lastSignalKey=key;state.signals.unshift({id:Date.now(),time:new Date().toISOString(),symbol:state.symbol,interval:state.interval,decision:a.decision,score:a.score,entry:a.entry,stop:a.stop,take:a.take,source:state.source});state.signals=state.signals.slice(0,100);save();if(currentPage==='journal')renderJournal()}
$('#openDemo')?.addEventListener('click',()=>{const p=state.tradePlan;if(!p)return;if(state.positions.length>=10){toast('Лимит: 10 одновременных демо-позиций.');return}const position={id:Date.now(),...p,openedAt:new Date().toISOString(),status:'OPEN'};state.positions.unshift(position);save();renderPositions('#terminalPositions');renderOverviewPositions();paintBalance();drawChart('terminalChart');toast('Демо-сценарий открыт. Реальный ордер не отправлялся.')});
function checkPosition(p,priceNow){if(p.status!=='OPEN')return;const hitStop=p.side==='LONG'?priceNow<=p.stop:priceNow>=p.stop,hitTake=p.side==='LONG'?priceNow>=p.take:priceNow<=p.take;if(!hitStop&&!hitTake)return;const exit=hitStop?p.stop:p.take,pnl=(p.side==='LONG'?exit-p.entry:p.entry-exit)*p.qty;p.status=hitStop?'STOP':'TARGET';p.exit=exit;p.pnl=pnl;p.closedAt=new Date().toISOString();state.balance+=pnl;state.history.unshift({...p});state.positions=state.positions.filter(x=>x.id!==p.id);save();renderPositions('#terminalPositions');renderOverviewPositions();paintBalance();drawChart('terminalChart');toast('Сценарий закрыт: '+p.status+' · '+money(pnl))}
function renderPositions(selector){const host=$(selector);if(!host)return;if(!state.positions.length){host.className='empty-state';host.textContent='Нет открытых демо-позиций.';return}host.className='';host.innerHTML='<div class="position-row header"><span>АКТИВ</span><span>НАПРАВЛЕНИЕ</span><span>ВХОД / СТОП</span><span>ЦЕЛЬ</span><span>СТАТУС</span></div>'+state.positions.map(p=>'<div class="position-row"><b>'+p.symbol+'</b><span class="'+(p.side==='LONG'?'positive':'negative')+'">'+p.side+'</span><span>'+price(p.entry)+' / '+price(p.stop)+'</span><span>'+price(p.take)+'</span><span class="status-open">OPEN</span></div>').join('')}
function renderOverviewPositions(){const host=$('#overviewPositions');if(!host)return;if(!state.positions.length){host.className='empty-state';host.textContent='Пока нет открытых демо-позиций. Начни с терминала и проверь сценарий без риска реальных денег.';return}host.className='';host.innerHTML=state.positions.slice(0,4).map(p=>'<div class="position-row"><b>'+p.symbol+'</b><span>'+p.side+'</span><span>ENTRY '+price(p.entry)+'</span><span>SL '+price(p.stop)+'</span><span class="status-open">OPEN</span></div>').join('')}
function paintBalance(){text('#balanceValue',money(state.balance));text('#activeCount',state.positions.length);text('#closedCount',state.history.length);const pnl=state.history.reduce((s,p)=>s+(p.pnl||0),0);text('#pnlValue',money(pnl));text('#wallBalance',money(state.balance));}
function renderJournal(){text('#journalSignals',state.signals.length);text('#journalOpen',state.positions.length);text('#journalClosed',state.history.length);const host=$('#journalList');if(!host)return;const rows=[...state.positions.map(p=>({...p,recordStatus:'OPEN'})),...state.history.map(p=>({...p,recordStatus:p.status}))];if(!rows.length){host.className='empty-state';host.textContent='Журнал пока пуст. Сигналы и демо-сценарии появятся здесь.';return}host.className='';host.innerHTML='<div class="journal-row header"><span>АКТИВ / ВРЕМЯ</span><span>НАПРАВЛЕНИЕ</span><span>ENTRY</span><span>SL / TP</span><span>РЕЗУЛЬТАТ</span></div>'+rows.slice(0,60).map(p=>'<div class="journal-row"><span><b>'+p.symbol+'</b><br>'+new Date(p.openedAt||p.time).toLocaleString('ru-RU')+'</span><span>'+p.side+'</span><span>'+price(p.entry)+'</span><span>'+price(p.stop)+' / '+price(p.take)+'</span><span class="'+(p.recordStatus==='TARGET'?'status-win':p.recordStatus==='STOP'?'status-loss':'status-open')+'">'+p.recordStatus+(p.pnl!=null?' · '+money(p.pnl):'')+'</span></div>').join('')}
$('#clearJournal')?.addEventListener('click',()=>{if(!confirm('Очистить локальную историю сигналов и демо-сделок?'))return;state.signals=[];state.history=[];state.positions=[];state.balance=10000;save();renderJournal();renderPositions('#terminalPositions');renderOverviewPositions();paintBalance();toast('Локальная история очищена.')});
function renderPerformance(){const done=state.history,pnl=done.reduce((s,p)=>s+(p.pnl||0),0),wins=done.filter(p=>(p.pnl||0)>0).length;text('#perfPnl',money(pnl));text('#perfWin',done.length?fmt(wins/done.length*100,1)+'%':'--');text('#perfAvg',done.length?money(pnl/done.length):'--');text('#perfCount',done.length);const host=$('#performanceList');if(!host)return;if(!done.length){host.className='empty-state';host.textContent='Недостаточно завершённых сценариев для статистики.';return}host.className='';host.innerHTML=done.slice(0,25).map(p=>'<div class="history-row"><b>'+p.symbol+'</b><span>'+p.side+'</span><span>'+p.status+'</span><span>'+price(p.exit||0)+'</span><b class="'+((p.pnl||0)>=0?'positive':'negative')+'">'+money(p.pnl||0)+'</b></div>').join('')}
$$('.lesson-toggle').forEach(b=>b.addEventListener('click',()=>{const el=$('#lesson-'+b.dataset.lesson);if(!el)return;el.hidden=!el.hidden;b.textContent=el.hidden?'ОТКРЫТЬ УРОК ↗':'СВЕРНУТЬ УРОК ↑'}));
function paintLabStatus(){const a=state.analysis;if(!a)return;const fast=Number($('#labFast')?.value||20),slow=Number($('#labSlow')?.value||50),threshold=Number($('#labRsi')?.value||55),result=compute(state.candles,fast,slow,threshold);text('#labStatus','Текущая оценка: '+result.decision);text('#labDescription','EMA '+fast+' / '+slow+' · RSI '+result.rsi.toFixed(1)+' · score '+result.score+'/100. Это состояние последнего набора свечей, не исторический бэктест.')}
$('#runLab')?.addEventListener('click',()=>{if(!state.candles.length){toast('Сначала дождись рыночных данных.');return}paintLabStatus();toast('Параметры применены к последним свечам.')});
function updateSessions(){const now=new Date();const time=zone=>new Intl.DateTimeFormat('ru-RU',{timeZone:zone,hour:'2-digit',minute:'2-digit',hour12:false}).format(now);text('#sessionAsia',time('Asia/Tokyo'));text('#sessionLondon',time('Europe/London'));text('#sessionNewYork',time('America/New_York'))}
async function refresh(){await loadMarket();await loadAnalysis();paintBalance();renderPositions('#terminalPositions');renderOverviewPositions()}
$('#terminalSymbol')?.addEventListener('change',()=>loadAnalysis());$('#terminalInterval')?.addEventListener('change',()=>loadAnalysis());$('#overviewSymbol')?.addEventListener('change',()=>{const s=$('#overviewSymbol').value;if($('#terminalSymbol'))$('#terminalSymbol').value=s;loadAnalysis()});$('#overviewInterval')?.addEventListener('change',()=>{const i=$('#overviewInterval').value;if($('#terminalInterval'))$('#terminalInterval').value=i;loadAnalysis()});
window.addEventListener('resize',()=>Object.values(state.charts).forEach(c=>{try{c.applyOptions({width:c.chartElement?.clientWidth})}catch{}}));
function initRoyalSelects(){
 const native=$('select');
 const refreshLabels=()=>{
  native.forEach(sel=>{
   const wrap=sel.closest('.royal-select');
   const label=wrap?.querySelector('.royal-select-value');
   if(label){const opt=sel.options[sel.selectedIndex];label.textContent=opt?.textContent?.trim()||sel.value}
   wrap?.querySelectorAll('.royal-select-option').forEach(btn=>btn.setAttribute('aria-selected',String(btn.dataset.value===sel.value)));
  });
 };
 native.forEach((sel,index)=>{
  if(sel.dataset.royalReady)return;
  sel.dataset.royalReady='1';
  const wrap=document.createElement('div');wrap.className='royal-select';wrap.dataset.selectId=sel.id||('royal-'+index);
  const trigger=document.createElement('button');trigger.type='button';trigger.className='royal-select-trigger';trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
  const value=document.createElement('span');value.className='royal-select-value';const arrow=document.createElement('span');arrow.className='royal-select-arrow';arrow.textContent='⌄';trigger.append(value,arrow);
  const menu=document.createElement('div');menu.className='royal-select-menu';menu.setAttribute('role','listbox');menu.hidden=true;
  [...sel.options].forEach(opt=>{
   const item=document.createElement('button');item.type='button';item.className='royal-select-option';item.textContent=opt.textContent.trim();item.dataset.value=opt.value;item.setAttribute('role','option');
   item.addEventListener('click',()=>{
    if(sel.value!==opt.value){sel.value=opt.value;sel.dispatchEvent(new Event('change',{bubbles:true}))}
    closeAll();refreshLabels();
   });
   menu.append(item);
  });
  trigger.addEventListener('click',()=>{
   const opening=menu.hidden;closeAll();
   if(opening){menu.hidden=false;trigger.setAttribute('aria-expanded','true');wrap.classList.add('is-open')}
  });
  trigger.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='Enter'||e.key===' '){e.preventDefault();trigger.click();menu.querySelector('.royal-select-option[aria-selected="true"]')?.focus()}});
  sel.addEventListener('change',()=>{refreshLabels();});
  wrap.append(trigger,menu);sel.parentNode.insertBefore(wrap,sel);wrap.append(sel);sel.classList.add('royal-native-select');
 });
 function closeAll(){$('.royal-select').forEach(w=>{w.classList.remove('is-open');const m=w.querySelector('.royal-select-menu'),t=w.querySelector('.royal-select-trigger');if(m)m.hidden=true;if(t)t.setAttribute('aria-expanded','false')})}
 document.addEventListener('click',e=>{if(!e.target.closest('.royal-select'))closeAll()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeAll()});
 refreshLabels();
}
initRoyalSelects();paintBalance();renderPositions('#terminalPositions');renderOverviewPositions();renderJournal();renderPerformance();updateSessions();setInterval(updateSessions,30000);
refresh();startLiveFeed();setInterval(loadMarket,20000);setInterval(()=>{if(state.symbol)loadAnalysis()},60000);
})()