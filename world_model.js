import {$,el,grid,svgNode,number} from './visualizations.js';
import {COLORS,COLOR_NAMES} from './grid_operations.js';
import {background,colours,drawGlobeIcon,pixel} from './environment_animation.js?v=icons';

const CELL_STYLE={
 supervised_compositional:{label:'Supervised, compositional',color:'#FFDC00',dash:''},
 supervised_holistic:{label:'Supervised, holistic',color:'#7FDBFF',dash:''},
 unsupervised_compositional:{label:'Unsupervised, compositional',color:'#FFDC00',dash:'6 5'},
 unsupervised_holistic:{label:'Unsupervised, holistic',color:'#7FDBFF',dash:'6 5'},
};
const SPLIT={val:'Validation split',test:'Test split'};
const mean=values=>values.reduce((a,b)=>a+b,0)/values.length;
const percent=(v,d=0)=>`${number(v*100,d)}%`;

function seedsOf(table,cell,seeds){return seeds.map(seed=>table[`${cell}_seed${seed}`]);}

function legend(container,cells){
 container.replaceChildren();
 for(const cell of cells){
  const style=CELL_STYLE[cell],item=el('span','wm-legend-item');
  const swatch=svgNode('svg',{width:28,height:10,'aria-hidden':'true'});
  swatch.append(svgNode('line',{x1:1,x2:27,y1:5,y2:5,stroke:style.color,'stroke-width':2.5,'stroke-dasharray':style.dash}));
  item.append(swatch,el('span',null,style.label));container.append(item);
 }
}

function lineChart(container,{series,xs,xLabels,yMin,yMax,yLabel,xLabel,reference,steps=5,height=330}){
 container.replaceChildren();
 const width=Math.max(280,container.clientWidth),left=width<600?44:56,right=16,top=28,bottom=46,plotW=width-left-right,plotH=height-top-bottom;
 const svg=svgNode('svg',{viewBox:`0 0 ${width} ${height}`,role:'img','aria-label':`${yLabel} against ${xLabel}`});container.append(svg);
 const [x0,x1]=[Math.min(...xs),Math.max(...xs)];
 const x=v=>left+(v-x0)/(x1-x0)*plotW,y=v=>top+plotH-(v-yMin)/(yMax-yMin)*plotH;
 for(let i=0;i<=steps;i++){const v=yMin+(yMax-yMin)*i/steps,py=y(v);svg.append(svgNode('line',{x1:left,x2:width-right,y1:py,y2:py,class:'grid-line'}),svgNode('text',{x:left-9,y:py+4,'text-anchor':'end'},percent(v)));}
 const ticks=xLabels||xs.map(v=>[v,String(v)]);
 for(const[v,label]of ticks)svg.append(svgNode('text',{x:x(v),y:height-24,'text-anchor':'middle'},label));
 svg.append(svgNode('text',{x:left,y:13},yLabel),svgNode('text',{x:width-right,y:height-4,'text-anchor':'end'},xLabel));
 if(reference){svg.append(svgNode('line',{x1:left,x2:width-right,y1:y(reference.value),y2:y(reference.value),stroke:'#8a8480','stroke-width':1.5}),svgNode('text',{x:width-right,y:y(reference.value)-7,'text-anchor':'end'},reference.label));}
 for(const s of series){
  const path=s.points.map((p,i)=>`${i?'L':'M'}${x(p[0]).toFixed(2)},${y(p[1]).toFixed(2)}`).join(' ');
  svg.append(svgNode('path',{d:path,fill:'none',stroke:s.color,'stroke-width':2.2,'stroke-dasharray':s.dash||''}));
  if(s.dots)for(const p of s.dots)svg.append(svgNode('circle',{cx:x(p[0]),cy:y(p[1]),r:2.6,fill:s.color}));
 }
}

const CONTINENTS=[
 [[-168,70],[-135,71],[-125,55],[-112,48],[-96,51],[-82,47],[-66,49],[-80,25],[-98,17],[-107,25],[-120,31],[-125,48],[-155,58]],
 [[-81,13],[-65,9],[-50,-1],[-36,-7],[-47,-24],[-55,-35],[-68,-55],[-75,-39],[-71,-18]],
 [[-73,61],[-52,84],[-24,79],[-35,61],[-48,59]],
 [[-12,36],[3,38],[13,33],[31,31],[43,13],[51,11],[42,-13],[30,-34],[17,-35],[8,-21],[-5,-5],[-16,15]],
 [[-10,36],[-10,58],[12,70],[36,70],[55,57],[70,58],[83,68],[113,72],[150,58],[169,51],[142,42],[124,23],[110,18],[105,5],[96,15],[78,8],[70,26],[54,25],[42,39],[28,40],[15,35]],
 [[112,-12],[130,-10],[153,-25],[149,-38],[128,-43],[114,-30]],
 [[-180,-70],[-90,-72],[0,-71],[90,-72],[180,-70],[180,-90],[-180,-90]],
];
function insidePoly(lon,lat,poly){let res=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if((yi>lat)!==(yj>lat)&&lon<(xj-xi)*(lat-yi)/(yj-yi)+xi)res=!res;}return res;}
function cellHash(a,b,c){const v=Math.sin(a*12.9898+b*78.233+c*37.719)*43758.5453;return v-Math.floor(v);}

