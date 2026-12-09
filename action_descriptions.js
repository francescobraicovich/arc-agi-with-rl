const selectionNames={
 select_adjacent_to_color:'Select cells next to the chosen colour',
 select_all_grid:'Select the whole grid',
 select_color:'Select all cells of the chosen colour',
 select_connected_shapes:'Select each connected shape of the chosen colour',
 select_connected_shapes_diag:'Select each connected shape of the chosen colour, including diagonal connections',
 select_inner_border:'Select the inside border of shapes of the chosen colour',
 select_inner_border_diag:'Select the inside border of shapes of the chosen colour, including diagonal connections',
 select_outer_border:'Select the outside border of shapes of the chosen colour',
 select_outer_border_diag:'Select the outside border of shapes of the chosen colour, including diagonal connections'
};
const transformationNames={
 copy_paste:'Copy the selected cells',
 copy_paste_horizontally:'Repeat the selected cells horizontally',
 copy_paste_vertically:'Repeat the selected cells vertically',
 copy_sum:'Copy the selected cells',
 crop:'Crop to the rectangle around the selected cells',
 cut_paste:'Move the selected cells',
 cut_sum:'Move the selected cells',
 delete:'Replace the selected cells with black',
 down_gravity:'Move each selected cell down until blocked',
 duplicate_horizontally:'Extend the grid horizontally and duplicate the selection',
 duplicate_vertically:'Extend the grid vertically and duplicate the selection'
};
function rankedColour(rank){return rank===0?'the most common colour':rank===9?'the least common colour':`colour at frequency rank ${rank+1}`;}
export function describeComponent(component){
 const {name,parameters:p={}}=component;
 if(name==='rankcolor')return `Select ${rankedColour(p.rank)}`;
 if(name==='color')return `Recolour the selected cells using ${rankedColour(p.param)}`;
 if(selectionNames[name])return selectionNames[name]+(p.points_of_contact?` with exactly ${p.points_of_contact} neighbouring cell${p.points_of_contact===1?'':'s'} of that colour`:'');
 if(transformationNames[name]){
  const shifts=[];
  if(p.shift_x)shifts.push(`${Math.abs(p.shift_x)} cell${Math.abs(p.shift_x)===1?'':'s'} ${p.shift_x>0?'right':'left'}`);
  if(p.shift_y)shifts.push(`${Math.abs(p.shift_y)} cell${Math.abs(p.shift_y)===1?'':'s'} ${p.shift_y>0?'down':'up'}`);
  return transformationNames[name]+(shifts.length?` ${shifts.join(' and ')}`:'')+(['copy_sum','cut_sum'].includes(name)?', adding overlapping colour values modulo 10':'');
 }
 return name.replaceAll('_',' ');
}
export const describeAction=action=>action.components.map(describeComponent).join(' → ');
