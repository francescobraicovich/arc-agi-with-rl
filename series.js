import {puzzle} from './puzzle.js?v=previews';
import {background,colours,createEnvironmentScene,drawAgentIcon,drawGlobeIcon,drawThoughtIcon,pixel} from './environment_animation.js?v=icons';
import {planAction} from './environment_grid.js';
import {initializePriorExplorer} from './prior_explorer.js?v=priors';

const ICONS={agent:drawAgentIcon,globe:drawGlobeIcon,thought:drawThoughtIcon};
for(const canvas of document.querySelectorAll('[data-icon]')){const draw=ICONS[canvas.dataset.icon];if(draw)draw(canvas.getContext('2d'));}
const modeButtons=[...document.querySelectorAll('.mode-toggle [data-mode]')];
const seriesTitle=document.getElementById('series-title');
function setMode(mode){
 const honest=mode==='honest';
 document.body.classList.toggle('is-honest',honest);
 modeButtons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.mode===mode)));
 if(seriesTitle)seriesTitle.setAttribute('aria-label',honest?'Why We Didn’t Solve ARC with Deep Reinforcement Learning':'Solving ARC with Deep Reinforcement Learning');
}
for(const btn of modeButtons)btn.addEventListener('click',()=>setMode(btn.dataset.mode));
const cards=[...document.querySelectorAll('.chapter-card')].map(card=>({card,canvas:card.querySelector('canvas'),phase:0,active:false}));
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
for(const item of cards){
 for(const event of ['mouseenter','focusin'])item.card.addEventListener(event,()=>{item.active=true;});
 for(const event of ['mouseleave','focusout'])item.card.addEventListener(event,()=>{item.active=false;});
}
const environment=createEnvironmentScene(document.querySelector('.chapter-card.available'),reducedMotion);
const continents=[
 [[-168,70],[-135,71],[-125,55],[-112,48],[-96,51],[-82,47],[-66,49],[-80,25],[-98,17],[-107,25],[-120,31],[-125,48],[-155,58]],
 [[-81,13],[-65,9],[-50,-1],[-36,-7],[-47,-24],[-55,-35],[-68,-55],[-75,-39],[-71,-18]],
 [[-73,61],[-52,84],[-24,79],[-35,61],[-48,59]],
 [[-12,36],[3,38],[13,33],[31,31],[43,13],[51,11],[42,-13],[30,-34],[17,-35],[8,-21],[-5,-5],[-16,15]],
 [[-10,36],[-10,58],[12,70],[36,70],[55,57],[70,58],[83,68],[113,72],[150,58],[169,51],[142,42],[124,23],[110,18],[105,5],[96,15],[78,8],[70,26],[54,25],[42,39],[28,40],[15,35]],
 [[112,-12],[130,-10],[153,-25],[149,-38],[128,-43],[114,-30]],
 [[-180,-70],[-90,-72],[0,-71],[90,-72],[180,-70],[180,-90],[-180,-90]]
];
function inside(lon,lat,polygon){let result=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const [xi,yi]=polygon[i],[xj,yj]=polygon[j];if((yi>lat)!==(yj>lat)&&lon<(xj-xi)*(lat-yi)/(yj-yi)+xi)result=!result;}return result;}
function world(ctx,phase){
 background(ctx);const cx=80,cy=74,radius=52,angle=phase*.34;
 pixel(ctx,20,31,3,3,colours.muted);pixel(ctx,135,44,3,3,colours.yellow);pixel(ctx,31,109,2,2,colours.cyan);pixel(ctx,130,112,3,3,colours.muted);
 for(let y=-radius;y<radius;y+=4)for(let x=-radius;x<radius;x+=4){
  const nx=x/radius,ny=y/radius,rr=nx*nx+ny*ny;if(rr>=1)continue;
  const longitude=((Math.atan2(nx,Math.sqrt(1-rr))+angle+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
  const latitude=Math.asin(-ny)*180/Math.PI,lon=longitude*180/Math.PI;
  const land=continents.some(polygon=>inside(lon,latitude,polygon));
  const shade=rr>.82||nx>.75;
  pixel(ctx,cx+x,cy+y,4,4,land?(shade?'#177d74':colours.green):(shade?'#064075':colours.blue));
 }
 pixel(ctx,48,133,64,2,'#514a45');pixel(ctx,70,139,20,3,colours.cyan);
}
function drawPixelCircle(ctx,cx,cy,radius,step,fill,stroke){
 const r2=radius*radius,inner=(radius-step)*(radius-step);
 for(let y=-radius;y<=radius;y+=step)for(let x=-radius;x<=radius;x+=step){
  const d2=x*x+y*y;if(d2>r2)continue;
  pixel(ctx,cx+x,cy+y,step,step,stroke&&d2>=inner?stroke:fill);
 }
}
function drawPixelZ(ctx,x,y,size,colour){
 if(size===1){
  pixel(ctx,x,y,4,1,colour);pixel(ctx,x+2,y+1,1,1,colour);pixel(ctx,x+1,y+2,1,1,colour);pixel(ctx,x,y+3,4,1,colour);
 }else{
  pixel(ctx,x,y,6,2,colour);pixel(ctx,x+3,y+2,2,1,colour);pixel(ctx,x+1,y+3,2,1,colour);pixel(ctx,x,y+4,6,2,colour);
 }
}
const cloudLobes=[
 [84,54,44],[44,54,29],[124,54,29],
 [58,28,23],[86,24,25],[118,30,25],
 [58,78,22],[86,82,23],[118,78,23],
];
function inCloud(x,y){return cloudLobes.some(([lx,ly,r])=>(x-lx)*(x-lx)+(y-ly)*(y-ly)<=r*r);}
const dreamGridColours=['#1c1d23',colours.blue,colours.pink,colours.orange,colours.cyan];
const dreamEnv={
 grid:[[0,0,0,0,0,0,0,0],[0,1,1,0,0,0,2,0],[0,1,0,0,0,2,2,0],[0,1,1,0,0,2,0,0],[0,0,0,0,0,0,0,0],[0,3,3,0,4,4,4,0],[0,3,0,0,4,0,4,0],[0,0,0,0,0,0,0,0]],
 action:null,
 types:['move','rotate','colour'],
 idx:0,
 nextAt:performance.now()+1200,
};
function drawMiniDreamAgent(ctx,x,y,phase){
 pixel(ctx,x,y,8,7,colours.yellow);
 pixel(ctx,x+1,y+1,6,4,'#242329');
 pixel(ctx,x+2,y+2,1,1,colours.cyan);
 pixel(ctx,x+5,y+2,1,1,colours.cyan);
 const step=Math.floor(phase*5)%2;
 pixel(ctx,x+1,y+7,2,1+step,colours.yellow);
 pixel(ctx,x+5,y+7,2,2-step,colours.yellow);
}
function dreamer(ctx,phase,active){
 background(ctx);
 // Quiet night stars
 const twinkle=Math.floor(phase*2)%2;
 pixel(ctx,10,18,2,2,twinkle?colours.yellow:colours.muted);
 pixel(ctx,148,16,2,2,twinkle?colours.muted:colours.cyan);
 pixel(ctx,144,116,2,2,colours.muted);
 pixel(ctx,124,132,2,2,twinkle?colours.cyan:colours.muted);

 // Subtle floor line
 pixel(ctx,10,146,140,2,'#2a2730');

 // Wide pixel thought cloud silhouette framing both the world and Chapter 01's grid
 const cloudBorder=active?colours.cyan:'#4d89a6';
 const cloudFill='#141826';
 for(let y=2;y<=106;y+=3)for(let x=14;x<=154;x+=3){
  if(!inCloud(x,y))continue;
  const edge=!inCloud(x-3,y)||!inCloud(x+3,y)||!inCloud(x,y-3)||!inCloud(x,y+3);
  pixel(ctx,x,y,3,3,edge?cloudBorder:cloudFill);
 }

 // Ascending dream trail dots from sleeping agent up to cloud
 const bob=Math.sin(phase*2.2);
 drawPixelCircle(ctx,43,118+bob*.7,4,2,cloudFill,cloudBorder);
 drawPixelCircle(ctx,53,109-bob*.5,5,2,cloudFill,cloudBorder);
 drawPixelCircle(ctx,64,99+bob*.4,7,2,cloudFill,cloudBorder);

 // Left inside cloud: miniature spinning holographic world (Chapter 02)
 const wx=52,wy=55,wr=21,angle=phase*.44;
 const scanY=wy-wr+((Math.floor(phase*24))%(wr*2));
 for(let y=-wr;y<wr;y+=3)for(let x=-wr;x<wr;x+=3){
  const nx=x/wr,ny=y/wr,rr=nx*nx+ny*ny;if(rr>=1)continue;
  const longitude=((Math.atan2(nx,Math.sqrt(1-rr))+angle+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
  const latitude=Math.asin(-ny)*180/Math.PI,lon=longitude*180/Math.PI;
  const land=continents.some(polygon=>inside(lon,latitude,polygon));
  const shade=rr>.80||nx>.72;
  let col=land?(shade?'#1a887e':'#39e084'):(shade?'#07436e':'#0b74bd');
  if(Math.abs((wy+y)-scanY)<=1)col=land?'#7ef0ad':'#4ec5f0';
  pixel(ctx,wx+x,wy+y,3,3,col);
 }

 // Subtle glowing bridge dot between world model and imagined grid
 const pulse=Math.floor(phase*4)%3;
 pixel(ctx,76,54,2,2,pulse===0?colours.cyan:'#3b5869');
 pixel(ctx,80,54,2,2,pulse===1?colours.yellow:'#3b5869');

 // Right inside cloud: live miniature Chapter 01 environment + agent editing shapes
 const gx0=85,gy0=31,cell=6;
 pixel(ctx,gx0-2,gy0-2,cell*8+4,cell*8+4,'#3c4b5c');
 pixel(ctx,gx0-1,gy0-1,cell*8+2,cell*8+2,'#090b0d');
 const now=performance.now();
 if(!reducedMotion.matches&&!dreamEnv.action&&now>=dreamEnv.nextAt){
  const plan=planAction(dreamEnv.grid,dreamEnv.types[dreamEnv.idx]);
  dreamEnv.idx=(dreamEnv.idx+1)%dreamEnv.types.length;
  if(plan)dreamEnv.action={...plan,started:now,applied:false};
  dreamEnv.nextAt=now+(active?1600:2600);
 }
 const dAct=dreamEnv.action;
 const dElapsed=dAct?(now-dAct.started)/(active?650:1000):0;
 if(dAct&&!dAct.applied&&dElapsed>=.75){dreamEnv.grid=dAct.grid;dAct.applied=true;}
 for(let r=0;r<8;r++)for(let c=0;c<8;c++){
  pixel(ctx,gx0+c*cell,gy0+r*cell,cell-1,cell-1,dreamGridColours[dreamEnv.grid[r][c]]);
 }
 if(dAct&&dElapsed>.3&&dElapsed<.75){
  for(const [cxCell,cyCell] of dAct.figure.cells){
   pixel(ctx,gx0+cxCell*cell,gy0+cyCell*cell,cell-1,2,colours.yellow);
  }
 }
 const dLeft=dAct?Math.min(...dAct.figure.cells.map(([x])=>x)):0;
 const dTop=dAct?Math.min(...dAct.figure.cells.map(([,y])=>y)):0;
 const dProg=dAct?Math.min(1,dElapsed/.35)*(dElapsed>.9?Math.max(0,1-(dElapsed-.9)/.35):1):0;
 const homeX=gx0+2,homeY=gy0+cell*8+3;
 const miniAx=homeX+(gx0+dLeft*cell-6-homeX)*dProg;
 const miniAy=homeY+(gy0+dTop*cell-1-homeY)*dProg;
 drawMiniDreamAgent(ctx,miniAx,miniAy,phase);
 if(dAct&&dElapsed>1.25)dreamEnv.action=null;

 // Sleeping yellow pixel agent resting at bottom-left (same robot as Chapter 01)
 const breathe=Math.sin(phase*2.1)>0?1:0;
 const ax=16,ay=127+breathe;
 pixel(ctx,ax+2,145,20,2,'#1d1b22');
 pixel(ctx,ax+10,ay-3,3,3,colours.yellow);
 pixel(ctx,ax,ay,22,15-breathe,colours.yellow);
 pixel(ctx,ax+3,ay+3,16,8,'#242329');
 // Closed sleeping eyes (-  -)
 pixel(ctx,ax+5,ay+7,4,1,'#5ec7eb');
 pixel(ctx,ax+13,ay+7,4,1,'#5ec7eb');
 // Tucked feet
 pixel(ctx,ax+2,143,6,3,colours.yellow);
 pixel(ctx,ax+14,143,6,3,colours.yellow);

 // Rising pixel z Z drifting up cleanly to the left of the bubble trail
 const zPhase=(phase*.55)%1;
 const z1y=118-zPhase*14,z1x=14+Math.sin(zPhase*5)*1.5;
 if(zPhase<.85)drawPixelZ(ctx,z1x,z1y,1,zPhase<.55?colours.cyan:'#5c7d8e');
 const zPhase2=((phase*.55)+.5)%1;
 const z2y=114-zPhase2*16,z2x=8+Math.sin(zPhase2*5)*1.5;
 if(zPhase2<.82)drawPixelZ(ctx,z2x,z2y,2,zPhase2<.5?colours.yellow:'#8a7b32');
}
const scenes={environment,world,dreamer};
let previous=0;
function animate(time){
 if(time-previous>=50){const delta=previous?Math.min((time-previous)/1000,.1):0;previous=time;
  for(const item of cards){
   const speed=(item.canvas.dataset.scene==='world'||item.canvas.dataset.scene==='dreamer')&&item.active?2.8:1;
   if(!reducedMotion.matches)item.phase+=delta*speed;
   const ctx=item.canvas.getContext('2d');
   scenes[item.canvas.dataset.scene](ctx,item.phase,item.active);
  }
 }
 requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
fetch('data/puzzles.json').then(response=>{if(!response.ok)throw new Error(`Puzzle data: ${response.status}`);return response.json();}).then(data=>{puzzle(data);document.querySelector('#load-status').classList.add('done');}).catch(()=>{document.querySelector('#load-status').textContent='The puzzle could not be loaded. Please refresh the page.';});

initializePriorExplorer();

const noteContainer=document.querySelector('.note-container');
const noteButton=document.querySelector('.note-reference');
let noteHovered=false,noteFocused=false,notePinned=false;
function updateSidenote(){noteButton.setAttribute('aria-expanded',String(noteHovered||noteFocused||notePinned));}
noteContainer.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch'){noteHovered=true;updateSidenote();}});
noteContainer.addEventListener('pointerleave',event=>{if(event.pointerType!=='touch'){noteHovered=false;updateSidenote();}});
noteButton.addEventListener('focus',()=>{noteFocused=noteButton.matches(':focus-visible');updateSidenote();});
noteButton.addEventListener('blur',()=>{noteFocused=false;updateSidenote();});
noteButton.addEventListener('click',()=>{notePinned=!notePinned;updateSidenote();});
document.addEventListener('pointerdown',event=>{if(!noteContainer.contains(event.target)){notePinned=false;updateSidenote();}});
document.addEventListener('keydown',event=>{if(event.key==='Escape'){notePinned=false;noteFocused=false;noteHovered=false;updateSidenote();}});
