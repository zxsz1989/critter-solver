'use strict';
const assert=require('node:assert/strict'), D=require('../src/data.json'), L=require('../src/engine.js')(D);
let count=0;
const defaults={build:0,gold:6,w:.7,secs:1,sp:10000,stage:0,cp:1,gear:[],qol:true,contracts:true,append:false,tree:L.empty()};
function test(args){
 const o={...defaults,...args},a=L.calculate(o),t=a.tree;
 assert(L.validate(t,o.stage,o.sp));
 assert(L.spend(t)<=o.sp && L.spend(t)>0);
 assert.equal(L.spend(t),L.branches(t).reduce((x,y)=>x+y,0));
 assert.deepEqual(L.read(L.encode(t)).tree,t);
 if(o.append)t.forEach((n,i)=>assert(n>=o.tree[i] && (o.tree[i]||!n)));
 if(!o.append&&!o.contracts)for(const k of ['ForbiddenContract','RoyalContract','TerrifyingPact'])assert.equal(t[L.index[k]],0);
 if(o.sp===D.cap&&!o.stage&&o.contracts)assert.deepEqual(t,L.skills.map(s=>s.max));
 count++;return t;
}
assert.equal(L.skills.length,72);
assert.equal(L.spend(L.skills.map(s=>s.max)),D.cap);
assert.equal(D.cap,315709);
for(let build=0;build<6;build++)for(let gold=6;gold<=8;gold++){
 for(let sp of [1,3,4,21,50,101,200,650,1475,10000,25000,D.cap]){
  const t=test({build,gold,sp,gear:sp===25000?L.gearKeys:[]});
  if(sp>=650)assert(t[L.index[['GoldGun','ClanShipDmg','CloneDmg','PetDmg','BurstSkillBoost','UltraDagger'][build]]]);
 }
 for(let stage of [1,59,150,400,800,4999,8000,9000,10000])test({stage,sp:1001,build,gold,contracts:false,qol:stage%2===0,secs:10});
}
let seed=15341;
function rnd(n){seed=(seed*48271)%2147483647;return seed%n}
for(let i=0;i<80;i++){
 const opt={build:rnd(6),gold:6+rnd(3),cp:rnd(300),stage:rnd(15000)+1,sp:rnd(5500)+1,w:rnd(101)/100,secs:rnd(120),contracts:!!rnd(2),gear:L.gearKeys.filter(()=>rnd(2)),qol:!!rnd(2)};
 const t=test(opt);test({...opt,tree:t,sp:opt.sp+137,append:true});
}
for(const sp of [60000,100000,160000,250000,D.cap-1])test({sp,gear:L.gearKeys});
for(const sp of [0,-1,1.5,D.cap+1,NaN])assert.throws(()=>test({sp}));
for(const v of ['{}','{"Skills":{"Unknown":1}}','{"Skills":{"GoldGun":1}}','{"Skills":{"TapDmg":61}}','{"Skills":{"TapDmg":-1}}','{"Skills":{"TapDmg":"2.4"}}','{"Skills":{"__proto__":1}}'])assert.throws(()=>L.read(v));
const input=L.read(JSON.stringify({playerStats:{'Skill Points Owned':'20','Max Prestige Stage':'4000','Crafting Power':'22'},equipmentSets:['Chains','XX'],skillTree:{TapDmg:2}}));
assert.equal(input.sp,20);assert.deepEqual(input.gear,['Chains']);assert.equal(input.stage,4000);
assert.throws(()=>test({sp:2,append:true,tree:input.tree}));
console.log('PASS',count,'plans, 18 combinations, limits, gates, imports and round trips.');
