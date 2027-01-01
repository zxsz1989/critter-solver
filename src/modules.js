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
 const name=location.hash.slice(1)||getPref('tab'),which=Math.max(0,tabs.indexOf(name));
 ['skillPage','monPage','alchemyPage','critterPage'].forEach((id,i)=>{$(id).hidden=which!==i});
 Array.from($('tabbar').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===which));
 document.body.dataset.tool=tabs[which];
 $('showSettings').hidden=which>=2;$('openImport').hidden=which>=2;
 setPref('tab',tabs[which]);
 if(which===1)syncM();
 if(which===2&&resumeAlchemy!==null){const prior=resumeAlchemy;resumeAlchemy=null;runBrew(prior,true)}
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
$('monRestore').onclick=()=>{setPref('mon',null);lastAccount=undefined;syncM()};
// Preserve solver indices and saved values when sorting the display like the in-game list.
const displayMon=M.map((_,i)=>i).sort((a,b)=>Number(!!M[a].max)-Number(!!M[b].max));
function monBadge(i,rank=0,jump=false){
 const m=M[i],tag=jump?'button':'span';
 return '<'+tag+' class="monBadge mon'+m.family+'" '+(jump?'type="button" data-locate="'+i+'" title="定位到 '+m.en+'"':'')+'>'+
 (rank?'<em>'+rank+'</em>':'')+
 '<i aria-hidden="true" class="monArt monArt'+m.id+'"></i>'+
 '<span class="monName"><b>'+m.en+'</b><small>'+m.bonus+'</small></span></'+tag+'>'
}
function monGroup(i,pos){
 const m=M[i],prev=M[displayMon[pos-1]];
 if(prev&&!!prev.max===!!m.max&&prev.family===m.family)return '';
 const label=m.max?'Max Lv. '+m.max:SEASON.families[m.family].name;
 if(prev?.max&&m.max)return '';
 return '<h3 class="monGroup '+(m.max?'capped':'mon'+m.family)+'">'+label+'</h3>'
}
$('mResult').addEventListener('click',e=>{
 const hit=e.target.closest('[data-locate]');if(!hit)return;
 const input=$('lv'+hit.dataset.locate);
 input.focus({preventScroll:true});input.select();input.scrollIntoView({block:'center'})
});
// Optional private snapshot. Applying it only changes the editable simulation.
$('useMonShot').onclick=()=>{
 const shot=initial?.monSnapshot;
 if(!shot||account!==embedded)return;
 M.forEach((m,i)=>{
  const row=shot.rows[m.id];
  showNumber($('lv'+i),row.lv,true);$('en'+i).checked=!!row.e;
 });
 showNumber($('budget'),shot.balance,false);
 note('monNote','已载入 '+shot.date+' 实机快照 · 仅用于试算，未改写账号档案');
 calcM()
};
function syncM(){
 $('useMonShot').hidden=!initial?.monSnapshot||account!==embedded;
 if(!$('useMonShot').hidden)note('useMonShot','使用实机快照 · '+initial.monSnapshot.date);
 $('mbuild').value=build;$('mgold').value=gid;
 if(lastAccount===account&&$('monList').children.length){calcM();return}
 lastAccount=account;
 const d=account?.data||{},sets=d.equipmentSets||[],src=d.monuments||{};
 const present=M.filter(m=>+src['SeasonalArtifact'+m.id]?.lv>0).length;
 note('monNote',present?'已读取 '+present+' / 33 座 · '+timeLabel(account.stamps.monuments):'请导入游戏数据，或在下方输入已发现的 Monuments 等级。');
 $('eventSets').value=SEASON.sets.Event.filter(x=>sets.includes(x)).length;
 $('mythSets').value=SEASON.sets.Mythic.filter(x=>sets.includes(x)).length;
 $('solo').value=+d.raidStats?.['Solo Raid World Reached']||0;
 $('days').value=Math.max(1,Math.floor((Date.now()-Date.UTC(2026,10,26))/86400000)+1);
 $('monList').innerHTML=displayMon.map((i,pos)=>{
  const m=M[i];
  const obj=src['SeasonalArtifact'+m.id],v=Number(obj?.lv)||0;
  return monGroup(i,pos)+'<div class="monEdit">'+monBadge(i)+'<input class="levelK" type="text" inputmode="decimal" aria-label="'+m.en+'等级" min="0" max="'+(m.max||10000000)+'" id="lv'+i+'" title="'+v+'" data-exact="'+v+'" value="'+kLevel(v)+'"><label class="check"><input id="en'+i+'" type="checkbox" '+(m.max?'disabled aria-label="Max Lv. 40"':(+obj?.e?'checked':''))+'><span>'+(m.max?'Max Lv. 40':'Enchanted')+'</span></label></div>'
 }).join('');
 $('budget').value='';delete $('budget').dataset.exact;$('budget').title='';$('reserve').checked=false;
 const calc=currentM();
 if(calc.free>0)showNumber($('budget'),calc.free,false);
 restoreMon();calcM()
}
function currentM(){
 const lv=M.map((m,i)=>numValue($('lv'+i),true)),ench=M.map((m,i)=>$('en'+i).checked);
 note('monStats','Monuments '+lv.filter(n=>n>0).length+' / '+M.length+'　✦ Enchanted '+ench.filter((e,i)=>e&&lv[i]>0&&!M[i].max).length+' / '+M.filter(m=>!m.max).length);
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
  rememberMon();
  const {lv,ench,s}=currentM(),box=$('mResult'),step=+$('stride').value;
  const budget=numValue($('budget'));
  if(!Number.isFinite(budget)||budget<0)throw Error('请输入非负余额，如 1.5e80');
  if(!lv.some(Boolean)){box.innerHTML='<h2>先添加 Monuments</h2><p>选择上方「导入账号」读取完整导出或 Bagu 数据，也可以直接在下面填入等级。只对本赛季已发现的 Monuments 计算。</p>';return}
  const complete=s.count>=M.length+M.filter(m=>!m.max).length;
  const reserved=$('reserve').checked&&!complete?s.next:0;
  const cfg={budget:Math.max(0,budget-reserved),step,build,gold:gid,goldWeight:+$('weight').value,factors:{
    soloRaidWorld:+$('solo').value,seasonDay:+$('days').value,activeSpell:+$('spells').value,
    equipmentSet:account?.data?.equipmentSets?.length||0,eventSet:+$('eventSets').value,mythicSet:+$('mythSets').value}};
  if(Object.values(cfg.factors).some(x=>!Number.isInteger(x)||x<0||x>1e6)||cfg.factors.activeSpell>12)throw Error('请检查套装、法术或赛季天数。');
  const plan=kit.monuments(lv,ench,cfg),upgrade=plan.rows.filter(x=>x.b>x.a).sort((x,y)=>y.spent-x.spent);
  const byEff=plan.rows.filter(x=>x.eff>-Infinity).sort((x,y)=>y.eff-x.eff);
  const enchant=plan.rows.filter(x=>x.enchant>0).sort((x,y)=>y.enchant-x.enchant);
  const line=(a,b,c,d)=>'<div class="planRow">'+monBadge(a,b,true)+'<span><b>'+c+'</b><small>'+d+'</small></span></div>';
  const picks=upgrade.map(x=>line(x.i,0,kLevel(x.a)+' → '+kLevel(x.b),'+'+kLevel(x.b-x.a)+' 级 · '+sci(x.spent))).join('');
  const ranks=byEff.map((x,i)=>line(x.i,i+1,'花费 '+sci(10**x.cost),'相对效率 '+(10**(x.eff-byEff[0].eff)*100).toFixed(2)+'%')).join('');
  box.innerHTML='<div class="line"><h2>'+builds[build]+' · '+gold[gid]+'</h2><small class="push">升级 '+upgrade.length+' 座</small></div>'+
   tileStats([['预计花费',sci(plan.spent)],['剩余余额',sci(Math.max(0,budget-plan.spent))],['收益分 Δlog₁₀',plan.gain.toFixed(2)]])+
   (picks||'<p>当前预算下没有可执行的升级，请检查可用余额、预留费用与升级步长。</p>')+
   (complete?'<p>所有 Monuments 已完成 Enchant。</p>':'<div class="nextBuy"><b>第 '+(s.count+1)+' 次 Discover / Enchant · '+sci(s.next)+'</b><p>按 Enchant 预计收益排序，点名称定位到等级</p>'+
   '<div class="monChoice">'+(enchant.slice(0,3).map((x,n)=>monBadge(x.i,n+1,true)).join('')||'暂无候选')+'</div></div>')+
   '<details><summary>再升 '+kLevel(step)+' 级的相对效率 · '+byEff.length+' 座</summary>'+ranks+'</details>'+
   '<p class="small">比较单项加成和所有 Monuments 伤害的合计收益。模拟步长 '+kLevel(step)+'，批量搜索 '+kLevel(plan.chunk)+' 级。升级计划不含附魔，附魔榜仅供选择参考，不保证全局最优。</p>';
 }catch(e){note('mResult',e.message)}
}
$('estimate').onclick=()=>{showNumber($('budget'),currentM().free,false);calcM()};
$('planM').onclick=()=>{calcM();if(innerWidth<761)$('mResult').scrollIntoView({block:'start'})};
$('monPage').addEventListener('change',e=>{if(!['mbuild','mgold'].includes(e.target.id))calcM()});

