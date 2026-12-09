import {grid} from './visualizations.js';
import {describeAction} from './action_descriptions.js';

export const priorExamples={move:4611,repeat:4606,crop:4548};
export function initializePriorExplorer(){
 const root=document.querySelector('.prior-explainer'),trigger=root.querySelector('.prior-trigger'),panel=root.querySelector('.prior-popover');
 const buttons=[...panel.querySelectorAll('[data-prior]')],description=panel.querySelector('.prior-description');
 let pinned=false,focusInside=false,hovering=false,suppressFocus=false,closeTimer,actionsPromise;
 function loadActions(){
  if(!actionsPromise)actionsPromise=fetch('data/actions.json').then(response=>{if(!response.ok)throw new Error('Action data unavailable');return response.json();});
  return actionsPromise;
 }
 async function showAction(key){
  buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.prior===key)));
  description.textContent='Loading the action…';
  try{
   const data=await loadActions(),active=panel.querySelector('[data-prior][aria-pressed="true"]');
   if(active.dataset.prior!==key)return;
   const action=data.actions.find(item=>item.global_index===priorExamples[key]),example=action.examples[2];
   const input=panel.querySelector('.prior-input-layer'),output=panel.querySelector('.prior-output-layer');
   grid(input,example.input,{mask:example.masks[0]});grid(output,example.candidates[0]);
   description.textContent=describeAction(action);
  }catch(error){description.textContent='The action example could not be loaded.';console.error(error);}
 }
 function open(){clearTimeout(closeTimer);if(panel.hidden){panel.hidden=false;trigger.setAttribute('aria-expanded','true');showAction(panel.querySelector('[data-prior][aria-pressed="true"]').dataset.prior);}}
 function close(){clearTimeout(closeTimer);panel.hidden=true;trigger.setAttribute('aria-expanded','false');}
 function closeWhenIdle(){clearTimeout(closeTimer);closeTimer=setTimeout(()=>{if(!pinned&&!focusInside&&!hovering)close();},1000);}
 trigger.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch'){hovering=true;open();}});
 trigger.addEventListener('pointerleave',event=>{if(event.pointerType!=='touch'){hovering=false;closeWhenIdle();}});
 panel.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch'){hovering=true;open();}});
 panel.addEventListener('pointerleave',event=>{if(event.pointerType!=='touch'){hovering=false;closeWhenIdle();}});
 root.addEventListener('focusin',()=>{if(suppressFocus){suppressFocus=false;return;}focusInside=true;open();});
 root.addEventListener('focusout',event=>{if(!root.contains(event.relatedTarget)){focusInside=false;closeWhenIdle();}});
 trigger.addEventListener('click',()=>{pinned=!pinned;if(pinned)open();else if(!hovering&&!focusInside)close();});
 buttons.forEach(button=>button.addEventListener('click',()=>showAction(button.dataset.prior)));
 document.addEventListener('pointerdown',event=>{if(!root.contains(event.target)){pinned=false;focusInside=false;hovering=false;close();}});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!panel.hidden){pinned=false;focusInside=false;hovering=false;if(panel.contains(document.activeElement)){suppressFocus=true;trigger.focus();}close();}});
}
