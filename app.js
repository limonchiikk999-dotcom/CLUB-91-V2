(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const state={balance:10000,positions:[],history:[],signals:[],candles:[],analysis:null,prices:{},charts:{},chartSeries:{},positionPriceLines:[],tradePlan:null,tradeSide:'LONG'};
const key='club91_v2_demo';
try{const saved=JSON.parse(localStorage.getItem(key)||'{}');Object.assign(state,{balance:saved.balance??10000,positions:saved.positions||[],history:saved.history||[],signals:saved.signals||[]})}catch{}
const save=()=>localStorage.setItem(key,JSON.stringify({balance:state.balance,positions:state.positions,history:state.history,signals:state.signals}));
const money=n=>'$'+Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:n>100?2:4});
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2500)}
const pages={overview:'Обзор',terminal:'Терминал',core:'AI Core',intelligence:'Market Intelligence',journal:'Журнал сигналов',performance:'Результаты',academy:'Академия',lab:'Strategy Lab'};
function go(p){const current=$('.page.active');if(current&&current.id!=='page-'+p){current.classList.remove('active');current.style.pointerEvents='none';setTimeout(()=>{current.style.pointerEvents=''},650)}$('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+p));$('.nav button').forEach(x=>x.classList.toggle('active',x.dataset.page===p));$('#pageTitle').textContent=pages[p]||'Обзор';if(p==='terminal')drawChart('terminalChart');if(p==='overview')drawChart('overviewChart');if(p==='journal')renderJournal();if(p==='performance')renderPerformance()}
$$('.nav button').forEach(b=>b.onclick=()=>go(b.dataset.page));$$('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
function ema(a,p){let k=2/(p+1),v=a[0];return a.map((x,i)=>v=i?x*k+v*(1-k):x)}
function rsi(a,p=14){if(a.length<=p)return 50;let gains=0,loss=0;for(let i=a.length-p;i<a.length;i++){let d=a[i]-a[i-1];if(d>0)gains+=d;else loss-=d}return loss===0?100:100-100/(1+(gains/p)/(loss/p))}
async function getKlines(sym,interval){
const urls=[
{name:'Binance',url:'https://api.binance.com/api/v3/klines?symbol='+sym+'&interval='+interval+'&limit=180',parse:d=>Array.isArray(d)?d:[]},
{name:'Binance',url:'https://api1.binance.com/api/v3/klines?symbol='+sym+'&interval='+interval+'&limit=180',parse:d=>Array.isArray(d)?d:[]},
{name:'OKX',url:'https://www.okx.com/api/v5/market/candles?instId='+sym.replace('USDT','-USDT')+'&bar='+({'15m':'15m','1h':'1H','4h':'4H','1d':'1D'}[interval]||'15m')+'&limit=180',parse:d=>d.code==='0'&&Array.isArray(d.data)?d.data.slice().reverse():[]},
{name:'Bybit',url:'https://api.bybit.com/v5/market/kline?category=spot&symbol='+sym+'&interval='+({'15m':'15','1h':'60','4h':'240','1d':'D'}[interval]||'15')+'&limit=180',parse:d=>d.retCode===0&&d.result&&Array.isArray(d.result.list)?d.result.list.slice().reverse():[]}
];
const errors=[];
for(const req of urls){
setText('#terminalChartStatus','Подключаем '+req.name+'…');
const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
try{
const response=await fetch(req.url,{cache:'no-store',signal:controller.signal});
if(!response.ok)throw Error('HTTP '+response.status);
const raw=await response.json(),rows=req.parse(raw);
const data=rows.map(x=>({time:Math.floor(+x[0]/1000),open:+x[1],high:+x[2],low:+x[3],close:+x[4],volume:+x[5]})).filter(x=>Number.isFinite(x.time)&&x.open>0&&x.high>0&&x.low>0&&x.close>0);
if(data.length>30){state.marketSource=req.name;return data;}
throw Error('Недостаточно свечей');
}catch(e){errors.push(req.name+': '+(e.name==='AbortError'?'тайм-аут':e.message));}
finally{clearTimeout(timer);}
}
throw Error('Биржи не вернули свечи. '+errors.join(' · '));
}
async function getTicker(sym){
const urls=[
{name:'Binance',url:'https://api.binance.com/api/v3/ticker/price?symbol='+sym,parse:j=>j&&j.price},
{name:'OKX',url:'https://www.okx.com/api/v5/market/ticker?instId='+sym.replace('USDT','-USDT'),parse:j=>j&&j.data&&j.data[0]&&j.data[0].last},
{name:'Bybit',url:'https://api.bybit.com/v5/market/tickers?category=spot&symbol='+sym,parse:j=>j&&j.result&&j.result.list&&j.result.list[0]&&j.result.list[0].lastPrice}
];
for(const source of urls){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4500);try{const r=await fetch(source.url,{cache:'no-store',signal:controller.signal});if(!r.ok)continue;const j=await r.json(),price=Number(source.parse(j));if(price>0&&Number.isFinite(price)){return{lastPrice:String(price),source:source.name}}}catch{}finally{clearTimeout(timer)}}
return null;
}
function compute(c){
const close=c.map(x=>x.close),e20=ema(close,20),e50=ema(close,50),rv=rsi(close),last=close.at(-1);
const atr=c.slice(-14).reduce((sum,x)=>sum+x.high-x.low,0)/14;
const trend=e20.at(-1)>e50.at(-1)?1:-1,momentum=rv>55?1:rv<45?-1:0;
let score=Math.round(50+trend*20+momentum*12);score=Math.max(0,Math.min(100,score));
const decision=score>=68?'LONG':score<=32?'SHORT':'WAIT';
const stopDistance=Math.max(atr*1.5,last*.003);
return{last,e20:e20.at(-1),e50:e50.at(-1),rsi:rv,atr,score,decision,entry:last,stop:decision==='SHORT'?last+stopDistance:last-stopDistance,take:decision==='SHORT'?last-stopDistance*2:last+stopDistance*2,trend,momentum};
}
function setRing(id,n){const e=$(id);if(e)e.style.setProperty('--score',n+'%')}
function prepareTrade(side=state.tradeSide){
const symbol=$('#terminalSymbol')?.value||'BTCUSDT',a=state.analysis;
if(!a)return null;
const entry=state.prices[symbol]||a.last,stopDistance=Math.max(a.atr*1.5,entry*.003),riskPct=+($('#riskPercent')?.value||1),riskCash=state.balance*riskPct/100;
const stop=side==='LONG'?entry-stopDistance:entry+stopDistance,take=side==='LONG'?entry+stopDistance*2:entry-stopDistance*2,qty=riskCash/Math.abs(entry-stop);
state.tradeSide=side;state.tradePlan={symbol,side,entry,stop,take,qty,risk:riskCash,riskPct};
$('#entryLevel').textContent=fmt(entry);$('#stopLevel').textContent=fmt(stop);$('#takeLevel').textContent=fmt(take);$('#positionSize').textContent=qty.toFixed(5);
$('#riskNote').textContent='Риск '+money(riskCash)+' ('+riskPct+'%). Виртуальная сделка, без реальных ордеров.';
$$('.trade-side').forEach(b=>b.classList.toggle('active',b.dataset.side===side));
$('#openDemo').disabled=!(entry>0&&qty>0&&Number.isFinite(qty));
return state.tradePlan;
}
function setText(selector,value){const el=$(selector);if(el)el.textContent=value}
function paintAnalysis(a){
setText('#wallTrend',a.trend>0?'BULLISH':'BEARISH');setText('#wallEma20',fmt(a.e20));setText('#wallEma50',fmt(a.e50));setText('#wallRsi',a.rsi.toFixed(1));setText('#wallMomentum',a.rsi.toFixed(0));setText('#wallMomentumState',a.momentum>0?'POSITIVE':a.momentum<0?'NEGATIVE':'NEUTRAL');const mg=$('.momentum-gauge');if(mg)mg.style.setProperty('--momentum',a.rsi+'%');setText('#wallAtr',fmt(a.atr));setText('#wallDecision',a.decision);setText('#wallScore',a.score);const wf=$('#wallScoreFill');if(wf)wf.style.width=a.score+'%';setText('#wallSignalText',a.decision==='WAIT'?'Нет достаточного совпадения факторов.':'Есть направленный перевес. Проверь риск и уровни.');
state.analysis=a;
setText('#signalScore',a.score);setText('#signalDecision',a.decision);
setText('#signalHint',a.decision==='WAIT'?'Факторы не дают согласованного направления':'Есть направленный перевес, проверь уровни и риск');
setRing('#signalRing',a.score);
setText('#factorEma',a.trend>0?'BULLISH':'BEARISH');setText('#factorRsi',a.rsi.toFixed(1));setText('#factorAtr',fmt(a.atr));
setText('#coreScore',a.score);setText('#coreDecision',a.decision);
setText('#coreDescription','EMA20 '+(a.trend>0?'выше':'ниже')+' EMA50; RSI '+a.rsi.toFixed(1)+'. Это правиловая оценка, не вероятность успеха.');
setRing('#coreRing',a.score);setText('#coreEntry',fmt(a.entry));setText('#coreStop',fmt(a.stop));setText('#coreTake',fmt(a.take));
const factors=$('#coreFactors');if(factors)factors.innerHTML='<div class="factor"><span>EMA 20 / 50</span><b>'+(a.trend>0?'Восходящий':'Нисходящий')+'</b></div><div class="factor"><span>RSI 14</span><b>'+a.rsi.toFixed(1)+'</b></div><div class="factor"><span>ATR 14</span><b>'+fmt(a.atr)+'</b></div><div class="factor"><span>Согласованность</span><b>'+a.score+'/100</b></div>';
setText('#terminalSignal','АНАЛИЗ: '+a.decision);
prepareTrade(state.tradeSide);
save();updateStats();
}
async function refresh(sym,interval){
try{
setText('#chartStatus','Получаем свечи…');setText('#terminalChartStatus','Загружаем публичные свечи…');
const c=await getKlines(sym,interval);state.candles=c;
const a=compute(c);reconcilePositionsWithCandles(c,sym);paintAnalysis(a);
setText('#terminalPrice',fmt(a.last));setText('#lastUpdated','Обновлено '+new Date().toLocaleTimeString());
setText('#chartStatus','Данные '+(state.marketSource||'биржи')+' · '+c.length+' свечей');
setText('#terminalChartStatus','● '+(state.marketSource||'Биржа')+' · '+c.length+' свечей · публичные данные');
setText('#regimeTitle',a.trend>0?'Восходящий уклон':'Нисходящий уклон');
setText('#regimeText','EMA20 '+(a.trend>0?'выше':'ниже')+' EMA50. RSI '+a.rsi.toFixed(1)+'.');
const meter=$('#regimeMeter');if(meter)meter.style.width=a.score+'%';
setText('#volTitle',a.atr/a.last*100<1?'Умеренная':a.atr/a.last*100<2.5?'Повышенная':'Высокая');
setText('#volValue',(a.atr/a.last*100).toFixed(2)+'%');setText('#dataQuality','Источник отвечает');
setText('#dataQualityText','Получена история свечей; данные могут запаздывать.');
setText('#dataSource',(state.marketSource||'Биржа')+' public market data');
drawChart('overviewChart');drawChart('terminalChart');drawChart('wallChart');updateVolumeScreen(c);setText('#wallChartStatus','Свечи '+(state.marketSource||'биржи')+' · '+c.length);
return a;
}catch(e){
setText('#connectionText','Рынок недоступен');setText('#connectionSub','Нет подтверждённых данных');
setText('#dataQuality','Нет данных');setText('#chartStatus','Данные недоступны');
setText('#terminalChartStatus','Нет данных: '+e.message);
const open=$('#openDemo');if(open)open.disabled=true;
setText('#terminalSignal','Ожидание свежего анализа');
toast('Не удалось получить рыночные данные. Сигнал не создан.');
return null;
}}
function reconcilePositionsWithCandles(candles,symbol){
for(const p of [...state.positions].filter(x=>x.symbol===symbol)){
const opened=Date.parse(p.opened||0);
for(const c of candles.filter(x=>x.time*1000>opened)){
const stopHit=p.side==='LONG'?c.low<=p.stop:c.high>=p.stop;
const takeHit=p.side==='LONG'?c.high>=p.take:c.low<=p.take;
if(stopHit){closePosition(p.id,p.stop,'STOP_LOSS');break;}
if(takeHit){closePosition(p.id,p.take,'TAKE_PROFIT');break;}
}
}
}
function clearPositionLines(){
const chart=state.charts.terminalChart,series=state.chartSeries.terminalChart;
if(chart&&series){for(const line of state.positionPriceLines){try{series.removePriceLine(line)}catch{}}state.positionPriceLines=[];}
}
function drawPositionLines(){
const series=state.chartSeries.terminalChart;if(!series)return;
clearPositionLines();
const symbol=$('#terminalSymbol')?.value||'BTCUSDT';
for(const p of state.positions.filter(x=>x.symbol===symbol)){
for(const [price,title,color] of [[p.entry,'ENTRY · '+p.side,'#f0d18a'],[p.stop,'STOP LOSS','#ef7770'],[p.take,'TAKE PROFIT','#72c99b']]){
const line=series.createPriceLine({price,color,lineWidth:2,lineStyle:0,axisLabelVisible:true,title});state.positionPriceLines.push(line);
}}
const live=state.prices[symbol];
if(live>0){const line=series.createPriceLine({price:live,color:'#ffffffaa',lineWidth:1,lineStyle:2,axisLabelVisible:true,title:'LIVE'});state.positionPriceLines.push(line);}
}
function drawChart(id){
const el=$('#'+id);if(!el||!state.candles.length||!window.LightweightCharts)return;
try{
if(state.charts[id]){const old=state.charts[id];if(old._club91ResizeObserver)old._club91ResizeObserver.disconnect();old.remove();delete state.charts[id];delete state.chartSeries[id];if(id==='terminalChart')state.positionPriceLines=[];}
const height=Math.max(id==='wallChart'?100:280,Math.round(el.getBoundingClientRect().height||(id==='wallChart'?110:470)));
const chart=LightweightCharts.createChart(el,{width:Math.max(300,Math.round(el.getBoundingClientRect().width)),height,layout:{background:{type:'solid',color:'#11110f'},textColor:'#b9ad96',fontFamily:'DM Sans'},grid:{vertLines:{color:'#252219'},horzLines:{color:'#252219'}},rightPriceScale:{borderColor:'#55452b'},timeScale:{borderColor:'#55452b',timeVisible:true,secondsVisible:false},crosshair:{mode:LightweightCharts.CrosshairMode.Normal}});
const series=chart.addCandlestickSeries({upColor:'#d8ad58',downColor:'#756e64',borderUpColor:'#f0d18a',borderDownColor:'#aaa49a',wickUpColor:'#d8ad58',wickDownColor:'#aaa49a',priceLineColor:'#d8ad58'});
series.setData(state.candles.map(x=>({time:x.time,open:x.open,high:x.high,low:x.low,close:x.close})));
chart.timeScale().fitContent();state.charts[id]=chart;state.chartSeries[id]=series;
const ro=new ResizeObserver(()=>{const w=el.clientWidth,h=el.clientHeight;if(w>0&&h>0)chart.applyOptions({width:w,height:h})});ro.observe(el);chart._club91ResizeObserver=ro;
if(id==='terminalChart')drawPositionLines();
}catch(e){console.error('CLUB91 chart render failed',id,e);const status=$('#'+(id==='terminalChart'?'terminalChartStatus':'chartStatus'));if(status)status.textContent='Ошибка отображения графика: '+e.message;}
}
function updateTerminalPriceLines(){
const series=state.chartSeries.terminalChart;if(!series)return;
drawPositionLines();
}
function updateStats(){const pnl=state.history.reduce((s,x)=>s+x.pnl,0);setText('#wallBalance',money(state.balance));setText('#wallPositions',state.positions.length);setText('#wallClosed',state.history.length);setText('#wallPnl',money(pnl));$('#balanceValue').textContent=money(state.balance);$('#activeCount').textContent=state.positions.length;$('#closedCount').textContent=state.history.length;$('#pnlValue').textContent=money(pnl);$('#performancePnl').textContent=money(pnl);const wins=state.history.filter(x=>x.pnl>0).length;$('#winsCount').textContent=wins;$('#lossCount').textContent=state.history.length-wins;$('#winRate').textContent=state.history.length?Math.round(wins/state.history.length*100)+'%':'0%';renderPositions()}
function renderPositions(){const el=$('#positionsList');if(!el)return;if(!state.positions.length){el.innerHTML='<div class="empty">Открытых демо-позиций нет.</div>';return}el.innerHTML=state.positions.map(p=>'<div class="list-item"><span><b>'+p.symbol+'</b> · '+p.side+'<br><small class="muted">Entry '+fmt(p.entry)+' · SL '+fmt(p.stop)+' · TP '+fmt(p.take)+'</small></span><button class="btn ghost" data-close="'+p.id+'">Закрыть</button></div>').join('');$$('[data-close]').forEach(b=>b.onclick=()=>closePosition(+b.dataset.close))}
function openPosition(){
const plan=prepareTrade(state.tradeSide);
if(!plan||!state.analysis||!state.candles.length){toast('Сначала дождись свежих рыночных данных.');return;}
if(!Number.isFinite(plan.entry)||!Number.isFinite(plan.stop)||!Number.isFinite(plan.take)||!Number.isFinite(plan.qty)||plan.qty<=0){toast('Не удалось рассчитать уровни сделки.');return;}
const duplicate=state.positions.some(p=>p.symbol===plan.symbol&&p.side===plan.side);
if(duplicate){toast('Такая демо-позиция уже открыта.');return;}
const p={id:Date.now(),symbol:plan.symbol,side:plan.side,entry:plan.entry,stop:plan.stop,take:plan.take,qty:plan.qty,risk:plan.risk,opened:new Date().toISOString(),status:'OPEN'};
state.positions.push(p);state.signals.unshift({...p,decision:p.side,time:p.opened,status:'OPEN'});
state.signals=state.signals.slice(0,100);save();updateStats();updateTerminalPriceLines();
toast('Демо-сделка '+p.side+' открыта. Entry, SL и TP отмечены на графике.');
}
function closePosition(id,price,reason='MANUAL'){
const i=state.positions.findIndex(p=>p.id===id);if(i<0)return;
const p=state.positions.splice(i,1)[0],exit=Number(price)||state.prices[p.symbol]||p.entry,pnl=(p.side==='LONG'?exit-p.entry:p.entry-exit)*p.qty,closed=new Date().toISOString();
state.balance+=pnl;state.history.unshift({...p,exit,pnl,closed,closeReason:reason});state.history=state.history.slice(0,300);state.signals=state.signals.map(x=>x.id===p.id?{...x,status:'CLOSED',exit,pnl,closed,closeReason:reason}:x);
save();updateStats();updateTerminalPriceLines();toast((reason==='TAKE_PROFIT'?'Тейк-профит':reason==='STOP_LOSS'?'Стоп-лосс':'Демо-позиция')+' сработал: '+money(pnl));
}
function renderJournal(){const el=$('#journalList');if(!el)return;let a=state.signals;if(!a.length){el.innerHTML='<div class="empty">Сигналов пока нет. Запусти анализ в AI Core.</div>';return}el.innerHTML=a.slice(0,40).map(s=>'<div class="list-item"><span><b>'+s.symbol+' · '+s.decision+'</b><br><small class="muted">'+new Date(s.time).toLocaleString()+' · Entry '+fmt(s.entry)+' / SL '+fmt(s.stop)+' / TP '+fmt(s.take)+'</small></span><b>'+s.status+'</b></div>').join('')}
function renderPerformance(){const el=$('#performanceList');if(!el)return;el.innerHTML=state.history.length?state.history.slice(0,20).map(p=>'<div class="list-item"><span><b>'+p.symbol+' · '+p.side+'</b><br><small class="muted">'+new Date(p.closed).toLocaleString()+'</small></span><b class="'+(p.pnl>=0?'up':'down')+'">'+money(p.pnl)+'</b></div>').join(''):'<div class="empty">Завершённых сделок пока нет.</div>'}
let tickerBusy=false;
async function tickerCards(){
if(tickerBusy)return;
tickerBusy=true;
try{
const symbols=['BTCUSDT','ETHUSDT','SOLUSDT'];
const results=await Promise.all(symbols.map(async s=>[s,await getTicker(s)]));
for(const [s,d] of results){
if(!d)continue;
const price=+d.lastPrice;state.prices[s]=price;const wallId=s==='BTCUSDT'?'#wallBtc':s==='ETHUSDT'?'#wallEth':'#wallSol';setText(wallId,money(price));setText('#wallSource',d.source+' · публичная котировка');setText('#wallDataStatus','Источник отвечает: '+d.source);
const el=$('#coin-'+s);
if(el){el.querySelector('.coin-price').textContent=money(price);el.querySelector('.coin-change').textContent=d.source+' · LIVE';el.querySelector('.coin-change').className='coin-change muted';}
if(s===($('#terminalSymbol')?.value||'BTCUSDT')){
setText('#terminalPrice',fmt(price));
if($('#terminalChartTitle'))$('#terminalChartTitle').textContent='График '+s.replace('USDT',' / USDT');
if(state.analysis)prepareTrade(state.tradeSide);
updateTerminalPriceLines();
}
for(const pos of [...state.positions]){
if(pos.symbol!==s)continue;
const hitStop=pos.side==='LONG'?price<=pos.stop:price>=pos.stop;
const hitTake=pos.side==='LONG'?price>=pos.take:price<=pos.take;
if(hitStop)closePosition(pos.id,pos.stop,'STOP_LOSS');
else if(hitTake)closePosition(pos.id,pos.take,'TAKE_PROFIT');
}
}
}finally{tickerBusy=false;}
}

async function updateDepth(){
const box=$('#wallDepth');if(!box)return;
const sources=[
{name:'BINANCE',url:'https://api.binance.com/api/v3/depth?symbol=BTCUSDT&limit=8',parse:j=>({asks:j.asks,bids:j.bids})},
{name:'OKX',url:'https://www.okx.com/api/v5/market/books?instId=BTC-USDT&sz=8',parse:j=>({asks:j.data?.[0]?.asks,bids:j.data?.[0]?.bids})},
{name:'BYBIT',url:'https://api.bybit.com/v5/market/orderbook?category=spot&symbol=BTCUSDT&limit=8',parse:j=>({asks:j.result?.a,bids:j.result?.b})}
];
for(const s of sources){try{const r=await fetch(s.url,{cache:'no-store'});if(!r.ok)continue;const j=await r.json(),d=s.parse(j);if(!d.asks?.length||!d.bids?.length)continue;const asks=d.asks.slice(0,5).reverse(),bids=d.bids.slice(0,5),spread=(+d.asks[0][0]- +d.bids[0][0]);box.innerHTML=[...asks.map(x=>'<div class="depth-row ask" style="--depth:'+Math.min(100,+x[1]*18)+'%;--depth-color:#d87570"><span>'+fmt(+x[0])+'</span><span>'+Number(x[1]).toFixed(4)+'</span></div>'),...bids.map(x=>'<div class="depth-row bid" style="--depth:'+Math.min(100,+x[1]*18)+'%;--depth-color:#72c99b"><span>'+fmt(+x[0])+'</span><span>'+Number(x[1]).toFixed(4)+'</span></div>')].join('');setText('#depthSource',s.name);setText('#wallSpread',fmt(spread));return}catch{}}
box.innerHTML='<div class="depth-empty">Стакан временно недоступен. Остальные экраны продолжают работать.</div>';setText('#depthSource','OFFLINE');setText('#wallSpread','--');
}
function updateGlobalSessions(){
const d=new Date(),h=d.getUTCHours()+d.getUTCMinutes()/60;
const active=(start,end)=>h>=start&&h<end?'ОТКРЫТА':'ЗАКРЫТА';
setText('#sessionAsia',active(0,9));setText('#sessionLondon',active(7,16));setText('#sessionNewYork',active(13,22));
}
function updateVolumeScreen(c){
if(!c?.length)return;
const values=c.slice(-20).map(x=>x.volume||0),max=Math.max(...values,1),bars=$$('#wallVolumeBars i');
bars.forEach((b,i)=>b.style.setProperty('--v',Math.max(4,values[i]/max*100)+'%'));
setText('#wallVolume',Number(c.at(-1).volume||0).toLocaleString('en-US',{maximumFractionDigits:2}));
setText('#volumeSource',(state.marketSource||'PUBLIC DATA').toUpperCase());
}
function marketMarkup(){ $('#marketCards').innerHTML=['BTCUSDT','ETHUSDT','SOLUSDT'].map(s=>'<div class="coin" id="coin-'+s+'"><div class="coin-head"><b>'+s.replace('USDT',' / USDT')+'</b><span>24H</span></div><div class="coin-price">--</div><div class="coin-change muted">Получаем данные…</div></div>').join('')}
$('#openDemo').onclick=openPosition;$('.trade-side').forEach(b=>b.onclick=()=>{state.tradeSide=b.dataset.side;prepareTrade(state.tradeSide)});$('#refreshAnalysis').onclick=()=>refresh($('#terminalSymbol').value,$('#terminalInterval').value);if($('#runScan'))$('#runScan').onclick=async()=>{const b=$('#runScan');b.textContent='◌ Сканирование…';await refresh($('#terminalSymbol').value,$('#terminalInterval').value);b.textContent='↻ Запустить сканирование'};
$('#terminalSymbol').onchange=()=>{state.analysis=null;state.tradePlan=null;$('#openDemo').disabled=true;$('#terminalSignal').textContent='Загружаем новый рынок…';if($('#terminalChartTitle'))$('#terminalChartTitle').textContent='График '+$('#terminalSymbol').value.replace('USDT',' / USDT');refresh($('#terminalSymbol').value,$('#terminalInterval').value).then(()=>drawPositionLines())};$('#terminalInterval').onchange=()=>{state.analysis=null;$('#openDemo').disabled=true;$('#terminalSignal').textContent='Загружаем новый таймфрейм…';refresh($('#terminalSymbol').value,$('#terminalInterval').value)};$('#overviewSymbol').onchange=()=>refresh($('#overviewSymbol').value,$('#overviewInterval').value);$('#overviewInterval').onchange=()=>refresh($('#overviewSymbol').value,$('#overviewInterval').value);$('#riskPercent').onchange=()=>state.analysis&&paintAnalysis(state.analysis);
$$('.lesson-toggle').forEach(b=>b.onclick=()=>{let e=b.nextElementSibling;e.hidden=!e.hidden;b.textContent=e.hidden?'Открыть урок →':'Свернуть урок ↑'});
$$('.quiz-option').forEach(b=>b.onclick=()=>{$('#quizFeedback').textContent=b.dataset.answer==='b'?'Верно. ATR измеряет волатильность, а не направление.':'Неверно. ATR измеряет волатильность, а не направление.';$('#quizFeedback').style.color=b.dataset.answer==='b'?'#73c99a':'#e47777'});
$('#runLab').onclick=async()=>{const el=$('#labResult');el.textContent='Загружаем историю и считаем пересечения…';try{let c=await getKlines($('#labSymbol').value,$('#labInterval').value),cl=c.map(x=>x.close),a=ema(cl,20),b=ema(cl,50),cross=0;for(let i=1;i<a.length;i++)if((a[i-1]-b[i-1])*(a[i]-b[i])<0)cross++;el.innerHTML='<b>'+c.length+' свечей проверено</b><p>Пересечений EMA20/EMA50: <b>'+cross+'</b></p><p class="muted">Это подсчёт событий, не полноценная симуляция доходности. Комиссии, проскальзывание и правила входа/выхода не смоделированы.</p>'}catch{el.textContent='История недоступна. Эксперимент не выполнен.'}};
marketMarkup();updateStats();updateGlobalSessions();updateDepth();setInterval(updateGlobalSessions,60000);setInterval(updateDepth,12000);const academyDone=JSON.parse(localStorage.getItem('club91_academy_done')||'[]');if($('#academyDoneCount'))$('#academyDoneCount').textContent=academyDone.length+'/4';if(new URLSearchParams(location.search).get('academy')==='1')go('academy');refresh($('#terminalSymbol')?.value||'BTCUSDT',$('#terminalInterval')?.value||'15m').then(()=>{tickerCards();if($('#connectionText'))$('#connectionText').textContent='Источник подключён';if($('#connectionSub'))$('#connectionSub').textContent='Публичные рыночные данные'});setInterval(tickerCards,5000);setInterval(()=>{const s=$('#terminalSymbol').value;refresh(s,$('#terminalInterval').value)},60000);
})();