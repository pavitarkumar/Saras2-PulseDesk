import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const temp=mkdtempSync(join(tmpdir(),'act-demo-'));
let server,base,cookie;
before(async()=>{
  server=spawn(process.execPath,['server.js'],{
    cwd:new URL('../',import.meta.url),stdio:['ignore','pipe','inherit'],
    env:{...process.env,DATA_DIR:temp,HOST:'127.0.0.1',PORT:'0',ENABLE_AI:'0',ENABLE_AWS:'0'}
  });
  const [data]=await once(server.stdout,'data',{signal:AbortSignal.timeout(10000)});
  base=data.toString().trim().split(' ').at(-1);
});
after(async()=>{
  if(server && server.exitCode===null){const exit=once(server,'exit');server.kill();await exit;}
  rmSync(temp,{force:true,recursive:true});
});
async function post(endpoint,body,status=200){
  const r=await fetch(base+'/api/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json',cookie:cookie||''},body:JSON.stringify(body)});
  if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];
  const data=await r.json();
  assert.equal(r.status,status,JSON.stringify(data).slice(0,120));
  return data;
}

test('HTML, scripts, fonts, styles and health are served',async()=>{
  for(const path of ['/','/health','/ui.js','/app.js','/style.css','/base.css','/fonts/DM400.woff','/logo.svg']){
    const r=await fetch(base+path);
    assert.equal(r.status,200,path);
    assert.ok((await r.arrayBuffer()).byteLength>0);
  }
  assert.equal((await fetch(base+'/server.js')).status,404);
  assert.equal((await fetch(base+'/.env')).status,404);
});
test('invalid JSON and unexpected operations are rejected',async()=>{
  await post('missing',{},404);
  const r=await fetch(base+'/api/post',{method:'POST',headers:{'Content-Type':'application/json'},body:'{'});
  assert.equal(r.status,400);
});

import {trainForest,shuffle,random,evaluate,predict} from '../forest.js';
const forest=JSON.parse(readFileSync(new URL('../model.json',import.meta.url)));
const metrics=JSON.parse(readFileSync(new URL('../public/metrics.json',import.meta.url)));
test('the saved model reproduces the report on the untouched holdout',()=>{
  const rows=readFileSync(new URL('../public/support.csv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(',').map(Number));
  assert.equal(rows.length,2000);
  const data=shuffle(rows,random(2026));
  assert.equal(forest.length,41);
  assert.deepEqual(evaluate(forest,data.slice(1600)),metrics.scores);
  assert.deepEqual(trainForest(data.slice(0,1600)),forest);
  assert.ok(metrics.scores.accuracy>metrics.majority);
});
test('risky and happy cases give different predictions and relevant next steps',async()=>{
  const risky=await post('predict',{values:[55,0,3,2,2]});
  const happy=await post('predict',{values:[8,1,0,0,5]});
  assert.ok(risky.probability<0.5 && happy.probability>0.5);
  assert.equal(risky.label,'At risk');
  assert.equal(happy.label,'Likely satisfied');
  assert.equal(risky.recommendations.length,2);
  assert.notDeepEqual(risky.recommendations,happy.recommendations);
  assert.equal(risky.alternative,predict(forest,risky.scenario));
  assert.deepEqual(risky.scenario,[10,1,3,0,2]);
});
test('invalid and incomplete feature values are refused',async()=>{
  for(const values of [[0,2,1,0,5],[10,0,1,0,0],[1,0],['0',0,2,4,4],[121,0,2,0,4],null]){
    await post('predict',{values},400);
  }
});
test('boundary predictions are finite probabilities',async()=>{
  for(const values of [[0,0,0,0,1],[120,1,6,7,5]]){
    const {probability}=await post('predict',{values});
    assert.ok(probability>=0&&probability<=1);
  }
});