function drawGlobeAt(ctx,cx,cy,radius,step,angle,mode,horizon,phase){
 // Soft atmospheric glow
 const grad=ctx.createRadialGradient(cx,cy,radius*.45,cx,cy,radius*1.32);
 if(mode==='true'){
  grad.addColorStop(0,'rgba(0,116,217,0.16)');
  grad.addColorStop(1,'rgba(0,116,217,0)');
 }else{
  grad.addColorStop(0,horizon===50?'rgba(255,220,0,0.20)':'rgba(127,219,255,0.22)');
  grad.addColorStop(1,'rgba(127,219,255,0)');
 }
 ctx.fillStyle=grad;
 ctx.beginPath();ctx.arc(cx,cy,radius*1.32,0,Math.PI*2);ctx.fill();

 const tick=Math.floor(phase*2.5);
 const scanY=cy-radius+((Math.floor(phase*55))%(radius*2));
 for(let y=-radius;y<radius;y+=step)for(let x=-radius;x<radius;x+=step){
  const nx=x/radius,ny=y/radius,rr=nx*nx+ny*ny;if(rr>=1)continue;
  const longitude=((Math.atan2(nx,Math.sqrt(1-rr))+angle+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
  const latitude=Math.asin(-ny)*180/Math.PI,lon=longitude*180/Math.PI;
  const land=CONTINENTS.some(poly=>insidePoly(lon,latitude,poly));
  const shade=rr>.80||nx>.72;
  let col,alpha=1;
  if(mode==='true'){
   col=land?(shade?'#177d74':colours.green):(shade?'#064075':colours.blue);
  }else{
   const scan=((y+radius)/step)%2===0;
   const h=cellHash(Math.round(lon/9),Math.round(latitude/9),horizon===50?tick:0);
   alpha=scan?.88:.72;
   if(horizon===50&&h>.86){
    col=h>.94?colours.yellow:(h>.90?colours.orange:(land?'#0a4b68':'#39d696'));
    alpha=.95;
   }else if(horizon===1&&h>.99&&land){
    col=colours.yellow;
   }else if(land){
    col=shade?'#1d877f':(scan?'#4ae895':'#2ecc70');
   }else{
    col=shade?'#073d57':(scan?'#1482bd':'#0a6194');
   }
  }
  ctx.globalAlpha=alpha;
  ctx.fillStyle=col;
  ctx.fillRect(Math.round(cx+x),Math.round(cy+y),step-1,step-1);
 }
 ctx.globalAlpha=1;
 if(mode==='pred'){
  ctx.fillStyle=horizon===50?'rgba(255,220,0,0.28)':'rgba(127,219,255,0.28)';
  ctx.fillRect(Math.round(cx-radius),Math.round(scanY),Math.round(radius*2),2);
 }
}

function hero(){
 for(const canvas of document.querySelectorAll('.chapter-home canvas'))drawGlobeIcon(canvas.getContext('2d'));
 const heroEl=$('hero-art'),canvas=$('hero-stage-canvas');
 if(!heroEl||!canvas)return;
 const ctx=canvas.getContext('2d');
 const readout=$('wm-hero-readout');
 const horizonBtns=[...document.querySelectorAll('[data-horizon]')],pauseBtn=$('hero-world-pause');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let horizon=1,paused=reduced.matches,hovering=false,phase=.4,prev=0;
 let sepCurrent=0,sepTarget=0,pointerX=0,pointerY=0,smoothX=0,smoothY=0;
 if(paused&&pauseBtn)pauseBtn.textContent='Resume';

 // Pre-seeded stars & uphill latent-gradient particles
 const stars=Array.from({length:48},(_,i)=>({
  rx:cellHash(i,1,7),ry:cellHash(i,2,13),s:i%5===0?3:2,col:i%7===0?colours.yellow:(i%4===0?colours.cyan:'#4b464a'),
 }));
 const particles=Array.from({length:22},(_,i)=>({
  t:cellHash(i,3,19),speed:.08+cellHash(i,4,23)*.12,peak:i%2,ang:cellHash(i,5,29)*Math.PI*2,
 }));
 const driftSparks=Array.from({length:26},(_,i)=>({
  t:cellHash(i,8,31),yOff:(cellHash(i,9,37)-.5)*1.7,speed:.35+cellHash(i,10,41)*.5,col:i%3===0?colours.orange:colours.yellow,
 }));

 let W=1280,H=720,dpr=1,bandTop=240,bandBottom=540;
 const copyEl=heroEl.querySelector('.hero-copy'),hudEl=heroEl.querySelector('.hero-hud');
 function resize(){
  const rect=heroEl.getBoundingClientRect();
  W=Math.max(320,rect.width);H=Math.max(420,rect.height);
  dpr=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  bandTop=copyEl?copyEl.getBoundingClientRect().bottom-rect.top+12:H*.34;
  bandBottom=hudEl?hudEl.getBoundingClientRect().top-rect.top-12:H*.74;
 }
 resize();
 window.addEventListener('resize',resize);

 function setHorizon(h){
  horizon=h;
  sepTarget=h===50?1:0;
  if(readout){
   readout.innerHTML=h===50
    ?'PREDICTION HORIZON <strong>t + 50</strong> · COMPOUNDING DRIFT'
    :'PREDICTION HORIZON <strong>t + 1</strong> · NEAR-EXACT';
  }
  horizonBtns.forEach(b=>b.classList.toggle('is-active',+b.dataset.horizon===h));
 }
 horizonBtns.forEach(b=>b.addEventListener('click',()=>setHorizon(+b.dataset.horizon)));
 pauseBtn?.addEventListener('click',()=>{
  paused=!paused;
  pauseBtn.textContent=paused?'Resume':'Pause';
 });
 heroEl.addEventListener('pointermove',e=>{
  const rect=heroEl.getBoundingClientRect();
  pointerX=(e.clientX-rect.left)/Math.max(1,rect.width)-.5;
  pointerY=(e.clientY-rect.top)/Math.max(1,rect.height)-.5;
  hovering=true;
 });
 heroEl.addEventListener('pointerleave',()=>{pointerX=0;pointerY=0;hovering=false;});

 function render(){
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle='#0e0c0c';
  ctx.fillRect(0,0,W,H);

  const narrow=W<820;
  const bandH=Math.max(120,bandBottom-bandTop),bandCy=bandTop+bandH/2;
  const rMain=narrow?Math.max(34,Math.min(58,Math.floor(Math.min((W-56)/4.4,(bandH-66)/2)))):Math.min(108,Math.max(78,Math.min(W*.088,H*.165)));
  const rPred=Math.round(rMain*.88);
  const baseGap=narrow?rMain*2.02:rMain*2.14;
  const totalSpan=baseGap+sepCurrent*(narrow?16:44);
  const trueCx=narrow?Math.round(W/2-totalSpan/2):W*.57+smoothX*12;
  const trueCy=narrow?Math.round(bandCy+6):H*.44+smoothY*10;
  const predCx=trueCx+totalSpan;
  const predCy=trueCy-(narrow?5:12)+Math.sin(phase*.8)*4;

  // 1. Topographic latent action-space contour field spanning the entire hero
  const peaks=[
   {x:predCx,y:predCy,col:'rgba(255,220,0,'},
   {x:W*.34,y:H*.76,col:'rgba(127,219,255,'},
  ];
  for(const pk of peaks){
   for(let k=1;k<=7;k++){
    const rx=k*(narrow?44:74)+Math.sin(phase*.45+k)*5;
    const ry=rx*.56;
    ctx.strokeStyle=`${pk.col}${(0.15-k*0.016).toFixed(3)})`;
    ctx.lineWidth=1;
    ctx.beginPath();
    ctx.ellipse(pk.x,pk.y,rx,ry,-.18,0,Math.PI*2);
    ctx.stroke();
   }
  }

  // Uphill gradient particles drifting across the latent contours
  for(const pt of particles){
   const pk=peaks[pt.peak];
   const dist=(1-pt.t)*(narrow?180:320);
   const px=pk.x+Math.cos(pt.ang)*dist*1.35;
   const py=pk.y+Math.sin(pt.ang)*dist*.76;
   const a=Math.sin(pt.t*Math.PI)*.65;
   ctx.fillStyle=pt.peak===0?`rgba(255,220,0,${a.toFixed(2)})`:`rgba(127,219,255,${a.toFixed(2)})`;
   ctx.fillRect(Math.round(px),Math.round(py),3,3);
  }

  // Subtle deep-space pixel stars
  for(const st of stars){
   ctx.fillStyle=st.col;
   ctx.globalAlpha=.32+.22*Math.sin(phase*1.6+st.rx*10);
   ctx.fillRect(Math.round(st.rx*W),Math.round(st.ry*H),st.s,st.s);
  }
  ctx.globalAlpha=1;

  // 2. Draw Predicted Twin (slightly behind in depth) then True World
  const pxStep=narrow?5:6;
  const baseAngle=phase*.32;
  const predAngle=baseAngle+(horizon===50?1.35:.42);

  // Trailing drift particles peeling off Predicted Twin in 50-step mode
  if(sepCurrent>.05){
   for(const sp of driftSparks){
    const dx=sp.t*(rPred*1.15);
    const sx=predCx+rPred*.65+dx;
    const sy=predCy+sp.yOff*rPred*.7+Math.sin(phase*3+sp.t*8)*4;
    ctx.globalAlpha=(1-sp.t)*sepCurrent*.85;
    ctx.fillStyle=sp.col;
    ctx.fillRect(Math.round(sx),Math.round(sy),pxStep-1,pxStep-1);
   }
   ctx.globalAlpha=1;
  }

  drawGlobeAt(ctx,predCx,predCy,rPred,pxStep,predAngle,'pred',horizon,phase);
  drawGlobeAt(ctx,trueCx,trueCy,rMain,pxStep,baseAngle,'true',horizon,phase);

  // 3. Curved orbital arc & label clearly arched above both globes
  const midX=(trueCx+predCx)/2,arcPeakY=Math.min(trueCy-rMain,predCy-rPred)-(narrow?34:54);
  ctx.strokeStyle=horizon===50?'rgba(255,220,0,0.52)':'rgba(127,219,255,0.52)';
  ctx.lineWidth=1.4;
  ctx.setLineDash([4,5]);
  ctx.beginPath();
  ctx.moveTo(trueCx+rMain*.18,trueCy-rMain-8);
  ctx.quadraticCurveTo(midX,arcPeakY,predCx-rPred*.18,predCy-rPred-8);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle=horizon===50?colours.yellow:colours.cyan;
  ctx.font=narrow?'700 9px "Space Mono", monospace':'700 10px "Space Mono", monospace';
  ctx.textAlign='center';
  ctx.fillText(`WORLD MODEL → t + ${horizon}`,midX,arcPeakY+(narrow?6:12));

  // Minimal borderless floating labels underneath each unboxed globe
  ctx.font=narrow?'9px "Space Mono", monospace':'10px "Space Mono", monospace';
  ctx.textAlign='center';
  ctx.fillStyle='#a8a09a';
  ctx.fillText('TRUE WORLD · t',trueCx,trueCy+rMain+(narrow?16:22));
  ctx.fillStyle=horizon===50?colours.yellow:colours.cyan;
  ctx.fillText(`PREDICTED · t + ${horizon}`,predCx,predCy+rPred+(narrow?16:22));
  ctx.textAlign='left';
 }

 function tick(time){
  const dt=prev?Math.min((time-prev)/1000,.08):0;
  prev=time;
  if(!paused){
   phase+=dt*(hovering?1.75:1);
   for(const pt of particles){pt.t=(pt.t+dt*pt.speed)%1;}
   for(const sp of driftSparks){sp.t=(sp.t+dt*sp.speed)%1;}
  }
  sepCurrent+=(sepTarget-sepCurrent)*.1;
  smoothX+=(pointerX-smoothX)*.08;
  smoothY+=(pointerY-smoothY)*.08;
  render();
  requestAnimationFrame(tick);
 }
 render();
 requestAnimationFrame(tick);
}

function actionChain(data){
 const select=$('chain-action'),example=data.example;
 example.actions.forEach((action,i)=>{const option=el('option',null,action.text);option.value=i;select.append(option);});
 function render(){
  const action=example.actions[+select.value];
  grid($('chain-input'),example.grid);
  $('chain-colour-rule').textContent=action.words[0];
  $('chain-colour-swatch').style.setProperty('--cell-color',COLORS[action.colour]||'#292929');
  $('chain-colour-name').textContent=COLOR_NAMES[action.colour]||`colour ${action.colour}`;
  $('chain-selection-rule').textContent=action.words[1];
  grid($('chain-mask'),example.grid,{mask:action.mask});
  $('chain-transform-rule').textContent=action.words[2];
  grid($('chain-next'),action.next);
  const selected=action.mask.flat().reduce((a,b)=>a+b,0);
  $('chain-detail').textContent=`Action ${number(action.index+1)} of ${number(example.num_actions)}: colour selection ${action.parts[0]+1} of ${example.sizes[0]}, selection ${action.parts[1]+1} of ${example.sizes[1]}, transformation ${action.parts[2]+1} of ${example.sizes[2]}. ${selected} cells selected, ${action.changed} cells change.`;
 }
 select.addEventListener('change',render);render();
}

function architecture(data){
 const container=$('arch-chart');if(!container)return;
 const supBtns=[...document.querySelectorAll('[data-arch-sup]')];
 const repBtns=[...document.querySelectorAll('[data-arch-rep]')];
 let supervised=true,rep='compositional';
 const ex=data.example,act=ex.actions[0];
 const W=680,H=462;

 const ACTIVE_FWD='#7FDBFF';
 const ACTIVE_LOSS='#FFDC00';
 const ACTIVE_GRAD='#FF851B';
 const INACTIVE='#4e4946';

 function drawMiniGrid(svg,matrix,x0,y0,size,mode){
  const rows=matrix.length,cols=matrix[0].length,step=size/cols;
  svg.append(svgNode('rect',{x:x0-1,y:y0-1,width:size+2,height:size+2,fill:'#0c0a0a',stroke:'#3a3533'}));
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
   const val=matrix[r][c];
   let fill,opacity=1;
   if(mode==='mask'){
    if(val){fill='#7FDBFF';opacity=.94;}
    else{
     const near=(r>0&&matrix[r-1][c])||(r<rows-1&&matrix[r+1][c])||(c>0&&matrix[r][c-1])||(c<cols-1&&matrix[r][c+1]);
     fill=near?'#7FDBFF':'#22262b';opacity=near?.2:.55;
    }
   }else{
    fill=COLORS[val]||'#181818';
   }
   svg.append(svgNode('rect',{x:(x0+c*step+.5).toFixed(1),y:(y0+r*step+.5).toFixed(1),width:(step-1).toFixed(1),height:(step-1).toFixed(1),fill,opacity}));
  }
 }

 function hArrow(svg,x1,y,x2,color,label){
  svg.append(svgNode('line',{x1,y1:y,x2:x2-6,y2:y,stroke:color,'stroke-width':1.8}));
  svg.append(svgNode('polygon',{points:`${x2},${y} ${x2-7},${y-4} ${x2-7},${y+4}`,fill:color}));
  if(label)svg.append(svgNode('text',{x:(x1+x2)/2,y:y-9,'text-anchor':'middle',fill:color,class:'wm-arch-code'},label));
 }

 function lossArrow(svg,x,w,yTop,yEnd,text,active){
  const col=active?ACTIVE_LOSS:INACTIVE;
  const bg=active?'#26200d':'#141212';
  const cx=x+w/2;
  svg.append(svgNode('rect',{x,y:yTop,width:w,height:20,rx:2,fill:bg,stroke:col,'stroke-width':active?1.3:1,'stroke-dasharray':active?'':'3 2'}));
  svg.append(svgNode('text',{x:cx,y:yTop+13,'text-anchor':'middle',fill:active?ACTIVE_LOSS:'#6d6661',class:'wm-arch-loss-txt'},text));
  svg.append(svgNode('line',{x1:cx,y1:yTop+20,x2:cx,y2:yEnd-6,stroke:col,'stroke-width':active?1.8:1.2,'stroke-dasharray':active?'':'3 3'}));
  svg.append(svgNode('polygon',{points:`${cx},${yEnd} ${cx-4},${yEnd-7} ${cx+4},${yEnd-7}`,fill:col}));
 }

 function draw(){
  container.replaceChildren();
  const svg=svgNode('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':'Two-tier architecture diagram with colour-coded active forward, supervision loss, and gradient arrows'});
  container.append(svg);
  svg.append(svgNode('rect',{x:0,y:0,width:W,height:H,fill:'#121010',stroke:'#292524'}));

  // ===== ROW 1: ENCODE (y: 14..148) =====
  // Card 1: Input Grid (x: 18..224, w: 206)
  svg.append(svgNode('rect',{x:18,y:14,width:206,height:134,rx:3,fill:'#171414',stroke:'#332f2e'}));
  svg.append(svgNode('text',{x:32,y:32,fill:'#d2cbc5',class:'wm-arch-head-txt'},'INPUT GRID'));
  drawMiniGrid(svg,ex.grid,32,44,88,'grid');
  svg.append(svgNode('text',{x:132,y:64,class:'wm-arch-title'},'100 tokens'));
  svg.append(svgNode('text',{x:132,y:83,fill:'#a8a09a',class:'wm-arch-sub'},'10 × 10 grid'));
  svg.append(svgNode('text',{x:132,y:104,fill:'#a8a09a',class:'wm-arch-sub'},'colour embed'));
  svg.append(svgNode('text',{x:132,y:118,fill:'#a8a09a',class:'wm-arch-sub'},'+ row embed'));
  svg.append(svgNode('text',{x:132,y:132,fill:'#a8a09a',class:'wm-arch-sub'},'+ col embed'));

  svg.append(svgNode('text',{x:236,y:86,'text-anchor':'middle',fill:ACTIVE_FWD,class:'wm-arch-title'},'+'));

  // Card 2: Action Embedding (x: 248..454, w: 206)
  svg.append(svgNode('rect',{x:248,y:14,width:206,height:134,rx:3,fill:'#171414',stroke:'#332f2e'}));
  svg.append(svgNode('text',{x:262,y:32,fill:'#d2cbc5',class:'wm-arch-head-txt'},'ACTION EMBEDDING'));
  if(rep==='compositional'){
   const rows=[
    {y:44,col:'#FFDC00',name:'Colour',dim:'23',ex:'least common'},
    {y:76,col:'#7FDBFF',name:'Mask',dim:'5',ex:'of that colour'},
    {y:108,col:'#FF851B',name:'Edit',dim:'18',ex:'paint red'},
   ];
   for(const r of rows){
    svg.append(svgNode('rect',{x:262,y:r.y,width:178,height:24,rx:2,fill:'#121010',stroke:r.col,'stroke-width':1.2}));
    svg.append(svgNode('rect',{x:262,y:r.y,width:26,height:24,rx:1,fill:r.col,opacity:.18}));
    svg.append(svgNode('text',{x:275,y:r.y+15.5,'text-anchor':'middle',fill:r.col,class:'wm-arch-sub'},r.dim));
    svg.append(svgNode('text',{x:296,y:r.y+15.5,fill:'#eceae8',class:'wm-arch-sub'},r.name));
    svg.append(svgNode('text',{x:432,y:r.y+15.5,'text-anchor':'end',fill:'#8f8883',class:'wm-arch-sub'},r.ex));
   }
  }else{
   svg.append(svgNode('rect',{x:262,y:52,width:178,height:42,rx:2,fill:'rgba(127,219,255,0.06)',stroke:'#7FDBFF','stroke-width':1.3}));
   svg.append(svgNode('text',{x:351,y:71,'text-anchor':'middle',fill:'#7FDBFF',class:'wm-arch-title'},'1 of 2,070 vectors'));
   svg.append(svgNode('text',{x:351,y:87,'text-anchor':'middle',fill:'#9e9792',class:'wm-arch-sub'},'single lookup table'));
   svg.append(svgNode('text',{x:351,y:118,'text-anchor':'middle',fill:'#a8a09a',class:'wm-arch-sub'},'no shared sub-action parts'));
   svg.append(svgNode('text',{x:351,y:133,'text-anchor':'middle',fill:'#a8a09a',class:'wm-arch-sub'},'seen combinations only'));
  }

  // Active forward arrow -> Transformer
  hArrow(svg,454,81,484,ACTIVE_FWD,'');

  // Card 3: 41M Transformer (x: 484..662, w: 178)
  svg.append(svgNode('rect',{x:484,y:14,width:178,height:134,rx:3,fill:'#1a1716',stroke:'#524b47'}));
  svg.append(svgNode('text',{x:573,y:33,'text-anchor':'middle',fill:'#d2cbc5',class:'wm-arch-head-txt'},'TRANSFORMER'));
  svg.append(svgNode('text',{x:573,y:49,'text-anchor':'middle',fill:'#FFDC00',class:'wm-arch-sub'},'41M parameters'));
  for(let i=0;i<4;i++){
   const ly=61+i*20;
   svg.append(svgNode('rect',{x:502,y:ly,width:142,height:14,rx:2,fill:i%2?'#231f1e':'#1d1c1e',stroke:i%2?'#4f463d':'#3c454c'}));
   svg.append(svgNode('text',{x:573,y:ly+10,'text-anchor':'middle',fill:'#a8a09a',class:'wm-arch-sub'},i%2?'feed-forward MLP':'self-attention'));
  }

  // ===== CONNECTOR: TRANSFORMER -> 3 HEADS (active cyan forward trunk, non-crossing) =====
  const cy=164,headY=216;
  svg.append(svgNode('path',{d:`M573,148 L573,${cy} L38,${cy} L38,${headY-6}`,fill:'none',stroke:ACTIVE_FWD,'stroke-width':1.6}));
  svg.append(svgNode('line',{x1:263,y1:cy,x2:263,y2:headY-6,stroke:ACTIVE_FWD,'stroke-width':1.6}));
  svg.append(svgNode('line',{x1:488,y1:cy,x2:488,y2:headY-6,stroke:ACTIVE_FWD,'stroke-width':1.6}));
  for(const ax of [38,263,488]){
   svg.append(svgNode('polygon',{points:`${ax},${headY} ${ax-4},${headY-7} ${ax+4},${headY-7}`,fill:ACTIVE_FWD}));
  }
  svg.append(svgNode('rect',{x:96,y:cy-8,width:146,height:16,rx:2,fill:'#121010'}));
  svg.append(svgNode('text',{x:169,y:cy+3,'text-anchor':'middle',fill:ACTIVE_FWD,class:'wm-arch-sub'},'shared grid features'));

  // ===== SUPERVISION LOSS ARROWS (y: 176..216, right of each cyan drop -> zero crossings) =====
  lossArrow(svg,56,150,176,headY,supervised?'L_colour (active)':'L_colour (off)',supervised);
  lossArrow(svg,281,150,176,headY,supervised?'L_mask (active)':'L_mask (off)',supervised);
  lossArrow(svg,506,150,176,headY,'L_grid (active)',true);

  // ===== ROW 2: STAGED PREDICTION (y: 216..384) =====
  const interStroke=supervised?'#665c28':'#2c2827';
  const interFill=supervised?'#191710':'#141212';
  const interTitle=supervised?'#FFDC00':'#78716c';
  const headH=168;

  // Stage 1: Colour Head (x: 18..212, w: 194)
  svg.append(svgNode('rect',{x:18,y:headY,width:194,height:headH,rx:3,fill:interFill,stroke:interStroke,'stroke-width':supervised?1.5:1}));
  svg.append(svgNode('text',{x:30,y:headY+20,fill:interTitle,class:'wm-arch-head-txt'},'1 · COLOUR HEAD'));
  const probs=[.01,.02,.01,.01,.03,.01,.01,.01,.02,.01];
  probs[act.colour]=.87;
  const bx0=34,byBase=headY+124,barMax=78,bw=12,gap=4.6;
  const stage1G=svgNode('g',{opacity:supervised?1:.6});
  stage1G.append(svgNode('line',{x1:bx0-2,y1:byBase,x2:bx0+10*(bw+gap)-2,y2:byBase,stroke:'#403b39'}));
  probs.forEach((p,ci)=>{
   const bh=Math.max(4,p*barMax),bx=bx0+ci*(bw+gap),by=byBase-bh;
   stage1G.append(svgNode('rect',{x:bx.toFixed(1),y:by.toFixed(1),width:bw,height:bh.toFixed(1),rx:1,fill:COLORS[ci]||'#444',stroke:ci===act.colour?'#fff':'#2b2726','stroke-width':ci===act.colour?1.1:.5}));
   if(ci===act.colour){
    stage1G.append(svgNode('text',{x:(bx+bw/2).toFixed(1),y:(by-5).toFixed(1),'text-anchor':'middle',fill:'#eceae8',class:'wm-arch-sub'},'87%'));
   }
  });
  svg.append(stage1G);
  svg.append(svgNode('text',{x:115,y:headY+144,'text-anchor':'middle',fill:ACTIVE_FWD,class:'wm-arch-code'},'p(colour) ∈ Δ¹⁰'));
  svg.append(svgNode('text',{x:115,y:headY+158,'text-anchor':'middle',fill:'#9e9792',class:'wm-arch-sub'},'10 soft colour probs'));

  // Active forward soft-prob arrow 1 -> 2
  hArrow(svg,212,headY+84,243,ACTIVE_FWD,'p(c)');

  // Stage 2: Selection Head (x: 243..437, w: 194)
  svg.append(svgNode('rect',{x:243,y:headY,width:194,height:headH,rx:3,fill:interFill,stroke:interStroke,'stroke-width':supervised?1.5:1}));
  svg.append(svgNode('text',{x:255,y:headY+20,fill:interTitle,class:'wm-arch-head-txt'},'2 · SELECTION HEAD'));
  const stage2G=svgNode('g',{opacity:supervised?1:.6});
  drawMiniGrid(stage2G,act.mask,272,headY+36,86,'mask');
  for(let k=0;k<8;k++){
   stage2G.append(svgNode('rect',{x:372,y:headY+38+k*10.5,width:8,height:8.5,fill:'#7FDBFF',opacity:.94-k*.11}));
  }
  stage2G.append(svgNode('text',{x:386,y:headY+45,fill:'#a8a09a',class:'wm-arch-sub'},'1.0'));
  stage2G.append(svgNode('text',{x:386,y:headY+120,fill:'#a8a09a',class:'wm-arch-sub'},'0.0'));
  svg.append(stage2G);
  svg.append(svgNode('text',{x:340,y:headY+144,'text-anchor':'middle',fill:ACTIVE_FWD,class:'wm-arch-code'},'p(mask) ∈ [0,1]¹⁰⁰'));
  svg.append(svgNode('text',{x:340,y:headY+158,'text-anchor':'middle',fill:'#9e9792',class:'wm-arch-sub'},'conditioned on soft p(c)'));

  // Active forward soft-prob arrow 2 -> 3
  hArrow(svg,437,headY+84,468,ACTIVE_FWD,'p(m)');

  // Stage 3: Next-Grid Head (x: 468..662, w: 194) — always active!
  svg.append(svgNode('rect',{x:468,y:headY,width:194,height:headH,rx:3,fill:'#1e1a0e',stroke:ACTIVE_LOSS,'stroke-width':1.5}));
  svg.append(svgNode('text',{x:480,y:headY+20,fill:ACTIVE_LOSS,class:'wm-arch-head-txt'},'3 · NEXT-GRID HEAD'));
  drawMiniGrid(svg,act.next,522,headY+36,86,'grid');
  svg.append(svgNode('text',{x:565,y:headY+144,'text-anchor':'middle',fill:ACTIVE_LOSS,class:'wm-arch-code'},'10 × 10 colour logits'));
  svg.append(svgNode('text',{x:565,y:headY+158,'text-anchor':'middle',fill:'#9e9792',class:'wm-arch-sub'},'conditioned on soft p(m)'));

  // ===== ROW 3: DIFFERENTIABLE GRADIENT RAIL (y: 384..422) — always active =====
  const gy=408;
  svg.append(svgNode('path',{d:`M565,${headY+headH} L565,${gy} L115,${gy} L115,${headY+headH+5}`,fill:'none',stroke:ACTIVE_GRAD,'stroke-width':1.8}));
  svg.append(svgNode('polygon',{points:`115,${headY+headH} 110.5,${headY+headH+8} 119.5,${headY+headH+8}`,fill:ACTIVE_GRAD}));
  svg.append(svgNode('line',{x1:340,y1:gy,x2:340,y2:headY+headH+5,stroke:ACTIVE_GRAD,'stroke-width':1.8}));
  svg.append(svgNode('polygon',{points:`340,${headY+headH} 335.5,${headY+headH+8} 344.5,${headY+headH+8}`,fill:ACTIVE_GRAD}));
  svg.append(svgNode('rect',{x:176,y:gy-10,width:328,height:20,rx:2,fill:'#121010'}));
  svg.append(svgNode('text',{x:340,y:gy+3.5,'text-anchor':'middle',fill:ACTIVE_GRAD,class:'wm-arch-sub'},'gradients flow back through soft probabilities'));

  // ===== ARROW LEGEND (y: 444) =====
  const ly=444;
  const legendItems=[
   {x:28,col:ACTIVE_FWD,dash:'',label:'active forward'},
   {x:184,col:ACTIVE_LOSS,dash:'',label:'active loss'},
   {x:324,col:INACTIVE,dash:'3 3',label:'inactive loss'},
   {x:476,col:ACTIVE_GRAD,dash:'',label:'soft-prob gradients'},
  ];
  for(const it of legendItems){
   svg.append(svgNode('line',{x1:it.x,x2:it.x+20,y1:ly-3,y2:ly-3,stroke:it.col,'stroke-width':1.8,'stroke-dasharray':it.dash}));
   svg.append(svgNode('polygon',{points:`${it.x+23},${ly-3} ${it.x+18},${ly-6} ${it.x+18},${ly}`,fill:it.col}));
   svg.append(svgNode('text',{x:it.x+30,y:ly,fill:'#9e9792',class:'wm-arch-sub'},it.label));
  }

  const supText=supervised?'All three supervision losses (yellow) are active: colour, mask, and exact next grid.':
   'Intermediate losses (L_colour, L_mask) are turned off (dashed grey); only L_grid trains the chain via soft-probability gradients.';
  const repText=rep==='compositional'?'Action input combines three learned part vectors (23 colour selections, 5 selections, 18 transforms).':
   'Action input looks up one holistic vector out of 2,070.';
  $('arch-foot').textContent=`Example: “${act.text}” on ARC task ${ex.task}. ${supText} ${repText}`;
 }

 supBtns.forEach(b=>b.addEventListener('click',()=>{
  supervised=b.dataset.archSup==='1';
  supBtns.forEach(x=>x.classList.toggle('is-active',x===b));
  draw();
 }));
 repBtns.forEach(b=>b.addEventListener('click',()=>{
  rep=b.dataset.archRep;
  repBtns.forEach(x=>x.classList.toggle('is-active',x===b));
  draw();
 }));
 draw();
}

