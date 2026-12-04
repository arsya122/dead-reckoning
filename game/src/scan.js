export function addScan(state) { if(state.scan||state.ship.fuel<.5)return; state.ship.fuel-=.5;state.scan={radius:0};state.lastEvent='scan'; }
export function tickScan(state,dt,say) {
  if(!state.scan)return; state.scan.radius+=(state.ship.upgrades.scanner?930:620)*dt;
  const hit=state.map.hulks.find(h=>h.state==='lost'&&!h.scanned&&Math.abs(Math.hypot(h.x-state.ship.x,h.y-state.ship.y)-state.scan.radius)<14);
  if(hit){hit.scanned=true;say(`${hit.name} · ${hit.crew} SOULS · LIFE SUPPORT ${Math.ceil(hit.life/75)} SOL · ${hit.mass} T — TOW OR STRIP?`);state.lastEvent='discovery';}
  if(state.scan.radius> (state.ship.upgrades.scanner?1650:1100))state.scan=null;
}
