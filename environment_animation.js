import {planAction} from './environment_grid.js';

export const colours={background:'#101115',grid:'#242329',yellow:'#ffdc00',cyan:'#7fdbff',blue:'#0074d9',pink:'#f012be',orange:'#ff851b',green:'#2ecc70',white:'#eee9df',muted:'#55515a'};

export function pixel(ctx,x,y,w,h,colour){ctx.fillStyle=colour;ctx.fillRect(Math.round(x),Math.round(y),w,h);}
export function background(ctx){
 ctx.fillStyle=colours.background;ctx.fillRect(0,0,160,160);
 ctx.strokeStyle=colours.grid;ctx.lineWidth=.5;
 for(let i=0;i<=160;i+=16){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,160);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(160,i);ctx.stroke();}
}

export function drawAgent(ctx,agentX,agentY,phase=0){
 pixel(ctx,agentX,agentY,12,11,colours.yellow);pixel(ctx,agentX+2,agentY+2,8,6,'#242329');pixel(ctx,agentX+3,agentY+3,2,2,colours.cyan);pixel(ctx,agentX+7,agentY+3,2,2,colours.cyan);
 const step=Math.floor(phase*4)%2;pixel(ctx,agentX+1,agentY+11,3,2+step,colours.yellow);pixel(ctx,agentX+8,agentY+11,3,3-step,colours.yellow);
}

export function drawAgentIcon(ctx){
 ctx.clearRect(0,0,16,16);
 drawAgent(ctx,2,1);
}

const GLOBE_LAND=new Set(['4,3','5,3','6,3','4,4','5,4','6,4','7,4','9,4','10,4','11,4','3,5','4,5','5,5','9,5','10,5','11,5','12,5','4,6','5,6','9,6','10,6','11,6','5,7','6,7','9,7','10,7','5,8','6,8','7,8','9,8','10,8','6,9','7,9','10,9','6,10','11,10','12,10','6,11','11,11']);
export function drawGlobeIcon(ctx){
 ctx.clearRect(0,0,16,16);
 for(let y=1;y<=14;y++)for(let x=1;x<=14;x++){
  const dx=(x-7.5)/6.5,dy=(y-7.5)/6.5,rr=dx*dx+dy*dy;if(rr>1)continue;
  const shade=rr>.72||dx>.58;
  pixel(ctx,x,y,1,1,GLOBE_LAND.has(`${x},${y}`)?(shade?'#177d74':colours.green):(shade?'#064075':colours.blue));
 }
}

const THOUGHT_ROWS=[
 '.....CCCCC......',
 '...CCfffffCC....',
 '..CfffffffffC...',
 '.CfffYfffffffC..',
 '.CffffffGGffffC.',
 '.CfffffBGGBfffC.',
 '.CfffffBBGBfffC.',
 '..CfffffBBfffC..',
 '...CCffffffCC...',
 '.....CCCCCC.....',
 '................',
 '...CC...........',
 '...CC...........',
 '.C..............',
 '.CC.............',
 '................',
];
export function drawThoughtIcon(ctx){
 ctx.clearRect(0,0,16,16);
 const map={C:colours.cyan,f:'#162033',Y:colours.yellow,G:colours.green,B:colours.blue};
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const ch=THOUGHT_ROWS[y][x];
  if(ch!=='.')pixel(ctx,x,y,1,1,map[ch]);
 }
}

export function createEnvironmentScene(controls,reducedMotion){
 const environmentState={grid:[[0,0,0,0,0,0,0,0],[0,1,1,0,0,0,2,0],[0,1,0,0,0,2,2,0],[0,1,1,0,0,2,0,0],[0,0,0,0,0,0,0,0],[0,3,3,0,4,4,4,0],[0,3,0,0,4,0,4,0],[0,0,0,0,0,0,0,0]],action:null};
 const gridColours=['#1c1d23',colours.blue,colours.pink,colours.orange,colours.cyan];
 const actionStatus=controls.querySelector('.action-status');
 const automaticActions=['move','rotate','colour'];
 let automaticActionIndex=0,nextAutomaticAction=performance.now()+2200;
 let paused=false;
 const pauseButton=controls.querySelector('[data-pause-animation]');
 pauseButton?.addEventListener('click',()=>{
  paused=!paused;
  pauseButton.textContent=paused?'Resume':'Pause';
  if(paused&&environmentState.action){
   const action=environmentState.action;
   environmentState.grid=action.grid;
   if(action.label)actionStatus.textContent=`${action.label} completed.`;
   environmentState.action=null;
  }
  nextAutomaticAction=performance.now()+2200;
 });
 function startEnvironmentAction(type,label){
  const plan=planAction(environmentState.grid,type);
  if(!plan){if(label){environmentState.action=null;actionStatus.textContent=`No figure can perform that action.`;}return;}
  if(reducedMotion.matches||paused){environmentState.grid=plan.grid;environmentState.action=null;if(label)actionStatus.textContent=`${label} completed.`;return;}
  environmentState.action={...plan,started:performance.now(),applied:false,label};
  if(label)actionStatus.textContent=`Agent is preparing to ${label.toLowerCase()}.`;
 }
 for(const button of controls.querySelectorAll('[data-grid-action]'))button.addEventListener('click',()=>{
  nextAutomaticAction=performance.now()+5000;
  startEnvironmentAction(button.dataset.gridAction,button.getAttribute('aria-label'));
 });
 return function drawEnvironment(ctx,phase){
  background(ctx);const cell=11,x0=36,y0=25;
  pixel(ctx,31,20,98,98,'#403c40');pixel(ctx,33,22,94,94,'#090b0d');
  const now=performance.now();
  if(!reducedMotion.matches&&!paused&&!environmentState.action&&now>=nextAutomaticAction){
   startEnvironmentAction(automaticActions[automaticActionIndex]);
   automaticActionIndex=(automaticActionIndex+1)%automaticActions.length;
   nextAutomaticAction=now+5000;
  }
  const action=environmentState.action;
  const elapsed=action?(now-action.started)/1000:0;
  if(action&&!action.applied&&elapsed>=.85){environmentState.grid=action.grid;action.applied=true;if(action.label)actionStatus.textContent=`${action.label} completed.`;}
  for(let y=0;y<8;y++)for(let x=0;x<8;x++)pixel(ctx,x0+x*cell,y0+y*cell,9,9,gridColours[environmentState.grid[y][x]]);
  if(action&&elapsed>.35&&elapsed<.85)for(const [x,y] of action.figure.cells)pixel(ctx,x0+x*cell,y0+y*cell,9,2,colours.yellow);
  const left=action?Math.min(...action.figure.cells.map(([x])=>x)):0,top=action?Math.min(...action.figure.cells.map(([,y])=>y)):0;
  const progress=action?Math.min(1,elapsed/.4)*(elapsed>1?Math.max(0,1-(elapsed-1)/.4):1):0;
  const agentX=23+(x0+left*cell-12-23)*progress,agentY=127+(y0+top*cell-2-127)*progress;
  drawAgent(ctx,agentX,agentY,paused?0:phase);
  if(action&&elapsed>1.4)environmentState.action=null;
 }
}