function endAccuracy(data){
 const table=$('end-accuracy-table');if(!table)return;
 const q=data.question_a;
 const cols=[
  {key:'random',label:'Random'},
  {key:'rearc',label:'re-ARC'},
  {key:'arc_train',label:'ARC-1 train'},
  {key:'arc_eval',label:'ARC-1 eval'},
  {key:'heldout',label:'Held-out eval'},
 ];
 const rows=q.cells.map(cell=>{
  const runs=seedsOf(q.end,cell,q.seeds);
  const vals={
   random:mean(runs.map(r=>r.random.changing)),
   rearc:mean(runs.map(r=>r.rearc.changing)),
   arc_train:mean(runs.map(r=>r.arc_train.changing)),
   arc_eval:mean(runs.map(r=>r.arc_eval.changing)),
   heldout:runs[0].arc_eval.heldout_changing==null?null:mean(runs.map(r=>r.arc_eval.heldout_changing)),
  };
  return {cell,style:CELL_STYLE[cell],vals};
 });
 const best={};
 for(const c of cols){
  const valid=rows.map(r=>r.vals[c.key]).filter(v=>v!=null);
  best[c.key]=Math.max(...valid);
 }
 table.replaceChildren();
 const thead=el('thead'),hr=el('tr');
 hr.append(el('th',null,'Scenario'));
 for(const c of cols)hr.append(el('th',null,c.label));
 thead.append(hr);table.append(thead);
 const tbody=el('tbody');
 for(const row of rows){
  const tr=el('tr'),first=el('td'),wrap=el('span','wm-table-scenario');
  const sw=svgNode('svg',{width:24,height:10,'aria-hidden':'true'});
  sw.append(svgNode('line',{x1:1,x2:23,y1:5,y2:5,stroke:row.style.color,'stroke-width':2.5,'stroke-dasharray':row.style.dash}));
  wrap.append(sw,el('span',null,row.style.label));first.append(wrap);tr.append(first);
  for(const c of cols){
   const v=row.vals[c.key];
   const td=v==null?el('td','wm-na','—'):el('td',Math.abs(v-best[c.key])<0.0005?'wm-best':null,percent(v,2));
   td.setAttribute('data-label',c.label);
   tr.append(td);
  }
  tbody.append(tr);
 }
 table.append(tbody);
 const allChanging=Object.values(q.end).flatMap(r=>Object.values(r).map(v=>v.changing));
 $('end-accuracy-foot').textContent=`Test split, exact next grid on steps that change the grid (mean of two seeds). Across all eight individual runs and four test sets, accuracy ranges from ${percent(Math.min(...allChanging),1)} to ${percent(Math.max(...allChanging),1)}.`;
}

