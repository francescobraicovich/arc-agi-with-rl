import {$,el,grid} from './visualizations.js';
import {COLOR_NAMES} from './grid_operations.js';

const stages=[
 {title:'The starting grid',type:'GRID',label:'Input'},
 {title:'Group cells by colour',type:'OBJECTS',label:'x1'},
 {title:'Build a function',type:'FUNCTION',label:'x2'},
 {title:'Apply and merge',type:'OBJECT',label:'x3'},
 {title:'Paint the output',type:'GRID',label:'Output'}
];
function emptyGrid(reference){return reference.map(row=>row.map(()=>0));}
function showGrid(container,values,label){
 const frame=el('div','hodel-grid-frame'),picture=el('div');
 frame.append(el('div','grid-label',label),picture);grid(picture,values);container.append(frame);
}
function renderTrace(data){
 let exampleIndex=0,step=0;const navigation=$('hodel-step-buttons');
 stages.forEach((stage,index)=>{const button=el('button',null,stage.label);button.type='button';button.addEventListener('click',()=>{step=index;render();});navigation.append(button);});
 function render(){
  const example=data.examples[exampleIndex],visual=$('hodel-stage-visual');
  $('hodel-stage-title').textContent=stages[step].title;$('hodel-stage-type').textContent=stages[step].type;
  [...navigation.children].forEach((button,index)=>button.setAttribute('aria-pressed',String(index===step)));
  document.querySelectorAll('[data-hodel-line]').forEach(line=>line.classList.toggle('active',Number(line.dataset.hodelLine)===step));
  $('hodel-previous').disabled=step===0;$('hodel-next').disabled=step===stages.length-1;visual.replaceChildren();
  if(step===0){
   showGrid(visual,example.input,'I · INPUT');
   $('hodel-stage-detail').textContent='The starting grid contains coloured cells on a background. The program will fill the rectangle enclosing each foreground colour.';
  }else if(step===1){
   for(const object of example.objects){const layer=emptyGrid(example.input);for(const [row,column] of object.cells)layer[row][column]=object.colour;showGrid(visual,layer,`${COLOR_NAMES[object.colour].toUpperCase()} · ${object.cells.length} CELLS`);}
   $('hodel-stage-detail').textContent=`x1 contains ${example.objects.length} colour ${example.objects.length===1?'group':'groups'}. fgpartition groups every cell of the same foreground colour, even when the cells are disconnected.`;
  }else if(step===2){
   const diagram=el('div','hodel-function');diagram.append(el('span',null,'FOR EACH OBJECT'),el('div',null,'Find its colour'),el('span',null,'+'),el('div',null,'Find its bounding rectangle'),el('span',null,'↓'),el('strong',null,'Colour the rectangle'));
   visual.append(diagram);$('hodel-stage-detail').textContent='x2 is a function assembled by fork. Given an object, it combines that object’s colour with the coordinates of its bounding rectangle. No grid has been changed yet.';
  }else if(step===3){
   const layer=emptyGrid(example.input);for(const [colour,row,column] of example.painted_cells)layer[row][column]=colour;showGrid(visual,layer,`x3 · ${example.painted_cells.length} COLOURED CELLS`);
   $('hodel-stage-detail').textContent='mapply applies x2 to each object in x1 and merges the resulting coloured rectangles. x3 is a set of coloured cells, not a grid.';
  }else{
   showGrid(visual,example.output,'O · OUTPUT');
   $('hodel-stage-detail').textContent='paint writes the coloured cells from x3 onto the original input I. The resulting grid matches this demonstration’s target.';
  }
 }
 $('hodel-example').addEventListener('change',event=>{exampleIndex=+event.target.value;render();});
 $('hodel-previous').addEventListener('click',()=>{if(step>0){step--;render();}});
 $('hodel-next').addEventListener('click',()=>{if(step<stages.length-1){step++;render();}});
 render();
}
const nodeDescriptions={
 input:'I is the original input grid. The program uses it to find foreground groups and keeps it for the final paint step.',
 objects:'x1 is a set of foreground objects. All cells of a colour belong to the same object, even if disconnected.',
 function:'x2 is a function built by fork. For each object, it combines its colour with its bounding rectangle.',
 apply:'mapply takes both the function x2 and the collection x1, applies the function to each object, and merges the results.',
 patch:'x3 is the merged object: a set of coloured coordinates describing the filled rectangles. It is not a grid.',
 paint:'paint takes both the original grid I and the coloured cells x3, producing a new grid.',
 output:'O is the output grid returned by the program.'
};
for(const node of document.querySelectorAll('[data-hodel-node]')){
 function select(){document.querySelectorAll('[data-hodel-node]').forEach(item=>item.classList.toggle('active',item===node));$('hodel-graph-detail').textContent=nodeDescriptions[node.dataset.hodelNode];}
 node.addEventListener('click',select);
 node.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();select();}});
}
fetch('data/hodel_56ff96f3.json').then(response=>{if(!response.ok)throw new Error(`Trace data: ${response.status}`);return response.json();}).then(renderTrace).catch(error=>{$('hodel-stage-detail').textContent='The program trace could not be loaded.';console.error(error);});
