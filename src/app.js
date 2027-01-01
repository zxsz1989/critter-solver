'use strict';
const lab=SkillLab(DATA), S=lab.skills, $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('en-US');
const builds=['Gold Gun','Clan Ship','Shadow Clone','Pet','Heavenly Strike','Dagger'],gold=['Fairy','Heart of Gold','Chesterson'];
const branches=['Knight','Summoner','Warlord','Sorcerer','Rogue','Alchemist'];
const inks=['#fa8880','#f5b16b','#f5d466','#6aaeff','#65dab0','#c19afb'];
const icons=['gun','ship','clone','pet','bolt','dagger'],colors=['#ffbe61','#79baff','#be9aff','#ff917e','#fbe486','#75e9c1'];
const sigils=['sword','pet','ship','bolt','dagger','alchemy'];
const paths={
  mark:'M12 2l6 5-6 8-6-8z M3 11l9 11 9-11 M12 2v12',
  gun:'M3 12l11-8 6 8-12 7z M13 5l3-2 6 8-3 2 M8 10l4 6 M5 16l-3 3 2 3 4-4 M15 16a4 4 0 1 0 4-2',
  ship:'M3 15l4 5h11l4-5H3z M11 3v12 M9 5l-6 7h6z M14 4l6 8h-6z M5 22h14',
  clone:'M3 12l9-9 9 9-9 8z M3 16l9 7 9-7 M8 12l3 1 M16 12l-3 1',
  pet:'M6 16q6-10 12 0c4 6-3 6-6 4-3 2-10 2-6-4z M3 8a2 2 0 1 1 0 4 2 2 0 0 1 0-4 M21 8a2 2 0 1 1 0 4 2 2 0 0 1 0-4 M9 3a2 2.6 0 1 1 0 5.2A2 2.6 0 0 1 9 3 M15 3a2 2.6 0 1 1 0 5.2A2 2.6 0 0 1 15 3',
  bolt:'M14 2L4 14h7l-1 8 10-13h-7z',
  dagger:'M20 3l-4 8-6 6-3-3 6-7z M4 12l8 8 M3 21l5-5 M2 19l3 3 M13 12l4 4 M14 20l7 1-3-6',
  sword:'M21 3l-6 1L6 14l4 4 10-10z M4 12l8 8 M8 16l-5 5 M2 19l3 3',
  alchemy:'M8 3h8 M10 3v7L4 19q0 2 2 2h12q2 0 2-2l-6-9V3 M7 15h10 M12 18h1',
  in:'M12 3v12M7 10l5 5 5-5 M4 15v5h16v-5',
  download:'M12 3v11m-5-4 5 5 5-5 M4 18v3h16v-3',
  copy:'M9 8h11v13H9z M5 16H3V3h11v2',
  undo:'M3 4v6h6 M4 9a9 9 0 1 1 1 9',
  help:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20 M9 9a3 3 0 1 1 4 2.8q-1 .5-1 2.2 M12 17v.2',
  arrow:'M4 12h16m-6-6 6 6-6 6',check:'M3 13l6 6L21 5',x:'M6 6l12 12M6 18L18 6'
};
const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(b=>{if(!b.hasAttribute('aria-label')&&b.textContent)b.setAttribute('aria-label',b.textContent); b.insertAdjacentHTML('afterbegin',svg(b.dataset.icon))});
const zh=('骑士之勇 骑士团 天使光辉 迈达斯意志 致命重击 活力恢复 仙女魅力 野蛮狂怒 神圣之怒 暮光集结 暮光之钟 暮光余辉 '+
'宠物进化 召唤地狱火 黄金之心 伙伴作战 余烬之术 闪电爆发 战斗技巧 火山喷发 闪电突袭 召唤法阵 回响突击 燃烧激情 '+
'统帅 战术洞察 英雄之力 空中突袭 协同进攻 灼热之光 锚定射击 星界觉醒 指挥至上 雷电船帆 电能桅杆 '+
'幻影复仇 极限突破 永恒黑暗 法力虹吸 法力怪 次元转移 闪电打击 禁忌契约 幻影控制 梦魇傀儡师 恐怖契约 '+
'盗窃大师 暗杀 召唤飞刀 隐形 背刺 毒刃 伏击 致命专注 弱点投掷 幸运骰子 幻影之刃 死亡标记 快速致富 '+
'炼金转化 金枪 宝箱怪熏香 迈达斯终极 金枪爆发 爱情药水 迈达斯溢流 黄金射击 萌芽之盐 皇家契约 爆破专家 贤者之流 远古精通').split(' ');
const gearNames=['Shae, the Radiant Beacon','Ignus, the Volcanic Phoenix','Ironheart, the Crackling Tiger','Kor, the Whispering Wave','Styxsis, the Single Touch','Rygal, the Brilliant Engineer','Chained Clockwork','The Fallen Angel','Forsaken Battlemage','Flowering Falconer'];
$('gearlist').innerHTML=gearNames.map((n,i)=>'<label class="check" title="'+lab.gearKeys[i]+'"><input type="checkbox" value="'+lab.gearKeys[i]+'">'+n+'</label>').join('');
const gears=()=>Array.from($('gearlist').querySelectorAll('input'));
let base,tree,last,backup,build,gid,append,mode,view,filter=-1,query='',worker=null,ticket=0,dirty=false,source,working=false;
const defaultData=()=>({sp:10000,stage:0,cp:1,tree:lab.empty(),gear:[],version:'8.2.0'});
function group(id,labels,sel,fn,layout=false){
 const q=$(id);
 q.innerHTML=labels.map((x,i)=>'<button aria-pressed="'+(sel===i)+'" '+(layout?'style="--color:'+colors[i]+'"':'')+'>'+(layout?svg(icons[i]):'')+x+'</button>').join('');
 Array.from(q.children).forEach((b,i)=>b.onclick=()=>fn(i));
}
function groups(){
 group('builds',builds,build,i=>{build=i;update()},true);
 group('golds',gold,gid,i=>{gid=i;update()});
 group('methods',['仅补已点技能','全树重算'],append?0:1,i=>{append=!i;update()});
 $('methods').firstChild.disabled=!base.some(Boolean);
 $('methodNote').textContent=append?'保留已有等级，在已点亮技能中分配余额。':'重新选择技能与前置路径，可能需要洗点。';
 $('qol').disabled=append;
 group('modes',['日常挂机','极限冲层'],mode,i=>{mode=i;$('secs').value=i?10:1;update()});
}
function detect(t){
 const val=id=>t[lab.index[id]];
 const weight=[val('GoldGun')+val('MagnumOpus'),val('ClanShipDmg')+val('ClanShipVoltage'),
  val('CloneDmg')+val('PuppetMaster'),val('PetDmg')+val('PetQTE'),
  val('BurstSkillBoost')+val('TwilightBell'),val('UltraDagger')+val('CriticalHit')];
 if(Math.max(...weight)>=3)build=weight.indexOf(Math.max(...weight));
 const g=[val('FairyGold'),val('PetGoldQTE'),val('ChestGold')];
 if(Math.max(...g)>0)gid=g.indexOf(Math.max(...g));
}
function setBase(v,label){
 resumeTree=null;
 base=v.tree.slice();if(base.some(Boolean))detect(base);source=label;append=base.some(Boolean);
 $('sp').value=v.sp;$('stage').value=v.stage||'';$('cp').value=v.cp;
 $('ver').value=v.version||'8.2.0';
 gears().forEach(el=>el.checked=v.gear.includes(el.value));
 filter=-1;query='';view=2;zoom=-1;update();
}
function boot(){
 build=0;gid=0;mode=0;
 $('weight').value=.7;$('secs').value=1;$('qol').checked=true;$('contracts').checked=true;
 backup=imported();
 setBase(backup,account?(account.last.at?'本地档案':'个人预设'):'示例参数');
}
function update(){groups();compute()}
function config(){
 const val=(id,fallback)=>$(id).value.trim()===''?fallback:Number($(id).value);
 if(!/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test($('ver').value))throw Error('格式版本示例为 8.2.0');
 return {build,gold:gid+6,append,tree:base,sp:val('sp',NaN),stage:val('stage',0),cp:val('cp',1),secs:val('secs',NaN),w:val('weight',NaN),gear:gears().filter(e=>e.checked).map(e=>e.value),contracts:$('contracts').checked,qol:$('qol').checked};
}
const workerSource=SkillLab.toString()+'\nself.onmessage=({data:[d,o]})=>{try{postMessage(SkillLab(d).calculate(o))}catch(e){postMessage({error:e.message})}}';
function message(id,txt){$(id).textContent=txt;$(id).hidden=!txt}
function disable(b){
 for(const k of ['export','download','apply','revert'])$(k).disabled=b;
 $('detailbody').inert=b;
 $('views').inert=b;

}
function compute(jump=false){
 const seq=++ticket;
 if(worker){worker.terminate();worker=null}
 working=true;disable(true);message('error','');message('hints','');$('source').textContent='正在计算…';
 $('editMsg').textContent='';
 let opt;
 function done(r){
  if(ticket!==seq)return;
  if(worker){worker.terminate();worker=null}
  working=false;
  if(r.error){$('source').textContent='等待有效输入';message('error',r.error);message('hints','参数无效，未更新方案。请打开“模拟设置”修正输入。');return}
  disable(false);
  last=r;tree=r.tree.slice();dirty=false;
  if(resumeTree){tree=resumeTree;dirty=true;resumeTree=null}
  render();
  if(!$('monPage').hidden)syncM()
  if(jump)$('settings').close();
 }
 function fallback(){try{done(lab.calculate(opt))}catch(e){done({error:e.message})}}
 try{opt=config()}catch(e){done({error:e.message});return}
 try{
  const url=URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'}));
  try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
  worker.onmessage=e=>done(e.data);
  worker.onerror=e=>{e.preventDefault();if(seq===ticket)fallback()};
  worker.postMessage([DATA,opt]);
 }catch{fallback()}
}
$('showSettings').onclick=()=>$('settings').showModal();
$('hideSettings').onclick=()=>$('settings').close();
$('calc').onclick=()=>compute(true);
for(const id of ['sp','stage','cp','weight','secs','ver','qol','contracts']){
 $(id).oninput=()=>{if(id==='secs'){mode=+$('secs').value===1?0:+$('secs').value===10?1:-1;groups()}compute()};
}
gears().forEach(el=>el.onchange=()=>compute());
$('reset').onclick=()=>{if(confirm('恢复账号档案和默认参数，清除本次模拟调整？'))boot()};
function render(){
 const used=lab.spend(tree),delta=used-lab.spend(base),cap=+$('sp').value;
 $('source').textContent=dirty?'手动调整':source;
 $('profile').textContent=builds[build]+' · '+gold[gid];
 $('bigIcon').style.setProperty('--color',colors[build]); $('bigIcon').innerHTML=svg(icons[build]);
 const changes=tree.filter((n,i)=>n!==base[i]).length;
 $('summary').textContent=fmt(cap)+' SP　/　'+changes+' 项'+(base.some(Boolean)?'调整':'分配')+'　/　Boss '+$('secs').value+' 秒';
 $('used').textContent=fmt(used);$('left').textContent=fmt(cap-used);
 $('deltaLabel').textContent=base.some(Boolean)?'相对起点':'已点亮技能';
 $('delta').textContent=base.some(Boolean)?(delta>0?'+':'')+fmt(delta):tree.filter(Boolean).length+' / 72';
 const c=lab.branches(tree);
 $('strip').innerHTML=c.map((v,i)=>v?'<i style="--color:'+inks[i]+';flex:'+v+'"></i>':'').join('');
 message('hints',dirty?'手调后请核对余量，可将调整结果设为新的补点起点。':last.notes.join(' '));
 $('revert').disabled=!dirty;
 $('apply').disabled=!used;
 detail();rememberSkill();
}
function detail(){
 group('views',['Skill Tree',base.some(Boolean)?'变化':'明细','列表'],[2,0,1].indexOf(view),i=>{view=[2,0,1][i];zoom=-1;filter=-1;query='';detail()});
 $('pager').hidden=!view;
 if(view===2){forest();return}
 $('detailbody').innerHTML=(view?'<div id="filter"><select aria-label="筛选分支"><option value="-1">全部分支</option>'+branches.map((b,i)=>'<option value="'+i+'">'+b+'</option>').join('')+'</select><input aria-label="搜索技能" placeholder="搜索中文或英文技能名"></div>':'')+'<div id="list"></div>';
 if(view){
  const se=$('filter').querySelector('select'),q=$('filter').querySelector('input');
  se.value=filter;q.value=query;
  se.onchange=()=>{filter=+se.value;list()};
  q.oninput=()=>{query=q.value;list()};
 }
 list();
}
function list(){
 const a=S.map((s,i)=>i).filter(i=>view?(filter<0||S[i].branch===filter)&&
  (zh[i]+S[i].name+S[i].id).toLowerCase().includes(query.trim().toLowerCase()):base[i]!==tree[i]);
 if(!a.length){$('list').innerHTML='<div class="empty">'+(view?'没有匹配的技能':'没有等级变化，可提高预算或查看技能树。')+'</div>';return}
 $('list').innerHTML='<table><thead><tr><th>技能名称</th><th class="branchcell">分支</th><th>'+(view?'调整等级':'等级变化')+'</th><th>'+(view?'已用 SP':'增减 SP')+'</th></tr></thead><tbody>'+a.map(i=>{
  const s=S[i],l=tree[i],points=s.cost[l]-(view?0:s.cost[base[i]]),j=s.branch;
  const adjust='<div class="level"><button data-i="'+i+'" data-d="-1" aria-label="降低'+S[i].name+'" '+(!l?'disabled':'')+'>−</button><input type="number" inputmode="numeric" aria-label="'+S[i].name+'等级" min="0" max="'+s.max+'" data-i="'+i+'" value="'+l+'"><button data-i="'+i+'" data-d="1" aria-label="升级'+S[i].name+'" '+(l===s.max?'disabled':'')+'>+</button></div>';
  return '<tr><td><div class="name"><span class="badge" style="--color:'+inks[j]+'">'+svg(sigils[j])+'</span><div><b>'+s.name+'</b><small>'+(view?'Max Lv. '+s.max:'')+'</small></div></div></td><td class="branchcell" style="color:'+inks[j]+'">'+branches[j]+'</td><td>'+(view?adjust:'<div class="change">'+base[i]+svg('arrow')+'<strong>'+l+'</strong></div>')+'</td><td class="'+(view?'':points<0?'negative':'positive')+'">'+(!view&&points>0?'+':'')+fmt(points)+'</td></tr>'
 }).join('')+'</tbody></table>';
 function edit(i,n){
  const t=tree.slice();t[i]=n;
  try{lab.validate(t,+$('stage').value,+$('sp').value)}catch(e){$('editMsg').textContent=e.message;clearTimeout(window.editTimer);window.editTimer=setTimeout(()=>$('editMsg').textContent='',3600);list();return}
  tree=t;dirty=true;$('editMsg').textContent='';render();
 }
 $('list').querySelectorAll('button').forEach(b=>b.onclick=()=>edit(+b.dataset.i,tree[+b.dataset.i]+Number(b.dataset.d)));
 $('list').querySelectorAll('input').forEach(b=>b.onchange=()=>edit(+b.dataset.i,b.value===''?NaN:+b.value));
}
$('revert').onclick=()=>{tree=last.tree.slice();dirty=false;$('editMsg').textContent='';render()};
$('apply').onclick=()=>{base=tree.slice();view=2;append=true;source='自定起点';update()};
function modal(title,body){
 $('mtitle').textContent=title;$('mbody').innerHTML=body;
 if(!$('modal').open)$('modal').showModal()
}
$('modal').onclose=()=>{if(!$('modal').open)$('mbody').replaceChildren()};
$('close').onclick=()=>$('modal').close();
const apiReady=location.protocol==='http:'&&location.hostname==='127.0.0.1'&&document.querySelector('meta[name="tt2-api"][content="local"]');
function openApi(){
 const help='<p>游戏内打开「Options → Services → Player API Token」生成玩家令牌。无需提供游戏密码。</p>';
 if(!apiReady){
  modal('API 同步 · 需要本机服务',help+'<p>当前是静态版，支持直接粘贴游戏导出或官方接口的 JSON 响应。在线同步还需站主向 Game Hive 申请应用令牌。</p><p>在完整项目目录运行 <code>tools/start-local.ps1</code>，按提示输入应用令牌，再从本机服务地址打开模拟器。应用令牌不要放进网页或 GitHub。</p><a href="https://tt2-docs.gamehivegames.com/" target="_blank" rel="noopener noreferrer">查看 Game Hive 官方说明 ↗</a><button id="importBack" class="primary">返回文件和文本导入</button>');
  $('importBack').onclick=()=>$('openImport').click();return
 }
 modal('从 Game Hive 同步',help+
 '<label>玩家令牌<input id="pt" type="password" autocomplete="off" maxlength="36" spellcheck="false" placeholder="仅在本次请求中使用"></label>'+
 '<p>本机服务仅向 Game Hive 发送玩家令牌，请求Skill Tree、Skill Points、Max Prestige Stage、Equipment Sets、Monuments及赛季收支。不保存令牌。同步后可预览并合并账号数据，每次请求后请等待两分钟。</p>'+
 '<div id="apiMsg" role="status"></div><button id="syncNow" class="primary">同步并计算</button><button id="importBack" class="subtle">返回文件和文本导入</button>');

 const pt=$('pt'),status=$('apiMsg'),btn=$('syncNow'),back=$('importBack');
 back.onclick=()=>$('openImport').click();
 btn.onclick=async()=>{
  const token=pt.value.trim();
  if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(token)){status.textContent='请检查玩家令牌格式。';return}
  btn.disabled=back.disabled=true;pt.value='';status.textContent='正在从 Game Hive 读取…';
  try{
   const res=await fetch('/api/player',{method:'POST',headers:{'Content-Type':'application/json','X-TT2-Local':'1'},credentials:'omit',redirect:'error',body:JSON.stringify({player_token:token}),signal:AbortSignal.timeout(30000)});
   const result=await res.json();
   if(!btn.isConnected||!$('modal').open)return;
   if(!res.ok){status.textContent=result.error||'读取失败，请检查本机服务。';return}
   reviewImport(result,'官方 API',true);
  }catch(e){status.textContent=e.name==='Error'?e.message:'请求未完成，请确认本机服务运行正常。'}
  finally{btn.disabled=back.disabled=false}
 }
}
$('openImport').onclick=()=>{
 modal('导入技能数据','<section class="bagu"><div class="line"><b>Bagu 导入</b><a class="push" id="toBagu" href="https://tt2.bagu.biz/monuments/?lang=cn" target="_blank" rel="noopener noreferrer">打开 Bagu ↗</a></div><p>在 Bagu 点「通过 API 获取」→「复制导出数据」，然后回这里读取。仅在信任该网站时向它提供玩家令牌。也可以直接粘贴游戏导出。</p><button id="fromClip">从剪贴板读取导出数据</button></section><p>支持账号导出、Skills 代码和官方 API 响应。请勿粘贴令牌。仅导入 Skills 时请核对总点数和套装。</p><input id="file" type="file" accept=".json,.txt,text/plain,application/json"><textarea spellcheck="false" id="raw" aria-label="账号数据" placeholder="粘贴 JSON，或在上方选择文件"></textarea><p class="small">导入后请核对流派和金币来源。账号档案可在本浏览器保存。仅导入 Skills 不覆盖档案。</p><div id="badImport" role="alert"></div><button class="primary" id="load">预览导入</button><button id="restore" style="margin-top:10px">查看账号档案</button> <button class="subtle" id="openApi">'+(apiReady?'官方 API 同步':'官方 API 说明')+'</button>');
 $('openApi').onclick=openApi;
 const raw=$('raw'),err=$('badImport');
 let bagu=false; const clearPreview=()=>{bagu=false;err.textContent=''};
 raw.oninput=clearPreview;
 $('fromClip').onclick=async()=>{
  const btn=$('fromClip');clearPreview();btn.disabled=true;
  try{
   const str=await navigator.clipboard.readText();
   if(!btn.isConnected||!$('modal').open)return;
   if(!str.trim().startsWith('{')||str.length>3000000){err.textContent='剪贴板中没有可用的导出。请点 Bagu 的「复制导出数据」，不要复制令牌。';return}
   try{records.parse(str)}catch(e){err.textContent='无法识别为完整技能数据，请核对 Bagu 导入详情，或改用游戏导出。';return}
   raw.value=str;bagu=true;$('load').click();
  }catch{if(btn.isConnected){raw.focus();err.textContent='浏览器未允许读取剪贴板，请在上方文本框长按粘贴或按 Ctrl+V。'}}
  finally{btn.disabled=false}
 };
 $('file').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  raw.value='';clearPreview();
  if(f.size>3000000){err.textContent='请选择小于 3 MB 的文件';return}
  try{raw.value=await f.text()}catch{err.textContent='无法读取文件'}
 };
 $('restore').onclick=accountView;
 $('load').onclick=()=>{
  try{
   const x=records.parse(raw.value);reviewImport(x,classify(x,bagu));
  }catch(e){err.textContent=e.message}
 };
};
function makeCode(){const opt=config();lab.validate(tree,opt.stage,opt.sp);return lab.encode(tree,$('ver').value)}
$('export').onclick=async()=>{
 const code=makeCode();
 modal('复制技能树','<p id="copyNote">可在游戏的技能树存档中尝试导入。请先保存原有方案，避免覆盖。</p><textarea id="out" readonly aria-label="技能代码"></textarea><button class="primary" id="again">复制代码</button><p class="small">仅含技能等级，格式版本可在高级设置调整。未验证所有游戏版本的导入兼容性。</p>');
 const ta=$('out'),note=$('copyNote');ta.value=code;
 const copy=async()=>{
  try{await navigator.clipboard.writeText(code);note.textContent='已复制。请先保存游戏原有技能树，再选择空存档。'}
  catch{ta.select();note.textContent='浏览器未允许自动复制，请长按或按 Ctrl+C 手动复制。'}
 };
 $('again').onclick=copy;await copy();
};
$('download').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([makeCode()],{type:'text/plain;charset=utf-8'}));
 a.download='TT2-'+builds[build]+'-'+gold[gid]+'-'+lab.spend(tree)+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
};
$('about').onclick=()=>{
 const csv='https://github.com/rawrzcookie/TT2_CSV/blob/'+DATA.csv+'/csv/',repo='https://github.com/rawrzcookie/rawrzcookie.github.io/tree/'+DATA.model+'/javascripts/';
 modal('数据来源与适用范围','<p>四合一 · <a href="https://tt2.bagu.biz/monuments/?lang=cn" target="_blank" rel="noopener noreferrer">纪念碑资料</a> · <a href="https://tt2.bagu.biz/alchemy/?lang=cn" target="_blank" rel="noopener noreferrer">本期炼金配方</a> · <a href="https://github.com/zxsz1989/critter-solver" target="_blank" rel="noopener noreferrer">项目仓库</a>。纪念碑和炼金使用离线快照，需按赛季更新。Critter 独立保存棋盘。</p><h3>技能表 · '+DATA.csv.slice(0,8)+'</h3><p>来自社区维护的 <a href="'+csv+'SkillTreeInfo2.0.csv" target="_blank" rel="noopener noreferrer">技能数据</a>、<a href="'+csv+'ActiveSkillInfo.csv" target="_blank" rel="noopener noreferrer">主动技能</a> 和 <a href="'+csv+'EquipmentSetInfo.csv" target="_blank" rel="noopener noreferrer">套装数据</a>，本地快照不会随游戏自动变化。游戏名称按英文显示，搜索也可输入中文别名。</p><h3>计算模型 · '+DATA.model.slice(0,8)+'</h3><p>参考 <a href="'+repo+'" target="_blank" rel="noopener noreferrer">Rawrzcookie</a> 的系数和辅助模板。技能以对数收益评分，金币权重默认 0.70。日常和冲层用同一 Boss 约 1 秒、10 秒估算 Lightning Strike，假设 Shadow Clone 开启并达到可用等级。Contracts 和 Multi-Cast 假设有足够 Mana维持。</p><p>仅补点保留现有等级，只在已点亮技能中优化。全树重算先选择主技能、辅助项和可行前置路径，再以动态规划分配其余点数。仅在已选路径和评分模型内比较，不保证全局最优。手调后请先点“设为补点起点”，再改参数。</p><p>六个分支共 72 项，全满 '+fmt(DATA.cap)+' 点是表内理论容量。实际受关卡、前置、单级成本和设置限制。Max Prestige Stage留空或填 0 时忽略关卡限制。</p><p>完整导出读取技能树、持有点数、Max Prestige Stage、Crafting Power 与相关套装。导入时按关键技能等级猜测伤害流派与金币来源，需自行核对。未逐项模拟Monuments、Gemstones、装备词条、回蓝、实战法术覆盖和每小时收益。</p><p>账号档案及上一版保存在本浏览器，可在「档案」中清除。个人版自带的初始导出随文件保存。文本和文件只在本地解析。玩家令牌同步通过本机服务联系 Game Hive，不保存令牌。默认 8.2.0 仅为技能树导出格式字段。游戏和数据权利归原作者所有。</p>');
};
// Original skill emblems. The two layers describe the main shape and its facets.
const shapes={
 sword:['M6 47l12-14-7-7 4-3 7 4L42 6l12-2-2 13-21 19 4 8-4 2-7-7-13 13z','M24 30L49 8 28 34zM14 28l17 14-10-12z'],
 shield:['M30 4L53 13 49 35 41 46 30 54 18 46 10 35 7 13z','M30 9v39L18 37l-4-20zM33 19l11-3-4 13z'],
 wings:['M28 46C12 45 6 32 4 9l20 12 6 13 7-14 19-11Q50 46 32 46L30 53z','M9 17l14 11 3 9-13-8zM51 17L36 35l5-12z'],
 sun:['M30 3l7 16 16-8-7 16 11 5-13 6 6 14-16-7-5 11-6-13-17 6 9-15-12-7 15-5-4-13 12 8z','M29 14l6 12 10 6-11 3-6 10-3-12-10-5 11-3z'],
 crown:['M10 43L4 12l15 12L30 6l11 18 15-12-6 31-20 6z','M10 22l5 16 13 6-8-14zM30 14l6 13-6 8-6-8z'],
 bolt:['M29 5h21L34 24h13L13 55l10-22H10z','M32 9h9L21 28h-4zM31 28h8L22 42z'],
 fire:['M28 54Q2 48 12 23l6 9Q14 23 32 3q-1 12 10 20l3-9Q65 48 33 54z','M30 50Q16 42 31 26l3 11 5-4q2 14-9 17z'],
 heart:['M30 51C19 43 1 30 6 16 12 2 26 9 30 16 36 4 52 5 55 20 57 32 40 45 30 51z','M11 21Q14 8 24 16l-9 9zM28 40l21-17-8 13-11 10z'],
 star:['M29 3l8 17 19 2-14 13 4 19-16-9-17 8 4-18L4 22l18-3z','M29 11l1 20-18-7 13-1zM32 32l9 15-10-7z'],
 moon:['M46 43Q16 39 33 5C-3 7 0 57 34 54q12-1 19-13z','M25 10Q1 24 21 44 8 21 25 10zM42 11l3 6 7 3-7 3-3 7-3-7-6-3 6-3z'],
 bell:['M7 43l7-9 1-12Q15 12 25 11l1-6h8l1 6q10 2 10 13l1 10 7 9zM24 47h12q-6 14-12 0z','M19 34q-1-17 9-19l-5 19zM14 39l17-2 11 2z'],
 paw:['M10 39Q30 7 50 39q6 17-19 10Q5 56 10 39zM6 16q9-4 10 10-7 8-10-10zM18 9q10-10 10 9-10 8-10-9zM33 14q6-17 10-4-2 15-10 9zM45 21q9-14 10-3-5 17-10 8z','M16 41l12-12-4 10z'],
 gem:['M5 22L16 8h28l11 14-25 31z','M10 22h40L30 33zM30 12l8 8H22zM30 46l-9-21 9 8z'],
 ring:['M30 5l10 6 12 4-1 12 4 11-11 7-7 9-12-3-11-1-4-12-6-10 8-9 5-10z','M29 11L16 34l25 5zM29 47l14-22-25-5z'],
 ship:['M4 34l20 3 27-4-10 15-26 2zM28 5h4v28H13zM35 11l15 16-15 3z','M12 39l31-1-6 4-18 2zM26 15v14l-8 1z'],
 eye:['M3 29Q28-7 57 29 30 66 3 29z','M16 29a14 14 0 1 0 28 0 14 14 0 1 0-28 0M25 31a6 6 0 1 0 12 0 6 6 0 1 0-12 0'],
 helm:['M9 44L8 22 17 9 30 5 45 9 52 22 50 45 36 52l3-18 7-9-16 5-16-5 8 10 3 17z','M15 21l3-9 12-4-4 14zM31 10l3 12 12-2z'],
 anchor:['M25 21a9 9 0 1 1 10 0v5h9v6h-9v11l8-5-4-3 14-3-1 15-4-4-18 12-18-12-4 4-1-15 14 3-4 3 8 5V32h-9v-6h9z','M29 10a3 3 0 1 0 2 6 3 3 0 1 0-2-6zM28 22h3v26h-3z'],
 drop:['M30 4Q49 25 49 34a19 19 0 1 1-38 0Q11 26 30 4z','M29 13Q4 41 26 46 17 38 29 13z'],
 ghost:['M8 51l2-27Q10 6 30 6q19 0 20 18l3 28-12-8-10 9-11-9z','M15 22l13 7-3 6-8-3zM45 22l-13 7 3 6 8-3z'],
 book:['M9 17L35 5l16 9v30L24 55 8 44z','M13 17l22-9 10 6-21 9zM12 23l9 5v20l-9-6zM29 32l15-7v4l-15 7z'],
 skull:['M17 40Q4 34 10 18 15 5 30 6q19-1 22 18 2 11-9 16l-2 11H20z','M14 23l13 5-4 7-8-3zM46 23l-13 5 4 7 8-3zM27 41l3-7 4 7z'],
 dice:['M6 17L30 5l24 12-2 25-22 12L7 42z','M11 18l19-9 18 9-18 8zM14 26l5 3v6l-5-3zM20 37l6 3v6l-6-3zM38 33l6-3v6l-6 3z'],
 coin:['M6 30a24 24 0 1 0 48 0 24 24 0 1 0-48 0','M30 12l13 18-13 18-13-18zM12 28Q13 14 26 11z'],
 gun:['M4 26L37 8l10 20-18 8 6 13-11 4-8-14-5 2zM39 8l7-3 10 20-7 3z','M10 27l25-13 2 4-25 13zM28 33l10-8-1-3zM43 9l3-1 6 14z'],
 chest:['M6 44V20Q7 11 16 11h29q9 0 9 10v23L30 51z','M10 18l12 1v9l-12-2zM37 19l13-2v9l-13 2zM26 24h8l-1 12h-6zM9 32l13 3v8l-12-3z'],
 flask:['M20 6h20v6h-4v11l16 20q3 8-6 8H13q-8 0-5-8l16-20V12h-4z','M27 12h5v14l7 9-9-2-11 4 8-13zM15 44l7-6-2 6z'],
 scroll:['M10 48Q20 36 16 10q2-6 9-4h27l-4 12h-5q4 18-5 34H11z','M21 13h19l-1 4H21zM22 24h16l-2 4H22zM21 32h11l-2 4H20z'],
 bomb:['M35 14l6-6 10 8-6 8Q56 42 37 52 8 60 7 33 7 12 35 14z','M12 35q0-16 16-17L17 31zM45 6l4-4 1 5 7 1-6 4z']
};
const artKeys=(
 'sword shield:sword wings:sun wings:coin sword:fire drop:sun wings:star helm:fire sun:bolt moon:wings bell:moon moon:star '+
 'paw fire heart:coin shield:paw fire:paw bolt:paw sword:shield fire:bolt paw:bolt ring:paw bolt:ring heart:fire '+
 'helm eye:star sword:crown ship shield:helm sun:sword anchor star:ring crown:helm ship:bolt bolt:ship '+
 'ghost drop moon:ghost drop:bolt ghost:drop ring:moon bolt book:skull ghost:moon skull:ghost skull:book '+
 'coin:eye sword:skull sword:star eye:moon skull:sword sword:drop eye:bolt sword:eye skull:bolt dice moon:sword skull:star coin:bolt '+
 'flask:coin gun chest crown:coin gun:fire flask:heart coin:drop gun:bolt gem:flask scroll:crown bomb ring:gem book:star').split(' ');
