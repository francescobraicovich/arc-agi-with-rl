import {colours,drawAgentIcon} from './environment_animation.js?v=icons';
import {planAction} from './environment_grid.js';

for(const canvas of document.querySelectorAll('.chapter-home canvas')){
 drawAgentIcon(canvas.getContext('2d'));
}

const hero=document.querySelector('#hero-art');
const canvas=document.querySelector('#hero-stage-canvas');
const readout=document.querySelector('#env-hero-readout');
const actionStatus=hero.querySelector('.action-status');
const pauseButton=hero.querySelector('[data-pause-animation]');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');

if(canvas){
 const ctx=canvas.getContext('2d');
 const gridColours=['#181920',colours.blue,colours.pink,colours.orange,colours.cyan];
 const initialGrid=[
  [0,0,0,0,0,0,0,0],
  [0,1,1,0,0,0,2,0],
  [0,1,0,0,0,2,2,0],
  [0,1,1,0,0,2,0,0],
  [0,0,0,0,0,0,0,0],
  [0,3,3,0,4,4,4,0],
  [0,3,0,0,4,0,4,0],
  [0,0,0,0,0,0,0,0],
 ];
 // Fixed target ghost slightly shifted/transformed from the start
 const targetGrid=[
  [0,0,0,0,0,0,0,0],
  [0,0,1,1,0,2,2,0],
  [0,0,1,0,0,0,2,0],
  [0,0,1,1,0,2,2,0],
  [0,0,0,0,0,0,0,0],
  [0,3,3,0,0,4,4,0],
  [0,0,3,0,0,4,0,0],
  [0,0,0,0,0,4,4,0],
 ];

 let grid=initialGrid.map(r=>r.slice());
 let currentAction=null;
 let paused=reducedMotion.matches;
 if(paused&&pauseButton)pauseButton.textContent='Resume';
 const autoTypes=['move','rotate','colour'];
 let autoIdx=0,nextAutoAt=performance.now()+1800;
 let pointerX=0,pointerY=0,smoothX=0,smoothY=0;
 const ticks=[];
 let lastReward=-1;

 function overlapScore(g){
  let match=0;
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(g[r][c]===targetGrid[r][c])match++;
  return match/64;
 }
 function updateReadout(){
  if(!readout)return;
  const pct=Math.round(overlapScore(grid)*100);
  const rText=lastReward>=0?`+${lastReward}`:`−${Math.abs(lastReward)}`;
  readout.innerHTML=`TARGET OVERLAP <strong>${pct}%</strong> · LAST R <strong class="${lastReward>=0?'ok':''}">${rText}</strong>`;
 }

 function triggerAction(type,label){
  const plan=planAction(grid,type);
  if(!plan){if(label&&actionStatus)actionStatus.textContent='No figure can perform that action.';return;}
  if(reducedMotion.matches||paused){
   const before=overlapScore(grid);
   grid=plan.grid;
   lastReward=Math.round((overlapScore(grid)-before)*50)-1;
   updateReadout();
   if(label&&actionStatus)actionStatus.textContent=`${label} completed.`;
   return;
  }
  currentAction={...plan,started:performance.now(),applied:false,label,beforeOverlap:overlapScore(grid)};
  if(label&&actionStatus)actionStatus.textContent=`Agent is preparing to ${label.toLowerCase()}.`;
 }

 for(const btn of hero.querySelectorAll('[data-grid-action]')){
  btn.addEventListener('click',()=>{
   nextAutoAt=performance.now()+4200;
   triggerAction(btn.dataset.gridAction,btn.getAttribute('aria-label'));
  });
 }
 pauseButton?.addEventListener('click',()=>{
  paused=!paused;
  pauseButton.textContent=paused?'Resume':'Pause';
  if(paused&&currentAction){
   grid=currentAction.grid;
   currentAction=null;
   updateReadout();
  }
  nextAutoAt=performance.now()+2000;
 });
 hero.addEventListener('pointermove',e=>{
  const rect=hero.getBoundingClientRect();
  pointerX=(e.clientX-rect.left)/Math.max(1,rect.width)-.5;
  pointerY=(e.clientY-rect.top)/Math.max(1,rect.height)-.5;
 });
 hero.addEventListener('pointerleave',()=>{pointerX=0;pointerY=0;});

 let W=1280,H=720,dpr=1,bandTop=260,bandBottom=560;
 const copyEl=hero.querySelector('.hero-copy'),hudEl=hero.querySelector('.hero-hud');
 function resize(){
  const rect=hero.getBoundingClientRect();
  W=Math.max(320,rect.width);H=Math.max(420,rect.height);
  dpr=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  bandTop=copyEl?copyEl.getBoundingClientRect().bottom-rect.top+16:H*.36;
  bandBottom=hudEl?hudEl.getBoundingClientRect().top-rect.top-14:H*.76;
 }
 resize();
 window.addEventListener('resize',resize);
 updateReadout();

 function drawScaledAgent(x,y,scale,phase){
  const p=(ox,oy,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(Math.round(x+ox*scale),Math.round(y+oy*scale),Math.ceil(w*scale),Math.ceil(h*scale));};
  // Soft glow behind agent
  ctx.fillStyle='rgba(255,220,0,0.10)';
  ctx.beginPath();ctx.arc(x+6*scale,y+6*scale,14*scale,0,Math.PI*2);ctx.fill();
  p(0,0,12,11,colours.yellow);
  p(2,2,8,6,'#242329');
  p(3,3,2,2,colours.cyan);
  p(7,3,2,2,colours.cyan);
  const step=Math.floor(phase*4)%2;
  p(1,11,3,2+step,colours.yellow);
  p(8,11,3,3-step,colours.yellow);
 }

 // Ambient decorative ghost pixels scattered around outer whitespace
 const ambientShapes=[
  {rx:.44,ry:.16,cells:[[0,0],[1,0],[0,1]],col:'rgba(127,219,255,0.14)'},
  {rx:.89,ry:.18,cells:[[0,0],[1,0],[1,1],[2,1]],col:'rgba(240,18,190,0.14)'},
  {rx:.47,ry:.78,cells:[[0,0],[1,0],[2,0],[1,1]],col:'rgba(255,133,27,0.14)'},
  {rx:.91,ry:.72,cells:[[0,0],[0,1],[1,1]],col:'rgba(46,204,112,0.14)'},
 ];

 let prev=0,phase=0;
 function frame(time){
  const dt=prev?Math.min((time-prev)/1000,.08):0;
  prev=time;
  if(!paused)phase+=dt;
  smoothX+=(pointerX-smoothX)*.08;
  smoothY+=(pointerY-smoothY)*.08;

  ctx.clearRect(0,0,W,H);
  ctx.fillStyle='#0e0c0c';
  ctx.fillRect(0,0,W,H);

  // 1. Full-bleed subtle pixel grid backdrop
  const bgStep=32;
  ctx.strokeStyle='rgba(255,255,255,0.028)';
  ctx.lineWidth=1;
  ctx.beginPath();
  for(let gx=(W%bgStep)/2;gx<W;gx+=bgStep){ctx.moveTo(gx,0);ctx.lineTo(gx,H);}
  for(let gy=(H%bgStep)/2;gy<H;gy+=bgStep){ctx.moveTo(0,gy);ctx.lineTo(W,gy);}
  ctx.stroke();

  // Ambient scattered ARC clusters in the open space
  const narrow=W<820;
  if(!narrow){
   for(let i=0;i<ambientShapes.length;i++){
    const sh=ambientShapes[i];
    const ax=sh.rx*W+smoothX*-16+(Math.sin(phase*.6+i)*5);
    const ay=sh.ry*H+smoothY*-12+(Math.cos(phase*.5+i)*4);
    ctx.fillStyle=sh.col;
    for(const [cx,cy] of sh.cells)ctx.fillRect(Math.round(ax+cx*12),Math.round(ay+cy*12),10,10);
   }
  }

  // 2. Large unboxed 8x8 ARC grid positioned spaciously on the right half (or inside the open mobile band)
  const bandH=Math.max(120,bandBottom-bandTop),bandCy=bandTop+bandH/2;
  const cell=narrow?Math.max(15,Math.min(26,Math.floor(Math.min(W-96,bandH-38)/8))):Math.min(40,Math.max(28,Math.floor(Math.min(W*.30,H*.47)/8)));
  const gridPx=cell*8;
  const gx0=narrow?Math.round((W-gridPx)/2+14):Math.round(W*.68-gridPx/2+smoothX*10);
  const gy0=narrow?Math.round(bandCy-gridPx/2+6):Math.round(H*.39-gridPx/2+smoothY*8);

  // 3. Parallax Target Ghost offset behind the active grid (unboxed wireframe)
  const ghostDx=Math.round((narrow?10:26)+smoothX*-22+Math.sin(phase*.7)*4);
  const ghostDy=Math.round((narrow?-9:-18)+smoothY*-18+Math.cos(phase*.6)*3);
  const tx0=gx0+ghostDx,ty0=gy0+ghostDy;

  // Delicate corner parallax tether lines connecting ghost to live grid
  ctx.strokeStyle='rgba(127,219,255,0.16)';
  ctx.setLineDash([3,4]);
  ctx.beginPath();
  for(const [ox,oy] of [[0,0],[gridPx,0],[0,gridPx],[gridPx,gridPx]]){
   ctx.moveTo(gx0+ox,gy0+oy);ctx.lineTo(tx0+ox,ty0+oy);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Target ghost cells (translucent wireframe outlines)
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
   const tv=targetGrid[r][c];
   const x=tx0+c*cell,y=ty0+r*cell;
   if(tv){
    ctx.fillStyle=gridColours[tv];
    ctx.globalAlpha=.14;
    ctx.fillRect(x+2,y+2,cell-4,cell-4);
    ctx.globalAlpha=.42;
    ctx.strokeStyle=gridColours[tv];
    ctx.lineWidth=1.2;
    ctx.strokeRect(x+2.5,y+2.5,cell-5,cell-5);
    ctx.globalAlpha=1;
   }else{
    ctx.strokeStyle='rgba(127,219,255,0.06)';
    ctx.lineWidth=1;
    ctx.strokeRect(x+2.5,y+2.5,cell-5,cell-5);
   }
  }
  ctx.fillStyle='rgba(127,219,255,0.48)';
  ctx.font='10px "Space Mono", monospace';
  ctx.fillText('TARGET GHOST',tx0,ty0-8);

  // Automatic action loop
  const now=performance.now();
  if(!paused&&!currentAction&&now>=nextAutoAt){
   triggerAction(autoTypes[autoIdx]);
   autoIdx=(autoIdx+1)%autoTypes.length;
   nextAutoAt=now+3400;
  }

  const elapsed=currentAction?(now-currentAction.started)/1000:0;
  if(currentAction&&!currentAction.applied&&elapsed>=.82){
   grid=currentAction.grid;
   currentAction.applied=true;
   const delta=Math.round((overlapScore(grid)-currentAction.beforeOverlap)*50)-1;
   lastReward=delta;
   updateReadout();
   const avgX=currentAction.figure.cells.reduce((s,[x])=>s+x,0)/currentAction.figure.cells.length;
   const avgY=currentAction.figure.cells.reduce((s,[,y])=>s+y,0)/currentAction.figure.cells.length;
   ticks.push({x:gx0+avgX*cell+cell/2,y:gy0+avgY*cell,text:delta>=0?`+${delta}`:`−${Math.abs(delta)}`,pos:delta>=0,born:now});
   if(currentAction.label&&actionStatus)actionStatus.textContent=`${currentAction.label} completed.`;
  }

  // 4. Live borderless ARC grid cells
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
   const val=grid[r][c],x=gx0+c*cell,y=gy0+r*cell;
   if(val===0){
    ctx.fillStyle='rgba(24,25,32,0.58)';
    ctx.fillRect(x+2,y+2,cell-4,cell-4);
   }else{
    ctx.fillStyle=gridColours[val];
    ctx.fillRect(x+2,y+2,cell-4,cell-4);
    // Highlight cells that match the target ghost cleanly
    if(targetGrid[r][c]===val){
     ctx.strokeStyle='rgba(255,255,255,0.55)';
     ctx.lineWidth=1.4;
     ctx.strokeRect(x+3.5,y+3.5,cell-7,cell-7);
    }
   }
  }

  // Highlight selected shape while agent prepares edit
  if(currentAction&&elapsed>.3&&elapsed<.82){
   ctx.strokeStyle=colours.yellow;
   ctx.lineWidth=2;
   for(const [cx,cy] of currentAction.figure.cells){
    ctx.strokeRect(gx0+cx*cell+1,gy0+cy*cell+1,cell-2,cell-2);
   }
  }

  // Slim borderless overlap bar beneath live grid
  const ov=overlapScore(grid);
  ctx.fillStyle='rgba(255,255,255,0.08)';
  ctx.fillRect(gx0+2,gy0+gridPx+10,gridPx-4,3);
  ctx.fillStyle=colours.yellow;
  ctx.fillRect(gx0+2,gy0+gridPx+10,Math.round((gridPx-4)*ov),3);

  // 5. Roaming yellow pixel agent + dotted cyan sightline
  const homeX=narrow?Math.max(14,gx0-cell*1.55):gx0-cell*1.45,homeY=gy0+gridPx-cell*.6+Math.sin(phase*2)*5;
  const fLeft=currentAction?Math.min(...currentAction.figure.cells.map(([x])=>x)):1;
  const fTop=currentAction?Math.min(...currentAction.figure.cells.map(([,y])=>y)):1;
  const prog=currentAction?Math.min(1,elapsed/.38)*(elapsed>1.0?Math.max(0,1-(elapsed-1.0)/.38):1):0;
  const targetAx=gx0+fLeft*cell-28,targetAy=gy0+fTop*cell+4;
  const ax=homeX+(targetAx-homeX)*prog;
  const ay=homeY+(targetAy-homeY)*prog;

  if(currentAction&&elapsed>.22&&elapsed<.85){
   ctx.strokeStyle='rgba(127,219,255,0.55)';
   ctx.setLineDash([4,4]);
   ctx.lineWidth=1.4;
   ctx.beginPath();
   ctx.moveTo(ax+18,ay+12);
   ctx.lineTo(gx0+fLeft*cell+cell/2,gy0+fTop*cell+cell/2);
   ctx.stroke();
   ctx.setLineDash([]);
  }
  drawScaledAgent(ax,ay,narrow?1.6:2.2,paused?0:phase);
  if(currentAction&&elapsed>1.4)currentAction=null;

  // Floating reward particles
  for(let i=ticks.length-1;i>=0;i--){
   const t=ticks[i],age=(now-t.born)/1300;
   if(age>=1){ticks.splice(i,1);continue;}
   ctx.globalAlpha=1-age;
   ctx.fillStyle=t.pos?'#2ecc70':colours.yellow;
   ctx.font='700 13px "Space Mono", monospace';
   ctx.fillText(t.text,t.x,t.y-age*34);
   ctx.globalAlpha=1;
  }

  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
