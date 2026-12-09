import {COLORS,COLOR_NAMES,clone,equal,mirror,rotateLeft,rotateRight,rotate180,rotationDistance,reward,wilson,transferResult} from './grid_operations.js';
import {$,el,grid,palette,pair,number,signed,chart,bars} from './visualizations.js';
import {describeAction as actionName} from './action_descriptions.js';

const state={};
const renderMath=(element,expression)=>katex.render(String(expression).replaceAll('−','-'),element,{throwOnError:false});
function option(select,value,text){const node=el('option',null,text);node.value=value;select.append(node);}

function transfer(puzzles){
 const task=puzzles[1],operations={identity:clone,mirror,rotate:rotate180};
 const select=$('program-select'),feedback=$('program-feedback');
 const unseen=pair(task.input,task.input);
 $('program-test-pair').replaceChildren(unseen);
 const results=task.train.map((example,index)=>{
  const row=el('div','program-row');
  const label=el('span','muted',`EXAMPLE ${index+1}`);
  row.append(pair(example.input,example.output),label);
  $('program-examples').append(row);
  return label;
 });
 let result;
 function preview(){
  result=transferResult(task,operations[select.value]);
  grid(unseen.lastElementChild,result.unseen.output);
  results.forEach((label,index)=>{
   label.className='muted';
   label.textContent=`EXAMPLE ${index+1}`;
  });
  feedback.textContent='Choose a program to see what it does to the unseen input.';
 }
 select.addEventListener('change',preview);
 $('program-test').addEventListener('click',()=>{
  result.demonstrations.forEach((example,index)=>{
   results[index].className=example.matches?'program-pass':'program-fail';
   results[index].textContent=example.matches?'✓ MATCH':'✕ NO MATCH';
  });
  feedback.textContent=`This program matches ${result.matches} of ${result.demonstrations.length} examples.`;
 });
 preview();
}
function actionExplorer(data){
 const controls=[['action-colour',data.colours],['action-selection',data.selections],['action-transformation',data.transformations]];
 for(const [id,choices] of controls)choices.forEach((name,index)=>option($(id),index,name));
 $('action-colour').value='1';$('action-selection').value='2';
 function render(reset=true){
  const colour=+$('action-colour').value,selection=+$('action-selection').value,transformation=+$('action-transformation').value,input=data.inputs[+$('action-example').value];
  const example=data.combinations.find(item=>item.colour===colour&&item.selection===selection&&item.transformation===transformation).examples[+$('action-example').value];
  if(reset){$('action-candidate').replaceChildren();example.variants.forEach((_,index)=>option($('action-candidate'),index,example.variants.length===1?'Only selection':`Selection ${index+1} of ${example.variants.length}`));}
  const variant=example.variants[+$('action-candidate').value];
  const colourName=COLOR_NAMES[example.selected_color];
  const swatch=el('div','action-colour-swatch');
  swatch.style.setProperty('--cell-color',COLORS[example.selected_color]);
  swatch.setAttribute('role','img');
  swatch.setAttribute('aria-label',`Selected colour: ${colourName}`);
  grid($('action-input'),input);$('action-colour-grid').replaceChildren(swatch);grid($('action-mask'),input,{mask:variant.mask});grid($('action-output'),variant.output);
  $('action-description').textContent=`The colour selection picks ${colourName}. The white outlines show which cells the transformation acts on.${example.variants.length>1?` You can choose from ${example.variants.length} possible selections above.`:''}`;
 }
 for(const [id] of controls)$(id).addEventListener('change',()=>render());$('action-example').addEventListener('change',()=>render());$('action-candidate').addEventListener('change',()=>render(false));render();
}
function rewardEditor(trajectories){
 const task=trajectories.find(t=>t.target.length===5&&t.target[0].length===5)||trajectories[0],before=clone(task.initial),target=clone(task.target);let after=clone(task.transitions[0].after),paint=2;
 grid($('reward-before'),before);grid($('reward-target'),target);palette($('reward-palette'),value=>{paint=value;});
 function render(){grid($('reward-after'),after,{editable:true,onChange:(r,c)=>{after[r][c]=paint;render();}});const score=reward(before,after,target);renderMath($('reward-gain'),signed(score.gain));renderMath($('reward-cost'),score.cost);renderMath($('reward-bonus'),score.bonus);renderMath($('reward-total'),signed(score.total));$('reward-detail').textContent=`Similarity before: ${number(score.previous*100,1)}%. After: ${number(score.current*100,1)}%. ${score.solved?'Exact target reached.':'Target not yet reached.'} ${after.length!==target.length||after[0].length!==target[0].length?'The output shape differs from the target.':'Output and target shapes match.'}`;}
 $('reward-unchanged').addEventListener('click',()=>{after=clone(before);render();});$('reward-solved').addEventListener('click',()=>{after=clone(target);render();});$('reward-mono').addEventListener('click',()=>{after=before.map(row=>row.map(()=>paint));render();});$('reward-crop').addEventListener('click',()=>{after=after.slice(0,3).map(row=>row.slice(0,3));render();});render();
}
function oracle(data){
 let found;
 for(const action of data.actions){for(const example of action.examples){if(example.candidates.length>=2&&!equal(example.candidates[0],example.candidates[1])){found={action,example};break;}}if(found)break;}
 if(!found){$('oracle-feedback').textContent='No multi-candidate example was exported.';return;}
 const candidates=found.example.candidates.slice(0,4);candidates.forEach((_,i)=>option($('oracle-target-select'),i,`Candidate ${i+1}`));
 function render(){const target=candidates[+$('oracle-target-select').value],scores=candidates.map(candidate=>reward(found.example.input,candidate,target)),solved=scores.findIndex(score=>score.solved),chosen=solved>=0?solved:scores.reduce((best,score,i)=>score.total>scores[best].total?i:best,0);$('oracle-candidates').replaceChildren();const source=el('div','oracle-option');source.append(el('div','grid-label','UNCHANGED INPUT'));const sourceGrid=el('div');grid(sourceGrid,found.example.input);source.append(sourceGrid);$('oracle-candidates').append(source);
 candidates.forEach((candidate,i)=>{const box=el('div',`oracle-option ${i===chosen?'chosen':''}`);box.append(el('div','grid-label',`CANDIDATE ${i+1}${i===chosen?' · CHOSEN':''}`));const g=el('div');grid(g,candidate);box.append(g,el('small',null,`Reward ${signed(scores[i].total)}${scores[i].solved?' · exact match':''}`));$('oracle-candidates').append(box);});$('oracle-feedback').textContent=`Action: ${actionName(found.action)}. Changing only the target changes which candidate the environment chooses. The action itself has not specified that object choice.`;
 }
 $('oracle-target-select').addEventListener('change',render);render();
}
function depth(){
 const initial=[[1,0,0],[1,1,0],[0,0,2]];let current=clone(initial),target,attempts=0,changes=0;
 function render(){
  const remaining=rotationDistance(current,target);
  grid($('depth-current'),current);grid($('depth-target'),target);
  $('depth-attempts').textContent=attempts;$('depth-changes').textContent=changes;
  $('depth-minimum').textContent=remaining;
  $('depth-feedback').textContent=remaining===0?'Target reached.':`${remaining} quarter-turn${remaining===1?'':'s'} to reach the target.`;
 }
 function reset(){
  const turns=+$('depth-target-rotation').value;
  target=clone(initial);
  for(let i=0;i<turns;i++)target=rotateRight(target);
  current=clone(initial);attempts=changes=0;render();
 }
 function apply(operation){const next=operation(current);attempts++;changes+=!equal(next,current);current=next;render();}
 $('depth-left').addEventListener('click',()=>apply(rotateLeft));$('depth-right').addEventListener('click',()=>apply(rotateRight));$('depth-noop').addEventListener('click',()=>apply(clone));$('depth-reset').addEventListener('click',reset);$('depth-target-rotation').addEventListener('change',reset);reset();
}
function comparison(data){
 const names={random_agent:'Random',similarity_fixed:'Similarity fixed',random_fixed:'Random fixed',learned:'Learned'},colors={random_agent:'#AAAAAA',similarity_fixed:'#FF851B',random_fixed:'#F012BE',learned:'#7FDBFF'};
 const items=data.comparison.map(item=>{const[low,high]=wilson(item.solved,item.episodes);return{...item,label:names[item.condition],value:item.solved/item.episodes,low,high,color:colors[item.condition]};});
 bars($('comparison-chart'),{items,label:'Exact-target matches',onHover:item=>{$('comparison-detail').textContent=`${item.label}: ${item.solved}/${item.episodes} tasks (${number(item.value*100,1)}%). Approximate 95% Wilson interval: ${number(item.low*100,1)}–${number(item.high*100,1)}%. Final evaluation split; one seed.`;}});
}
function trajectory(trajectories,actions){
 let timer=null;
 trajectories.forEach((task,i)=>option($('trajectory-select'),i,`ARC task ${task.id}`));
 function record(){return trajectories[+$('trajectory-select').value];}
 function steps(){const task=record(),kind=$('trajectory-kind').value;return kind==='success'?task.transitions:task.failed_trajectories[+kind];}
 function stop(){if(timer)clearInterval(timer);timer=null;$('trajectory-play').textContent='▶ Play';}
 function render(){const task=record(),transitions=steps(),index=+$('trajectory-step').value,step=transitions[index-1],current=index?step.after:task.initial;grid($('trajectory-initial'),task.initial);grid($('trajectory-current'),current);grid($('trajectory-target'),task.target);let changes=0;for(const t of transitions.slice(0,index))changes+=!equal(t.before,t.after);
 $('trajectory-log').textContent=index?`Action ${index}/${transitions.length}: ${actionName(actions.actions[step.action])}\n${equal(step.before,step.after)?'UNCHANGED':'GRID CHANGED'} · reward ${signed(step.reward)} · terminal ${step.terminal}`:`Initial grid. Target is fixed for every transition. Rollout contains ${transitions.length} recorded actions.`;
 $('trajectory-detail').textContent=`Recorded ${index} action attempts and ${changes} grid changes so far. Generating depth ${task.depth} describes the successful path; it is not a proven shortest solution. ${$('trajectory-kind').value==='success'?'Successful path shown.':'The failure horizon is a data-collection cutoff; its final transition remains nonterminal.'}`;
 }
 function chooseKind(){stop();$('trajectory-step').value=0;$('trajectory-step').max=steps().length;render();}
 function chooseTask(){stop();const task=record();
  const source=$('trajectory-source');
  source.href=`https://github.com/fchollet/ARC-AGI/blob/master/data/training/${task.id}.json`;
  source.textContent=`ARC-AGI-1 task ${task.id}, training example ${task.example}`;
  $('trajectory-kind').replaceChildren();option($('trajectory-kind'),'success','Successful rollout');task.failed_trajectories.forEach((_,i)=>option($('trajectory-kind'),i,`Failed rollout ${i+1}`));chooseKind();}
 $('trajectory-select').addEventListener('change',chooseTask);$('trajectory-kind').addEventListener('change',chooseKind);$('trajectory-step').addEventListener('input',()=>{stop();render();});$('trajectory-play').addEventListener('click',()=>{if(timer){stop();return;}if(+$('trajectory-step').value===steps().length)$('trajectory-step').value=0;$('trajectory-play').textContent='Ⅱ Pause';timer=setInterval(()=>{const next=+$('trajectory-step').value+1;$('trajectory-step').value=Math.min(steps().length,next);render();if(next>=steps().length)stop();},850);});chooseTask();
}