const pigments=['#ff5848','#fc9135','#f6c44a','#4795ff','#2cd29c','#af62fc'];
function emblem(i){
 const hue=pigments[S[i].branch], [a,b]=artKeys[i].split(':');
 const draw=(k,fill,tr='')=>{const [body,light]=shapes[k];return '<g transform="'+tr+'"><path d="'+body+'" fill="'+fill+'" stroke="#201833" stroke-width="3.3" stroke-linejoin="round"/><path d="'+light+'" fill="#fff9cd" fill-rule="evenodd"/></g>'};
 const basic=['coin','crown','gun','chest','star','bolt','sun','bell','anchor'].includes(a)?'#ffb72e':['moon','sword','shield','ghost','helm','scroll'].includes(a)?'#bcefff':a==='heart'||a==='fire'?'#ff5b43':hue;
 return '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M3 5L25 20 20 0 35 18 55 1 44 22 60 20 46 38 59 52 36 45 28 60 18 41 0 44 14 31z" fill="#fff6c8" opacity=".24"/>'+draw(a,basic,b?'translate(-1 -1) scale(.9)':'')+(b?draw(b,b==='heart'||b==='fire'?'#ff564f':b==='drop'||b==='gem'?'#50efed':'#ffb226','translate(27 24) scale(.57)'):'')+'<path d="M10 3l1.5 5L16 10l-4.5 1.5L10 16l-2-4.5L3 10l5-2z" fill="white"/></svg>'
}

