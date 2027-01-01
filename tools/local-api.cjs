'use strict';
// Local, same-origin-only entrypoint. No public proxy and no key in the HTML.
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const {io}=require('socket.io-client');
const host='127.0.0.1',port=17862;
const official='https://tt2-public.gamehivegames.com';
const fields=['skill_tree','total_skill_points','max_stage','equipment_set','seasonal_artifacts','seasonal_relics_received','seasonal_relics_spent'];
const validToken=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
async function requestPlayer(key,token,connect=io,post=fetch){
 const auth={'API-Authenticate':key};
 const socket=connect(official+'/player',{path:'/api',transports:['websocket'],extraHeaders:auth,
  autoConnect:false,reconnection:false,forceNew:true,timeout:9000});
 let timer;
 try{
  await new Promise((resolve,reject)=>{
   timer=setTimeout(()=>reject(Error('timeout')),12000);
   socket.once('connected',resolve);
   for(const event of ['connect_error','error','disconnect'])socket.once(event,()=>reject(Error('connection failed')));
   socket.connect();
  });
  clearTimeout(timer);
  const reply=await post(official+'/player/data',{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
   headers:{...auth,'Content-Type':'application/json'},
   body:JSON.stringify({player_token:token,properties:fields})});
  if(!reply.ok){if(reply.status===429)return null; throw Error('request rejected')}
  const body=await reply.json();
  if(!Array.isArray(body?.skill_tree)||!Array.isArray(body.equipment_set)||body.total_skill_points==null||body.max_stage==null)throw Error('missing field');
  return {skill_tree:body.skill_tree.map(({skill_id,level})=>({skill_id,level})),equipment_set:body.equipment_set,
   total_skill_points:body.total_skill_points,max_stage:body.max_stage,
   ...Object.fromEntries(fields.slice(4).filter(k=>body[k]!=null).map(k=>[k,body[k]]))};
 }finally{clearTimeout(timer);socket.disconnect()}
}
function createLocal(key,readPlayer=requestPlayer,now=Date.now){
 if(!key||!/^[!-~]{1,512}$/.test(key))throw Error('请在本机配置应用令牌 TT2_APP_TOKEN。');
 const page=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8')
  .replace('<head>','<head><meta name="tt2-api" content="local">');
 let busy=false,next=0,failures=[];
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; worker-src blob:; frame-src 'self' blob: data:; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'");
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Content-Type-Options','nosniff');
  const reply=(code,data)=>{
   res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});
   res.end(JSON.stringify(typeof data==='string'?{error:data}:data));
  };
  const authority=host+':'+server.address().port;
  if(req.headers.host!==authority)return reply(403,'仅限本机使用');
  if(req.method==='GET'&&['/','/index.html'].includes(req.url)){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(page);return
  }
  if(req.url!=='/api/player'||req.method!=='POST')return reply(404,'无此接口');
  if(req.headers.origin!=='http://'+authority||req.headers['content-type']!=='application/json'||req.headers['x-tt2-local']!=='1')return reply(403,'请从本机模拟器发起同步');
  if(!(+req.headers['content-length']>0&&+req.headers['content-length']<=256))return reply(400,'请求大小无效');
  let token;
  try{
   let raw='';for await(const part of req)raw+=part;
   token=JSON.parse(raw).player_token;
   if(typeof token!=='string'||!validToken.test(token))throw Error();
  }catch{return reply(400,'玩家令牌格式不符')}
  const t=now();
  failures=failures.filter(at=>t-at<600000);
  if(failures.length>=5)return reply(429,'连续失败次数过多，请核对令牌并等待 10 分钟。');
  if(busy||t<next)return reply(429,'请等待 '+Math.max(1,Math.ceil((next-t)/1000))+' 秒后再同步。');
  busy=true;next=t+120000;
  try{
   const data=await readPlayer(key,token);
   next=now()+120000;
   if(data===null){failures.push(now());return reply(429,'官方接口限流，请两分钟后重试。')}
   return reply(200,data);
  }catch{
   failures.push(now());
   return reply(502,'未能从 Game Hive 读取数据，请检查网络、应用令牌和玩家令牌。两分钟后再试。');
  }finally{busy=false}
 });
 server.requestTimeout=15000;return server;
}
if(require.main===module){
 if(!process.env.TT2_APP_TOKEN){console.error('缺少应用令牌，请用 tools/start-local.ps1 启动。');process.exitCode=1}
 else{
  const server=createLocal(process.env.TT2_APP_TOKEN);delete process.env.TT2_APP_TOKEN;
  server.on('error',()=>{console.error('本机服务启动失败，请检查端口 17862 是否被占用。');process.exitCode=1});
  server.listen(port,host,()=>console.log('本机模拟器已启动。请访问 http://127.0.0.1:'+port+'/ ，按 Ctrl+C 停止。'));
 }
}
module.exports={requestPlayer,createLocal};