function latentSearch(){
 const container=$('latent-chart');if(!container)return;
 const buttons=[...document.querySelectorAll('.wm-stage-btn')];
 let stage=2;
 const W=680,H=270;
 const peaks=[{x:220,y:102,r:[24,52,84,120]},{x:492,y:146,r:[22,48,78,112]}];
 const discrete=[
  [70,62],[98,125],[84,195],[128,228],[146,84],[164,148],[188,205],[206,96],[226,114],[248,68],
  [264,158],[285,222],[306,96],[322,170],[342,60],[354,132],[368,214],[396,86],[412,162],[424,228],
  [448,112],[466,184],[484,140],[504,158],[518,92],[538,196],[566,124],[588,72],[602,174],[618,220],
  [124,42],[276,42],[442,52],[556,50],[178,242],[338,244],[488,236],[614,116],
 ];
 const trajectories=[
  {pts:[[108,184],[144,158],[178,132],[201,107]],snap:7},
  {pts:[[166,226],[184,190],[204,152],[222,124]],snap:8},
  {pts:[[292,58],[270,74],[248,92],[232,107]],snap:8},
  {pts:[[312,188],[282,166],[255,142],[236,122]],snap:8},
  {pts:[[382,78],[416,96],[448,118],[474,136]],snap:22},
  {pts:[[396,210],[432,192],[464,174],[494,162]],snap:23},
  {pts:[[586,98],[558,114],[532,130],[512,148]],snap:23},
  {pts:[[584,218],[554,198],[528,178],[509,165]],snap:23},
 ];
 const footText=[
  'Stage 1: Sample n random starting vectors z₀ in the continuous variational action space.',
  'Stage 2: Follow the gradient of the predicted reward head uphill from each starting point (z₀ → zₜ).',
  'Stage 3: Snap each continuous endpoint zₜ to its nearest discrete real action vector to form the candidate shortlist.',
 ];
 function draw(){
  container.replaceChildren();
  const svg=svgNode('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':'Schematic of gradient ascent in continuous action space followed by snapping to nearest discrete actions'});
  container.append(svg);
  svg.append(svgNode('rect',{x:0,y:0,width:W,height:H,fill:'#121010',stroke:'#292524'}));
  for(const pk of peaks){
   pk.r.forEach((rad,i)=>{
    svg.append(svgNode('ellipse',{cx:pk.x,cy:pk.y,rx:rad*1.28,ry:rad*.84,fill:i===0?'rgba(255,220,0,0.10)':'none',stroke:i===0?'rgba(255,220,0,0.45)':'rgba(255,133,27,0.18)','stroke-width':i===0?1.3:1}));
   });
   svg.append(svgNode('text',{x:pk.x,y:pk.y-pk.r[1]*.88-6,'text-anchor':'middle',class:'wm-latent-peak'},'high predicted reward'));
  }
  const snappedSet=new Set(stage>=2?trajectories.map(t=>t.snap):[]);
  discrete.forEach(([x,y],idx)=>{
   const hit=snappedSet.has(idx);
   if(hit)svg.append(svgNode('circle',{cx:x,cy:y,r:9,fill:'rgba(255,220,0,0.16)',stroke:'#FFDC00','stroke-width':1.4}));
   svg.append(svgNode('circle',{cx:x,cy:y,r:hit?4.4:3,fill:hit?'#FFDC00':'#596f78',opacity:hit?1:.75}));
  });
  for(const tr of trajectories){
   const start=tr.pts[0],end=tr.pts.at(-1),target=discrete[tr.snap];
   if(stage>=1){
    const d=tr.pts.map((p,i)=>`${i?'L':'M'}${p[0]},${p[1]}`).join(' ');
    svg.append(svgNode('path',{d,fill:'none',stroke:'#FF851B','stroke-width':1.8,opacity:.9}));
    tr.pts.slice(1,-1).forEach(([px,py])=>svg.append(svgNode('circle',{cx:px,cy:py,r:1.9,fill:'#FF851B'})));
    svg.append(svgNode('circle',{cx:end[0],cy:end[1],r:3.2,fill:'#FF851B'}));
   }
   if(stage>=2){
    svg.append(svgNode('line',{x1:end[0],y1:end[1],x2:target[0],y2:target[1],stroke:'#FFDC00','stroke-width':1.5,'stroke-dasharray':'3 3'}));
   }
   svg.append(svgNode('circle',{cx:start[0],cy:start[1],r:4,fill:'#121010',stroke:'#e3e1df','stroke-width':1.6}));
  }
  const lx=18,ly=H-14;
  svg.append(svgNode('circle',{cx:lx+4,cy:ly-3,r:3.5,fill:'#121010',stroke:'#e3e1df','stroke-width':1.4}));
  svg.append(svgNode('text',{x:lx+14,y:ly,class:'wm-latent-label'},'random start z₀'));
  svg.append(svgNode('circle',{cx:lx+142,cy:ly-3,r:3,fill:'#596f78'}));
  svg.append(svgNode('text',{x:lx+152,y:ly,class:'wm-latent-label'},'discrete action'));
  svg.append(svgNode('line',{x1:lx+264,x2:lx+284,y1:ly-3,y2:ly-3,stroke:'#FF851B','stroke-width':2}));
  svg.append(svgNode('text',{x:lx+292,y:ly,class:'wm-latent-label'},'gradient step'));
  svg.append(svgNode('circle',{cx:lx+402,cy:ly-3,r:4,fill:'#FFDC00'}));
  svg.append(svgNode('text',{x:lx+412,y:ly,class:'wm-latent-label'},'snapped candidate'));
  $('latent-foot').textContent=footText[stage];
 }
 buttons.forEach(btn=>btn.addEventListener('click',()=>{
  stage=+btn.dataset.stage;
  buttons.forEach(b=>b.classList.toggle('is-active',b===btn));
  draw();
 }));
 draw();
}

