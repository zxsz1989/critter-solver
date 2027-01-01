'use strict';
// Recognize the current 6/6/4 shelf. Work in units of the rail separation, not device pixels.
function readShelf({data:p,width:w,height:h}){
 const spans=[];
 const wood=(k)=> Math.abs(p[k]-117)<18&&Math.abs(p[k+1]-93)<17&&Math.abs(p[k+2]-59)<16&&p[k]-p[k+2]>37;
 for(let x=0;x<w;x++){
  let start=-1,end=-1,allowed=Math.max(2,Math.round(w*.005));
  for(let y=0;y<=h;y++){
   if(y<h&&wood(4*(y*w+x))){if(start===-1)start=y;end=y}
   else if(start!==-1&&(y-end>allowed||y===h)){
    if(end-start>w*.22)spans.push({x,t:start,b:end});
    start=-1;
   }
  }
 }
 let best=Infinity,frame=null;
 for(let i=0;i<spans.length;i++){
  const u=spans[i];
  if(u.x>w*.43)break;
  for(let j=spans.length-1;j>i;j--){
   const v=spans[j],gap=v.x-u.x;
   if(gap<w*.38)break;
   const d=gap/.97,mid=(v.x+u.x)/2,top=(u.t+v.t)/2;
   const penalty=(Math.abs((u.b-u.t)-.712*gap)+Math.abs((v.b-v.t)-.712*gap)+
    2*Math.abs(u.t-v.t)+Math.abs(u.b-v.b)+.35*Math.abs(mid-w/2))/gap;
   if(penalty<.108&&penalty<best){best=penalty;frame={mid,top,d}}
  }
 }
 if(!frame)throw Error('未找到完整炼金木架。请上传原始截图，保留两侧木框和三排数量。');
 const near=spans.filter(s=>Math.abs(Math.abs(s.x-frame.mid)-frame.d*.485)<.048*frame.d&&Math.abs(s.t-frame.top)<frame.d*.065&&Math.abs(s.b-s.t-.676*frame.d)<frame.d*.092);
 const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
 const left=mean(near.filter(s=>s.x<frame.mid).map(s=>s.x)),right=mean(near.filter(s=>s.x>frame.mid).map(s=>s.x));
 const mid=(left+right)/2,d=(right-left)/.97,rough=mean(near.map(s=>(s.t+s.b)*.5))-.318*d;
 let top=rough,score=-Infinity;
 for(let off=-Math.ceil(.045*d);off<=.045*d;off++){
  const guess=rough+off;
  let s=0;
  for(const row of [0,1,2]){
   const center=Math.round(guess+d*(.207+.222*row));
   for(let v=center-Math.round(.0095*d);v<=center+Math.round(.0095*d);v++)
    for(let u=Math.round(mid-.45*d);u<mid+.45*d;u+=Math.max(1,Math.round(d/125))){
     const k=4*(v*w+u);if(wood(k))s++;if(p[k]>189&&p[k+1]>189&&p[k+2]>189)s+=1.5;
    }
  }
  if(s>score){top=guess;score=s}
 }
 if(!Number.isFinite(top))throw Error('木架未对齐，请使用完整截图。');
 if(top+d*.673>=h||top<d*.06)throw Error('截图未包含所有材料，请保留完整木架再试。');
 const patterns=[
 ['0111110','1111111','1100011','1100011','1100011','1100011','1100011','1100011','1111111','0111110'],
 ['000111','001111','011111','111111','000111','000111','000111','000111','000111','000111'],
 ['0111110','1111111','1000111','0000111','0000110','0001100','0011100','0111000','1111111','1111111'],
 ['1111110','1111111','0000111','0000110','0011110','0011110','0000111','0000011','1111111','1111110'],
 ['0000110','0001110','0011110','0110110','0110110','1100110','1111111','1111111','0000110','0000110'],
 ['1111111','1111111','1100000','1100000','1111110','1111111','0000111','0000111','1111111','1111110'],
 ['0011111','0111111','1110000','1100000','1111110','1111111','1100011','1100011','1111111','0111110'],
 ['1111111','1111111','0000111','0000111','0000110','0001110','0001100','0011100','0011000','0111000'],
 ['0111110','1111111','1100011','1110111','0111110','0111110','1110111','1100011','1111111','0111110'],
 ['0111110','1111111','1100011','1100011','1111111','0111111','0000011','0000111','1111110','1111100']
 ];
 function white(x,y){
  if(x<0||x>=w||y<0||y>=h)return 0;
  const k=4*(y*w+x),v=Math.min(p[k],p[k+1],p[k+2]);
  if(Math.max(p[k],p[k+1],p[k+2])-v>55)return 0;
  return Math.max(0,Math.min(1,(v-80)/148))
 }
 function classify(x1,x2,y1,y2){
  const W=x2-x1+1,H=y2-y1+1;
  const buf=new Float32Array(70);
  for(let j=0;j<40;j++)for(let i=0;i<28;i++)
   buf[(j>>2)*7+(i>>2)]+=white(x1+Math.floor((i+.5)*W/28),y1+Math.floor((j+.5)*H/40))/16;
  const candidates=patterns.map((rows,n)=>{
   let e=0;
   for(let j=0;j<10;j++)for(let i=0;i<7;i++){
    const a=+rows[j][Math.floor((i+.5)*rows[j].length/7)],v=buf[j*7+i];
    e+=(a-v)**2
   }
   return {n,e:e/70+(n===1?Math.max(0,W/H-.68)*.65:Math.max(0,.57-W/H)*.43)}
  }).sort((a,b)=>a.e-b.e);
  return {...candidates[0],margin:candidates[1].e-candidates[0].e}
 }
 const results=[];
 for(let i=0;i<16;i++){
  const row=Math.floor(i/6),col=i%6+(i>=12?1:0),x=Math.round(mid+(.153*(col-2.5)+.059)*d),y=Math.round(top+d*(.207+.222*row));
  const clip=[Math.round(x-d*.116),Math.round(y-d*.154),Math.round(.142*d),Math.round(.18*d)];
  const lo=Math.round(y-.0168*d),hi=Math.round(y+.0168*d),first=Math.round(x-.086*d),last=Math.round(x+.014*d);
  const groups=[];let group=null;
  for(let u=first;u<=last;u++){
   let count=0,min=Infinity,max=-1;
   for(let v=lo;v<=hi;v++)if(white(u,v)>.54){count++;min=Math.min(min,v);max=v}
   if(count>=Math.max(1,Math.round(d*.0026))){
    if(!group){group={a:u,b:u,t:min,h:max};groups.push(group)}
    group.b=u;group.t=Math.min(group.t,min);group.h=Math.max(group.h,max);
   }else group=null
  }
  const glyphs=[];
  for(const g of groups){
   const H=g.h-g.t+1,W=g.b-g.a+1;
   if(H<d*.014||W<d*.005||Math.abs((g.t+g.h)/2-y)>d*.009)continue;
   const count=Math.max(1,Math.round(W/(.0183*d)));
   for(let k=0;k<count;k++){
    const a=g.a+Math.round(k*W/count),b=g.a+Math.round((k+1)*W/count)-1;
    glyphs.push({...classify(a,b,g.t,g.h),a,b})
   }
  }
  while(glyphs.length>1&&glyphs[1].a-glyphs[0].b>d*.012)glyphs.shift();
  let value='',uncertain=true;
  if(glyphs.length&&glyphs.length<=5&&Math.abs(glyphs.at(-1).b-x)<d*.016&&glyphs.every(g=>g.e<.27)){
   value=glyphs.map(g=>g.n).join('');
   uncertain=glyphs.some(g=>g.e>.152||g.margin<.03)||/^0\d/.test(value);
  }else if(!glyphs.length){
   // A grey paper marker denotes an empty inventory slot. Do not assume a missing digit is zero.
   let paper=0,area=0;
   for(let u=Math.round(x-.093*d);u<x-.026*d;u++)for(let v=Math.round(y-d*.137);v<y-d*.068;v++){
    const k=(v*w+u)*4;area++;
    if(p[k]>102&&p[k]<189&&p[k]-p[k+2]>9&&p[k]-p[k+2]<55&&Math.abs(p[k]-p[k+1])<27)paper++
   }
   if(paper>area*.40){value='0';uncertain=paper<area*.58}
  }
  results.push({i,clip,value,uncertain})
 }
 if(results.filter(v=>v.value!=='').length<3)throw Error('数量区域不清晰。请关闭弹窗，用未压缩的本期炼金界面截图。');
 return results
}
if(typeof module!=='undefined')module.exports=readShelf;
const fileScan=$('bagPhoto');
let lastInventory=null;
function applyStock(arr){
 lastInventory=supply();fillStock(arr);
 $('undoScan').hidden=false;
 $('stock').dispatchEvent(new Event('input'));
}
$('undoScan').onclick=()=>{
 if(!lastInventory)return;
 fillStock(lastInventory);lastInventory=null;$('undoScan').hidden=true;
 $('stock').dispatchEvent(new Event('input'));
 note('scanStatus','已恢复识别前的库存。');
};
let jobId=0;
async function scanPhoto(file){
 if(!file)return;
 const job=++jobId;
 const url=URL.createObjectURL(file);
 try{
  note('scanStatus','正在本机识别材料数量…');
  const img=new Image();img.src=url;await img.decode();
  if(job!==jobId)return;
  if(img.naturalWidth<260||img.naturalHeight<180)throw Error('图片太小，请选择游戏原图。');
  const scale=Math.min(1,1500/img.naturalWidth,3300/img.naturalHeight);
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(img.naturalWidth*scale);canvas.height=Math.round(img.naturalHeight*scale);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const rows=readShelf(ctx.getImageData(0,0,canvas.width,canvas.height));
  const ok=rows.filter(x=>x.value!=='').length,check=rows.filter(x=>x.uncertain).length;
  note('scanStatus','已读到 '+ok+' 项，确认后写入。');
  modal('核对炼金库存','<p>已读到 '+ok+' / 16 项。'+(check?'橙色 '+check+' 项请重点核对。':'')+'对照原图修改数量，留空即保留原库存。</p><div class="scanRows">'+rows.map(({i,value,uncertain})=>
   '<label class="'+(uncertain?'unread':'')+'">'+mat(i)+'<canvas id="clip'+i+'" width="84" height="92"></canvas><input aria-label="识别'+mats[i]+'" type="number" inputmode="numeric" min="0" max="99999" id="guess'+i+'" placeholder="保留" value="'+value+'"></label>').join('')+'</div><p id="scanError" role="alert"></p><button class="primary" id="useScan">确认写入库存</button>');
  rows.forEach(({i,clip})=>{const el=$('clip'+i);el.getContext('2d').drawImage(canvas,...clip,0,0,el.width,el.height)});
  $('useScan').onclick=()=>{
   const arr=supply();
   for(const {i} of rows){
    const el=$('guess'+i);
    if(el.validity.badInput||(el.value!==''&&(!Number.isInteger(el.valueAsNumber)||+el.value<0||+el.value>99999))){
     note('scanError',mats[i]+'的数量有误，请输入 0 到 99999 的整数。');el.focus();return
    }
    if(el.value!=='')arr[i]=el.valueAsNumber
   }
   applyStock(arr);$('modal').close();note('scanStatus','库存已更新，可以选择奖励并计算。')
  };
 }catch(e){note('scanStatus',e.name==='Error'?e.message:'无法读取该图片，请换用原始 JPG 或 PNG 截图。')}
 finally{URL.revokeObjectURL(url)}
}
fileScan.onchange=()=>{const f=fileScan.files[0];fileScan.value='';scanPhoto(f)};
const dropArea=$('scanDrop');
dropArea.ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect='copy'};
dropArea.ondrop=e=>{e.preventDefault();scanPhoto(e.dataTransfer.files[0])};
document.addEventListener('paste',e=>{
 if($('alchemyPage').hidden||document.querySelector('dialog[open]'))return;
 const file=Array.from(e.clipboardData?.files||[]).find(x=>x.type.startsWith('image/'));
 if(file){e.preventDefault();scanPhoto(file)}
});
