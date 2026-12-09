import {clone,equal} from './grid_operations.js';
import {$,el,grid,palette} from './visualizations.js';

export function puzzle(puzzles){
 let chosen=0,paint=2,answer=[],drawing=false,lastCell='';
 const output=$('puzzle-output');
 const taskSelector=$('puzzle-task-selector');
 puzzles.forEach((task,index)=>{
  const button=el('button','puzzle-task-option'),preview=el('div','puzzle-task-preview'),input=el('div','task-preview-input'),output=el('div','task-preview-output');
  button.type='button';button.setAttribute('aria-label',`Choose task ${index+1}`);button.setAttribute('aria-pressed',String(index===chosen));
  preview.setAttribute('aria-hidden','true');grid(input,task.train[0].input);grid(output,task.train[0].output);
  preview.append(input,output);button.append(preview,el('span','puzzle-task-name',`TASK ${String(index+1).padStart(2,'0')}`));
  button.addEventListener('click',()=>{if(chosen!==index){chosen=index;renderTask();}});taskSelector.append(button);
 });
 palette($('puzzle-palette'),value=>{paint=value;});
 function paintCell(row,column,focus=false){
  if(answer[row][column]!==paint){answer[row][column]=paint;renderAnswer(focus?[row,column]:null);}
  $('puzzle-feedback').textContent='Answer updated. Check when you are ready.';
 }
 function renderAnswer(focusCell=null){
  const root=grid(output,answer,{editable:true,onChange:(row,column)=>paintCell(row,column,true)});
  [...root.children].forEach((cell,index)=>{cell.dataset.row=Math.floor(index/answer[0].length);cell.dataset.column=index%answer[0].length;});
  if(focusCell)root.children[focusCell[0]*answer[0].length+focusCell[1]].focus();
 }
 function exampleGrid(values,label){
  const panel=el('div','puzzle-example-grid'),picture=el('div');
  panel.append(el('div','puzzle-example-label',label),picture);grid(picture,values);return panel;
 }
 function renderTask(){
  const task=puzzles[chosen];answer=task.output.map(row=>row.map(()=>0));
  [...taskSelector.children].forEach((button,index)=>button.setAttribute('aria-pressed',String(index===chosen)));
  $('puzzle-source').href=`https://github.com/fchollet/ARC-AGI/blob/master/data/training/${task.id}.json`;
  $('puzzle-demonstrations').replaceChildren();
  task.train.forEach((example,index)=>{
   const card=el('div','puzzle-example'),pair=el('div','puzzle-example-pair');
   card.append(el('div','puzzle-example-title',`EXAMPLE ${String(index+1).padStart(2,'0')}`));
   pair.append(exampleGrid(example.input,'INPUT'),el('span','puzzle-example-arrow','→'),exampleGrid(example.output,'OUTPUT'));
   card.append(pair);$('puzzle-demonstrations').append(card);
  });
  grid($('puzzle-input'),task.input);renderAnswer();$('puzzle-feedback').textContent='No score yet. Take your time.';
 }
 $('puzzle-copy').addEventListener('click',()=>{answer=clone(puzzles[chosen].input);renderAnswer();$('puzzle-feedback').textContent='Input copied. Now change it to match the rule.';});
 $('puzzle-clear').addEventListener('click',()=>{answer=puzzles[chosen].output.map(row=>row.map(()=>0));renderAnswer();$('puzzle-feedback').textContent='Answer cleared.';});
 $('puzzle-check').addEventListener('click',()=>{$('puzzle-feedback').textContent=equal(answer,puzzles[chosen].output)?'✓ Exact match. You found a rule that works on this input.':'Not an exact match yet. Recheck the demonstrations.';});
 $('puzzle-reveal').addEventListener('click',()=>{answer=clone(puzzles[chosen].output);renderAnswer();$('puzzle-feedback').textContent='Solution revealed. Can you describe a program that produces it?';});
 function paintAt(x,y){
  const cell=document.elementFromPoint(x,y)?.closest('.cell');
  if(!cell||!output.contains(cell))return;
  const key=`${cell.dataset.row},${cell.dataset.column}`;
  if(key===lastCell)return;
  lastCell=key;paintCell(+cell.dataset.row,+cell.dataset.column);
 }
 output.addEventListener('pointerdown',event=>{
  if(event.button!==0||!event.target.closest('.cell'))return;
  event.preventDefault();drawing=true;lastCell='';output.setPointerCapture(event.pointerId);paintAt(event.clientX,event.clientY);
 });
 output.addEventListener('pointermove',event=>{if(drawing)paintAt(event.clientX,event.clientY);});
 output.addEventListener('pointerup',()=>{drawing=false;lastCell='';});
 output.addEventListener('pointercancel',()=>{drawing=false;lastCell='';});
 renderTask();
}
