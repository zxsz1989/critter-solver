'use strict';
// Archive stores normalized game exports, independent of simulated levels, settings and credentials.
function Archives(lab){
 const SP='Skill Points Owned',MS='Max Prestige Stage',CP='Crafting Power';
 const labels={skillTree:'Skill Tree',equipmentSets:'Equipment Sets',playerStats:'Player Stats',gemstones:'Gemstones',passiveSkills:'Passive Skills',splashStats:'Skip Stats',monuments:'Monuments',artifacts:'Artifacts',petLevels:'Pets',raidStats:'Raid Stats',raidCards:'Raid Cards',raid_card_research:'Raid Card Research','clanTechResearchID.Rewards':'Clan Research',gemstonesResearch:'Gemstone Research',boostedCards:'Boosted Cards',titanCards:'Titan Cards',titanResearch:'Titan Research'};
 const kinds=['个人预设','游戏导出','Bagu','官方 API','补充数据','手填'];
 const own=(o,k)=>Object.hasOwn(o,k);
 const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const missing=x=>x==null||typeof x==='string'&&!x.trim();
 function scrub(o,depth=0){
  if(depth>10)throw Error('数据嵌套层数异常');
  if(Array.isArray(o))return o.filter(x=>!missing(x)).map(x=>scrub(x,depth+1));
  if(obj(o)){
   const clean=Object.create(null);
   for(const [k,v] of Object.entries(o)){
    if(/token|password|secret|api.?key|authentication|^__proto__$|^constructor$|^prototype$/i.test(k)||missing(v))continue;
    clean[k]=scrub(v,depth+1);
   }
   return clean
  }
  if(typeof o==='string'&&/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(o.trim()))throw Error('数据中疑似包含令牌，请改用游戏导出。');
  return o
 }
 function parse(raw){
  if(typeof raw!=='string'||raw.length>3000000)throw Error('文件不能超过 3 MB');
  let x;try{x=JSON.parse(raw.trim())}catch{throw Error('请粘贴完整的 JSON 导出，不要粘贴令牌。')}
  if(!obj(x))throw Error('需要一个游戏导出对象');
  return x
 }
 const stamp=(via,at)=>({via,at});
 function plan(old,x,via,at=Date.now(),manualCP){
  if(!obj(x)||!kinds.includes(via))throw Error('数据来源不正确');
  const isApi=['skill_tree','total_skill_points','max_stage','equipment_set','seasonal_artifacts','seasonal_relics_received'].some(k=>own(x,k));
  if(isApi)via='官方 API';
  const id=x.player_code??x.playerCode;
  if(id!=null&&(typeof id!=='string'||!/^[a-z0-9_-]{1,60}$/i.test(id)))throw Error('账号标识无效');
  if(id&&old?.id&&id!==old.id)throw Error('账号标识不同，已停止合并。请选「换号或重建」独立导入。');
  const p=old?structuredClone(old):{data:{},stamps:{}};
  const d=p.data,changed=[],kept=[],now=stamp(via,at);
  p.id=id||p.id||'';p.last=now;
  const input=Object.fromEntries(Object.keys(labels).filter(k=>own(x,k)).map(k=>[k,x[k]]));
  if(isApi){
   input.playerStats={[SP]:x.total_skill_points,[MS]:x.max_stage};
   if(x.skill_tree!=null){
    if(!Array.isArray(x.skill_tree))throw Error('API 技能树格式有误');
    const map=Object.create(null);
    for(const row of x.skill_tree){
     if(typeof row?.skill_id!=='string'||own(map,row.skill_id)||missing(row.level))throw Error('技能编号重复、缺失或等级无效');
     map[row.skill_id]=row.level;
    }
    input.skillTree=map;
   }
   input.equipmentSets=x.equipment_set;
   // Raw API item schemas differ from game exports. Never treat their arrays as game maps.
   for(const key of Object.keys(input))if(!['skillTree','playerStats','equipmentSets'].includes(key))delete input[key]
   if(Array.isArray(x.seasonal_artifacts)&&x.seasonal_artifacts.length){
    const mon=Object.create(null);
    for(const row of x.seasonal_artifacts){
     if(!/^SeasonalArtifact[0-9]+$/.test(row?.artifact_id)||!Number.isSafeInteger(+row.level)||+row.level<0||typeof row.is_enchanted!=='boolean')throw Error('API 纪念碑数据格式异常');
     mon[row.artifact_id]={lv:String(row.level),e:+row.is_enchanted}
    }
    input.monuments=mon
   }
   if(!missing(x.seasonal_relics_received)&&!missing(x.seasonal_relics_spent)){
    const received=+x.seasonal_relics_received,spent=+x.seasonal_relics_spent;
    if(Number.isFinite(received)&&spent>=0&&received>=spent){
     input.playerStats.Mementos=x.seasonal_relics_received;
     input.playerStats['Mementos Balance']=String(received-spent)
    }
   };
  }
  const note=(key,partial=false)=>{p.stamps[key]={...now,partial};changed.push(key)};
  for(const [key,part] of Object.entries(input)){
   if(missing(part))continue;
   if(['equipmentSets','boostedCards'].includes(key)){
    if(!Array.isArray(part)||key==='equipmentSets'&&!part.every(k=>typeof k==='string'&&k.trim()))throw Error(labels[key]+'格式错误');
    if(!part.length&&d[key]?.length){kept.push(key);continue}
    d[key]=scrub(part);note(key);continue
   }
   if(!obj(part))throw Error(labels[key]+'需要对象格式');
   const block=scrub(part),keys=Object.keys(block);
   if(!keys.length){if(!d[key]&&via!=='官方 API')d[key]={};continue}
   const prev=d[key]||{},partial=Object.keys(prev).some(k=>!own(block,k));
   if(key==='skillTree'){
    for(const id of keys)if(!own(lab.index,id))throw Error('发现未知技能，请检查游戏版本。');
   }
   if(key==='monuments'){for(const x of Object.values(block))if(!obj(x)||!Number.isSafeInteger(+x.lv)||+x.lv<0||![0,1].includes(+x.e))throw Error('纪念碑等级或附魔状态无效')}
   if(key==='playerStats'){
    if((own(block,'Mementos')||input.monuments)&&!own(block,'Mementos Balance'))delete prev['Mementos Balance'];
    for(const name of [SP,MS,CP]){
     if(own(block,name)){
      if(name===CP&&via==='Bagu'&&prev[name]!=null){delete block[name];kept.push(CP);continue}
      if(typeof block[name]==='object'||typeof block[name]==='boolean')throw Error('玩家属性格式错误');
      note(name)
     }
    }
    if(!Object.keys(block).length)continue;
   }
   d[key]={...prev,...block};
   note(key,partial||Object.keys(prev).some(k=>!own(block,k)));
  }
  if(!changed.length)throw Error('没有可更新的有效字段，原档案未更改。');
  if(!d.skillTree||!Object.keys(d.skillTree).length||d.playerStats?.[SP]==null)throw Error('请先导入含技能树和技能点的游戏导出。');
  if(manualCP!=null&&manualCP!==''){
   d.playerStats[CP]=manualCP;p.stamps[CP]=stamp('手填',at);changed.push(CP);
  }
  const decoded=lab.read(JSON.stringify(d));
  return {p,decoded,changed,kept}
 }
 function restore(saved){
  if(!obj(saved)||!obj(saved.stamps)||!obj(saved.data)||!kinds.includes(saved.last?.via))throw Error('档案无效');
  const d=saved.data;
  const {p}=plan(null,{...d,player_code:saved.id||undefined},'游戏导出');
  const valid=s=>kinds.includes(s?.via)&&Number.isSafeInteger(s.at)&&s.at>=0&&s.at<=8640000000000000;
  if(!valid(saved.last))throw Error('档案时间无效');
  p.last=saved.last;
  for(const k of Object.keys(p.stamps))if(valid(saved.stamps[k]))p.stamps[k]=saved.stamps[k];
  return p
 }
 return {SP,MS,CP,labels,plan,parse,restore}
}
if(typeof module!=='undefined')module.exports=Archives;
