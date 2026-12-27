import {readFileSync,writeFileSync} from 'node:fs';
import {random,shuffle,validate,trainTree,trainForest,evaluate,names} from './forest.js';

const lines=readFileSync(new URL('./public/support.csv',import.meta.url),'utf8').trim().split(/\r?\n/);
if(lines.shift()!=='reply_minutes,first_contact_resolution,prior_tickets,delay_days,previous_rating,satisfied')throw Error('Check the dataset header.');
const rows=lines.map((line,i)=>{
  const fields=line.split(',');
  const row=fields.map(Number);
  if(fields.length!==6||fields.some(f=>!f.trim())||!validate(row.slice(0,5))||![0,1].includes(row[5]))
    throw Error('Bad data on line '+(i+2));
  return row;
});
if(rows.length<100) throw Error('Use at least 100 examples.');
const shuffled=shuffle(rows,random(2026));
const split=Math.floor(0.8*rows.length);
const train=shuffled.slice(0,split);
const test=shuffled.slice(split);
const forest=trainForest(train);
const tree=trainTree(train,random(11),5);
const majority=train.filter(r=>r[5]).length>=train.length/2?1:0;
const scores=evaluate(forest,test);

// Hold everything else constant and permute one column on the test set.
const importance=names.map((name,i)=>{
  const rng=random(900+i);
  let sum=0;
  for(let trial=0;trial<8;trial++){
    const values=shuffle(test.map(r=>r[i]),rng);
    const changed=test.map((row,j)=>row.with(i,values[j]));
    sum+=scores.accuracy-evaluate(forest,changed).accuracy;
  }
  return {name,drop:Number((sum/8).toFixed(4))};
}).sort((a,b)=>b.drop-a.drop);
const metrics={train:train.length,test:test.length,trees:forest.length,scores,importance,
  majority:evaluate([majority],test).accuracy,singleTree:evaluate([tree],test).accuracy};
writeFileSync(new URL('./model.json',import.meta.url),JSON.stringify(forest));
writeFileSync(new URL('./public/metrics.json',import.meta.url),JSON.stringify(metrics,null,2)+'\n');
console.log(metrics);
