import {readFileSync} from 'node:fs';
import {serve} from './http.js';
import {analyse} from './advice.js';

const forest=JSON.parse(readFileSync(new URL('./model.json',import.meta.url)));
serve(({path,method,body})=>{
  if(path==='/api/predict' && method==='POST')return analyse(forest,body.values);
},3103);
