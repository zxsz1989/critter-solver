// All calculations are local. Keep this factory self-contained for the worker and tests.
function SkillLab(data) {
  "use strict";
  const skills=data.skills, index=Object.fromEntries(skills.map((s,i)=>[s.id,i]));
  const empty=()=>skills.map(()=>0);
  const spend=t=>t.reduce((v,n,i)=>v+skills[i].cost[n],0);
  const branches=t=>t.reduce((v,n,i)=>{v[skills[i].branch]+=skills[i].cost[n];return v},Array(6).fill(0));
  const boosts=['FairyKnight','FireKnight','ElectricWarlord','WaterSorcerer','EarthRogue','SteampunkKnight'];
  const gearKeys=[...boosts,'Chains','DarkAngel','MultiCast','Valkyrie','GoldenMech','GunpowderMage','Padlock','SnakeOil'];
  const primary=['GoldGun','ClanShipDmg','CloneDmg','PetDmg','BurstSkillBoost','UltraDagger'];
  const num=(v,min,max,label)=>{
    if(!['number','string'].includes(typeof v)|| !String(v).trim()||!Number.isInteger(+v)||+v<min||+v>max)
      throw Error(label+'须为 '+min+' 到 '+max+' 的整数');
    return +v;
  };
  function prev(t,s) {
    let sum=0;
    for(let i=0;i<skills.length;i++){
      const d=skills[i]; if(d.branch===s.branch && d.tier<s.tier)sum+=d.cost[t[i]];
    }
    return sum;
  }
  function validate(t,stage=0,limit=data.cap) {
    if(!Array.isArray(t)||t.length!==skills.length)throw Error('技能树长度不正确');
    skills.forEach((s,i)=>{
      const n=t[i];
      if(!Number.isInteger(n)||n<0||n>s.max)throw Error(s.name+' 等级需为 0–'+s.max);
      if(!n)return;
      if(stage && stage<s.stage)throw Error(s.name+' 需要达到 '+s.stage+' 层');
      if(s.parent!=='None'&&!t[index[s.parent]])throw Error(s.name+' 缺少前置 '+skills[index[s.parent]].name);
      if(prev(t,s)<s.req)throw Error(s.name+' 需要本分支前面几层投入 '+s.req+' 点');
    });
    if(spend(t)>limit)throw Error('现有分配超出预算 '+(spend(t)-limit)+' 点，请增加总点数或改用全树重算');
    return true;
  }
  function read(input) {
    if(typeof input!=='string'||input.length>3000000)throw Error('请选择小于 3 MB 的游戏导出');
    let obj;
    try{obj=JSON.parse(input.trim())}catch{throw Error('JSON 不完整，请复制整段导出内容')}
    if(obj?.skill_tree!==undefined){
      if(!Array.isArray(obj.skill_tree)||!Array.isArray(obj.equipment_set)||!obj.equipment_set.every(k=>typeof k==='string')||obj.total_skill_points==null||obj.max_stage==null)throw Error('API 数据需包含技能树、技能点、最高关卡和套装');
      const skillTree=Object.create(null);
      for(const item of obj.skill_tree){
        if(typeof item?.skill_id!=='string'||Object.hasOwn(skillTree,item.skill_id))throw Error('接口返回的技能编号缺失或重复');
        skillTree[item.skill_id]=item.level;
      }
      obj={skillTree,playerStats:{'Skill Points Owned':obj.total_skill_points,'Max Prestige Stage':obj.max_stage},equipmentSets:obj.equipment_set};
    }
    const src=obj?.skillTree??obj?.Skills;
    if(!src||typeof src!=='object'||Array.isArray(src))throw Error('没有找到 skillTree 或 Skills');
    const t=empty();
    for(const [id,n] of Object.entries(src)){
      if(!Object.hasOwn(index,id))throw Error('未知技能 '+id.slice(0,50)+'，请先检查数据版本');
      const s=skills[index[id]];
      t[index[id]]=num(n,0,s.max,s.name);
    }
    const a=obj.playerStats||{},o={tree:t};
    if(a['Skill Points Owned']!=null)o.sp=num(a['Skill Points Owned'],1,data.cap,'技能点');
    if(a['Max Prestige Stage']!=null)o.stage=num(a['Max Prestige Stage'],0,999999999,'最高层');
    if(a['Crafting Power']!=null)o.cp=num(a['Crafting Power'],0,10000,'锻造等级');
    if(Array.isArray(obj.equipmentSets))o.gear=gearKeys.filter(x=>obj.equipmentSets.includes(x));
    if(typeof obj.Version==='string' && /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(obj.Version))o.version=obj.Version;
    validate(t,o.stage||0,o.sp??data.cap);
    return o;
  }
  function encode(t,version='8.2.0'){
    validate(t);
    return JSON.stringify({Version:version,Skills:Object.fromEntries(skills.flatMap((s,i)=>t[i]?[[s.id,String(t[i])]]:[]))});
  }
  // Additive log-score. Ratios describe build sensitivity, not measured DPS.
  function weights(o) {
    const gear=new Set(o.gear), mc=+gear.has('MultiCast') + +gear.has('Valkyrie');
    const red=s=>s.r[o.build]+s.r[o.gold]*o.w;
    const [x,y,z]=data.chains, base=gear.has('DarkAngel')?35:30;
    const rate=gear.has('Chains')?x*y**(Math.max(0,o.cp-1)**z):1;
    const hits=Math.floor(data.chance*data.rate[base]*rate*o.secs);
    const tier=boosts.map((g,i)=>gear.has(g)?Math.log10(data.treeBoost[i]):0);
    const L=x=>Math.log10(Math.max(x,1e-300));
    const spell=(id,k)=>{const s=data.spells[id];return red(s)*L(s.a[Math.min(39,base-1+k)]||1)};
    function strength(s,n){
      const a=s.A[n], b=s.B[n], r=red(s);
      switch(s.id){
        case 'CritSkillBoost':{
          let v=0,hit=a;
          for(let i=0;i<hits;i++){v-=L(1-hit);hit*=b}
          return v;
        }
        case 'HelperDmgQTE':return 5*r*L(a);
        case 'HelperBoost':return r*L(1+a);
        case 'PoisonedBlade':return r*L(1+10*a);
        case 'TerrifyingPact':return (o.royal?L(b):0)+(o.forbidden?o.w*L(a):0);
        case 'LoadedDice':case 'QuickFortune':return o.w*L(b);
        case 'HelperInspiredWeaken':case 'BossDmgQTE':case 'CriticalHit':case 'ClanShipVoltage':return r*L(a*b);
        case 'KratosSummon':return r*b*L(a);
        case 'PetBonusBoost':return r*L(a)+data.skills[index.TapDmg].r[o.build]*L(b);
        case 'CloneDmg':return r*L(a*(4+b)/4);
        case 'TapBoostMultiCastSkill':case 'GuidedBlade':case 'HelperBoostMultiCastSkill':
        case 'DualPetMultiCast':case 'BurstDamageMultiCastSkill':case 'ClanShipVoltageMultiCastSkill':
        case 'ShadowCloneMultiCastSkill':case 'StreamOfBladesMultiCastSkill':
          return (b+mc)*r*L(10*a);
        case 'TwilightGatheringMultiCastSkill':return r*((b+mc)*L(10*a)+L(s.C[n]||1));
        case 'HandOfMidasMultiCastSkillBoost':{
          const j=b+mc;
          return r*(L([1,100,1e4,1e6,1e8,1e9][j])+j*L(a))+
            (o.gold===8?0:o.w*L([1,10,100,1000,10000,50000][j]));
        }
        case 'SummonerAutoTap':return r*L(a)+spell('DualPet',b)+spell('TapBoost',b);
        case 'AlchemistMastery':return r*L(a)+spell('HandOfMidas',b)+spell('GoldenMissile',b);
        case 'PhantomBlades':return r*L(a)+spell('CritBoost',b)+spell('StreamOfBlades',b);
        case 'TwilightBell':return r*L(a)+spell('BurstDamage',b)+spell('TwilightFairy',b);
        default:return r? r*L(a):0;
      }
    }
    return skills.map(s=>s.cost.map((cost,n)=>{
      const v=n?strength(s,n)+cost*tier[s.branch]:0;
      if(!Number.isFinite(v))throw Error('数据异常 '+s.name+' '+n);
      return v;
    }));
  }
  function available(t,s){return (s.parent==='None'||t[index[s.parent]]>0) && prev(t,s)>=s.req}
  // Establish legal prerequisites before the exact point allocation.
  function prepare(o,allowed,v) {
    const t=empty();
    const add=(a,i,n)=>{
      const s=skills[i];
      if(!allowed[i]||n>s.max)return false;
      if(a[i]>=n)return true;
      if(s.parent!=='None'&&!add(a,index[s.parent],1))return false;
      while(prev(a,s)<s.req){
        let pick=-1,best=-Infinity;
        const gap=s.req-prev(a,s);
        for(let j=0;j<skills.length;j++){
          const d=skills[j],l=a[j];
          if(d.branch!==s.branch||d.tier>=s.tier||l===d.max||!allowed[j]||!available(a,d))continue;
          const price=d.cost[l+1]-d.cost[l];
          const val=(v[j][l+1]-v[j][l])/price-Math.max(0,price-gap)*.8;
          if(val>best){best=val;pick=j}
        }
        if(pick<0)return false;
        a[pick]++;
      }
      a[i]=n;return true;
    };
    function reserve(k,l,cap=o.sp){
      const a=t.slice();if(!add(a,index[k],l)||spend(a)>cap)return false;
      for(let i=0;i<t.length;i++)t[i]=a[i];
      return true;
    }
    reserve(primary[o.build],1);
    if(o.build===0) reserve('MagnumOpus',1);
    const goldSkill=['FairyGold','PetGoldQTE','ChestGold'][o.gold-6];
    reserve(goldSkill,1,Math.floor(.7*o.sp));
    if(o.contracts&&o.sp>=1000){reserve("ForbiddenContract",1);reserve("RoyalContract",1)}
    if(o.qol){
      const all=data.quality[data.keys[o.build]];
      let q=all[data.keys[o.gold]];
      if(Object.keys(q).length===1)q=all.Fairy;
      const budget=Object.keys(q).map(Number).filter(k=>k<=o.sp).pop()||0;
      for(const [id,l] of Object.entries(q[budget]||{})){
        if(o.gold!==6&&id==='FairyChance')continue;
        reserve(id,l);
      }
    }
    // Add affordable unlock paths in order of expected efficiency. DP may
    // still leave an unlocked leaf at level 0. No arbitrary SP ceiling.
    const candidates=[];
    for(let i=0;i<skills.length;i++){
      if(!allowed[i]||t[i])continue;
      const s=skills[i],a=t.slice();
      if(!add(a,i,1))continue;
      let peak=0;
      const extra=spend(a)-spend(t)-s.cost[1];
      for(let n=1;n<=s.max;n++)peak=Math.max(peak,v[i][n]/(s.cost[n]+extra));
      if(peak>.00433 || o.sp>60000)candidates.push([peak,i]);
    }
    const allowance=Math.max(spend(t),Math.floor(o.sp*(o.sp>=3000 ? .78 : .45)));
    for(const [,i] of candidates.sort((a,b)=>b[0]-a[0])){
      if(t[i]||available(t,skills[i]))continue;
      const a=t.slice();if(!add(a,i,1))continue;
      a[i]=0;
      if(spend(a)<=allowance)for(let j=0;j<t.length;j++)t[j]=a[j];
    }
    return t;
  }
  function calculate(input){
    const o={...input};
    o.sp=num(o.sp,1,data.cap,'技能点');
    o.stage=num(o.stage,0,999999999,'最高层');
    o.cp=num(o.cp,0,10000,'锻造等级');
    o.build=num(o.build,0,5,'流派'); o.gold=num(o.gold,6,8,'金币来源');
    if(!Number.isFinite(o.w)||o.w<0||o.w>1||!Number.isFinite(o.secs)||o.secs<0||o.secs>120)throw Error('请检查金币权重和击杀时间');
    const root=skills[index[primary[o.build]]];
    const allowed=skills.map((s,i)=>(!o.stage || s.stage<=o.stage) &&
      (o.contracts || !['TerrifyingPact','RoyalContract','ForbiddenContract'].includes(s.id)) &&
      (!o.append||o.tree[i]>0));
    if(o.append)validate(o.tree,o.stage,o.sp);
    o.royal=allowed[index.RoyalContract]||!!(o.append&&o.tree[index.RoyalContract]);
    o.forbidden=allowed[index.ForbiddenContract]||!!(o.append&&o.tree[index.ForbiddenContract]);
    let v=weights(o);
    let lo=o.append?o.tree.slice():prepare(o,allowed,v);
    const budget=o.sp-spend(lo);
    if(budget<0)throw Error('总点数不足');
    const hi=skills.map((s,i)=>allowed[i]&&available(lo,s)?s.max:lo[i]);
    // The extra Pact damage requires an actual Royal Contract.
    if(!hi[index.RoyalContract]&&o.royal){o.royal=false;v=weights(o)}
    const notes=[];
    if(o.stage&&o.stage<root.stage)notes.push('主技能需要 '+root.stage+' 层，目前仅计算已解锁分支。');
    if(!o.append&&o.qol&&Object.keys(data.quality[data.keys[o.build]][data.keys[o.gold]]).length===1)
      notes.push('该组合缺少专用辅助模板，借用同流派模板并排除 Fairy 专属项。');
    if(o.append&&!o.tree.some(Boolean))throw Error('请先导入技能树，或选择全树重算');
    function finish(t){
      validate(t,o.stage,o.sp);
      if(!t[index[root.id]]&&(!o.stage||o.stage>=root.stage))notes.push('当前方案没有点亮主技能，请检查流派、点数或改用全树重算。');
      if(!t[index[['FairyGold','PetGoldQTE','ChestGold'][o.gold-6]]])notes.push('当前点数、前置或解锁条件未覆盖所选金币技能。');
      if(o.sp>spend(t))notes.push('剩余点数受等级、前置、可用技能或单级成本限制，可在技能树内手动调整。');
      return {tree:t,notes};
    }
    if(spend(hi)<=o.sp)return finish(hi);
    if(!budget)return finish(lo);
    // Multiple-choice knapsack. History uses one byte per skill per budget
    // position. Values and scores never multiply large damage constants.
    let dp=new Float64Array(budget+1),next=dp.slice();
    dp.fill(-Infinity); dp[0]=0;
    let furthest=0;
    const history=[];
    for(let i=0;i<skills.length;i++){
      if(hi[i]===lo[i])continue;
      const cost=skills[i].cost, start=lo[i];
      let reach=furthest;
      const pick=new Uint8Array(budget+1);
      next.fill(-Infinity);
      for(let level=start;level<=hi[i];level++){
        const price=cost[level]-cost[start];
        if(price>budget)break;
        const gain=v[i][level]-v[i][start];
        const end=Math.min(budget-price,furthest);
        reach=Math.max(reach,end+price);
        for(let b=0;b<=end;b++){
          const value=dp[b]+gain,j=b+price;
          if(value>next[j]+1e-10){next[j]=value;pick[j]=level}
        }
      }
      history.push([i,pick]);
      [dp,next]=[next,dp];furthest=reach;
    }
    let b=0;
    for(let j=1;j<=furthest;j++)if(dp[j]>=dp[b]-1e-10)b=j;
    const t=lo.slice();
    for(let n=history.length-1;n>=0;n--){
      const [i,pick]=history[n];t[i]=pick[b];
      b-=skills[i].cost[t[i]]-skills[i].cost[lo[i]];
    }
    if(b!==0)throw Error('预算复核失败');
    return finish(t);
  }
  return {skills,empty,spend,branches,validate,encode,read,calculate,gearKeys,index};
}
if(typeof module!=='undefined')module.exports=SkillLab;
