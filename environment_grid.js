const neighbours=[[1,0],[-1,0],[0,1],[0,-1]];

export function findFigures(grid){
 const seen=new Set(),figures=[];
 for(let y=0;y<grid.length;y++)for(let x=0;x<grid[y].length;x++){
  const colour=grid[y][x],key=`${x},${y}`;
  if(!colour||seen.has(key))continue;
  const cells=[],pending=[[x,y]];seen.add(key);
  while(pending.length){
   const [cx,cy]=pending.pop();cells.push([cx,cy]);
   for(const [dx,dy] of neighbours){
    const nx=cx+dx,ny=cy+dy,next=`${nx},${ny}`;
    if(grid[ny]?.[nx]===colour&&!seen.has(next)){seen.add(next);pending.push([nx,ny]);}
   }
  }
  figures.push({colour,cells});
 }
 return figures;
}
function relocate(grid,figure,destination){
 const selected=new Set(figure.cells.map(([x,y])=>`${x},${y}`));
 if(destination.some(([x,y])=>y<0||y>=grid.length||x<0||x>=grid[y].length||(grid[y][x]&&!selected.has(`${x},${y}`))))return null;
 const result=grid.map(row=>row.slice());
 for(const [x,y] of figure.cells)result[y][x]=0;
 for(const [x,y] of destination)result[y][x]=figure.colour;
 return result.some((row,y)=>row.some((value,x)=>value!==grid[y][x]))?result:null;
}
function outcomes(grid,figure,action){
 if(action==='colour')return [1,2,3,4].filter(colour=>colour!==figure.colour).map(colour=>{
  const result=grid.map(row=>row.slice());for(const [x,y] of figure.cells)result[y][x]=colour;return result;
 });
 if(action==='move')return neighbours.map(([dx,dy])=>relocate(grid,figure,figure.cells.map(([x,y])=>[x+dx,y+dy]))).filter(Boolean);
 if(action==='rotate'){
  const left=Math.min(...figure.cells.map(([x])=>x)),top=Math.min(...figure.cells.map(([,y])=>y));
  const height=Math.max(...figure.cells.map(([,y])=>y))-top+1;
  return [relocate(grid,figure,figure.cells.map(([x,y])=>[left+height-1-(y-top),top+x-left]))].filter(Boolean);
 }
 return [];
}
export function planAction(grid,action,random=Math.random){
 const candidates=findFigures(grid).map(figure=>({figure,results:outcomes(grid,figure,action)})).filter(candidate=>candidate.results.length);
 if(!candidates.length)return null;
 const chosen=candidates[Math.floor(random()*candidates.length)];
 return {figure:chosen.figure,grid:chosen.results[Math.floor(random()*chosen.results.length)]};
}
