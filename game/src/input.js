const down=new Set();
const pressed=new Set();
function take(code){if(!pressed.has(code))return false;pressed.delete(code);return true;}
export function installInput(canvas){
  addEventListener('keydown',e=>{if(!down.has(e.code))pressed.add(e.code);down.add(e.code);if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();});
  addEventListener('keyup',e=>down.delete(e.code));
  canvas.addEventListener('pointerdown',()=>{if(window.__start)window.__start();});
  return {get turn(){return (down.has('KeyD')||down.has('ArrowRight')?1:0)-(down.has('KeyA')||down.has('ArrowLeft')?1:0)}, get drive(){return (down.has('KeyD')||down.has('ArrowRight')?1:0)-(down.has('KeyA')||down.has('ArrowLeft')?1:0)}, get thrust(){return down.has('KeyW')||down.has('ArrowUp')},get reverse(){return down.has('KeyS')||down.has('ArrowDown')},get scan(){return take('Space')},get grapple(){return take('KeyE')},get dig(){return take('KeyE')},get land(){return take('KeyF')},get lift(){return take('KeyF')},get strip(){return take('KeyQ')},get cut(){return take('KeyX')}};
}
