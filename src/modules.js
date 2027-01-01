const kit=Toolkit(SEASON),M=SEASON.mon,stockKey='tt2.alchemy.2026-12';
const tabs=['skills','monuments','alchemy','critter'];
const selectOpts=(names,def='')=>(def?'<option value="-1">'+def+'</option>':'')+names.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('');
function sci(x){
 if(!Number.isFinite(x))return '—';
 return x.toExponential(2).replace('e+','e')
}
function kLevel(v){return v>=1000?(v/1000).toFixed(2)+'k':String(v)}
function parseLevel(s){
 const m=/^([0-9]+(?:[.][0-9]+)?)\s*(k?)$/i.exec(s.trim().replaceAll(',',''));
 if(!m)return NaN;
 const val=Number(m[1])*(m[2]?1000:1);
 return Math.abs(val-Math.round(val))<1e-7?Math.round(val):NaN
}
// Store the exact value separately from its short display form.
function showNumber(el,v,isLevel){
 el.dataset.exact=String(v);el.value=isLevel?kLevel(v):sci(v);el.title=String(v)
}
function numValue(el,isLevel=false){
 if(el.dataset.exact!==undefined)return Number(el.dataset.exact);
 return isLevel?parseLevel(el.value):Number(el.value.trim().replaceAll(',',''))
}
$('monPage').addEventListener('input',e=>{
 if(e.target.matches('#budget,.levelK')){delete e.target.dataset.exact;e.target.title=''}
});
$('monPage').addEventListener('focusin',e=>{
 const el=e.target;
 if(el.matches('#budget,.levelK')&&el.dataset.exact!==undefined){el.value=el.dataset.exact;el.select()}
});
$('monPage').addEventListener('focusout',e=>{
 const el=e.target;
 if(el.matches('#budget,.levelK')&&el.value.trim()){
  const k=el.matches('.levelK'),v=numValue(el,k);if(Number.isFinite(v)&&v>=0)showNumber(el,v,k)
 }
});
const note=(id,v)=>$(id).textContent=v;
function tileStats(pairs){return '<div class="accountMetrics">'+pairs.map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('')+'</div>'}
let lastAccount,loadedCritter=false;
function showTab(){
 const name=location.hash.slice(1),which=Math.max(0,tabs.indexOf(name));
 ['skillPage','monPage','alchemyPage','critterPage'].forEach((id,i)=>{$(id).hidden=which!==i});
 Array.from($('tabbar').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===which));
 document.body.dataset.tool=tabs[which];
 $('showSettings').hidden=which>=2;$('openImport').hidden=which>=2;
 if(which===1)syncM();
 if(which===3&&!loadedCritter){
  loadedCritter=true;
  const bytes=Uint8Array.from(atob(CRITTER),c=>c.charCodeAt(0));
  $('solver').srcdoc=new TextDecoder().decode(bytes)
 }
 window.scrollTo(0,0)
}
window.addEventListener('hashchange',showTab);
Array.from($('tabbar').children).forEach((b,i)=>b.onclick=()=>{location.hash=tabs[i]});
$('mbuild').innerHTML=selectOpts(builds);$('mgold').innerHTML=selectOpts(gold);
$('mbuild').onchange=()=>{build=+$('mbuild').value;update();calcM()};
$('mgold').onchange=()=>{gid=+$('mgold').value;update();calcM()};
$('monArchive').onclick=accountView;
$('monRestore').onclick=()=>{lastAccount=undefined;syncM()};
function syncM(){
 $('mbuild').value=build;$('mgold').value=gid;
 if(lastAccount===account&&$('monList').children.length)return;
 lastAccount=account;
 const d=account?.data||{},sets=d.equipmentSets||[],src=d.monuments||{};
 const present=M.filter(m=>+src['SeasonalArtifact'+m.id]?.lv>0).length;
 note('monNote',present?'已读取 '+present+' / 33 座 · '+timeLabel(account.stamps.monuments):'请导入游戏数据，或在下方输入已发现的纪念碑等级。');
 $('eventSets').value=SEASON.sets.Event.filter(x=>sets.includes(x)).length;
 $('mythSets').value=SEASON.sets.Mythic.filter(x=>sets.includes(x)).length;
 $('solo').value=+d.raidStats?.['Solo Raid World Reached']||0;
 $('days').value=Math.max(1,Math.floor((Date.now()-Date.UTC(2026,10,26))/86400000)+1);
 $('monList').innerHTML=M.map((m,i)=>{
  const obj=src['SeasonalArtifact'+m.id],v=Number(obj?.lv)||0;
  return '<div class="monEdit"><span><b>'+m.zh+'</b><small>'+m.en+(m.max?' · 上限 40':'')+'</small></span><input class="levelK" type="text" inputmode="decimal" aria-label="'+m.zh+'等级" min="0" max="'+(m.max||10000000)+'" id="lv'+i+'" title="'+v+'" data-exact="'+v+'" value="'+kLevel(v)+'"><label class="check"><input id="en'+i+'" type="checkbox" '+(+obj?.e?'checked':'')+'>附魔</label></div>'
 }).join('');
 $('budget').value='';delete $('budget').dataset.exact;$('budget').title='';$('reserve').checked=false;
 const calc=currentM();
 if(calc.free>0)showNumber($('budget'),calc.free,false);
 calcM()
}
function currentM(){
 const lv=M.map((m,i)=>numValue($('lv'+i),true)),ench=M.map((m,i)=>$('en'+i).checked);
 const stats=account?.data?.playerStats||{},s=kit.estimate(lv,ench,+stats.Mementos);
 const direct=stats['Mementos Balance'];
 const free=direct!=null?+direct:s.left;
 const available=Number.isFinite(free)&&free>=0&&lv.some(Boolean);
 $('estimate').disabled=!available;
 note('estimate',direct!=null?'使用接口余额':'使用估算');
 note('estimateNote',available?(direct!=null?'接口 ':'累计减估算支出 ≈ ')+sci(free):'余额未知，请手填');
 return {lv,ench,free:available?free:0,s}
}
function calcM(){
 try{
  const {lv,ench,s}=currentM(),box=$('mResult'),step=+$('stride').value;
  const budget=numValue($('budget'));
  if(!Number.isFinite(budget)||budget<0)throw Error('请输入非负余额，如 1.5e80');
  if(!lv.some(Boolean)){box.innerHTML='<h2>先添加纪念碑</h2><p>选择上方「导入账号」读取完整导出或 Bagu 数据，也可以直接在下面填入等级。只对本赛季已发现的纪念碑计算。</p>';return}
  const reserved=$('reserve').checked?s.next:0;
  const cfg={budget:Math.max(0,budget-reserved),step,build,gold:gid,goldWeight:+$('weight').value,factors:{
    soloRaidWorld:+$('solo').value,seasonDay:+$('days').value,activeSpell:+$('spells').value,
    equipmentSet:account?.data?.equipmentSets?.length||0,eventSet:+$('eventSets').value,mythicSet:+$('mythSets').value}};
  if(Object.values(cfg.factors).some(x=>!Number.isInteger(x)||x<0||x>1e6)||cfg.factors.activeSpell>12)throw Error('请检查套装、法术或赛季天数。');
  const plan=kit.monuments(lv,ench,cfg),upgrade=plan.rows.filter(x=>x.b>x.a).sort((x,y)=>y.spent-x.spent);
  const byEff=plan.rows.filter(x=>x.eff>-Infinity).sort((x,y)=>y.eff-x.eff);
  const enchant=plan.rows.filter(x=>x.enchant>0).sort((x,y)=>y.enchant-x.enchant);
  const line=(a,b,c,d)=>'<div class="planRow"><span><b>'+a+'</b><small>'+b+'</small></span><span><b>'+c+'</b><small>'+d+'</small></span></div>';
  const picks=upgrade.map(x=>line(M[x.i].zh,M[x.i].en,kLevel(x.a)+' → '+kLevel(x.b),'+'+kLevel(x.b-x.a)+' 级 · '+sci(x.spent))).join('');
  const ranks=byEff.map((x,i)=>line((i+1)+'　'+M[x.i].zh,M[x.i].en,'花费 '+sci(10**x.cost),'相对效率 '+(10**(x.eff-byEff[0].eff)*100).toFixed(2)+'%')).join('');
  box.innerHTML='<div class="line"><h2>'+builds[build]+' · '+gold[gid]+'</h2><small class="push">升级 '+upgrade.length+' 座</small></div>'+
   tileStats([['预计花费',sci(plan.spent)],['剩余余额',sci(Math.max(0,budget-plan.spent))],['收益分 Δlog₁₀',plan.gain.toFixed(2)]])+
   (picks||'<p>当前预算下没有可执行的升级，请检查可用余额、预留费用与升级步长。</p>')+
   '<div class="nextBuy"><b>第 '+(s.count+1)+' 次发现或附魔 · '+sci(s.next)+'</b><p>未附魔的无上限纪念碑，按预计独立收益排序</p>'+
   (enchant.slice(0,3).map(x=>M[x.i].zh).join('　›　')||'暂无候选')+'</div>'+
   '<details><summary>再升 '+kLevel(step)+' 级的相对效率 · '+byEff.length+' 座</summary>'+ranks+'</details>'+
   '<p class="small">比较单项加成和所有纪念碑伤害的合计收益。模拟步长 '+kLevel(step)+'，批量搜索 '+kLevel(plan.chunk)+' 级。升级计划不含附魔，附魔榜仅供选择参考，不保证全局最优。</p>';
 }catch(e){note('mResult',e.message)}
}
$('estimate').onclick=()=>{showNumber($('budget'),currentM().free,false);calcM()};
$('planM').onclick=()=>{calcM();if(innerWidth<761)$('mResult').scrollIntoView({block:'start'})};
$('monPage').addEventListener('change',e=>{if(!['mbuild','mgold'].includes(e.target.id))calcM()});

