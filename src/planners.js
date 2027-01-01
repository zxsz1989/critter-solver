'use strict';
function Toolkit(data){
 const {pairs,craft,ing,mon,price}=data;
 const recipes=craft.slice().sort((a,b)=>a[2]-b[2]);
 const coefficients=(m,o)=> (m.r[o.build]+m.r[6+o.gold]*o.goldWeight)*(o.factors[m.factor]??1);
 const L=Math.log10;
 function plus(a,b){return Math.max(a,b)+Math.log1p(10**(-Math.abs(a-b)))/Math.LN10}
 function costLog(m,n){return n>0?(n/m.coef)**(1/m.power):-Infinity}
 function diff(m,a,b){
  if(b<=a)return -Infinity;
  const hi=costLog(m,b);return hi+L(-Math.expm1(Math.LN10*(costLog(m,a)-hi)));
 }
 const stat=(m,n)=>plus(0,L(m.effect)+m.expo*L(n));
 const dmg=(m,n)=>n>0?m.amd*n**m.amdExp:-Infinity;
 const totalDmg=lv=>lv.reduce((v,n,i)=>n?plus(v,dmg(mon[i],n)):v,0);
 function estimate(lv,ench,total){
  const count=lv.reduce((s,n,i)=>s+(n?(ench[i]?2:1):0),0);
  const fixed=price.slice(0,count).reduce((x,y)=>x+y,0);
  const spent=lv.reduce((s,n,i)=>s+10**costLog(mon[i],n),fixed);
  return {count,spent,left:total-spent,next:price[count]};
 }
 // Upgrade costs are differences of cumulative costs. Stay in log space even for extreme levels.
 function monuments(start,ench,o){
  const budget=o.budget,step=o.step;
  if(!Number.isFinite(budget)||budget<0||budget>1e300||![1,10,100,1000].includes(step))throw Error('余额应为 0 到 1e300 之间的数');
  if(start.length!==mon.length||start.some((n,i)=>!Number.isInteger(n)||n<0||n>(mon[i].max||10000000)))throw Error('请检查纪念碑等级和 40 级上限');
  const weights=mon.map(m=>coefficients(m,o));
  if(weights.some(w=>!Number.isFinite(w)||w<0))throw Error('请检查加成计数');
  const baseD=totalDmg(start),limit=L(budget),cur=start.slice();
  const own=(i,a,b)=>weights[i]*(stat(mon[i],b)-stat(mon[i],a));
  const delta=(i,a,b)=>10**(diff(mon[i],a,b)-limit);
  function afford(i,a,balance){
   const m=mon[i];if(!a||balance<=0||!budget)return a;
   const u=plus(costLog(m,a),limit+L(balance));
   let top=Math.min(m.max||10000000,Math.floor(m.coef*(u**m.power)+1e-8));
   top=a+Math.max(0,Math.floor((top-a)/step))*step;
   if(top>a&&delta(i,a,top)>balance)top-=step;
   return top
  }
  const upper=mon.map((m,i)=>afford(i,start[i],1));
  let used=0,bonus=0,best={gain:0,levels:cur.slice(),used:0};
  // Compare spending the balance on each possible leader in all-monument damage
  // with spreading it across individual bonuses. Sample along the marginal-return path.
  function compare(){
   const current=totalDmg(cur);
   const save=(v,cost)=>{if(v>best.gain+1e-10&&cost<=1)best={gain:v,levels:cur.slice(),used:cost}};
   save(current-baseD+bonus,used);
   mon.forEach((m,i)=>{
    const n=cur[i];if(n>=upper[i])return;
    const k=afford(i,n,1-used);if(k===n)return;
    cur[i]=k;save(totalDmg(cur)-baseD+bonus+own(i,n,k),used+delta(i,n,k));cur[i]=n
   });
  }
  const totalSteps=upper.reduce((s,t,i)=>s+(t-start[i])/step,0);
  const chunk=Math.max(1,Math.ceil(totalSteps/18000))*step;
  const interval=Math.max(1,Math.ceil(Math.min(18000,totalSteps)/140));
  const next=mon.map(()=>null);
  function refresh(i){
   const n=cur[i],to=Math.min(upper[i],n+chunk);
   next[i]=null;if(!n||!weights[i]||to<=n)return;
   const score=own(i,n,to);
   next[i]={to,score,ratio:L(score)-diff(mon[i],n,to),cost:delta(i,n,to)};
  }
  mon.forEach((_,i)=>refresh(i));
  compare();
  for(let k=1;k<=18100;k++){
   let pick=-1;
   for(let i=0;i<next.length;i++){
    const x=next[i];if(!x||x.cost>1-used)continue;
    if(pick<0||x.ratio>next[pick].ratio)pick=i
   }
   if(pick<0)break;
   const a=next[pick];cur[pick]=a.to;used+=a.cost;bonus+=a.score;refresh(pick);
   if(k%interval===0)compare()
  }
  compare();
  const rows=mon.map((m,i)=>{
   const a=start[i],b=best.levels[i],n=a+step;
   let gain=0,cost=Infinity;
   if(a&&n<=(m.max||10000000)){
    const test=start.slice();test[i]=n;
    gain=own(i,a,n)+totalDmg(test)-baseD;cost=diff(m,a,n)
   }
   return {i,a,b,gain,cost,eff:gain>0?L(gain)-cost:-Infinity,spent:b>a?10**diff(m,a,b):0,
    enchant:a&&!ench[i]&&!m.max?L(2*m.mult)*weights[i]:0}
  });
  const spent=rows.reduce((v,r)=>v+r.spent,0);
  return {rows,spent,gain:best.gain,chunk};
 }
 // Each intermediate has one recipe. Reverse demand propagation produces the exact
 // minimum crafting sequence for a fixed multiset of rewards, including owned items.
 function balance(stock,x){
  const left=stock.slice(),actions=[];
  x.forEach((n,i)=>{if(n){left[pairs[i][0]]-=n;left[pairs[i][1]]-=n}});
  for(let i=recipes.length-1;i>=0;i--){
   const [a,b,c]=recipes[i],n=-left[c];if(n<=0)continue;
   left[a]-=n;left[b]-=n;left[c]=0;actions.unshift({a,b,c,n})
  }
  if(left.some(n=>n<0))return null;
  return {left,actions}
 }
 // LP relaxation with explicit slacks. Rebase each child on its feasible
 // lower bound, then branch only on fractional reward counts.
 function optimize(stock,weights,ms=1600){
  if(stock.length!==ing.length||stock.some(n=>!Number.isSafeInteger(n)||n<0||n>99999))throw Error('请输入 0–99999 的整数库存');
  const ids=pairs.map((p,i)=>i).filter(i=>weights[pairs[i][2]]>0);
  const n=ids.length,D=stock.length,g=ids.map(i=>weights[pairs[i][2]]*pairs[i][3]);
  const value=x=>x.reduce((v,q,i)=>v+q*g[i],0);
  const expand=x=>{const full=pairs.map(()=>0);ids.forEach((k,i)=>full[k]=x[i]);return full};
  const pack=x=>balance(stock,expand(x));
  const start=Date.now(),zero=g.map(()=>0);
  let best=zero.slice(),high=0,nodes=0,exact=true;
  function keep(x){
   const s=value(x);if(s>high&&pack(x)){best=x.slice();high=s}
  }
  function lp(left,lo,hi){
   const caps=hi.map((u,i)=>i).filter(i=>Number.isFinite(hi[i]));
   const R=D+caps.length,N=n+recipes.length+R;
   const t=Array.from({length:R+1},()=>new Float64Array(N+1)),basic=[];
   for(let r=0;r<R;r++){
    basic[r]=n+recipes.length+r;t[r][basic[r]]=1;
    if(r<D)t[r][N]=left[r];else{const i=caps[r-D];t[r][i]=1;t[r][N]=hi[i]-lo[i]}
   }
   ids.forEach((j,i)=>{t[pairs[j][0]][i]++;t[pairs[j][1]][i]++;t[R][i]=-g[i]});
   recipes.forEach(([a,b,c],i)=>{t[a][n+i]++;t[b][n+i]++;t[c][n+i]--});
   for(let iter=0;iter<700;iter++){
    let col=-1,row=-1,min=Infinity;
    for(let c=0;c<N;c++)if(t[R][c]<-1e-8){col=c;break}
    if(col<0){
     const out=lo.slice();basic.forEach((v,r)=>{if(v<n)out[v]+=Math.max(0,t[r][N])});
     return out
    }
    for(let r=0;r<R;r++)if(t[r][col]>1e-10){
     const q=t[r][N]/t[r][col];
     if(q<min-1e-9||(Math.abs(q-min)<1e-9&&basic[r]<basic[row])){min=q;row=r}
    }
    if(row<0)break;
    const pivot=t[row],scale=pivot[col];basic[row]=col;
    for(let j=0;j<=N;j++)pivot[j]/=scale;
    for(let i=0;i<=R;i++)if(i!==row){
     const a=t[i],f=a[col];if(!f)continue;
     for(let j=0;j<=N;j++)a[j]-=f*pivot[j];
     a[col]=0
    }
   }
   exact=false;return null
  }
  const stack=[[zero,g.map(()=>Infinity)]];
  while(stack.length){
   if(nodes++>=12000||Date.now()-start>=ms){exact=false;break}
   const [lo,hi]=stack.pop(),s=pack(lo);if(!s)continue;
   keep(lo);const sol=lp(s.left,lo,hi);if(!sol||Math.floor(value(sol)+1e-6)<=high)continue;
   const rounded=sol.map(v=>Math.floor(v+1e-7));keep(rounded);
   let p=-1,dist=1e-7;
   sol.forEach((v,i)=>{const d=Math.abs(v-Math.round(v));if(d>dist){dist=d;p=i}});
   if(p<0){if(!pack(rounded))exact=false;continue}
   const less=hi.slice(),more=lo.slice();less[p]=Math.floor(sol[p]);more[p]=less[p]+1;
   stack.push([more,hi],[lo,less])
  }
  const counts=expand(best),{left,actions}=balance(stock,counts),totals=data.goal.map(()=>0);
  counts.forEach((q,i)=>totals[pairs[i][2]]+=q*pairs[i][3]);
  return {counts,left,actions,totals,exact,nodes,score:high}
 }
 return {optimize,balance,estimate,monuments,costLog,diff}
}
if(typeof module!=='undefined')module.exports=Toolkit;