function learningCurves(data){
 const q=data.question_a,labels=['50k','200k','1M','5M','20M','end'];
 const series=q.cells.map(cell=>{
  const runs=seedsOf(q.curve,cell,q.seeds),style=CELL_STYLE[cell];
  const values=runs.map(r=>[...r.points,r.end]);
  return {color:style.color,dash:style.dash,points:labels.map((_,i)=>[i,mean(values.map(v=>v[i]))]),dots:values.flatMap(v=>v.map((value,i)=>[i,value]))};
 });
 const first=q.curve[`${q.cells[0]}_seed0`];
 const draw=()=>lineChart($('curve-chart'),{series,xs:labels.map((_,i)=>i),xLabels:labels.map((l,i)=>[i,l]),yMin:.2,yMax:1,steps:4,yLabel:'Exact next grid',xLabel:'Training steps seen',reference:{value:first.copy,label:`Copying the input: ${percent(first.copy)}`}});
 legend($('curve-legend'),q.cells);draw();addEventListener('resize',debounce(draw));
 $('curve-foot').textContent=`${SPLIT[first.split]}, real ARC grids of held-out ARC-1 training tasks. Dots are single seeds. “End” is the best checkpoint of 30 passes over the data.`;
}

function rollouts(data){
 const q=data.question_a;
 const series=q.cells.map(cell=>{
  const runs=seedsOf(q.deep,cell,q.seeds),style=CELL_STYLE[cell];
  return {color:style.color,dash:style.dash,points:runs[0].open_exact.map((_,i)=>[i+1,mean(runs.map(r=>r.open_exact[i]))])};
 });
 const horizon=q.deep[`${q.cells[0]}_seed0`].open_exact.length;
 const draw=()=>lineChart($('rollout-chart'),{series,xs:[1,horizon],xLabels:[1,10,20,30,40,50].filter(v=>v<=horizon).map(v=>[v,String(v)]),yMin:.5,yMax:1,yLabel:'Grid still exact',xLabel:'Actions applied'});
 legend($('rollout-legend'),q.cells);draw();addEventListener('resize',debounce(draw));
 $('rollout-foot').textContent=`${SPLIT[q.deep[`${q.cells[0]}_seed0`].split]}, random start grids.`;
}

