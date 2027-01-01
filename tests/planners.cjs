'use strict';
const assert=require('node:assert/strict');
const data=require('../src/season.json'),kit=require('../src/planners.js')(data);
const {mon,ing,goal,pairs,craft}=data;
assert.equal(mon.length,33);
assert.equal(new Set([...craft,...pairs].map(([a,b])=>[a,b].sort().join(','))).size,136);
for(const [a,b,c] of craft)assert(c>a&&c>b);
const levels=mon.map(m=>m.max||88000);levels[10]=95000;
let simulations=0;
for(let build=0;build<6;build++)for(let gold=0;gold<3;gold++)for(const step of [1,10,100,1000]){
 const budget=1e62;
 const p=kit.monuments(levels,[],{budget,step,build,gold,goldWeight:.7,factors:{eventSet:20,activeSpell:4}});
 assert(p.spent<=budget*(1+1e-10)&&p.spent>0&&p.gain>0);
 for(const row of p.rows){
  assert.equal((row.b-row.a)%step,0);assert(row.a<=row.b);
  if(mon[row.i].max)assert(row.b<=mon[row.i].max)
 }
 simulations++
}
assert.equal(kit.estimate(levels,mon.map(()=>false),1e100).count,33);
assert.equal(kit.monuments(levels,[],{budget:0,step:1,build:2,gold:0,goldWeight:.7,factors:{}}).spent,0);
function verify(stock,r){
 const available=stock.slice();
 function use(a,b,n){available[a]-=n;available[b]-=n;assert(available[a]>=0&&available[b]>=0)}
 for(const {a,b,c,n} of r.actions){use(a,b,n);available[c]+=n}
 const totals=goal.map(()=>0);
 r.counts.forEach((q,k)=>{if(q){const [a,b,c,v]=pairs[k];use(a,b,q);totals[c]+=v*q}});
 assert.deepEqual(totals,r.totals);assert.deepEqual(available,r.left)
}
// Independent enumeration of all brewing steps on small inventories.
function exhaustive(stock,w,memo=new Map()){
 const key=stock.join(',');if(memo.has(key))return memo.get(key);
 let best=0;
 for(const [a,b,c,n] of [...craft,...pairs]){
  if(!stock[a]||!stock[b]||a===b&&stock[a]<2||n&&!w[c])continue;
  const temp=stock.slice();temp[a]--;temp[b]--;
  if(!n)temp[c]++;
  best=Math.max(best,(n?w[c]*n:0)+exhaustive(temp,w,memo))
 }
 memo.set(key,best);return best
}
let seed=375,rnd=n=>(seed=(1664525*seed+1013904223)>>>0)%n;
for(let t=0;t<100;t++){
 const v=ing.map(()=>0);for(let j=0;j<8;j++)v[rnd(t<40?3:16)]++;
 const w=goal.map((g,i)=>+(i===t%goal.length)*5000+ +(i===4));
 const r=kit.optimize(v,w);verify(v,r);assert(r.exact);
 assert.equal(r.score,exhaustive(v,w))
}
for(let k=0;k<goal.length;k++){
 const stock=ing.map(()=>rnd(30)),w=goal.map((_,i)=>+(i===k));
 verify(stock,kit.optimize(stock,w,150))
}
console.log('PASS '+simulations+' budgets, 136 unique recipes, 100 exhaustive comparisons and 17 inventory replays');
