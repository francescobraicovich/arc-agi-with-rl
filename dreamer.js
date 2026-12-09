// Chapter 03, The Dreamer. The hero is a variation of the home page's dreamer scene (series.js): the sleeping agent
// dreams an action inside the world model, and the same action is replayed in the interpreter. The figures are drawn
// from data/dreamer.json, written by scripts/analysis/export_dreamer_data.py from the raw run files.
import {$,el,svgNode,number} from './visualizations.js';
import {colours,drawAgent,drawThoughtIcon,pixel} from './environment_animation.js?v=icons';
import {planAction} from './environment_grid.js';
import {COLORS,COLOR_NAMES} from './grid_operations.js';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const percent=(v,d=0)=>`${number(v*100,d)}%`;
const fixed=(v,d=1)=>`${(v*100).toFixed(d)}%`;
const signed=(v,d=1)=>`${v<0?'−':'+'}${number(Math.abs(v),d)}`;
const DEPTHS=['1','2','3','4','5+'];
const CATEGORY={all:'All pairs',random:'Random programs',rearc:'re-ARC',arc_train:'ARC tasks'};

/* ---------- Hero: the dream and its replay ---------- */

const CONTINENTS=[
 [[-168,70],[-135,71],[-125,55],[-112,48],[-96,51],[-82,47],[-66,49],[-80,25],[-98,17],[-107,25],[-120,31],[-125,48],[-155,58]],
 [[-81,13],[-65,9],[-50,-1],[-36,-7],[-47,-24],[-55,-35],[-68,-55],[-75,-39],[-71,-18]],
 [[-73,61],[-52,84],[-24,79],[-35,61],[-48,59]],
 [[-12,36],[3,38],[13,33],[31,31],[43,13],[51,11],[42,-13],[30,-34],[17,-35],[8,-21],[-5,-5],[-16,15]],
 [[-10,36],[-10,58],[12,70],[36,70],[55,57],[70,58],[83,68],[113,72],[150,58],[169,51],[142,42],[124,23],[110,18],[105,5],[96,15],[78,8],[70,26],[54,25],[42,39],[28,40],[15,35]],
 [[112,-12],[130,-10],[153,-25],[149,-38],[128,-43],[114,-30]],
 [[-180,-70],[-90,-72],[0,-71],[90,-72],[180,-70],[180,-90],[-180,-90]],
];
function inside(lon,lat,poly){let res=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if((yi>lat)!==(yj>lat)&&lon<(xj-xi)*(lat-yi)/(yj-yi)+xi)res=!res;}return res;}
function drawPixelCircle(ctx,cx,cy,radius,step,fill,stroke){
 const r2=radius*radius,inner=(radius-step)*(radius-step);
 for(let y=-radius;y<=radius;y+=step)for(let x=-radius;x<=radius;x+=step){
  const d2=x*x+y*y;if(d2>r2)continue;
  pixel(ctx,cx+x,cy+y,step,step,stroke&&d2>=inner?stroke:fill);
 }
}
function drawPixelZ(ctx,x,y,size,colour){
 if(size===1){pixel(ctx,x,y,4,1,colour);pixel(ctx,x+2,y+1,1,1,colour);pixel(ctx,x+1,y+2,1,1,colour);pixel(ctx,x,y+3,4,1,colour);}
 else{pixel(ctx,x,y,6,2,colour);pixel(ctx,x+3,y+2,2,1,colour);pixel(ctx,x+1,y+3,2,1,colour);pixel(ctx,x,y+4,6,2,colour);}
}
const CLOUD=[[84,54,44],[44,54,29],[124,54,29],[58,28,23],[86,24,25],[118,30,25],[58,78,22],[86,82,23],[118,78,23]];
const inCloud=(x,y)=>CLOUD.some(([lx,ly,r])=>(x-lx)*(x-lx)+(y-ly)*(y-ly)<=r*r);
const GRID_COLOURS=['#1c1d23',colours.blue,colours.pink,colours.orange,colours.cyan];
const START=[[0,0,0,0,0,0,0,0],[0,1,1,0,0,0,2,0],[0,1,0,0,0,2,2,0],[0,1,1,0,0,2,0,0],[0,0,0,0,0,0,0,0],[0,3,3,0,4,4,4,0],[0,3,0,0,4,0,4,0],[0,0,0,0,0,0,0,0]];
const TYPES=['move','rotate','colour'];
const HORIZON=15;
const clone=g=>g.map(row=>row.slice());
const same=(a,b)=>a.every((row,r)=>row.every((v,c)=>v===b[r][c]));

// One plan per step, shared by the dream and the replay (planAction draws random numbers).
function createSimulation(){
 const sim={dream:clone(START),real:clone(START),step:0,plan:null,u:0,type:0,mode:'replay',exact:null,hold:0};
 sim.reset=()=>{sim.dream=clone(START);sim.real=clone(START);sim.step=0;sim.plan=null;sim.u=0;sim.exact=null;sim.hold=0;};
 sim.timing=()=>sim.mode==='replay'?{dreamAt:.75,realStart:.55,realAt:1.3,end:1.9}:{dreamAt:.75,realStart:null,realAt:null,end:1.3};
 sim.advance=dt=>{
  if(sim.hold>0){sim.hold-=dt;if(sim.hold<=0)sim.reset();return;}
  if(!sim.plan){
   for(let i=0;i<TYPES.length&&!sim.plan;i++){const p=planAction(sim.dream,TYPES[sim.type]);sim.type=(sim.type+1)%TYPES.length;if(p)sim.plan={...p,dreamDone:false,realDone:false};}
   if(!sim.plan){sim.hold=1;return;}
   sim.u=0;
  }
  sim.u+=dt;const t=sim.timing(),p=sim.plan;
  if(!p.dreamDone&&sim.u>=t.dreamAt){sim.dream=p.grid;p.dreamDone=true;}
  if(t.realAt!==null&&!p.realDone&&sim.u>=t.realAt){sim.real=p.grid;p.realDone=true;sim.exact=same(sim.real,sim.dream);}
  if(sim.u>=t.end){sim.step+=1;sim.plan=null;if(sim.step>=HORIZON)sim.hold=1.2;}
 };
 return sim;
}
// Progress of the walking agent and the highlight for an action that starts at `start` (seconds into the step).
function actionPhase(sim,start,applyAt){
 const p=sim.plan;if(!p||start===null)return null;
 const e=(sim.u-start)/(applyAt-start)*.75;
 if(e<0)return null;
 const reach=Math.min(1,e/.35)*(e>.9?Math.max(0,1-(e-.9)/.35):1);
 return {cells:p.figure.cells,highlight:e>.3&&e<.75,reach};
}

