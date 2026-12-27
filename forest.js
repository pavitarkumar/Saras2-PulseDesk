// CART classification trees, trained with bootstrap samples and random features.
export const names=['First reply (minutes)','Resolved on first contact','Prior tickets','Delivery delay (days)','Previous rating'];
export const ranges=[[0,120],[0,1],[0,6],[0,7],[1,5]];
export function validate(row) {
  return Array.isArray(row) && row.length===5 && ranges.every(([lo,hi],i)=>
    Number.isInteger(row[i]) && row[i]>=lo && row[i]<=hi);
}
export function random(seed) {
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296;};
}
export function shuffle(rows,rng) {
  const a=rows.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function impurity(positives,total) {
  const p=positives/total;
  return 2*p*(1-p);
}
export function trainTree(rows,rng,features=2,depth=0) {
  const n=rows.length;
  const positives=rows.reduce((sum,row)=>sum+row[5],0);
  const probability=Number((positives/n).toFixed(6));
  if(depth>=7 || n<20 || !positives || positives===n)return probability;
  let best=null;
  let loss=n*impurity(positives,n);
  for(const f of shuffle([0,1,2,3,4],rng).slice(0,features)){
    const sorted=rows.slice().sort((a,b)=>a[f]-b[f]);
    let leftPos=0;
    for(let k=1;k<=n-10;k++){
      leftPos+=sorted[k-1][5];
      if(k<10 || sorted[k-1][f]===sorted[k][f])continue;
      const cost=k*impurity(leftPos,k)+(n-k)*impurity(positives-leftPos,n-k);
      if(cost<loss){
        loss=cost;
        best={feature:f,threshold:sorted[k-1][f]};
      }
    }
  }
  if(!best)return probability;
  const left=[],right=[];
  for(const row of rows)(row[best.feature]<=best.threshold?left:right).push(row);
  return {...best,left:trainTree(left,rng,features,depth+1),right:trainTree(right,rng,features,depth+1)};
}
export function trainForest(rows,count=41,seed=42) {
  const rng=random(seed);
  return Array.from({length:count},()=>{
    const sample=rows.map(()=>rows[Math.floor(rng()*rows.length)]);
    return trainTree(sample,rng);
  });
}
export function predict(forest,x) {
  const scores=forest.map(tree=>{
    let node=tree;
    while(typeof node!=='number')node=x[node.feature]<=node.threshold?node.left:node.right;
    return node;
  });
  return scores.reduce((a,b)=>a+b,0)/scores.length;
}
export function evaluate(forest,test) {
  let tp=0,fp=0,tn=0,fn=0;
  for (const row of test){
    const predicted=predict(forest,row)>=0.5;
    if(row[5]) predicted?tp++:fn++;
    else predicted?fp++:tn++;
  }
  const ratio=(a,b)=>b?Number((a/b).toFixed(4)):0;
  return {accuracy:ratio(tp+tn,test.length),precision:ratio(tp,tp+fp),recall:ratio(tp,tp+fn),
    f1:ratio(2*tp,2*tp+fp+fn),tp,fp,tn,fn};
}
