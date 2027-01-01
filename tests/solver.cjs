const fs=require('fs'), assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','critter.html'),'utf8');
const search7=new Function(html.slice(html.indexOf('function* search7'),html.indexOf('const el7='))+';return search7')();

// Independent rules for replay and exhaustive small-board comparison.
function moves(board) {
 const todo=new Set(board.flat().flatMap((v,i)=>v?[i]:[]));
 const groups=[];
 while(todo.size){
  const root=todo.values().next().value, queue=[root], g=[];
  todo.delete(root);
  for(const id of queue){
   const r=Math.floor(id/10), c=id%10;
   g.push([r,c]);
   for(const [y,x] of [[r-1,c],[r+1,c],[r,c-1],[r,c+1]]){
    if(board[y]?.[x]===board[r][c] && todo.delete(y*10+x))queue.push(y*10+x);
   }
  }
  groups.push(g);
 }
 return groups;
}
function apply(board,g){
 const b=board.map(row=>row.slice());
 for(const [r,c] of g)b[r][c]=0;
 for(let c=0;c<10;c++){
  const tiles=b.map(row=>row[c]).filter(Boolean);
  for(let r=9;r>=0;r--)b[r][c]=tiles.pop()||0;
 }
 return b;
}
const key=b=>b.flat().join(',');
let memo=new Map();
function exact(b){
 const k=key(b);
 if(memo.has(k))return memo.get(k);
 let best=101;
 for(const g of moves(b))best=Math.min(best,1+exact(apply(b,g)));
 memo.set(k,best===101?0:best);
 return memo.get(k);
}
function check(input,limit,expected=null,variant=0){
 const board=Array.from({length:10},(_,i)=>input.slice(i*10,i*10+10));
 const it=search7(input,variant,limit);
 let r,upper=101;
 do{
  r=it.next(); if(!r.value)continue;
  const {lower,path,proven}=r.value;
  assert.ok(lower<=path.length && path.length<=upper);
  assert.equal(proven,lower===path.length);
  if(expected!==null)assert.ok(lower<=expected && expected<=path.length);
  if(path.length<upper || r.done){
   let b=board;
   for(let i of path){
    const g=moves(b).find(g=>g.some(([r,c])=>10*r+c===i));
    assert.ok(g);b=apply(b,g)
   }
   assert.ok(!b.flat().some(Boolean));
  }
  upper=path.length;
 }while(!r.done)
 if(expected!==null){assert.equal(upper,expected);assert.ok(r.value.proven);}
 return upper;
}
const problem=Array(20).fill(0).concat(...['42','41','42','11','43','24','44','11'].map(x=>Array.from((x+'0').repeat(3)+'0',Number)));
console.log('regression',check(problem,3000,18));
let seed=484;
function rng(n){seed=seed*16807%2147483647;return seed%n}
for(let t=0;t<120;t++){
 const b=Array.from({length:10},(_,r)=>Array.from({length:10},(_,c)=>r<7||c>=3?0:rng(5)));
 check(b.flat(),2000,exact(b),t%2);
}
console.log('120 small matched, unique states:',memo.size);
for(let t=0;t<28;t++){
 const b=Array.from({length:100},(_,i)=>t===0?i+1:rng(3+t));
 check(b,125,null,t%2);
}
console.log('28 full valid incl. holes, timeouts, all unique');