const DREAM_ECHOES=[
 {rx:.44,ry:.16,cell:9,alpha:.13,speed:.18,cells:[[1,1,1],[1,0,1],[1,1,1]],col:colours.cyan},
 {rx:.89,ry:.14,cell:8,alpha:.14,speed:.22,cells:[[0,2,0],[2,2,2],[0,2,0]],col:colours.yellow},
 {rx:.36,ry:.82,cell:8,alpha:.12,speed:.15,cells:[[3,3,0],[0,3,3]],col:colours.pink},
 {rx:.92,ry:.64,cell:9,alpha:.12,speed:.19,cells:[[4,0,4],[4,4,4]],col:colours.blue},
];
const STARS=Array.from({length:52},(_,i)=>({
 x:((i*73.1+17)%100)/100,y:((i*41.7+11)%100)/100,
 size:i%5===0?2.4:1.5,phase:i*.9,tint:i%4===0?colours.cyan:i%7===0?colours.yellow:'#6e6974',
}));

function drawScaledSleepingAgent(ctx,ax,ay,scale,phase){
 ctx.save();
 ctx.translate(Math.round(ax),Math.round(ay));
 ctx.scale(scale,scale);
 const breathe=Math.sin(phase*2.0)>0?1:0;
 // Floor line under sleeping agent
 pixel(ctx,-16,18,56,1.5,'rgba(127,219,255,.18)');
 pixel(ctx,1,17,21,2,'rgba(0,0,0,.45)');
 // Body
 pixel(ctx,10,-3+breathe,3,3,colours.yellow);
 pixel(ctx,0,breathe,22,15-breathe,colours.yellow);
 pixel(ctx,3,3+breathe,16,8,'#242329');
 pixel(ctx,5,7+breathe,4,1,'#5ec7eb');
 pixel(ctx,13,7+breathe,4,1,'#5ec7eb');
 pixel(ctx,2,15,6,3,colours.yellow);
 pixel(ctx,14,15,6,3,colours.yellow);
 // Rising Z's
 const z1=(phase*.48)%1,z2=(phase*.48+.5)%1;
 if(z1<.86){ctx.globalAlpha=1-z1*.9;drawPixelZ(ctx,14+Math.sin(z1*5)*1.5,-7-z1*16,1,colours.cyan);}
 if(z2<.84){ctx.globalAlpha=1-z2*.9;drawPixelZ(ctx,6+Math.sin(z2*5)*1.5,-10-z2*19,2,colours.yellow);}
 ctx.restore();
}

