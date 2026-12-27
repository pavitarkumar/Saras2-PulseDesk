import {writeFileSync} from 'node:fs';
import {random} from './forest.js';

// Entirely simulated support cases. The noise term keeps the target uncertain.
const rng=random(103);
const integer=max=>Math.floor(rng()*(max+1));
const rows=['reply_minutes,first_contact_resolution,prior_tickets,delay_days,previous_rating,satisfied'];
for(let i=0;i<2000;i++){
  const reply=Math.floor(rng()**2*121);
  const resolved=Number(rng()<0.61);
  const tickets=Math.floor(rng()**1.7*7);
  const delay=rng()<0.46?0:1+integer(6);
  const rating=1+integer(4);
  const logit=0.55 + 2.2*resolved + 0.66*(rating-3) - 0.027*reply - 0.32*tickets
    - 0.48*delay - (tickets>=3 && !resolved ? 1.1 : 0) + (resolved&&reply<=15?0.7:0);
  const satisfied=Number(rng()<1/(1+Math.exp(-logit)));
  rows.push([reply,resolved,tickets,delay,rating,satisfied].join(','));
}
writeFileSync(new URL('./public/support.csv',import.meta.url),rows.join('\n')+'\n');