const mats=SEASON.ing,prizes=SEASON.goal;
const rewardKeys='helm scroll shield gem coin crown scroll sword sword helm bolt paw book shield star sword dice'.split(' ');
function pict(body){return '<svg class="ingredient" viewBox="0 0 36 36" fill="none" stroke="#111525" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>'}
function prizePic(i){
 const [a,b]=shapes[rewardKeys[i]];
 const color=['#87e0ec','#fff3b0','#bbbcca','#ff785a','#ffc249','#ba8cfa','#6aeae6','#87edac','#ebcc67','#ffa226','#479aff','#ff97c1','#9cbdfb','#5ec5e7','#79f4cd','#ff7979','#cd94ff'][i];
 return pict('<g transform="scale(.6)" stroke-width="3"><path d="'+a+'" fill="'+color+'"/><path d="'+b+'" stroke="none" fill="#fff9de" fill-rule="evenodd"/></g>')
}
const prizeLabel=i=>'<span class="rewardLabel">'+prizePic(i)+prizes[i]+'</span>';

const hues=['#dedfee','#aade78','#ff998e','#fadb7d','#93c6ff','#ffa887','#86ccfc','#d1a2ff','#a5cf5b','#edbaff','#75dd99','#e0b286','#ff9166','#ffbd62','#caadff','#c8daee'];
const mat=i=>'<span class="material" style="--mat:'+hues[i]+'">' + '<span class="bagItem bag'+i+'" aria-hidden="true"></span>'+mats[i]+'</span>';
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
$('filterA').onchange=$('filterB').onchange=()=>{catalog();keepAlchemy(getPref('alchemy')?.plan??null)};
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
function runBrew(all,resuming=false){
 stopAlchemy();const s=supply(),i=+$('objective').value,j=+$('second').value;
 if(s.some(n=>!Number.isSafeInteger(n)||n<0||n>99999)){note('aResult','库存应为 0 到 99999 的整数。');return}
 keepAlchemy(all);note('aResult','正在计算可执行配方…');
 if(!resuming&&innerWidth<761)$('aResult').scrollIntoView({block:'start'});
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
 $('aResult').innerHTML='<h2>合成路线</h2><p>填写持有数量，选好奖励后计算。已有高级材料会优先使用，缺少的中间材料会沿配方逐级补齐。</p><h3>可获得 '+prizes[+$('objective').value]+' 的组合</h3>'+
 SEASON.pairs.filter(x=>x[2]===+$('objective').value).map(([a,b,k,v])=>act(a,b,prizeLabel(k)+' × '+v)).join('');
}
$('brew').onclick=()=>runBrew(false);$('allBrew').onclick=()=>runBrew(true);
function fillStock(values){mats.forEach((_,i)=>$('qty'+i).value=values[i]||'');idleBrew()}
$('sampleStock').onclick=()=>{fillStock([30,45,60,3,4]);storeStock();keepAlchemy()};
$('resetStock').onclick=()=>{fillStock([]);try{localStorage.removeItem(stockKey)}catch{}keepAlchemy()};
$('stock').oninput=()=>{idleBrew();storeStock();keepAlchemy()};
$('objective').onchange=$('second').onchange=()=>{idleBrew();keepAlchemy()};
