'use strict';
const assert=require('node:assert/strict');
const {EventEmitter}=require('node:events');
const {createLocal,requestPlayer}=require('../tools/local-api.cjs');
const lab=require('../src/engine.js')(require('../src/data.json'));
const key='test-app-only',token='00000000-0000-0000-0000-000000000000';
const data={skill_tree:[{skill_id:'TapDmg',level:2}],total_skill_points:'1000',max_stage:3000,equipment_set:['Chains','X']};
async function test(){
 const decoded=lab.read(JSON.stringify(data));
 assert.equal(decoded.tree[0],2);assert.equal(decoded.sp,1000);assert.equal(decoded.stage,3000);
 assert.deepEqual(decoded.gear,['Chains']);
 for(const patch of [{skill_tree:[...data.skill_tree,...data.skill_tree]},{skill_tree:[{skill_id:'Bogus',level:2}]},{max_stage:null},{total_skill_points:0},{equipment_set:null}])assert.throws(()=>lab.read(JSON.stringify({...data,...patch})));
 let live=false;
 const connect=(url,options)=>{
  assert.equal(url,'https://tt2-public.gamehivegames.com/player');
  assert.equal(options.path,'/api');assert.equal(options.extraHeaders['API-Authenticate'],key);
  assert.equal(options.reconnection,false);
  const s=new EventEmitter();s.connect=()=>{live=true;s.emit('connected')};s.disconnect=()=>{live=false};return s
 };
 const post=async(url,o)=>{
  assert(live);assert.equal(url,'https://tt2-public.gamehivegames.com/player/data');assert.equal(o.redirect,'error');
  assert.equal(o.headers['API-Authenticate'],key);assert.deepEqual(JSON.parse(o.body),{player_token:token,properties:[...Object.keys(data),'seasonal_artifacts','seasonal_relics_received','seasonal_relics_spent']});
  return {ok:true,json:async()=>({...data,name:'not requested'})}
 };
 assert.deepEqual(await requestPlayer(key,token,connect,post),data);assert(!live);
 assert.equal(await requestPlayer(key,token,connect,async()=>({ok:false,status:429})),null);assert(!live);
 await assert.rejects(requestPlayer(key,token,connect,async()=>{throw Error(key)}));assert(!live);
 let now=1000,calls=0;
 const server=createLocal(key,async(k,t)=>{calls++;assert.equal(k,key);assert.equal(t,token);if(calls===2)throw Error(key+token);return data},()=>now);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  const root='http://127.0.0.1:'+server.address().port;
  const html=await (await fetch(root)).text();assert(html.includes('name="tt2-api"'));assert(!html.includes(key));
  const headers={'Content-Type':'application/json',Origin:root,'X-TT2-Local':'1'};
  const send=(t=token,h=headers)=>fetch(root+'/api/player',{method:'POST',headers:h,body:JSON.stringify({player_token:t})});
  assert.equal((await send(token,{...headers,Origin:'https://example.invalid'})).status,403);
  assert.equal((await send('invalid')).status,400);assert.equal(calls,0);
  const ok=await send();assert.equal(ok.headers.get('cache-control'),'no-store');assert.deepEqual(await ok.json(),data);
  assert.equal((await send()).status,429);assert.equal(calls,1);now+=121000;
  const err=await send();assert.equal(err.status,502);const msg=await err.text();assert(!msg.includes(key)&&!msg.includes(token));
  assert.equal((await fetch(root+'/tools/local-api.cjs')).status,404);
  console.log('PASS mock socket, REST, parsing, origin, rate limit, error redaction and static file boundary')
 }finally{server.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1});
