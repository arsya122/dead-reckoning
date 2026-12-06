import { STEP } from './config.js';
import { createWorld } from './world.js';
import { installInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createFeel } from './feel.js';
const canvas=document.querySelector('canvas'), renderer=createRenderer(canvas), params=new URLSearchParams(location.search);
const seed=params.get('seed')||'1', shot=params.get('shot'); let world=shot?stageShot(shot,seed):createWorld(seed);const input=installInput(canvas), feel=createFeel();let screen=shot?world.state.screen:'title';world.state.screen=screen;
window.__start=()=>{if(screen==='title'||screen==='end'){world=createWorld(seed);screen='play';world.state.screen=screen;}};
let acc=0,last=performance.now();addEventListener('keydown',e=>{if(e.code==='Enter')window.__start();if(e.code==='KeyM'){screen=screen==='board'?'play':'board';}if(e.code==='KeyC'){screen=screen==='manifest'?'play':'manifest';}if(e.code==='Escape'||e.code==='KeyP')world.state.paused=!world.state.paused;if(screen==='surface'&&/^Digit[1-3]$/.test(e.code)){const rover={Digit1:'MULE',Digit2:'SKIFF',Digit3:'DART'}[e.code];world.selectRover(rover);}if(screen==='manifest'&&/^Digit[1-4]$/.test(e.code)){const key={Digit1:'tank',Digit2:'scanner',Digit3:'thrusters',Digit4:'winch'}[e.code];world.purchaseUpgrade(key);}});
canvas.addEventListener('pointermove',e=>{if(screen!=='play')return;const r=canvas.getBoundingClientRect();world.state.target={x:world.state.ship.x+(e.clientX-r.left-r.width/2),y:world.state.ship.y+(e.clientY-r.top-r.height/2)};});
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.25,(now-last)/1000);last=now;feel.update(dt);if(!shot&&(screen==='play'||screen==='surface')){if(!feel.stopped)acc+=dt;while(acc>=STEP&&!feel.stopped){world.step(STEP,input);acc-=STEP;if(world.state.surface)screen='surface';else if(screen==='surface')screen='play';if(world.state.lastEvent)feel.trigger(world.state.lastEvent);}}else acc=0;if(world.state.ended&&!shot)screen='end';renderer.draw(world.state,screen,feel.shake());if(shot&&!window.__shotReady)window.__shotReady=true;}
requestAnimationFrame(frame);
