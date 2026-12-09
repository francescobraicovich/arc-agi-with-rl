import {createEnvironmentScene,drawAgent} from './environment_animation.js';

const loop=document.querySelector('#hero-art');
for(const canvas of document.querySelectorAll('.chapter-home canvas, .rl-agent canvas')){
 drawAgent(canvas.getContext('2d'),2,1);
}

const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const render=createEnvironmentScene(loop,reducedMotion);
const environment=loop.querySelector('.rl-environment canvas').getContext('2d');
let previous=-50;
let phase=0;
function animate(time){
 if(time-previous>=50){
  if(!reducedMotion.matches)phase+=Math.min((time-previous)/1000,.1);
  previous=time;
  render(environment,phase);
 }
 requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
