import {COLORS,COLOR_NAMES} from './grid_operations.js';
export const $=id=>document.getElementById(id);
export const number=(n,d=0)=>new Intl.NumberFormat('en-GB',{maximumFractionDigits:d}).format(n);
export const signed=(n,d=2)=>(n>=0?'+':'−')+number(Math.abs(n),d);
export function el(tag,className,text){const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;}
export function grid(container,values,{editable,onChange,mask,selectedCell}={}){
 container.replaceChildren();
 if(!values?.length||!values[0]?.length){container.append(el('div','empty-grid','No representable candidate'));return;}
 const root=el('div','arc-grid');root.style.setProperty('--columns',values[0].length);root.style.setProperty('--rows',values.length);root.style.gridTemplateColumns=`repeat(${values[0].length},1fr)`;
 root.setAttribute('role','group');root.setAttribute('aria-label',`${values.length} by ${values[0].length} grid`);
 values.forEach((row,r)=>row.forEach((value,c)=>{
  const cell=el(editable?'button':'div','cell');cell.style.setProperty('--cell-color',COLORS[value]||'#292929');
  cell.setAttribute('aria-label',`Row ${r+1}, column ${c+1}, ${COLOR_NAMES[value]||'padding'}`);
  if(mask?.[r]?.[c]||selectedCell?.[0]===r&&selectedCell?.[1]===c)cell.classList.add('selected');
  if(editable){cell.setAttribute('role','button');cell.addEventListener('click',()=>onChange(r,c));}
  root.append(cell);
 }));container.append(root);return root;
}
export function palette(container,onChange){
 let selected=2;
 COLORS.forEach((color,index)=>{const button=el('button');button.style.setProperty('--cell-color',color);button.title=`${index}: ${COLOR_NAMES[index]}`;button.setAttribute('aria-label',`Paint ${COLOR_NAMES[index]}`);button.setAttribute('aria-pressed',String(index===selected));if(index===selected)button.classList.add('active');button.addEventListener('click',()=>{selected=index;for(const b of container.children){b.classList.remove('active');b.setAttribute('aria-pressed','false');}button.classList.add('active');button.setAttribute('aria-pressed','true');onChange(index);});container.append(button);});return selected;
}
export function pair(input,output,width){const root=el('div','example-pair'),left=el('div'),right=el('div');grid(left,input);grid(right,output);if(width){left.firstChild.style.width=width;right.firstChild.style.width=width;}root.append(left,el('span','large-arrow','→'),right);return root;}
export const svgNode=(tag,attributes={},text)=>{const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const[k,v]of Object.entries(attributes))node.setAttribute(k,v);if(text!==undefined)node.textContent=text;return node;};
export function chart(container,{series,xLabel='Gradient updates',yLabel='',log=false,percentage=false,bound,onHover,height=350,domainPoints=series.flatMap(s=>s.points),xLimit}){
 container.replaceChildren();
 const width=Math.max(240,container.clientWidth),left=width<600?48:62,right=23,top=35,bottom=55,plotW=width-left-right,plotH=height-top-bottom;
 const all=domainPoints.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&(!log||p.y>0));
 if(!all.length){container.append(el('p','chart-message','Select a run to display its recorded observations.'));return;}
 const svg=svgNode('svg',{viewBox:`0 0 ${width} ${height}`,role:'img','aria-label':`${yLabel} against ${xLabel}`});container.append(svg);
 const xMax=xLimit??Math.max(...all.map(p=>p.x),1),ys=all.map(p=>log?Math.log10(p.y):p.y);
 let yMin=percentage?0:Math.min(...ys,0),yMax=percentage?Math.max(.05,...ys)*1.15:Math.max(...ys);
 if(bound!==undefined&&!log)yMax=Math.max(yMax,bound*1.1);
 if(yMax===yMin)yMax=yMin+1;
 if(!percentage){const pad=(yMax-yMin)*.08;yMax+=pad;if(yMin<0)yMin-=pad;}
 const x=v=>left+v/xMax*plotW,y=v=>top+plotH-(v-yMin)/(yMax-yMin)*plotH;
 for(let i=0;i<=4;i++){
  const value=yMin+(yMax-yMin)*i/4,py=y(value);
  svg.append(svgNode('line',{x1:left,x2:width-right,y1:py,y2:py,class:'grid-line'}));
  let label=log?Math.pow(10,value):value;
  const text=percentage?`${number(label*100,1)}%`:Math.abs(label)>=1000?`${number(label/1000,1)}k`:number(label,Math.abs(label)<10?1:0);
  svg.append(svgNode('text',{x:left-11,y:py+4,'text-anchor':'end'},text));
 }
 const tickCount=width<600?3:5;
 for(let i=0;i<=tickCount;i++){const value=xMax*i/tickCount;svg.append(svgNode('text',{x:x(value),y:height-25,'text-anchor':'middle'},value>=1000?`${number(value/1000)}k`:number(value)));}
 svg.append(svgNode('text',{x:left,y:16},yLabel),svgNode('text',{x:width-right,y:height-4,'text-anchor':'end'},xLabel));
 if(bound!==undefined&&!log){svg.append(svgNode('line',{x1:left,x2:width-right,y1:y(bound),y2:y(bound),class:'bound'}),svgNode('text',{x:width-right,y:y(bound)-7,'text-anchor':'end',class:'bound-label'},`Return bound: ${bound}`));}
 for(const s of series){
  const points=s.points.filter(p=>Number.isFinite(p.y)&&(!log||p.y>0));
  const path=points.map((p,i)=>`${i?'L':'M'}${x(p.x).toFixed(2)},${y(log?Math.log10(p.y):p.y).toFixed(2)}`).join(' ');
  svg.append(svgNode('path',{d:path,class:'line',stroke:s.color}));
  if(points.length<150)for(const p of points)svg.append(svgNode('circle',{cx:x(p.x),cy:y(log?Math.log10(p.y):p.y),r:2.6,fill:s.color}));
 }
 const cursor=svgNode('line',{x1:left,x2:left,y1:top,y2:height-bottom,class:'cursor',visibility:'hidden'});svg.append(cursor);
 const surface=svgNode('rect',{x:left,y:top,width:plotW,height:plotH,class:'hit'});svg.append(surface);
 function inspect(position){cursor.setAttribute('x1',x(position));cursor.setAttribute('x2',x(position));cursor.setAttribute('visibility','visible');const nearest=series.filter(s=>s.points.length).map(s=>({...s,point:s.points.reduce((a,b)=>Math.abs(a.x-position)<Math.abs(b.x-position)?a:b)}));onHover?.(nearest);}
 surface.addEventListener('pointermove',event=>{const rect=svg.getBoundingClientRect(),px=(event.clientX-rect.left)/rect.width*width;inspect(Math.max(0,Math.min(xMax,(px-left)/plotW*xMax)));});
 surface.setAttribute('tabindex','0');surface.setAttribute('role','slider');surface.setAttribute('aria-label','Inspect training observations');surface.setAttribute('aria-valuemin','0');surface.setAttribute('aria-valuemax',String(xMax));let keyPosition=0;
 surface.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();keyPosition=event.key==='Home'?0:event.key==='End'?xMax:Math.max(0,Math.min(xMax,keyPosition+(event.key==='ArrowRight'?1:-1)*xMax/100));surface.setAttribute('aria-valuenow',String(Math.round(keyPosition)));inspect(keyPosition);}});
}
export function bars(container,{items,maxValue,label,onHover,expected}){
 container.replaceChildren();const width=Math.max(240,container.clientWidth),height=196,left=width<600?42:50,right=12,top=26,bottom=32,w=width-left-right,h=height-top-bottom;
 const svg=svgNode('svg',{viewBox:`0 0 ${width} ${height}`,role:'img','aria-label':label});container.append(svg);
 const max=maxValue||Math.max(...items.map(i=>Math.max(i.high||0,i.value)),...(expected||[]).map(i=>i.value))*1.2;
 for(let j=0;j<=4;j++){const v=max*j/4,py=top+h-v/max*h;svg.append(svgNode('line',{x1:left,x2:width-right,y1:py,y2:py,class:'grid-line'}),svgNode('text',{x:left-10,y:py+4,'text-anchor':'end'},`${number(v*100,1)}%`));}
 svg.append(svgNode('text',{x:left,y:13},label));
 const step=w/items.length,bw=Math.min(56,step*.48);
 items.forEach((item,i)=>{
  const cx=left+step*(i+.5),py=top+h-item.value/max*h;
  const rect=svgNode('rect',{x:cx-bw/2,y:py,width:bw,height:top+h-py,fill:item.color||'#7FDBFF',tabindex:'0',role:'button','aria-label':`${item.label}: ${number(item.value*100,2)} percent`});svg.append(rect);
  if(item.low!==undefined){const lo=top+h-item.low/max*h,hi=top+h-item.high/max*h;svg.append(svgNode('line',{x1:cx,x2:cx,y1:lo,y2:hi,stroke:'#e3e1df'}),svgNode('line',{x1:cx-6,x2:cx+6,y1:lo,y2:lo,stroke:'#e3e1df'}),svgNode('line',{x1:cx-6,x2:cx+6,y1:hi,y2:hi,stroke:'#e3e1df'}));}
  const labelNode=svgNode('text',{x:cx,y:height-12,'text-anchor':'middle'});
  const words=width<600?item.label.split(' '):[item.label];words.forEach((word,j)=>labelNode.append(svgNode('tspan',{x:cx,dy:j?'12':'0'},word)));
  svg.append(labelNode,svgNode('text',{x:cx,y:py-10,'text-anchor':'middle',style:'fill:#e3e1df'},`${number(item.value*100,width<600&&items.length>5?0:1)}%`));
  const inspect=()=>onHover?.(item);rect.addEventListener('pointerenter',inspect);rect.addEventListener('focus',inspect);rect.addEventListener('click',inspect);
  if(expected){const ey=top+h-expected[i].value/max*h;svg.append(svgNode('line',{x1:cx-bw*.65,x2:cx+bw*.65,y1:ey,y2:ey,stroke:'#FFDC00','stroke-width':2}));}
 });
}
