import {predict,validate} from './forest.js';
import {requireInput} from './http.js';

export function analyse(forest,x) {
  requireInput(validate(x),'Provide five valid case values.');
  const probability=predict(forest,x);
  const [minutes,resolved,tickets,delay,rating]=x;
  const recommendations=[];
  if(!resolved)recommendations.push(['Assign a case owner','Name one person to follow up and give the customer a specific update time.']);
  if(delay>0)recommendations.push(['Address the late delivery','The order is '+delay+' day'+(delay===1?'':'s')+' late. Verify the tracking status and offer a revised arrival date.']);
  if(minutes>20)recommendations.push(['Shorten the reply time','Set an alert at 15 minutes and route unanswered tickets to the next available agent.']);
  if(tickets>=3)recommendations.push(['Review repeat contacts','Read the last '+tickets+' tickets before replying. Look for the unresolved issue they share.']);
  if(rating<=2)recommendations.push(['Ask what went wrong','Refer to the previous '+rating+'/5 rating and ask which part of the service needs attention.']);
  if(probability>=0.7)recommendations.push(['Invite feedback','Send a short satisfaction survey while the conversation is fresh.']);
  recommendations.push(['Confirm the outcome','Summarise the agreed next step and check that the customer is comfortable closing the case.'],
    ['Keep the context','Save the conversation summary so the customer will not have to repeat details.']);
  // Change only three service features. Retain the customer's history.
  const scenario=[Math.min(10,minutes),1,tickets,0,rating];
  return {probability, label:probability>=0.5?'Likely satisfied':'At risk',
    recommendations:recommendations.slice(0,2),scenario,alternative:predict(forest,scenario)};
}