let zoom=-1;
function setZoom(i){
 zoom=i;view=2;detail();
 if($('views').getBoundingClientRect().top<0)$('views').scrollIntoView({block:'start'})
}
function checkLevel(i,n){
 const s=S[i],t=tree.slice();t[i]=n;
 if(!Number.isInteger(n)||n<0||n>s.max)return '等级应为 0 至 '+s.max+' 的整数';
 const cost=lab.spend(t)-lab.spend(tree),left=+$('sp').value-lab.spend(tree);
 try{lab.validate(t,+$('stage').value,Number.MAX_SAFE_INTEGER)}catch(e){
  return e.message
 }
 if(cost>left)return '还差 '+fmt(cost-left)+' 点，请先降低其他技能等级。';
 return '';
}
function nodeHTML(i){
 const s=S[i],l=tree[i],change=l-base[i],mark=base.some(Boolean)&&change;
 const p=lab.index[s.parent],lit=p===undefined||tree[p]>0;
 const col=positions[i],fork=s.tier===2&&col!==2;
 const line=s.tier===1?'':'<span aria-hidden="true" class="wire '+(l?'lit':'')+(fork?' bend'+col:'')+'"></span>';
 const locked=!l&&((+ $('stage').value>0&&+$('stage').value<s.stage)||!lit||
  S.reduce((sum,x,j)=>sum+(x.branch===s.branch&&x.tier<s.tier?x.cost[tree[j]]:0),0)<s.req);
 const state=locked?'未解锁':l===s.max?'已满级':l?'已点亮':'未点亮';
 return '<div class="cell" style="grid-column:'+col+';grid-row:'+s.tier+'">'+line+
 '<button type="button" data-skill="'+i+'" class="node '+(l?'on':'off')+(l===s.max?' full':'')+(locked?' locked':'')+'" title="'+s.name+' '+l+'/'+s.max+' · '+state+'" aria-label="'+S[i].name+' '+l+' 级，'+state+'">'+
 '<span class="tile">'+emblem(i)+'<b>'+l+'</b>'+(mark?'<i class="'+(change<0?'down':'')+'">'+(change>0?'+':'')+change+'</i>':'')+(locked?'<u></u>':'')+'</span><span class="nodeName">'+S[i].name+'</span></button></div>'
}
const positions=[];
S.forEach((s,i)=>{positions[i]=s.tier===1?2:s.tier===2?S.slice(0,i).filter(x=>x.branch===s.branch&&x.tier===2).length+1:positions[lab.index[s.parent]]});
function forest(){
 const counts=lab.branches(tree);
 $('detailbody').innerHTML=(zoom<0?'':'<div class="zoomBar"><button id="allTrees">‹ 六系总览</button><button id="prevTree" aria-label="上一系">‹</button><b>'+branches[zoom]+'</b><button id="nextTree" aria-label="下一系">›</button></div>')+
 '<div id="forest" class="'+(zoom<0?'all':'one')+'">'+branches.map((name,j)=>{
 if(zoom>=0&&j!==zoom)return '';
 const ids=S.map((_,i)=>i).filter(i=>S[i].branch===j);
 return '<section class="branch" style="--hue:'+pigments[j]+';--tone:'+inks[j]+'">'+
 '<button class="branchHead" data-branch="'+j+'" aria-label="'+(zoom<0?'放大'+name:'返回总览')+'">'+svg(sigils[j])+'<strong>'+name+'</strong><b>'+fmt(counts[j])+'</b><span>'+(zoom<0?'⤢':'−')+'</span></button>'+
 '<div class="canopy">'+ids.map(nodeHTML).join('')+'</div></section>'
 }).join('')+'</div><div class="key"><span>点图标调级 · 点职业名'+(zoom<0?'放大':'返回')+'</span><span><i></i>已点亮</span><span><i></i>满级</span><span><i></i>未点亮</span></div>';
 if(zoom>=0){
  $('allTrees').onclick=()=>setZoom(-1);$('prevTree').onclick=()=>setZoom((zoom+5)%6);$('nextTree').onclick=()=>setZoom((zoom+1)%6)
 }
 $('forest').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-branch'))setZoom(zoom<0?+b.dataset.branch:-1);
  else inspectSkill(+b.dataset.skill);
 }
}
function inspectSkill(i){
 const s=S[i],l=tree[i],j=s.branch,p=lab.index[s.parent],c=s.cost,free=+$('sp').value-lab.spend(tree);
 const prereq=[p!==undefined?S[p].name+' ≥ 1 级':'',s.req?'前几层累计 '+s.req+' 点':'',s.stage?'Max Prestige Stage ≥ '+fmt(s.stage):''].filter(Boolean);
 modal(branches[j]+' · 第 '+s.tier+' 层','<div class="inspector" style="--hue:'+pigments[j]+';--tone:'+inks[j]+'"><div class="selected"><span class="tile">'+emblem(i)+'</span><div><h2>'+s.name+'</h2></div><strong>'+l+' / '+s.max+'</strong></div>'+
 '<p>起始 '+base[i]+' 级　已用 '+fmt(c[l])+' 点　剩余 '+fmt(free)+' 点</p>'+
 '<div class="adjust"><button id="less" '+(!l?'disabled':'')+'>− 1</button><input aria-label="目标等级" type="number" inputmode="numeric" id="target" min="0" max="'+s.max+'" value="'+l+'"><button id="more" '+(l===s.max?'disabled':'')+'>+ 1</button></div>'+
 '<div class="adjust prices"><span>'+(!l?'最低等级':'返还 '+(c[l]-c[l-1])+' 点')+'</span><button id="confirmLevel">设置等级</button><span>'+(l===s.max?'已满级':'需要 '+(c[l+1]-c[l])+' 点')+'</span></div>'+
 '<div id="why" role="status"></div><p class="requirements">前置条件　'+(prereq.join(' · ')||'无')+'</p><div class="line"><button id="baseLevel">恢复起始等级</button><button class="push" id="finishEdit">完成</button></div></div>');
 function change(n){
  const problem=checkLevel(i,n);
  if(problem){$('why').textContent=problem;return}
  if(n!==tree[i]){tree[i]=n;dirty=true;$('editMsg').textContent='';render()}
  inspectSkill(i)
 }
 $('less').onclick=()=>change(l-1);$('more').onclick=()=>change(l+1);
 $('confirmLevel').onclick=()=>change($('target').valueAsNumber);
 $('target').onkeydown=e=>{if(e.key==='Enter')$('confirmLevel').click()};
 $('target').oninput=()=>{const n=$('target').valueAsNumber;$('why').textContent=checkLevel(i,n)||(n>l?'需要 ':'返还 ')+Math.abs(c[n]-c[l])+' 点'};
 $('baseLevel').onclick=()=>change(base[i]);$('finishEdit').onclick=()=>$('modal').close();
 if(l<s.max)$('why').textContent=checkLevel(i,l+1);
}
