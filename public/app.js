import {$,$$,api,toast,load,save} from './ui.js';
const presets=[[18,1,2,1,4],[55,0,3,2,2],[8,1,0,0,5]];
const fields=[
  ['First reply time',0,120,'min'],
  ['Resolved on first contact?',0,1,['No','Yes']],
  ['Previous support tickets',0,6,'tickets'],
  ['Delivery delay',0,7,'days'],
  ['Previous customer rating',1,5,['1','2','3','4','5']]
];
let values=presets[0].slice(), result, request=0, timer;
let history=load('pulse-cases',[]);
const pct=n=>Math.round(n*100)+'%';
const metric=n=>Number((n*100).toFixed(2))+'%';
const equal=(a,b)=>a.every((v,i)=>v===b[i]);
const el=(tag,text,cls='')=>{
  const node=document.createElement(tag);
  node.textContent=text;
  node.className=cls;
  return node;
};

function makeField([name,min,max,options],i) {
  const box=el('div','','field');
  const line=el('div','','row between');
  const label=el('label',name);
  label.id='label-'+i;
  line.append(label);
  box.append(line);
  if(Array.isArray(options)){
    const group=el('div','','row segment');
    group.setAttribute('role','group');
    group.setAttribute('aria-labelledby',label.id);
    options.forEach((opt,j)=>{
      const b=el('button',opt);
      b.value=min+j;
      b.onclick=()=>change(i,min+j);
      group.append(b);
    });
    box.append(group);
  }else{
    const slider=el('input','');
    slider.type='range';
    slider.min=min;
    slider.max=max;
    slider.id='slider-'+i;
    slider.oninput=()=>change(i,Number(slider.value));
    label.htmlFor=slider.id;
    line.append(el('output',''));
    box.append(slider);
  }
  return box;
}
const controls=fields.map(makeField);
$('#fields').append(...controls);
function change(i,v){
  values[i]=v;
  update();
}
function apply(next){values=next.slice();update();}
function update(){
  controls.forEach((box,i)=>{
    const [,lo,hi,unit]=fields[i];
    const v=values[i];
    const slider=box.querySelector('input');
    if(slider) {
      slider.value=v;
      slider.style.setProperty('--pct',pct((v-lo)/(hi-lo)));
      box.querySelector('output').textContent=v+' '+(v===1?unit.replace(/s$/,''):unit);
    }else{
      box.querySelectorAll('button').forEach(b=>{
        const selected=Number(b.value)===v;
        b.setAttribute('aria-pressed',selected);
        b.classList.toggle('selected',selected);
      });
    }
  });
  $$('#presets button').forEach((b,i)=>{
    b.classList.toggle('selected',equal(values,presets[i]));
    b.setAttribute('aria-pressed',equal(values,presets[i]));
  });
  $('#save').disabled=$('#simulate').disabled=true;
  const ticket=++request;
  clearTimeout(timer);
  timer=setTimeout(()=>predict(ticket),80);
}
async function predict(ticket) {
  try{
    const response=await api('predict',{values});
    if(ticket!==request)return;
    result=response;
    const {probability:p,scenario,alternative,recommendations}=result;
    $('#value').textContent=pct(p);
    $('#label').textContent=result.label;
    $('#progress').style.strokeDasharray=p*100+' 100';
    $('#progress').style.stroke=p>=0.5?'#a4f3da':'#ffc49b';
    $('#save').disabled=$('#simulate').disabled=false;
    $('#simulate').hidden=equal(values,scenario);
    $('#change').textContent=equal(values,scenario)?'The current case already meets all three targets.':
      'Reply within 10 min, resolve first time, no delay → '+pct(alternative);
    $('#tips').replaceChildren(...recommendations.map(([title,copy],i)=>{
      const article=el('article','');
      const text=el('div','');
      text.append(el('b',title),el('p',copy));
      article.append(el('span',i+1,'number'),text);
      return article;
    }));
  }catch(e){
    if(ticket!==request)return;
    $('#label').textContent='Prediction unavailable';
    $('#value').textContent='—';
    $('#tips').replaceChildren();
    $('#change').textContent='Check your server and reset the case.';
    toast(e.message);
  }
}
$$('#presets button').forEach((b,i)=>b.onclick=()=>apply(presets[i]));
$('#reset').onclick=()=>apply(presets[0]);
$('#simulate').onclick=()=>apply(result.scenario);
$('#save').onclick=()=>{
  history.unshift({values:values.slice(),probability:result.probability,time:new Date().toISOString()});
  history=history.slice(0,30);
  save('pulse-cases',history);
  toast('Case saved to History.');
};
function showCases(){
  $('#actions').hidden=!history.length;
  const entries=history.map(item=>{
    const b=el('button','');
    const [reply,resolved,tickets,delay,rating]=item.values;
    b.append(el('span',reply+' min · '+(resolved?'Resolved':'Open')+' · '+tickets+' prior · '+delay+' d late · '+rating+'/5'),el('strong',pct(item.probability)));
    b.onclick=()=>{apply(item.values);$('#cases').close();};
    return b;
  });
  $('#entries').replaceChildren(...(entries.length?entries:[el('p','No saved cases yet.')]));
  if(!$('#cases').open)$('#cases').showModal();
}
$('#history').onclick=showCases;
$('#clear').onclick=()=>{
  if(confirm('Clear all saved cases in this browser?')){history=[];save('pulse-cases',history);showCases();}
};
$('#export').onclick=()=>{
  const lines=['time,reply_minutes,first_contact_resolution,prior_tickets,delay_days,previous_rating,estimated_probability',
    ...history.map(row=>[row.time,...row.values,row.probability.toFixed(5)].join(','))];
  const url=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/csv'}));
  const a=document.createElement('a');
  a.href=url;
  a.download='pulse-cases.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('#model').onclick=async()=>{
  try{
    const m=await fetch('/metrics.json').then(r=>r.json());
    const metrics=$('#metrics');
    const stats=el('div','','stats');
    ['Accuracy','Precision','Recall','F1'].forEach(k=>{
      const stat=el('div',k);
      stat.append(el('b',metric(m.scores[k.toLowerCase()])));
      stats.append(stat);
    });
    metrics.replaceChildren(el('p',m.trees+' trees · '+m.train+' training cases · '+m.test+' held-out synthetic cases'),stats,
      el('p','Baseline accuracy was '+metric(m.majority)+' for the majority class and '+metric(m.singleTree)+' for one decision tree. A score of 50% or higher predicts satisfaction.'),
      el('h3','Feature importance'));
    for(const {name,drop} of m.importance){
      const line=el('div',name,'row between');
      line.append(el('b',(drop*100).toFixed(2)+' pp'));
      const bar=el('div','','bar');
      const fill=el('span','');
      fill.style.width=pct(Math.max(0,drop)/Math.max(.001,m.importance[0].drop));
      bar.append(fill);
      metrics.append(line,bar);
    }
    $('#report').showModal();
  }catch{toast('Model metrics unavailable.');}
};
update();
