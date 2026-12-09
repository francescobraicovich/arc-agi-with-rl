export const COLORS=['#000000','#0074D9','#FF4136','#2ECC40','#FFDC00','#AAAAAA','#F012BE','#FF851B','#7FDBFF','#870C25'];
export const COLOR_NAMES=['black','blue','red','green','yellow','grey','magenta','orange','cyan','brown'];
export const clone=grid=>grid.map(row=>row.slice());
export const equal=(a,b)=>a.length===b.length&&a[0]?.length===b[0]?.length&&a.every((row,r)=>row.every((value,c)=>value===b[r][c]));
export const rotateLeft=grid=>grid[0].map((_,c)=>grid.map(row=>row[grid[0].length-1-c]));
export const rotateRight=grid=>grid[0].map((_,c)=>grid.map(row=>row[c]).reverse());
export const mirror=grid=>grid.map(row=>row.slice().reverse());
export const rotate180=grid=>grid.slice().reverse().map(row=>row.slice().reverse());
export function rotationDistance(current,target){
 if(equal(current,target))return 0;
 if(equal(rotateLeft(current),target)||equal(rotateRight(current),target))return 1;
 return equal(rotate180(current),target)?2:Infinity;
}
export function transferResult(task,operation){
 const demonstrations=task.train.map(example=>({
  input:clone(example.input),
  output:clone(example.output),
  matches:equal(operation(example.input),example.output)
 }));
 return{
  demonstrations,
  matches:demonstrations.filter(example=>example.matches).length,
  unseen:{input:clone(task.input),output:operation(task.input)}
 };
}
export function overlap(grid,target){
 const h=grid.length,w=grid[0].length,H=target.length,W=target[0].length;
 if(h===H&&w===W)return grid.reduce((sum,row,r)=>sum+row.filter((v,c)=>v===target[r][c]).length,0)/(H*W);
 let best=0;
 for(let dr=1-H;dr<h;dr++)for(let dc=1-W;dc<w;dc++){
  let matches=0;
  for(let r=0;r<h;r++)for(let c=0;c<w;c++)if(r-dr>=0&&r-dr<H&&c-dc>=0&&c-dc<W&&grid[r][c]===target[r-dr][c-dc])matches++;
  best=Math.max(best,matches);
 }
 return best/(H*W);
}
export function reward(before,after,target){
 const solved=equal(after,target),previous=overlap(before,target),current=overlap(after,target);
 if(solved&&equal(before,after))return{previous,current,gain:0,cost:0,bonus:25,total:25,solved};
 const gain=50*(current-previous),cost=1+Number(after.length!==target.length||after[0].length!==target[0].length),bonus=solved?25:0;
 return{previous,current,gain,cost,bonus,total:gain-cost+bonus,solved};
}
export function wilson(successes,total){
 const z=1.96,p=successes/total,d=1+z*z/total,center=(p+z*z/(2*total))/d,margin=z*Math.sqrt(p*(1-p)/total+z*z/(4*total*total))/d;
 return[Math.max(0,center-margin),Math.min(1,center+margin)];
}
export function nearest(query,embeddings,k){
 return embeddings.map((vector,index)=>({index,distance:Math.sqrt(vector.reduce((sum,v,j)=>sum+(v-query[j])**2,0))})).sort((a,b)=>a.distance-b.distance||a.index-b.index).slice(0,k);
}
export function poisson(rate,minimum=2,maximum=10){
 let factorial=1,weights=[];
 for(let depth=0;depth<=maximum;depth++){
  if(depth>0)factorial*=depth;
  if(depth>=minimum)weights.push({depth,probability:Math.exp(-rate)*rate**depth/factorial});
 }
 const total=weights.reduce((sum,x)=>sum+x.probability,0);
 return weights.map(x=>({...x,probability:x.probability/total}));
}