function search(data){
 const g=data.gate,arms=g.arms;
 const rows=[
  {key:'floor',label:'16 random actions',color:'#8a8480'},
  {key:'gradient/r16/s5',label:'Gradient on predicted reward, 5 steps',color:'#FFDC00'},
  {key:'gradient/r16/s20',label:'Gradient on predicted reward, 20 steps',color:'#FFDC00'},
  {key:'control/r16/s5',label:'Gradient on matching the examples, 5 steps',color:'#FF851B'},
  {key:'control/r16/s20',label:'Gradient on matching the examples, 20 steps',color:'#FF851B'},
  {key:'scored',label:'Score all 2,070 actions',color:'#7FDBFF'},
 ];
 function draw(){
  const container=$('search-chart');container.replaceChildren();
  const width=Math.max(280,container.clientWidth),narrow=width<640,label=narrow?0:300,right=narrow?108:120,bar=narrow?16:20,gap=narrow?34:16,top=10;
  const rowH=bar+gap,height=top+rows.length*rowH+28,plotW=width-label-right;
  const svg=svgNode('svg',{viewBox:`0 0 ${width} ${height}`,role:'img','aria-label':'Share of the five best next grids among 16 candidates, by method'});container.append(svg);
  const x=v=>label+v*plotW;
  for(const v of [0,.25,.5,.75,1]){svg.append(svgNode('line',{x1:x(v),x2:x(v),y1:top,y2:height-26,class:'grid-line'}),svgNode('text',{x:x(v),y:height-8,'text-anchor':'middle'},number(v,2)));}
  rows.forEach((row,i)=>{
   const arm=arms[row.key],y0=top+i*rowH+(narrow?16:0);
   if(narrow)svg.append(svgNode('text',{x:label,y:y0-5,class:'wm-bar-label'},row.label));
   else svg.append(svgNode('text',{x:label-12,y:y0+bar*.72,'text-anchor':'end',class:'wm-bar-label'},row.label));
   svg.append(svgNode('rect',{x:label,y:y0,width:Math.max(1,arm.recall*plotW),height:bar,fill:row.color}));
   const time=arm.gpu_seconds==null?'':` · ${number(arm.gpu_seconds,3)} s`;
   svg.append(svgNode('text',{x:x(arm.recall)+8,y:y0+bar*.72,class:'wm-bar-value'},`${number(arm.recall,3)}${time}`));
  });
  svg.append(svgNode('line',{x1:x(arms.floor.recall),x2:x(arms.floor.recall),y1:top,y2:height-26,stroke:'#e3e1df','stroke-dasharray':'4 4','stroke-width':1.2}));
 }
 draw();addEventListener('resize',debounce(draw));
 $('search-foot').textContent=`${SPLIT[g.split]}: ${number(g.nodes)} grids from ${number(g.puzzles)} puzzles. Times are GPU seconds per grid on an ${g.gpu}; the interpreter takes ${number(g.environment_seconds,4)} s per grid on ${g.environment_workers} CPU cores.`;
}

function debounce(fn){let timer;return()=>{clearTimeout(timer);timer=setTimeout(fn,120);};}
function reading(){const update=()=>{const height=document.documentElement.scrollHeight-innerHeight;$('reading-progress').style.width=`${height?scrollY/height*100:0}%`;};addEventListener('scroll',update,{passive:true});update();}

async function start(){
 reading();hero();
 try{
  const response=await fetch('data/world_model.json');if(!response.ok)throw new Error(`world_model: ${response.status}`);
  const data=await response.json();
  actionChain(data);architecture(data);endAccuracy(data);learningCurves(data);rollouts(data);latentSearch();search(data);
  $('load-status').classList.add('done');
 }catch(error){$('load-status').textContent=`The essay is available, but the figures could not load: ${error.message}`;console.error(error);}
}
start();