function drawSpinningDreamWorld(ctx,wx,wy,wr,phase){
 // Soft cyan holographic glow
 const glow=ctx.createRadialGradient(wx,wy,wr*.3,wx,wy,wr*1.55);
 glow.addColorStop(0,'rgba(127,219,255,.16)');
 glow.addColorStop(1,'rgba(127,219,255,0)');
 ctx.fillStyle=glow;
 ctx.beginPath();ctx.arc(wx,wy,wr*1.55,0,Math.PI*2);ctx.fill();
 const step=Math.max(3,Math.round(wr/14));
 const angle=phase*.42,scanY=wy-wr+((Math.floor(phase*34))%(wr*2));
 for(let y=-wr;y<wr;y+=step)for(let x=-wr;x<wr;x+=step){
  const nx=x/wr,ny=y/wr,rr=nx*nx+ny*ny;if(rr>=1)continue;
  const longitude=((Math.atan2(nx,Math.sqrt(1-rr))+angle+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
  const land=CONTINENTS.some(poly=>inside(longitude*180/Math.PI,Math.asin(-ny)*180/Math.PI,poly));
  const shade=rr>.78||nx>.68;
  let col=land?(shade?'#1a887e':'#39e084'):(shade?'#07436e':'#0b74bd');
  if(Math.abs((wy+y)-scanY)<=step)col=land?'#8ef5b8':'#72d5ff';
  pixel(ctx,wx+x,wy+y,step,step,col);
 }
}

function drawDreamStage(ctx,W,H,phase,sim,active,mx,my,bandTop,bandBottom){
 // Base canvas fill
 ctx.fillStyle='#0e0c0c';
 ctx.fillRect(0,0,W,H);

 const narrow=W<820;
 const bandH=Math.max(150,bandBottom-bandTop);
 const px=(mx-.5)*18,py=(my-.5)*12;

 // Sleeping agent anchor (lower-left beneath title on desktop; cleanly inside open band above HUD on mobile)
 const agentScale=narrow?1.35:Math.max(1.9,Math.min(2.4,W/560));
 const agentX=narrow?22:Math.max(48,W*.09);
 const agentY=narrow?Math.round(bandBottom-30):H*.72;
 const rippleOriginX=agentX+11*agentScale;
 const rippleOriginY=agentY+6*agentScale;

 // 1. Expanding pixelated dream ripples radiating from the sleeping agent (Concept 4)
 const maxR=Math.hypot(W,H)*.92;
 const rippleCount=6;
 for(let i=0;i<rippleCount;i++){
  const u=((phase*.11+i/rippleCount)%1);
  const r=48+u*maxR;
  const alpha=(1-u)*(1-u)*(active?.36:.26);
  if(alpha<.014)continue;
  ctx.fillStyle=i%2===0?`rgba(127,219,255,${alpha.toFixed(3)})`:`rgba(255,220,0,${(alpha*.72).toFixed(3)})`;
  const segs=Math.max(48,Math.floor(r/11));
  const dot=u>.45?3:2;
  for(let s=0;s<segs;s++){
   const a=(s/segs)*Math.PI*2;
   const rx=rippleOriginX+Math.cos(a)*r+px*.25;
   const ry=rippleOriginY+Math.sin(a)*r*.78+py*.25;
   if(rx<-6||rx>W+6||ry<-6||ry>H+6)continue;
   ctx.fillRect(Math.round(rx/2)*2,Math.round(ry/2)*2,dot,dot);
  }
 }

 // 2. Subtle starry night + floating translucent ARC grid echoes (Concept 4)
 for(const st of STARS){
  const tw=.35+.65*(.5+.5*Math.sin(phase*1.8+st.phase));
  ctx.globalAlpha=tw*.55;
  ctx.fillStyle=st.tint;
  ctx.fillRect(Math.round(st.x*W+px*.2),Math.round(st.y*H+py*.2),st.size,st.size);
 }
 ctx.globalAlpha=1;

 for(const e of DREAM_ECHOES){
  const bob=Math.sin(phase*e.speed*4+e.rx*10)*8;
  const ex=e.rx*W+px*.45,ey=e.ry*H+bob+py*.45;
  ctx.globalAlpha=e.alpha;
  for(let r=0;r<e.cells.length;r++)for(let c=0;c<e.cells[r].length;c++){
   if(!e.cells[r][c])continue;
   ctx.fillStyle=e.col;
   ctx.fillRect(Math.round(ex+c*(e.cell+2)),Math.round(ey+r*(e.cell+2)),e.cell,e.cell);
  }
 }
 ctx.globalAlpha=1;

 // 3. Giant open borderless dream cloud on the right (Concept 1)
 const replay=sim.mode==='replay';
 const maxNarrowCloudW=Math.min(W-34,(bandH-44)/.56);
 const cloudW=narrow?Math.max(210,Math.min(340,maxNarrowCloudW)):Math.min(W*.48,540);
 const cloudH=cloudW*.56;
 const cloudCx=(narrow?W*.54:W*.70)+px*.7;
 const cloudCy=(narrow?Math.round(bandTop+cloudH*.52+4):(replay?H*.35:H*.46))+py*.7;
 const sx=cloudW/164,sy=cloudH/110;

 // Soft indigo aura behind the cloud
 const aura=ctx.createRadialGradient(cloudCx,cloudCy,cloudH*.2,cloudCx,cloudCy,cloudW*.66);
 aura.addColorStop(0,'rgba(24,42,68,.38)');
 aura.addColorStop(.65,'rgba(16,24,40,.16)');
 aura.addColorStop(1,'rgba(14,12,12,0)');
 ctx.fillStyle=aura;
 ctx.beginPath();ctx.arc(cloudCx,cloudCy,cloudW*.66,0,Math.PI*2);ctx.fill();

 // Pixelated open cloud shape
 const cStep=narrow?5:6;
 const borderCol=active?colours.cyan:'rgba(104,196,232,.78)';
 const cloudFill='rgba(17,22,36,.78)';
 const inScaledCloud=(x,y)=>{
  const lx=(x-cloudCx)/sx+84;
  const ly=(y-cloudCy)/sy+54;
  return inCloud(lx,ly);
 };
 const leftBound=Math.floor((cloudCx-cloudW*.56)/cStep)*cStep;
 const rightBound=Math.ceil((cloudCx+cloudW*.56)/cStep)*cStep;
 const topBound=Math.floor((cloudCy-cloudH*.58)/cStep)*cStep;
 const botBound=Math.ceil((cloudCy+cloudH*.58)/cStep)*cStep;
 for(let y=topBound;y<=botBound;y+=cStep)for(let x=leftBound;x<=rightBound;x+=cStep){
  if(!inScaledCloud(x,y))continue;
  const edge=!inScaledCloud(x-cStep,y)||!inScaledCloud(x+cStep,y)||!inScaledCloud(x,y-cStep)||!inScaledCloud(x,y+cStep);
  ctx.fillStyle=edge?borderCol:cloudFill;
  ctx.fillRect(x,y,cStep,cStep);
 }

 // 4. Ascending pixel thought-bubble trail from sleeping agent into dream cloud
 const trailStart={x:agentX+22*agentScale,y:agentY-2};
 const trailEnd={x:cloudCx-cloudW*.34,y:cloudCy+cloudH*.32};
 const bubbles=[{t:.18,r:5},{t:.42,r:7},{t:.67,r:10},{t:.88,r:13}];
 const bob=Math.sin(phase*2.1);
 for(let i=0;i<bubbles.length;i++){
  const b=bubbles[i];
  const bx=trailStart.x+(trailEnd.x-trailStart.x)*b.t;
  const by=trailStart.y+(trailEnd.y-trailStart.y)*b.t-Math.sin(b.t*Math.PI)*24+bob*(i%2===0?2.5:-2);
  drawPixelCircle(ctx,bx,by,narrow?b.r*.75:b.r,3,cloudFill,borderCol);
 }

 // 5. Inside the dream cloud: spinning holographic pixel world + live dreamed 8x8 ARC grid
 const worldR=Math.round(cloudH*(narrow?.24:.26));
 const worldX=cloudCx-cloudW*.19;
 const worldY=cloudCy-cloudH*.03;
 drawSpinningDreamWorld(ctx,worldX,worldY,worldR,phase);

 // Subtle label inside dream cloud
 ctx.font=narrow?'700 8px "Space Mono", monospace':'700 9.5px "Space Mono", monospace';
 ctx.fillStyle='rgba(127,219,255,.78)';
 ctx.textAlign='center';
 ctx.fillText('WORLD MODEL',worldX,worldY+worldR+(narrow?13:17));

 // Pulsing signal dots between world and dreamed grid
 const pulse=Math.floor(phase*4.5)%4;
 const linkX0=worldX+worldR+(narrow?8:12);
 for(let i=0;i<3;i++){
  ctx.fillStyle=pulse===i?colours.yellow:(pulse===(i+1)%4?colours.cyan:'rgba(127,219,255,.28)');
  ctx.fillRect(Math.round(linkX0+i*(narrow?7:10)),Math.round(worldY-2),narrow?3:4,narrow?3:4);
 }

 // Dreamed 8x8 ARC grid inside the cloud
 const dCell=Math.max(narrow?7:10,Math.floor((cloudH*.48)/8));
 const dSize=dCell*8;
 const dgx=Math.round(cloudCx+cloudW*.04);
 const dgy=Math.round(cloudCy-dSize*.54);
 ctx.fillStyle='rgba(9,11,14,.92)';
 ctx.fillRect(dgx-4,dgy-4,dSize+8,dSize+8);
 ctx.strokeStyle='rgba(127,219,255,.42)';
 ctx.lineWidth=1.5;
 ctx.strokeRect(dgx-4,dgy-4,dSize+8,dSize+8);
 for(let r=0;r<8;r++)for(let c=0;c<8;c++){
  ctx.fillStyle=GRID_COLOURS[sim.dream[r][c]];
  ctx.fillRect(dgx+c*dCell,dgy+r*dCell,dCell-1.5,dCell-1.5);
 }
 ctx.fillStyle='rgba(127,219,255,.78)';
 ctx.fillText('DREAMED ROLLOUT',dgx+dSize/2,dgy+dSize+(narrow?13:18));

 // Dream action highlight + mini yellow dream-agent
 const t=sim.timing(),da=actionPhase(sim,0,t.dreamAt);
 if(da?.highlight){
  for(const [x,y] of da.cells){
   ctx.fillStyle=colours.yellow;
   ctx.fillRect(dgx+x*dCell,dgy+y*dCell,dCell-1.5,3);
  }
 }
 const dLeft=da?Math.min(...da.cells.map(([x])=>x)):0,dTop=da?Math.min(...da.cells.map(([,y])=>y)):0,dReach=da?da.reach:0;
 const dhx=dgx-2,dhy=dgy+dSize+4;
 const dmx=dhx+(dgx+dLeft*dCell-10-dhx)*dReach,dmy=dhy+(dgy+dTop*dCell-2-dhy)*dReach;
 ctx.save();
 ctx.translate(Math.round(dmx),Math.round(dmy));
 ctx.scale(1.35,1.35);
 pixel(ctx,0,0,8,7,colours.yellow);pixel(ctx,1,1,6,4,'#242329');
 pixel(ctx,2,2,1,1,colours.cyan);pixel(ctx,5,2,1,1,colours.cyan);
 const stepLeg=Math.floor(phase*5)%2;
 pixel(ctx,1,7,2,1+stepLeg,colours.yellow);pixel(ctx,5,7,2,2-stepLeg,colours.yellow);
 ctx.restore();

 // 6. Borderless Reality replay grid + awake agent (when Replay in reality is active)
 if(replay&&!narrow){
  const rCell=Math.max(11,Math.min(14,Math.floor(H/56)));
  const rSize=rCell*8;
  const rgx=Math.round(W*.48+px*.5);
  const rgy=Math.round(H*.61+py*.5);

  // Subtle curved REPLAY connector arc from dreamed grid down to reality grid
  const arcStartX=dgx+dSize*.35,arcStartY=dgy+dSize+22;
  const arcEndX=rgx+rSize+12,arcEndY=rgy+rSize*.45;
  ctx.save();
  ctx.setLineDash([4,5]);
  ctx.strokeStyle='rgba(255,220,0,.48)';
  ctx.lineWidth=1.5;
  ctx.beginPath();
  ctx.moveTo(arcStartX,arcStartY);
  ctx.quadraticCurveTo(arcStartX,arcEndY,arcEndX,arcEndY);
  ctx.stroke();
  ctx.setLineDash([]);
  // Arrowhead
  ctx.fillStyle=colours.yellow;
  ctx.beginPath();
  ctx.moveTo(arcEndX-4,arcEndY);
  ctx.lineTo(arcEndX+4,arcEndY-4);
  ctx.lineTo(arcEndX+4,arcEndY+4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Unboxed crisp reality grid
  ctx.fillStyle='rgba(9,11,14,.92)';
  ctx.fillRect(rgx-5,rgy-5,rSize+10,rSize+10);
  ctx.strokeStyle='rgba(255,220,0,.38)';
  ctx.lineWidth=1.5;
  ctx.strokeRect(rgx-5,rgy-5,rSize+10,rSize+10);
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
   ctx.fillStyle=GRID_COLOURS[sim.real[r][c]];
   ctx.fillRect(rgx+c*rCell,rgy+r*rCell,rCell-1.5,rCell-1.5);
  }
  const ra=actionPhase(sim,t.realStart,t.realAt);
  if(ra?.highlight){
   for(const [x,y] of ra.cells){
    ctx.fillStyle=colours.yellow;
    ctx.fillRect(rgx+x*rCell,rgy+y*rCell,rCell-1.5,3);
   }
  }
  // Awake agent executing the replayed step
  const rLeft=ra?Math.min(...ra.cells.map(([x])=>x)):0,rTop=ra?Math.min(...ra.cells.map(([,y])=>y)):0,rReach=ra?ra.reach:0;
  const rhx=rgx-36,rhy=rgy+rSize-28;
  const rx=rhx+(rgx+rLeft*rCell-22-rhx)*rReach,ry=rhy+(rgy+rTop*rCell-4-rhy)*rReach;
  ctx.save();
  ctx.translate(Math.round(rx),Math.round(ry));
  ctx.scale(1.6,1.6);
  drawAgent(ctx,0,0,phase);
  ctx.restore();

  // Caption & match indicator
  ctx.font='700 9.5px "Space Mono", monospace';
  ctx.textAlign='left';
  ctx.fillStyle='#b7afa9';
  ctx.fillText('REALITY · INTERPRETER',rgx-4,rgy-12);
  if(sim.exact===true&&sim.plan?.realDone!==false){
   ctx.fillStyle='#2ecc70';
   ctx.textAlign='right';
   ctx.fillText('✓ EXACT',rgx+rSize+4,rgy-12);
  }
 }

 // 7. Draw the sleeping agent on top of ripples in the lower-left
 drawScaledSleepingAgent(ctx,agentX+px*.35,agentY+py*.35,agentScale,phase);
}

function hero(){
 for(const canvas of document.querySelectorAll('.chapter-home canvas'))drawThoughtIcon(canvas.getContext('2d'));
 const stage=$('hero-stage-canvas');
 if(!stage)return;
 const ctx=stage.getContext('2d');
 const wrap=$('hero-art'),readout=$('dr-hero-readout');
 const copyEl=wrap?.querySelector('.hero-copy'),hudEl=wrap?.querySelector('.hero-hud');
 const modeBtns=[...document.querySelectorAll('[data-hero-mode]')],pauseBtn=$('hero-pause');
 const sim=createSimulation();
 let paused=reduced.matches,hovering=false,phase=.4,prev=0,mx=.5,my=.5,W=0,H=0,bandTop=220,bandBottom=540;
 if(paused&&pauseBtn)pauseBtn.textContent='Resume';

 function resize(){
  const rect=stage.getBoundingClientRect();
  const dpr=Math.min(window.devicePixelRatio||1,2);
  W=Math.max(320,Math.round(rect.width));
  H=Math.max(320,Math.round(rect.height));
  if(stage.width!==Math.round(W*dpr)||stage.height!==Math.round(H*dpr)){
   stage.width=Math.round(W*dpr);stage.height=Math.round(H*dpr);
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  bandTop=copyEl?copyEl.getBoundingClientRect().bottom-rect.top+10:H*.30;
  bandBottom=hudEl?hudEl.getBoundingClientRect().top-rect.top-12:H*.72;
 }

 function updateReadout(){
  if(!readout)return;
  const replay=sim.mode==='replay';
  const stepNum=Math.min(sim.step+1,HORIZON);
  const ok=replay&&sim.exact===true&&sim.plan?.realDone!==false;
  readout.innerHTML=(replay?'REPLAY':'DREAMING')+` · <strong>step ${stepNum} / ${HORIZON}</strong>`+(ok?' · <span class="ok">✓ exact</span>':'');
 }

 function render(){
  resize();
  drawDreamStage(ctx,W,H,phase,sim,hovering,mx,my,bandTop,bandBottom);
  updateReadout();
 }

 modeBtns.forEach(btn=>btn.addEventListener('click',()=>{
  sim.mode=btn.dataset.heroMode;sim.reset();
  modeBtns.forEach(b=>b.classList.toggle('is-active',b===btn));render();
 }));
 pauseBtn?.addEventListener('click',()=>{paused=!paused;pauseBtn.textContent=paused?'Resume':'Pause';});
 wrap?.addEventListener('mouseenter',()=>{hovering=true;});
 wrap?.addEventListener('mouseleave',()=>{hovering=false;mx=.5;my=.5;});
 wrap?.addEventListener('mousemove',e=>{
  const r=wrap.getBoundingClientRect();
  mx=(e.clientX-r.left)/Math.max(1,r.width);
  my=(e.clientY-r.top)/Math.max(1,r.height);
 });
 window.addEventListener('resize',render);

 function tick(time){
  if(time-prev>=40){
   const dt=prev?Math.min((time-prev)/1000,.1):0;prev=time;
   if(!paused){const speed=hovering?1.8:1;phase+=dt*speed;sim.advance(dt*speed);}
   render();
  }
  requestAnimationFrame(tick);
 }
 render();requestAnimationFrame(tick);
}

/* ---------- Chart helpers ---------- */

function legend(container,items){
 container.replaceChildren();
 for(const item of items){
  const node=el('span','wm-legend-item'),swatch=svgNode('svg',{width:28,height:10,'aria-hidden':'true'});
  if(item.shape==='bar')swatch.append(svgNode('rect',{x:9,y:0,width:10,height:10,fill:item.color}));
  else swatch.append(svgNode('line',{x1:1,x2:27,y1:5,y2:5,stroke:item.color,'stroke-width':2.5,'stroke-dasharray':item.dash||''}));
  node.append(swatch,el('span',null,item.label));container.append(node);
 }
}

function frame(container,{height,yMin,yMax,steps,yLabel,xLabel,format=percent}){
 container.replaceChildren();
 const width=Math.max(280,container.clientWidth),left=width<600?44:56,right=16,top=28,bottom=46;
 const plotW=width-left-right,plotH=height-top-bottom;
 const svg=svgNode('svg',{viewBox:`0 0 ${width} ${height}`,role:'img','aria-label':`${yLabel} against ${xLabel}`});container.append(svg);
 const y=v=>top+plotH-(v-yMin)/(yMax-yMin)*plotH;
 for(let i=0;i<=steps;i++){const v=yMin+(yMax-yMin)*i/steps,py=y(v);svg.append(svgNode('line',{x1:left,x2:width-right,y1:py,y2:py,class:'grid-line'}),svgNode('text',{x:left-9,y:py+4,'text-anchor':'end'},format(v)));}
 svg.append(svgNode('text',{x:left,y:13},yLabel),svgNode('text',{x:width-right,y:height-4,'text-anchor':'end'},xLabel));
 return {svg,width,left,right,top,bottom,plotW,plotH,y,height};
}

function lineChart(container,{series,x0,x1,ticks,yMin,yMax,steps=5,yLabel,xLabel,reference,height=320}){
 const f=frame(container,{height,yMin,yMax,steps,yLabel,xLabel});
 const x=v=>f.left+(v-x0)/(x1-x0)*f.plotW;
 for(const [v,label] of ticks)f.svg.append(svgNode('text',{x:x(v),y:f.height-24,'text-anchor':'middle'},label));
 if(reference)f.svg.append(svgNode('line',{x1:f.left,x2:f.width-f.right,y1:f.y(reference.value),y2:f.y(reference.value),stroke:'#8a8480','stroke-width':1.5}),
  ...(reference.label?[svgNode('text',{x:f.width-f.right,y:f.y(reference.value)-7,'text-anchor':'end'},reference.label)]:[]));
 for(const s of series){
  const d=s.points.map((p,i)=>`${i?'L':'M'}${x(p[0]).toFixed(2)},${f.y(p[1]).toFixed(2)}`).join(' ');
  f.svg.append(svgNode('path',{d,fill:'none',stroke:s.color,'stroke-width':2.2,'stroke-dasharray':s.dash||''}));
  for(const p of s.dots||[]){const c=svgNode('circle',{cx:x(p[0]),cy:f.y(p[1]),r:2.8,fill:s.color});c.append(svgNode('title',{},p[2]||percent(p[1],1)));f.svg.append(c);}
  for(const p of s.rings||[]){const c=svgNode('circle',{cx:x(p[0]),cy:f.y(p[1]),r:5,fill:'#121010',stroke:s.color,'stroke-width':2});c.append(svgNode('title',{},p[2]||percent(p[1],1)));f.svg.append(c);}
 }
}

function debounce(fn){let timer;return()=>{clearTimeout(timer);timer=setTimeout(fn,120);};}
function toggle(attr,onChange){
 const buttons=[...document.querySelectorAll(`[data-${attr}]`)];
 const key=attr.replace(/-([a-z])/g,(_,c)=>c.toUpperCase());
 buttons.forEach(btn=>btn.addEventListener('click',()=>{buttons.forEach(b=>b.classList.toggle('is-active',b===btn));onChange(btn.dataset[key]);}));
 return buttons.find(b=>b.classList.contains('is-active'))?.dataset[key];
}

/* ---------- 01 The dreamer we built ---------- */

const FROZEN='#7FDBFF',TRAINED='#FFDC00',LEARN='#FF851B',EXACT='#2ECC70',OFF='#4e4946';

function miniGrid(svg,matrix,x0,y0,size,mode,{tint=FROZEN,opacity=1}={}){
 const g=svgNode('g',{opacity});svg.append(g);
 const rows=matrix.length,cols=matrix[0].length,step=size/cols;
 g.append(svgNode('rect',{x:x0-1,y:y0-1,width:size+2,height:size+2,fill:'#0c0a0a',stroke:'#3a3533'}));
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
  const v=matrix[r][c],fill=mode==='mask'?(v?tint:'#22262b'):(COLORS[v]||'#181818');
  g.append(svgNode('rect',{x:(x0+c*step+.5).toFixed(1),y:(y0+r*step+.5).toFixed(1),width:(step-1).toFixed(1),height:(step-1).toFixed(1),fill,opacity:mode==='mask'&&!v?.55:1}));
 }
}
// A polyline ending in an arrowhead at its last point.
function arrow(svg,points,color,{dash='',width=1.6}={}){
 const [x2,y2]=points.at(-1),[x1,y1]=points.at(-2),len=Math.hypot(x2-x1,y2-y1),ux=(x2-x1)/len,uy=(y2-y1)/len;
 const line=[...points.slice(0,-1),[x2-ux*6,y2-uy*6]];
 svg.append(svgNode('path',{d:line.map((p,i)=>`${i?'L':'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '),fill:'none',stroke:color,'stroke-width':width,'stroke-dasharray':dash}));
 svg.append(svgNode('polygon',{points:`${x2},${y2} ${x2-ux*7-uy*4},${y2-uy*7+ux*4} ${x2-ux*7+uy*4},${y2-uy*7-ux*4}`,fill:color}));
}
function box(svg,x,y,w,h,{stroke='#332f2e',fill='#171414',dash='',width=1}={}){
 svg.append(svgNode('rect',{x,y,width:w,height:h,rx:3,fill,stroke,'stroke-width':width,'stroke-dasharray':dash}));
}
function text(svg,x,y,value,{fill='#a8a09a',cls='wm-arch-sub',anchor='start',rotate}={}){
 const attrs={x,y,fill,class:cls,'text-anchor':anchor};
 if(rotate)attrs.transform=`rotate(${rotate} ${x} ${y})`;
 svg.append(svgNode('text',attrs,value));
}

function architecture(data){
 const container=$('arch-chart');if(!container)return;
 const ex=data.example,act=ex.action,a=data.agent,rw=data.reward,W=680,H=622;
 const cells=act.mask.flat().reduce((x,y)=>x+y,0);
 let stage=toggle('arch-stage',value=>{stage=value;draw();});
 function draw(){
  container.replaceChildren();
  const imitation=stage==='imitation',control=stage==='interpreter',dream=stage==='dream';
  const world=dream?FROZEN:EXACT,source=dream?'model · frozen':control?'interpreter':'recorded',seen=dream?'predicted':control?'exact':'true';
  const svg=svgNode('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':'Diagram of one step of the dreamer: a frozen encoder, the three-part actor, the world model heads it consults, the critic, the reward and the learning signal'});
  container.append(svg);
  svg.append(svgNode('rect',{x:0,y:0,width:W,height:H,fill:'#121010',stroke:'#292524'}));

  // ===== Row A: the grid, the target and the episode =====
  box(svg,18,14,168,108);
  text(svg,30,32,dream?'GRID ŝₜ':'GRID sₜ',{fill:'#d2cbc5',cls:'wm-arch-head-txt'});
  miniGrid(svg,ex.grid,30,44,66,'grid');
  const gridNote=imitation?['a state of','a solved','trajectory']:['t = 0: real',dream?'then dreamed':'then real',''];
  gridNote.forEach((line,i)=>text(svg,106,62+i*14,line));
  box(svg,198,14,168,108);
  text(svg,210,32,'TARGET g',{fill:'#d2cbc5',cls:'wm-arch-head-txt'});
  miniGrid(svg,act.next,210,44,66,'grid');
  ['encoded','once per','episode'].forEach((line,i)=>text(svg,286,62+i*14,line));
  box(svg,378,14,284,108);
  text(svg,390,32,imitation?'ONE RECORDED STEP':dream?'THE DREAM':'THE ROLLOUT',{fill:'#d2cbc5',cls:'wm-arch-head-txt'});
  for(let i=0;i<a.horizon;i++){
   const on=!imitation&&i===0;
   svg.append(svgNode('rect',{x:390+i*17,y:48,width:12,height:12,rx:1,fill:on?TRAINED:imitation?'#1d1b1b':'#2a2626',stroke:on?TRAINED:'#3a3533'}));
  }
  text(svg,390,82,imitation?'no rollout: one step, one label':`step 1 of ${a.horizon}, ${dream?'all inside the model':'all in the interpreter'}`,{fill:'#eceae8'});
  text(svg,390,98,'steps left go to the actor and the critic');
  text(svg,390,112,imitation?'(the same input as later)':'the critic values whatever is left');

  // ===== The frozen encoder =====
  arrow(svg,[[63,122],[63,138]],FROZEN);arrow(svg,[[243,122],[243,138]],FROZEN);
  box(svg,18,138,644,28,{stroke:FROZEN,fill:'rgba(127,219,255,0.06)',width:1.3});
  text(svg,30,156,'FROZEN ENCODER',{fill:FROZEN,cls:'wm-arch-head-txt'});
  const enc=data.encoder;
  text(svg,650,156,`Chapter 02's world model · ${enc.summary_tokens} summary + ${enc.cell_tokens} cell tokens · ${imitation||control?'same in every run':'no gradient'}`,{anchor:'end'});

  // ===== Row B: the actor's three choices =====
  const xs=[18,243,468],cx=xs.map(x=>x+97),actorY=198,headY=338,lowY=480;
  for(const x of cx)arrow(svg,[[x,166],[x,actorY]],FROZEN);
  svg.append(svgNode('rect',{x:198,y:174,width:284,height:17,rx:2,fill:'#121010',stroke:'#2b3a40'}));
  text(svg,340,186,'U = grid + target + diff mark + steps left',{fill:FROZEN,anchor:'middle'});
  const parts=[
   {title:'1 · COLOUR SELECTION',code:'π(c | U)',n:a.sizes[0],unit:'colour selections'},
   {title:'2 · SELECTION',code:'π(s | U, c, colour)',n:a.sizes[1],unit:'selections'},
   {title:'3 · TRANSFORMATION',code:'π(t | U, c, s, colour, mask)',n:a.sizes[2],unit:'transformations'},
  ];
  parts.forEach((p,i)=>{
   const x=xs[i];
   box(svg,x,actorY,194,96,{stroke:TRAINED,fill:'#1e1a0e',width:1.5});
   text(svg,x+12,actorY+20,p.title,{fill:TRAINED,cls:'wm-arch-head-txt'});
   text(svg,x+12,actorY+39,p.code,{fill:'#eceae8',cls:'wm-arch-code'});
   text(svg,x+12,actorY+55,`one of ${p.n} ${p.unit}`);
   svg.append(svgNode('rect',{x:x+12,y:actorY+64,width:170,height:20,rx:2,fill:'rgba(255,220,0,0.12)',stroke:TRAINED,'stroke-width':.8}));
   text(svg,x+97,actorY+78,act.words[i],{fill:'#eceae8',anchor:'middle'});
   arrow(svg,[[cx[i],actorY+96],[cx[i],headY]],TRAINED);
  });

  // ===== Row C: what the world returns after each choice =====
  const heads=['COLOUR','MASK','NEXT GRID'];
  heads.forEach((title,i)=>{
   const x=xs[i],off=imitation&&i===2;
   box(svg,x,headY,194,108,{stroke:off?OFF:world,fill:off?'#141212':dream?'#121a1d':'#111a13',width:off?1:1.4,dash:off?'3 3':''});
   text(svg,x+12,headY+20,title,{fill:off?'#6d6661':world,cls:'wm-arch-head-txt'});
   text(svg,x+182,headY+20,off?'not used':source,{fill:off?'#6d6661':world,anchor:'end'});
  });
  svg.append(svgNode('rect',{x:30,y:headY+36,width:52,height:52,fill:COLORS[act.colour],stroke:'#eceae8','stroke-width':.8}));
  [seen,'colour',COLOR_NAMES[act.colour]].forEach((line,i)=>text(svg,96,headY+54+i*14,line,{fill:i===2?'#eceae8':'#a8a09a'}));
  miniGrid(svg,act.mask,255,headY+30,66,'mask',{tint:world});
  [seen,'mask',`${cells} cells`].forEach((line,i)=>text(svg,333,headY+54+i*14,line,{fill:i===2?'#eceae8':'#a8a09a'}));
  miniGrid(svg,act.next,480,headY+30,66,'grid',{opacity:imitation?.3:1});
  [imitation?'':seen,imitation?'':'next grid',''].forEach((line,i)=>text(svg,558,headY+54+i*14,line));
  // each prediction feeds the actor's next choice, and the world's own chain
  arrow(svg,[[212,headY+50],[227.5,headY+50],[227.5,actorY+40],[243,actorY+40]],world);
  arrow(svg,[[437,headY+50],[452.5,headY+50],[452.5,actorY+40],[468,actorY+40]],world);
  text(svg,223,276,'colour',{fill:world,anchor:'middle',rotate:-90});
  text(svg,448,276,'mask',{fill:world,anchor:'middle',rotate:-90});
  arrow(svg,[[212,headY+92],[243,headY+92]],world);
  if(!imitation)arrow(svg,[[437,headY+92],[468,headY+92]],world);

  // ===== Row D: the next step, the critic and the reward =====
  const on=!imitation,rail=lowY-16;
  if(on){
   svg.append(svgNode('path',{d:`M565,${headY+108} L565,${rail} L115,${rail}`,fill:'none',stroke:world,'stroke-width':1.6}));
   for(const x of [115,340,565])arrow(svg,[[x,rail],[x,lowY]],world);
   svg.append(svgNode('rect',{x:166,y:rail-8,width:124,height:16,fill:'#121010'}));
   text(svg,228,rail+4,dream?'predicted ŝₜ₊₁':'real sₜ₊₁',{fill:world,anchor:'middle'});
  }
  const low=[
   {title:'NEXT STEP',stroke:LEARN,dash:'5 3',lines:[dream?'ŝₜ₊₁ becomes ŝₜ':'sₜ₊₁ becomes sₜ',`${a.horizon} steps, or until the end`]},
   {title:'CRITIC',stroke:TRAINED,dash:'',lines:[dream?'value of ŝₜ₊₁, two-hot':'value of sₜ₊₁, two-hot',dream?'+ real interpreter episodes':control?'fitted on the real rollouts':'not trained yet']},
   {title:'REWARD · NO PARAMETERS',stroke:'#8a8480',dash:'',lines:[`${rw.scale} × Δ matching cells`,`+${rw.completion_bonus} if solved, penalties`]},
  ];
  low.forEach((item,i)=>{
   const x=xs[i],col=on?item.stroke:OFF;
   box(svg,x,lowY,194,62,{stroke:col,fill:on?'#171414':'#141212',dash:on?item.dash:'3 3',width:on?1.3:1});
   text(svg,x+12,lowY+19,item.title,{fill:on?col:'#6d6661',cls:'wm-arch-head-txt'});
   item.lines.forEach((line,j)=>text(svg,x+12,lowY+36+j*14,line,{fill:on?'#a8a09a':'#5d5753'}));
  });
  if(on)arrow(svg,[[18,lowY+31],[8,lowY+31],[8,68],[18,68]],LEARN,{dash:'5 3'});

  // ===== Row E: the learning signal =====
  const learnY=lowY+78;
  box(svg,18,learnY,644,28,{stroke:LEARN,fill:'#1f150b',width:1.3});
  text(svg,30,learnY+18,'LEARN',{fill:LEARN,cls:'wm-arch-head-txt'});
  text(svg,650,learnY+18,imitation?`cross-entropy on the recorded choices · ${number(a.imitation_updates)} updates · actor only`:
   `λ-returns over ${a.horizon} ${dream?'dreamed':'real'} steps → actor: REINFORCE · critic: two-hot regression`,{anchor:'end',fill:'#e3d4c4'});

  // ===== Legend =====
  const ly=H-12;
  [[18,FROZEN,'world model, frozen'],[172,EXACT,'interpreter, exact'],[322,TRAINED,'actor and critic, trained'],[520,LEARN,'learning signal']].forEach(([x,col,name])=>{
   svg.append(svgNode('line',{x1:x,x2:x+20,y1:ly-3,y2:ly-3,stroke:col,'stroke-width':1.8}));
   text(svg,x+28,ly,name,{fill:'#9e9792'});
  });

  const foot={
   imitation:`Head start: ${number(a.imitation_updates)} updates of imitation on solved trajectories, for the actor only. Each choice is trained with the true colour and mask, as the interpreter computes them; the colour selection is not scored where the second choice ignores colour.`,
   dream:`Dreams: the actor's gradient comes only from ${a.horizon}-step dreams; the critic also fits the returns of real episodes in the interpreter. Nothing sends a gradient into the world model.`,
   interpreter:`Control: the same agent and loop, with the interpreter's exact colour, mask and next grid. The encoder is still the world model's, so both runs see identical tokens.`,
  };
  $('arch-foot').textContent=`Example: “${act.text}” on ARC task ${ex.task}; the small grids are the interpreter's results for it. ${foot[stage]}`;
 }
 draw();
}

/* ---------- 01 Success by depth ---------- */

const ARMS=[
 {key:'random',label:'Random policy',color:'#8a8480'},
 {key:'start',label:'Head start only',color:'#7FDBFF'},
 {key:'interpreter',label:'RL in the interpreter',color:'#FF851B'},
 {key:'dreams',label:'RL in dreams',color:'#FFDC00'},
];
// Both runs start from the same imitation; the head start is evaluated once, in the run in dreams.
function headStart(data){
 const c=data.imitation_check;
 return c.holds?`The head start is scored once, in the run in dreams; the run in the interpreter starts from the same imitation (largest difference in imitation loss ${number(c.largest_difference,3)} over the ${c.updates_compared} logged updates).`:'';
}
function success(data){
 let category=toggle('success-category',value=>{category=value;draw();});
 legend($('success-legend'),ARMS.map(a=>({...a,shape:'bar'})));
 function draw(){
  const rows=data.success[category],container=$('success-chart');
  const f=frame(container,{height:330,yMin:0,yMax:1,steps:4,yLabel:'Pairs solved',xLabel:'Depth (actions the generator used)'});
  const groupW=f.plotW/DEPTHS.length,pad=groupW*.16,barW=(groupW-2*pad)/ARMS.length,labels=barW>=24;
  DEPTHS.forEach((depth,g)=>{
   const row=rows[depth],gx=f.left+g*groupW;
   f.svg.append(svgNode('text',{x:gx+groupW/2,y:f.height-24,'text-anchor':'middle'},depth));
   ARMS.forEach((arm,i)=>{
    const v=row[arm.key],x=gx+pad+i*barW,y=f.y(v);
    const rect=svgNode('rect',{x:x+1,y,width:Math.max(1,barW-2),height:Math.max(1,f.y(0)-y),fill:arm.color});
    rect.append(svgNode('title',{},`${arm.label}, depth ${depth}: ${percent(v,1)} of ${number(row.n)} pairs`));f.svg.append(rect);
    if(labels&&arm.key!=='random')f.svg.append(svgNode('text',{x:x+barW/2,y:y-5,'text-anchor':'middle',class:'dr-bar-value'},percent(v)));
   });
  });
  const ns=DEPTHS.map(d=>number(rows[d].n)).join(' · ');
  $('success-foot').textContent=`${CATEGORY[category]}: ${ns} pairs at depths 1 to 5+. Validation split, one seed, final checkpoint, greedy actions. A pair counts as solved if the target is reached within ${data.agent.limit} steps. ${headStart(data)}`;
 }
 draw();addEventListener('resize',debounce(draw));
}

/* ---------- 02 The dream audit ---------- */

function audit(data){
 const train=data.audit.train,val=data.audit.validation,a=data.agent;
 let view=toggle('audit-view',value=>{view=value;draw();});
 function draw(){
  if(view==='training'){
   const series=[
    {label:'Dreamed grids that match the interpreter',color:'#FFDC00',key:'exact_all_steps'},
    {label:`Whole ${data.agent.horizon}-step dreams exact at every step`,color:'#7FDBFF',key:'exact_so_far_last'},
   ].map(s=>({...s,points:train.map(r=>[r.update,r[s.key]])}));
   legend($('audit-legend'),series);
   const ticks=[1,600,1200,a.updates].map(v=>[v,number(v)]);
   lineChart($('audit-chart'),{series,x0:0,x1:a.updates,ticks,yMin:.9,yMax:1,steps:5,yLabel:'Share exact',xLabel:'Training updates'});
   const real=Math.floor(Math.min(...train.map(r=>r.dream_success_real))*1000)/10;
   $('audit-foot').textContent=`Training dreams: all ${number(data.audit.counts.train)} audits, one every ${a.audit_every} updates, ${number(data.audit.counts.train_dreams_each[0])} dreams each. In every audit at least ${real.toFixed(1)}% of the dreamed successes were real. The axis starts at 90%.`;
  }else{
   const colors={all:'#FFDC00',random:'#7FDBFF',rearc:'#FF851B',arc_train:'#F012BE'};
   const series=Object.keys(CATEGORY).map(c=>({label:CATEGORY[c],color:colors[c],dash:c==='all'?'':'6 4',points:val.exact_so_far[c].map((v,i)=>[i+1,v])}));
   legend($('audit-legend'),series);
   const ticks=[1,5,10,data.agent.horizon].map(v=>[v,String(v)]);
   lineChart($('audit-chart'),{series,x0:1,x1:data.agent.horizon,ticks,yMin:.9,yMax:1,steps:5,yLabel:'Dreams exact at every step so far',xLabel:'Step of the dream'});
   const live=val.live.all;
   $('audit-foot').textContent=`Validation dreams at update ${number(val.update)}: ${number(val.dreams)} dreams from the quick subset, ${number(live[0])} running at step 1 and ${number(live.at(-1))} still running at step ${live.length} (the others had ended). The axis starts at 90%.`;
  }
 }
 draw();addEventListener('resize',debounce(draw));
}

/* ---------- 03 Learning without a head start ---------- */

function scratch(data){
 const s=data.scratch;
 const style={
  chained_sup:{label:'Three-part actor, with the head start',color:'#FFDC00',dash:''},
  flat:{label:`Flat actor (${number(data.agent.actions)} choices), from scratch`,color:'#7FDBFF',dash:''},
  chained:{label:'Three-part actor, from scratch',color:'#FFDC00',dash:'6 5'},
 };
 const series=Object.entries(style).map(([key,st])=>{
  const curve=s.curves[key],quick=curve.filter(p=>p.set==='quick'),full=curve.filter(p=>p.set==='full');
  return {...st,points:curve.map(p=>[p.update,p.depth1]),dots:quick.map(p=>[p.update,p.depth1]),rings:full.map(p=>[p.update,p.depth1])};
 });
 const reference={value:s.depth1.random};
 legend($('scratch-legend'),[...series,{label:`Random policy: ${fixed(s.depth1.random)}`,color:'#8a8480'}]);
 const draw=()=>lineChart($('scratch-chart'),{series,x0:0,x1:data.agent.updates,ticks:[0,600,1200,1800].map(v=>[v,number(v)]),yMin:0,yMax:1,steps:4,
  yLabel:'Pairs solved at depth 1',xLabel:'Updates of reinforcement learning',reference});
 draw();addEventListener('resize',debounce(draw));
 $('scratch-foot').textContent=`Trained in the interpreter, one seed each. Dots: the ${number(s.quick_depth1_pairs)} depth-1 pairs of the quick subset, during training. Rings: all ${number(s.full_depth1_pairs)} depth-1 pairs, at the end.`;
}

/* ---------- 04 What reinforcement learning changed ---------- */

function changes(data){
 let world=toggle('changes-world',value=>{world=value;draw();});
 const bars=[{key:'fixed',label:'Fixed: solved now, failed by the head start',color:colours.green},{key:'broken',label:'Broken: solved by the head start, failed now',color:'#F012BE'}];
 legend($('changes-legend'),bars.map(b=>({...b,shape:'bar'})));
 function draw(){
  const rows=data.changes[world],groups=[...DEPTHS,'all'];
  const f=frame($('changes-chart'),{height:300,yMin:-.2,yMax:.2,steps:4,yLabel:'Share of pairs',xLabel:'Depth (actions the generator used)',format:v=>v===0?'0':`${v<0?'−':''}${percent(Math.abs(v))}`});
  const groupW=f.plotW/groups.length,barW=Math.min(34,groupW*.42),labels=f.width>=520;
  f.svg.append(svgNode('line',{x1:f.left,x2:f.width-f.right,y1:f.y(0),y2:f.y(0),stroke:'#8a8480','stroke-width':1}));
  groups.forEach((g,i)=>{
   const r=rows[g],cx=f.left+(i+.5)*groupW;
   if(g==='all')f.svg.append(svgNode('line',{x1:f.left+i*groupW,x2:f.left+i*groupW,y1:f.top,y2:f.y(-.2),class:'grid-line'}));
   f.svg.append(svgNode('text',{x:cx,y:f.height-24,'text-anchor':'middle'},g==='all'?'All':g));
   const up=svgNode('rect',{x:cx-barW/2,y:f.y(r.fixed),width:barW,height:f.y(0)-f.y(r.fixed),fill:bars[0].color});
   up.append(svgNode('title',{},`Depth ${g}: fixed ${percent(r.fixed,1)} of ${number(r.n)} pairs`));
   const down=svgNode('rect',{x:cx-barW/2,y:f.y(0),width:barW,height:f.y(-r.broken)-f.y(0),fill:bars[1].color});
   down.append(svgNode('title',{},`Depth ${g}: broken ${percent(r.broken,1)} of ${number(r.n)} pairs`));
   f.svg.append(up,down);
   if(labels){
    f.svg.append(svgNode('text',{x:cx,y:f.y(r.fixed)-5,'text-anchor':'middle',class:'dr-bar-value'},fixed(r.fixed)));
    f.svg.append(svgNode('text',{x:cx,y:f.y(-r.broken)+13,'text-anchor':'middle',class:'dr-bar-value'},fixed(r.broken)));
   }
  });
  $('changes-foot').textContent=`All ${number(data.pairs)} validation pairs, one seed. A failed episode ends after ${data.agent.limit} steps or on a one-colour grid. The reward pays ${data.reward.scale} times the change in matching cells and ${data.reward.completion_bonus} for solving. ${headStart(data)}`;
 }
 draw();addEventListener('resize',debounce(draw));
 const o=data.outcomes,table=$('outcomes-table');
 const cols=[['Solved',v=>fixed(v.solved)],['Return, failed episodes',v=>signed(v.return_failed,1)],['Steps changing nothing, failed episodes',v=>number(v.noop_steps_failed,2)],['One-colour endings',v=>fixed(v.one_colour)]];
 const head=el('tr');head.append(el('th',null,''),...cols.map(([c])=>el('th',null,c)));
 const thead=el('thead');thead.append(head);const tbody=el('tbody');
 for(const [key,label] of [['start','Head start only'],['interpreter','RL in the interpreter'],['dreams','RL in dreams']]){
  const tr=el('tr');tr.append(el('td',null,label),...cols.map(([c,fmt])=>{const td=el('td',null,fmt(o[key]));td.setAttribute('data-label',c);return td;}));tbody.append(tr);
 }
 table.replaceChildren(thead,tbody);
}

function reading(){const update=()=>{const height=document.documentElement.scrollHeight-innerHeight;$('reading-progress').style.width=`${height?scrollY/height*100:0}%`;};addEventListener('scroll',update,{passive:true});update();}

async function start(){
 reading();hero();
 try{
  const response=await fetch('data/dreamer.json');if(!response.ok)throw new Error(`dreamer: ${response.status}`);
  const data=await response.json();
  architecture(data);success(data);audit(data);scratch(data);changes(data);
  $('load-status').classList.add('done');
 }catch(error){$('load-status').textContent=`The essay is available, but the figures could not load: ${error.message}`;console.error(error);}
}
start();
