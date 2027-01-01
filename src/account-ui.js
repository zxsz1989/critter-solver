// The imported account and the editable build have separate lifetimes.
const records=Archives(lab),{SP,MS,CP}=records;
const saveKey='tt2.skilllab.account.v1:'+location.pathname+':'+(initial?'personal':'public');
const embedded=initial?.account?records.plan(null,initial.account,'个人预设',0).p:null;
let account=embedded,previous=null,storageMessage='',savedText=null;
function readArchive(){
 try{
  savedText=localStorage.getItem(saveKey);
  if(savedText){
   const cache=JSON.parse(savedText);
   account=records.restore(cache.active);previous=cache.previous?records.restore(cache.previous):null;
  }
 }catch{storageMessage='本地档案不可用，请检查浏览器存储或重新导入。'}
}
function writeArchive(next,prev){
 try{
  const fresh=localStorage.getItem(saveKey);
  if(next&&fresh!==savedText)throw Error('conflict');
  const value=next?JSON.stringify({active:next,previous:prev}):null;
  if(value)localStorage.setItem(saveKey,value);else localStorage.removeItem(saveKey);
  savedText=value;storageMessage='';
 }catch(e){
  if(e.message==='conflict')throw Error('另一页面已更新档案。请刷新后重新导入。');
  if(!next)throw Error('浏览器不允许清除存储，请在浏览器设置中删除本页数据。');
  storageMessage='浏览器未能保存。本次只在当前页面生效，建议下载档案备份。';
 }
 setPref('mon',null);setPref('skill',null);lastAccount=undefined;
 account=next||embedded;previous=prev;
}
function imported(){
 return account?{...defaultData(),...lab.read(JSON.stringify(account.data))}:defaultData();
}
function activate(label){
 backup=imported();$('modal').close();setBase(backup,label);
}
function timeLabel(s){
 return s?(s.via+' · '+(s.at?new Date(s.at).toLocaleString('zh-CN',{hour12:false}):'原始快照')+(s.partial?' · 部分更新':'')):'尚未导入'
}
const dimensions={[SP]:'Skill Points',[MS]:'Max Prestige Stage',[CP]:'Crafting Power',...records.labels};
function archiveValue(p,k){
 const d=p?.data;
 if(!d)return '—';
 if([SP,CP,MS].includes(k))return d.playerStats[k]==null?'—':fmt(+d.playerStats[k]);
 if(!d[k])return '—';
 return Object.keys(d[k]).length+' 项'
}
function metrics(p){
 return '<div class="accountMetrics">'+[SP,MS,CP].map(k=>'<div>'+dimensions[k]+'<b>'+archiveValue(p,k)+'</b></div>').join('')+'</div>'
}
function accountView(){
 const p=account;
 modal('账号档案','<p id="archiveNote"></p>'+(p?metrics(p)+
 '<p class="small">时间为本机导入时间。部分更新表示该组中仍有旧值。Gemstones、Passive Skills等扩展数据保存在档案中，暂不计入评分。</p>'+
 '<div class="historyList">'+Object.entries(dimensions).filter(([k])=>[SP,CP,MS].includes(k)||p.data[k]).map(([k,n])=>
 '<div><span><b>'+n+'</b><small>'+timeLabel(p.stamps[k])+'</small></span><strong>'+archiveValue(p,k)+'</strong></div>').join('')+'</div>':'')+
 '<button class="primary" id="nextImport">导入或更新账号</button><div class="archiveOps">'+
 (p?'<button id="useProfile">恢复档案起点</button><button id="saveProfile">下载档案</button>':'')+
 (previous?'<button id="undoProfile">撤回上次导入</button>':'')+
 (savedText||storageMessage||p!==embedded?'<button id="forget">清除本地档案</button>':'')+'</div>');
 $('archiveNote').textContent=storageMessage||(p?'最近来源　'+timeLabel(p.last)+(p.last.at?'':'（未标注导出时间）'):'尚无账号档案。先导入游戏完整导出，后续可用 Bagu 或 API 更新。');
 $('nextImport').onclick=()=>$('openImport').click();
 if(p){
  $('useProfile').onclick=()=>activate('账号档案');
  $('saveProfile').onclick=()=>{
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(p.data)],{type:'application/json'}));
   a.download='TT2-account-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  };
 }
 if(previous)$('undoProfile').onclick=()=>{
  try{writeArchive(previous,null);activate('已撤回导入')}catch(e){$('archiveNote').textContent=e.message}
 };
 if($('forget'))$('forget').onclick=()=>{
  if(!confirm('清除本页保存的账号和上一版档案？'+(embedded?'个人版文件自带的原始快照仍会保留。':'')))return;
  try{writeArchive(null,null);$('modal').close();boot()}catch(e){$('archiveNote').textContent=e.message}
 }
}
$('archive').onclick=accountView;
function reviewImport(x,via,live=false){
 if(x.Skills&&!x.skillTree&&!x.skill_tree){
  const code=lab.read(JSON.stringify(x));
  const opt=config();
  let stage=opt.stage;if(S.some((s,i)=>code.tree[i]&&s.stage>stage))stage=0;
  $('modal').close();setBase({...defaultData(),sp:Math.max(lab.spend(code.tree),opt.sp||1),stage,cp:opt.cp||0,gear:opt.gear,...code},'临时技能树');return
 }
 const current=account;
 modal('核对账号更新','<div id="originLine"><label>数据来源<select id="via"><option>游戏导出</option><option>Bagu</option><option>官方 API</option><option>补充数据</option></select></label>'+
 (current?'<label>写入方式<select id="combine"><option value="merge">更新同一账号</option><option value="new">换号或重建</option></select></label>':'')+'</div>'+
 '<div id="review"></div><label id="fixCp" hidden> Crafting Power （数据中缺失，请补填）<input id="cpCheck" type="number" min="0" max="10000" inputmode="numeric"></label>'+
 '<div role="alert" id="planError"></div><p class="small">确认后在本浏览器保存账号及上一版档案。不会保存令牌。技能代码会记住试算进度，不替换档案。</p>'+
 '<button id="commit" class="primary">确认导入</button><button class="subtle" id="cancelImport">取消</button>');
 const mode=$('combine'),origin=$('via'),commit=$('commit'),err=$('planError');
 origin.value=via;
 origin.disabled=live||via==='官方 API';if(!origin.disabled)origin.options[2].disabled=true;
 $('cancelImport').onclick=()=>$('modal').close();
 function preview(){
  const old=mode?.value==='merge'?current:null;
  err.textContent='';commit.disabled=true;$('review').innerHTML='';$('fixCp').hidden=true;
  try{
   const result=records.plan(old,x,origin.value),{p,changed,kept}=result;
   const extras=Object.keys(records.labels).filter(k=>!['skillTree','playerStats','equipmentSets'].includes(k)&&p.data[k]);
   const rolled=old&&[SP,MS,CP].some(k=>+archiveValue(old,k).replaceAll(',','')>+archiveValue(p,k).replaceAll(',',''));
   const cols=[SP,MS,CP,'skillTree','equipmentSets'];
   $('review').innerHTML='<div class="historyList">'+cols.map(k=>{
    const from=archiveValue(old,k),to=archiveValue(p,k),diff=old&&from!==to;
    return '<div><span><b>'+dimensions[k]+'</b><small>'+(changed.includes(k)?(p.stamps[k].partial?'部分更新':'本次读取'):to==='—'?'未提供':'沿用 · '+timeLabel(p.stamps[k]))+'</small></span><strong>'+(diff?from+' → ':'')+to+'</strong></div>'
   }).join('')+'</div><p class="small">'+(extras.length?'扩展数据 '+extras.length+' 组 · 本次更新 '+extras.filter(k=>changed.includes(k)).length+' 组。':'')+
   (kept.includes(CP)?'Bagu 补录的 Crafting Power 沿用原档案。':'')+
   (kept.includes('equipmentSets')?'套装列表为空，已保留旧套装。':'')+'</p>'+
   (old?'<p class="accountWarn">'+(rolled?'有数值降低，请检查是否为旧数据或其他账号。':'')+(!old.id||!p.id||!(x.player_code||x.playerCode)?'导出缺少可核对的账号标识，请确认是同一个账号。':'账号标识一致。')+'</p>':
   current?'<p class="accountWarn">将独立建立档案，不沿用原账号的任何字段。</p>':'');
   $('fixCp').hidden=result.decoded.cp!=null;
   $('cpCheck').value='';
   commit.textContent=old?'确认同一账号并合并':current?'确认替换档案':'保存档案并计算';
   commit.disabled=false;
   commit.onclick=()=>{
    try{
     let next=p;
     if(!$('fixCp').hidden){
      const value=$('cpCheck').value;
      if(!value)throw Error('请先填写 Crafting Power 。');
      next=records.plan(old,x,origin.value,Date.now(),value).p;
     }
     writeArchive(next,current);activate('档案已更新');
     if(storageMessage)accountView();
    }catch(e){err.textContent=e.message}
   }
  }catch(e){err.textContent=e.message}
 }
 origin.onchange=preview;if(mode)mode.onchange=preview;preview();
}
function classify(x,bagu){
 if(['total_skill_points','max_stage','skill_tree','equipment_set'].some(k=>Object.hasOwn(x,k)))return '官方 API';
 return bagu?'Bagu':x.skillTree&&x.playerStats?.[CP]!=null?'游戏导出':x.skillTree?'Bagu':'补充数据'
}
readArchive();
