import { createWorld } from './world.js';

export function stageShot(name, seed = 1) {
  const scene = name === 'play' || name === 'start' ? 'cover' : name;
  const world = createWorld(seed), state = world.state;
  state.screen = scene === 'chart' ? 'board' : scene === 'manifest' ? 'manifest' : scene === 'end' ? 'end' : 'play';
  if (scene === 'cover') {
    const beacon = state.map.hulks[0];
    state.coverShot = true;
    state.elapsed = 90; state.sol = 2;
    state.ship.x = beacon.x - 330; state.ship.y = beacon.y + 70;
    state.ship.fuel = 41.2; state.ship.angle = Math.atan2(state.map.anchor.y - state.ship.y, state.map.anchor.x - state.ship.x);
    state.ship.thrusting = true;
    state.tow = beacon; beacon.state = 'towed'; state.towed = 1;
    state.target = { x:state.map.anchor.x, y:state.map.anchor.y, name:'ANCHOR' };
    state.flareIn = 47; state.log.unshift('SOL 2 TOWED ASHLIGHT +41 SOULS −2.1 t FUEL');
  } else if (scene === 'manifest') {
    state.ship.fuel = 38.6;
    for (let i = 1; i <= 2; i += 1) { const rescued = state.map.hulks[i]; rescued.state = 'rescued'; state.souls += rescued.crew; rescued.crew = 0; state.rescued += 1; state.towed += 1; }
    for (let i = 3; i <= 4; i += 1) { const stripped = state.map.hulks[i]; stripped.state = 'stripped'; stripped.crew = 0; state.stripped += 1; state.lost += 1; state.credits += stripped.salvage; }
    state.tow = state.map.hulks[0]; state.tow.state = 'towed'; state.towed += 1;
    state.tow.x = state.ship.x - 110; state.tow.y = state.ship.y; state.tow.vx = 0; state.tow.vy = 0;
  } else if (scene === 'end') {
    state.elapsed = 675; state.sol = 9; state.ended = true; state.endReason = 'SOL 9 COMPLETE';
    state.souls = 187; state.rescued = 11; state.towed = 11; state.stripped = 1;
    for (let i = 0; i < 11; i += 1) { state.map.hulks[i].state = 'rescued'; state.map.hulks[i].crew = 0; }
    const stripped = state.map.hulks[11]; stripped.state = 'stripped'; stripped.crew = 0;
    state.credits = stripped.salvage; state.lost = 1;
    state.log.unshift('SOL 9 SOLACE DELIVERED · SECTOR CLEAR');
    state.log.unshift('SOL 8 QUIETUS STRIPPED +SALVAGE');
    state.log.unshift('SOL 7 187 SOULS HOME · 11 HULKS');
  }
  return world;
}