const mats='暗影 甲虫 水晶 闪电 浆果 辣椒 水 力量 毒液 精华 树叶 橡果 鳞片 火焰 灵魂 钢铁'.split(' ');
const prizes='头像 部落卷轴 普通装备 锻造碎片 活动货币 活动装备 幸运卷轴 幸运武器 英雄武器 传奇装备 特权券 宠物蛋 突袭卡 稀有装备 技能点 独特装备 万能卡'.split(' ');
// Original vial, creature and mineral illustrations. Each silhouette has a unique index.
const drawings=[
 '<path d="M20 3Q16 14 30 11Q38 24 22 32Q1 35 4 18L9 21Q7 10 20 3Z" fill="#703fb5"/><path d="M18 9L16 20 10 15Q9 29 21 29L28 16 21 18Z" fill="#b665ff"/><path fill="#fff08a" d="M11 20l6 3-2 3zM25 19l-3 7-3-3z"/>',
 '<path d="M4 9l5 6-6 4 5 3-5 7M32 9l-5 6 6 4-5 3 5 7M12 3l5 7M23 3l-5 7" fill="none"/><ellipse cx="18" cy="10" rx="7" ry="6" fill="#24425a"/><ellipse cx="18" cy="21" rx="11" ry="12" fill="#35bb80"/><path d="M18 10V33M7 18l11 7 11-7" fill="#228185"/><path d="M10 16L16 11 12 18Z" fill="#baffa9" stroke="none"/>',
 '<path d="M4 12L14 3 27 5 33 16 18 33 6 24Z" fill="#4c9ef7"/><path d="M14 3l7 8-3 22L8 14z" fill="#5ce5fa"/><path d="M21 11l6-6-1 13-8 15z" fill="#7587ff"/><path d="M5 12L14 3 21 11 9 15Z" fill="#c5ffff"/>',
 '<path d="M17 2h13L21 15h9L9 34l5-14H5z" fill="#ffad16"/><path d="M19 5h6l-8 12h6l-10 9 5-9H10z" fill="#fffbb3" stroke="none"/>',
 '<path d="M15 13Q7 14 5 3Q17 2 19 9Q24 1 33 5L23 15z" fill="#81c642"/><circle cx="14" cy="19" r="9" fill="#fe7182"/><circle cx="24" cy="19" r="8" fill="#ad386b"/><circle cx="17" cy="25" r="8" fill="#e33768"/><path d="M9 16l5-3m0 11l3-3" stroke="#ffcec9"/>',
 '<path d="M3 30Q16 27 18 10 25 4 31 12Q30 33 3 30Z" fill="#f24039"/><path d="M16 10Q21 6 26 7L30 2 34 4 29 10 31 16 23 12 19 16Z" fill="#79d044"/><path d="M11 28Q20 25 22 17" stroke="#ffc192" fill="none"/>',
 '<path d="M18 2Q30 16 30 22A12 12 0 0 1 6 22Q6 16 18 2Z" fill="#3b93ff"/><path d="M19 6Q30 27 12 30 6 25 11 17Z" stroke="none" fill="#61e4ff"/><path d="M15 15Q9 23 13 24" stroke="white" fill="none"/>',
 '<path d="M16 2l7 6 9-1-2 9 5 7-8 3-5 8-7-4-10 1 1-10-4-6 10-5z" fill="#ff6838"/><path d="M7 19L19 6l10 12-11 12z" fill="#ffba26"/><path d="M13 19l6-8 4 8-6 6z" fill="#ffffa7"/>',
 '<path d="M12 3h12v6l-2 1v4q15 8 6 17-10 5-20 0-9-9 6-17v-4l-2-1z" fill="#9eb6e7"/><path d="M7 21l8 1 12-3q8 14-10 13Q5 32 7 21Z" fill="#b2f740"/><path d="M13 4h10v4H13Z" fill="#c18b46"/><path d="M13 23l3 2m4-2 3-2m-7 7h4" fill="none"/>',
 '<path d="M7 23L3 13 13 14 18 2 24 12 33 11 30 23 18 33Z" fill="#974dda"/><path d="M18 9L9 22 18 30 27 22Z" fill="#de89ff"/><path d="M18 14l-4 7 5 4 3-6z" fill="#fff1ff" stroke="none"/>',
 '<path d="M6 29Q1 10 20 7L32 3Q34 33 6 29Z" fill="#71ca45"/><path d="M3 34L27 10 17 22 28 20M15 22L14 13" fill="none" stroke="#254c3d"/>',
 '<path d="M7 18Q6 30 18 34 31 29 29 18Z" fill="#f2ac4c"/><path d="M5 19Q4 8 15 8L18 2 22 4 20 8Q32 9 31 19Z" fill="#9f572e"/><path d="M10 15l5-3m-3 10 2 5" stroke="#ffe69a"/>',
 '<path d="M2 12L13 3 21 11 33 8Q34 28 17 34L5 25Z" fill="#3fa694"/><path d="M7 14l7-7 6 9L28 13 17 28Z" fill="#97fbdb"/><path d="M6 19l10 12 13-12" fill="none" stroke="#1c6277"/>',
 '<path d="M16 2Q31 11 27 19L32 14Q38 31 19 34 1 32 5 14L10 20Q9 11 16 2Z" fill="#ff5b27"/><path d="M17 11Q27 23 22 30L28 24Q19 39 10 25L16 26Z" fill="#ffdc48"/>',
 '<path d="M17 4Q31 4 30 19L34 30 24 28 18 34 11 28 3 31 6 17Q7 4 17 4Z" fill="#85dbef"/><path d="M12 9Q3 24 19 27L26 16Q22 6 12 9Z" fill="#e1fffd" stroke="none"/><path d="M12 15v5m10-5v5" stroke-width="3"/>',
 '<path d="M3 20l6-9L25 5l8 8v10l-18 8L3 26z" fill="#78889f"/><path d="M9 11L25 5l8 8-19 7z" fill="#deeffd"/><path d="M14 20l19-7v10l-18 8z" fill="#9db4c9"/><path d="M17 20l7-3-4 9-4 1z" stroke="none" fill="#f6feff"/>'
];
const rewardKeys='helm scroll shield gem coin crown scroll sword sword helm bolt paw book shield star sword dice'.split(' ');
function pict(body){return '<svg class="ingredient" viewBox="0 0 36 36" fill="none" stroke="#111525" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>'}
function prizePic(i){
 const [a,b]=shapes[rewardKeys[i]];
 const color=['#87e0ec','#fff3b0','#bbbcca','#ff785a','#ffc249','#ba8cfa','#6aeae6','#87edac','#ebcc67','#ffa226','#479aff','#ff97c1','#9cbdfb','#5ec5e7','#79f4cd','#ff7979','#cd94ff'][i];
 return pict('<g transform="scale(.6)" stroke-width="3"><path d="'+a+'" fill="'+color+'"/><path d="'+b+'" stroke="none" fill="#fff9de" fill-rule="evenodd"/></g>')
}
const prizeLabel=i=>'<span class="rewardLabel">'+prizePic(i)+prizes[i]+'</span>';

