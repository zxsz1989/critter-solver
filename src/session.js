// Keep a simulation separate from imported facts. An account change invalidates old edits.
const prefKey=name=>saveKey+':'+name;
function getPref(key){try{return JSON.parse(localStorage.getItem(prefKey(key)))}catch{return null}}
function setPref(key,data){
 try{if(data===null)localStorage.removeItem(prefKey(key));else localStorage.setItem(prefKey(key),JSON.stringify(data))}
 catch{$('about').title='浏览器未允许保存，当前更改只在本页生效'}
}
function markAccount(){return [account?.last.at||0,account?.data.playerStats[SP]||0,account?.data.playerStats[MS]||0].join('-')}
function rememberSkill(){
 if(working||!tree||$('export').disabled)return;
 try{setPref('skill',{account:markAccount(),o:config(),ver:$('ver').value,mode,manual:dirty?tree:null,view,zoom,filter,query})}catch{}
}
let resumeTree=null;
function startSkill(){
 const pref=getPref('skill'),o=pref?.o;
 if(pref?.account===markAccount()&&o){
  try{
   if(o.append)lab.validate(o.tree,o.stage,o.sp);else lab.validate(o.tree);
   if(pref.manual)lab.validate(pref.manual,o.stage,o.sp);
   if(!builds[o.build]||!gold[o.gold-6]||!Array.isArray(o.gear)||!Number.isInteger(o.sp)||o.sp<=0||o.sp>DATA.cap)throw Error();
   backup=imported();base=o.tree.slice();build=o.build;gid=o.gold-6;append=!!o.append;mode=pref.mode;
   source='上次方案';view=[0,1,2].includes(pref.view)?pref.view:2;zoom=branches[pref.zoom]?pref.zoom:-1;
   filter=branches[pref.filter]?pref.filter:-1;query=String(pref.query||'').slice(0,100);
   for(const [k,v] of Object.entries({sp:o.sp,stage:o.stage||'',weight:o.w,cp:o.cp,secs:o.secs,ver:pref.ver}))$(k).value=v;
   $('qol').checked=o.qol;$('contracts').checked=o.contracts;
   gears().forEach(el=>el.checked=o.gear.includes(el.value));
   resumeTree=pref.manual;update();return
  }catch{setPref('skill',null)}
 }
 boot()
}
const mPrefInputs=['stride','spells','eventSets','mythSets','days','solo'];
function rememberMon(){
 if(lastAccount!==account||!$('lv0'))return;
 const lv=M.map((_,i)=>numValue($('lv'+i),true)),ench=M.map((_,i)=>$('en'+i).checked),budget=numValue($('budget'));
 if(!Number.isFinite(budget)||budget<0||lv.some((v,i)=>!Number.isInteger(v)||v<0||v>(M[i].max||10000000)))return;
 setPref('mon',{account:markAccount(),lv,ench,budget,dayStamp:Math.floor(Date.now()/86400000),reserve:$('reserve').checked,params:mPrefInputs.map(k=>$(k).value)});
}
function restoreMon(){
 const m=getPref('mon');
 if(m?.account!==markAccount()||m.lv?.length!==M.length||m.ench?.length!==M.length||!Array.isArray(m.params))return;
 M.forEach((_,i)=>{showNumber($('lv'+i),m.lv[i],true);$('en'+i).checked=m.ench[i]});
 mPrefInputs.forEach((k,i)=>$(k).value=m.params[i]);
 if(+m.params[mPrefInputs.indexOf('days')]===m.dayStamp-Math.floor(Date.UTC(2026,10,26)/86400000)+1)
  $('days').value=Math.max(1,Math.floor((Date.now()-Date.UTC(2026,10,26))/86400000)+1);
 $('reserve').checked=m.reserve;if(m.budget)showNumber($('budget'),m.budget,false);else{$('budget').value='';delete $('budget').dataset.exact}
 note('monNote','已恢复 Monuments 试算 · 可点「还原等级」重新读取档案')
}
function keepAlchemy(plan=null){
 setPref('alchemy',{goal:$('objective').value,second:$('second').value,a:$('filterA').value,b:$('filterB').value,plan});
}
function storeStock(){
 const arr=supply();if(arr.every(n=>Number.isInteger(n)&&n>=0&&n<100000))try{localStorage.setItem(stockKey,JSON.stringify(arr))}catch{}
}
let resumeAlchemy=null;
function startTools(){
 const al=getPref('alchemy');
 if(al){
  for(const [k,v] of Object.entries({objective:al.goal,second:al.second,filterA:al.a,filterB:al.b}))
   if(Array.from($(k).options).some(opt=>opt.value===v))$(k).value=v;
  if(typeof al.plan==='boolean')resumeAlchemy=al.plan;
 }
 let stock=[];try{stock=JSON.parse(localStorage.getItem(stockKey))||[]}catch{}
 fillStock(stock);catalog();startSkill();showTab();
}
window.addEventListener('pagehide',()=>{rememberSkill();rememberMon()});
$('monPage').addEventListener('input',()=>rememberMon());
$('views').addEventListener('click',rememberSkill);
$('detailbody').addEventListener('click',rememberSkill);
$('detailbody').addEventListener('change',rememberSkill);
$('detailbody').addEventListener('input',e=>{if(e.target.type==='search'||e.target.type==='text')rememberSkill()});