function curves(data){
 const lastDisplayedUpdate=180000;
 const active=new Set(data.runs.map(run=>run.id));data.runs.forEach(run=>{const button=el('button',null,run.label);button.style.setProperty('--legend-color',run.color);button.setAttribute('aria-pressed','true');button.addEventListener('click',()=>{if(active.has(run.id))active.delete(run.id);else active.add(run.id);button.setAttribute('aria-pressed',String(active.has(run.id)));render();});$('curve-toggles').append(button);});
 const names={success:'Validation exact-match rate',mean_predicted_value:'Mean predicted Q',mean_target_value:'Mean TD target',critic_loss:'Critic squared-error loss',grad_norm_critic:'Gradient norm before clipping',embedding_mean_movement:'Displacement from initialization',noop:'Validation unchanged-action rate'};
 function render(){const metric=$('curve-metric').value,percentage=metric==='success'||metric==='noop';$('curve-log').disabled=percentage;if(percentage)$('curve-log').checked=false;
 const series=data.runs.filter(run=>active.has(run.id)).map(run=>({...run,points:percentage?run.evaluations.map(e=>({x:e.update,y:metric==='success'?e.solved/e.episodes:e.unchanged/e.actions})):run.updates.filter(x=>metric in x).map(x=>({x:x.update,y:x[metric]}))}));
 if(metric==='success'){const baseline=data.random_validation.reduce((sum,x)=>sum+x.solved/x.episodes,0)/data.random_validation.length;series.push({label:'Random · latest environment · 3 sampling seeds',color:'#2ECC40',points:[{x:0,y:baseline},{x:Math.max(1,...data.runs.flatMap(r=>r.evaluations.map(e=>e.update))),y:baseline}]});}
 const domainPoints=series.flatMap(run=>run.points);
 const displayed=series.map(run=>({...run,points:run.points.filter(point=>point.x<=lastDisplayedUpdate)}));
 if(metric==='success')displayed.at(-1).points.push({x:Math.min(lastDisplayedUpdate,series.at(-1).points.at(-1).x),y:series.at(-1).points[0].y});
 chart($('training-chart'),{series:displayed,domainPoints,xLimit:lastDisplayedUpdate,yLabel:names[metric],log:$('curve-log').checked,percentage,height:290,bound:metric==='mean_predicted_value'?74:undefined,onHover:items=>{$('curve-detail').textContent=items.map(item=>`${item.label}: ${percentage?number(item.point.y*100,1)+'%':number(item.point.y,metric==='embedding_mean_movement'?3:2)} at ${number(item.point.x)} updates`).join(' · ');}});
 $('curve-detail').textContent=metric==='grad_norm_critic'?'Gradient norms shown before clipping. Each critic-owned group is clipped to 1 before its optimizer update.':metric==='embedding_mean_movement'?'Mean distance from the initial embedding table. Cumulative movement between updates is a different measure.':'Hover over the plot or focus it and use the arrow keys to inspect recorded observations.';
 }
 $('curve-metric').addEventListener('change',render);$('curve-log').addEventListener('change',render);render();
}
function reading(){const update=()=>{const height=document.documentElement.scrollHeight-innerHeight;$('reading-progress').style.width=`${height?scrollY/height*100:0}%`;};addEventListener('scroll',update,{passive:true});update();}
async function start(){reading();try{const[experiments,actions,trajectories,puzzles,composer,arcTrajectories]=await Promise.all(['experiments','actions','trajectories','puzzles','action_composer','arc_trajectories'].map(name=>fetch(`data/${name}.json`).then(response=>{if(!response.ok)throw new Error(`${name}: ${response.status}`);return response.json();})));transfer(puzzles);actionExplorer(composer);rewardEditor(trajectories);oracle(actions);depth();comparison(experiments);trajectory(arcTrajectories,actions);curves(experiments);$('load-status').classList.add('done');}catch(error){$('load-status').textContent=`The essay is available, but the interactive data could not load: ${error.message}`;console.error(error);}}
start();