const hues=['#bda6ed','#71cd99','#69cbed','#fadb7d','#fd869b','#fc8363','#75b4ef','#ffcc60','#a5cf5b','#9e97f9','#68d4ac','#d8a978','#82d9d1','#ff935c','#8cbaff','#b2c6dd'];
const mat=i=>'<span class="material" style="--mat:'+hues[i]+'">' + pict(drawings[i])+mats[i]+'</span>';
$('stock').innerHTML=mats.map((m,i)=>'<label title="'+SEASON.ing[i]+'">'+mat(i)+'<input type="number" aria-label="'+m+'库存" id="qty'+i+'" min="0" max="99999" inputmode="numeric" placeholder="0"></label>').join('');
$('objective').innerHTML=selectOpts(prizes);$('objective').value=14;
$('second').innerHTML=selectOpts(prizes,'不设次选');
$('filterA').innerHTML=selectOpts(mats,'全部材料');$('filterB').innerHTML=selectOpts([...prizes,'合成新材料'],'全部结果');
const supply=()=>mats.map((v,i)=>$('qty'+i).value===''?0:$('qty'+i).valueAsNumber);
const act=(a,b,result,n)=>'<div class="planRow brewStep"><span>'+mat(a)+' + '+mat(b)+'</span><span><b>'+result+'</b>'+(n?'<small>制作 '+fmt(n)+' 次</small>':'')+'</span></div>';
function catalog(){
 const i=+$('filterA').value,k=+$('filterB').value,match=([a,b])=>i<0||a===i||b===i;
 const list=[...SEASON.craft.filter(x=>match(x)&&(k<0||k===17)).map(([a,b,c])=>act(a,b,mat(c))),
  ...SEASON.pairs.filter(x=>match(x)&&(k<0||x[2]===k)).map(([a,b,c,n])=>act(a,b,prizeLabel(c)+' × '+n))];
 note('nRecipes',list.length+' / 136');$('recipes').innerHTML=list.join('')||'<p>没有对应配方</p>'
}
$('filterA').onchange=$('filterB').onchange=catalog;
catalog();
let cauldron=null;
function stopAlchemy(){
 if(cauldron){cauldron.terminate();cauldron=null}
}
function renderBrew(r){
 const i=+$('objective').value,j=+$('second').value;
 const actions=r.actions.map(x=>act(x.a,x.b,mat(x.c)+' × '+x.n,x.n));
 const rewards=r.counts.flatMap((n,k)=>{const [a,b,g,v]=SEASON.pairs[k];return n?[act(a,b,prizeLabel(g)+' × '+fmt(v*n),n)]:[]});
 $('aResult').innerHTML='<h2>'+prizeLabel(i)+' × '+fmt(r.totals[i])+(j>=0&&j!==i?'　'+prizeLabel(j)+' × '+fmt(r.totals[j]):'')+'</h2>'+
  '<p>'+(r.exact?'已完成整数规划搜索':'已达到搜索限时，显示当前可行解')+' · '+fmt(r.nodes)+' 个分支</p>'+
  (actions.length?'<h3>01　先合成材料</h3>'+actions.join(''):'')+
  (rewards.length?'<h3>'+(actions.length?'02':'01')+'　兑换奖励</h3>'+rewards.join(''):'<p>材料不足。下方图鉴可筛选目标配方。</p>')+
  '<h3>剩余库存</h3><p>'+ (r.left.map((n,k)=>n?mat(k)+' × '+n:'').filter(Boolean).join('　')||'全部用完')+'</p>';
}
function brewJob(data,stock,one,two,all){
 const lab=Toolkit(data);
 const cap=1+Math.max(...data.pairs.map(a=>a[3]))*stock.reduce((a,b)=>a+b,0);
 if(two>=0&&!all&&cap>90000000)throw Error('混合奖励库存过大，请分批计算或只选首选。');
 const solve=(i,j,ms)=>lab.optimize(stock,data.goal.map((_,k)=>k===i?(j>=0&&j!==i?cap:1):k===j?1:0),ms);
 return all?data.goal.map((_,i)=>solve(i,-1,260)):solve(one,two,2200)
}
function runBrew(all){
 stopAlchemy();const s=supply(),i=+$('objective').value,j=+$('second').value;
 if(s.some(n=>!Number.isSafeInteger(n)||n<0||n>99999)){note('aResult','库存应为 0 到 99999 的整数。');return}
 note('aResult','正在计算可执行配方…');
 if(innerWidth<761)$('aResult').scrollIntoView({block:'start'});
 const args=[SEASON,s,i,j,all];
 function finish(out){
  stopAlchemy();
  if(out.error){note('aResult',out.error);return}
  if(!all){renderBrew(out);return}
  $('aResult').innerHTML='<h2>各奖励独立计算</h2><p>每行都使用全部库存，不能叠加。带 ≈ 的数量是限时可行解，点选奖励查看步骤。</p>'+
   out.map((r,k)=>'<button class="compareReward" data-goal="'+k+'">'+prizeLabel(k)+'<b>'+(r.exact?'':'≈ ')+fmt(r.totals[k])+'　›</b></button>').join('');
  $('aResult').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('objective').value=b.dataset.goal;$('second').value=-1;runBrew(false)});
 }
 function fallback(){try{finish(brewJob(...args))}catch(e){finish({error:e.message})}}
 try{
  const code=Toolkit.toString()+'\n'+brewJob.toString()+'\nself.onmessage=e=>{try{postMessage(brewJob(...e.data))}catch(x){postMessage({error:x.message})}}';
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  try{cauldron=new Worker(url)}finally{URL.revokeObjectURL(url)}
  cauldron.onmessage=e=>finish(e.data);cauldron.onerror=e=>{e.preventDefault();fallback()};cauldron.postMessage(args)
 }catch{fallback()}
}
function idleBrew(){
 $('objectiveIcon').innerHTML=prizePic(+$('objective').value);$('secondIcon').innerHTML=+$('second').value<0?'':prizePic(+$('second').value);
 stopAlchemy();
 $('aResult').innerHTML='<h2>合成路线</h2><p>填写持有数量，选好奖励后计算。已有高级材料会优先使用，缺少的中间材料会沿配方逐级补齐。</p><h3>可获得'+prizes[+$('objective').value]+'的组合</h3>'+
 SEASON.pairs.filter(x=>x[2]===+$('objective').value).map(([a,b,k,v])=>act(a,b,prizeLabel(k)+' × '+v)).join('');
}
$('brew').onclick=()=>runBrew(false);$('allBrew').onclick=()=>runBrew(true);
function fillStock(values){mats.forEach((_,i)=>$('qty'+i).value=values[i]||'');idleBrew()}
$('sampleStock').onclick=()=>fillStock([30,45,60,3,4]);
$('resetStock').onclick=()=>{fillStock([]);try{localStorage.removeItem(stockKey)}catch{}};
$('stock').oninput=()=>{idleBrew();const arr=supply();if(arr.every(n=>Number.isInteger(n)&&n>=0&&n<100000))try{localStorage.setItem(stockKey,JSON.stringify(arr))}catch{}};
$('objective').onchange=$('second').onchange=idleBrew;
try{fillStock(JSON.parse(localStorage.getItem(stockKey))||[])}catch{idleBrew()}
showTab();
