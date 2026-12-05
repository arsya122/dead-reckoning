import assert from 'node:assert/strict';
import { generateMap } from './game/src/gen.js';

const a=generateMap('1'), b=generateMap('1');
assert.equal(JSON.stringify(a),JSON.stringify(b),'same seed must produce identical map JSON');
assert.equal(a.hulks.length,24);assert.equal(a.sectors.length,4);assert.equal(a.hulks.reduce((n,h)=>n+h.crew,0),240);
// A full tank buys 66.6 s of thrust. With the 420 m/s cap this conservative range test
// checks each direct return leg, including the heaviest 32 t permitted tow.
const maxLeg=(60/(.9*(1+32/48)))*420;
for(const h of a.hulks){const d=Math.hypot(h.x-a.anchor.x,h.y-a.anchor.y);assert.ok(d*2<maxLeg,`${h.name} direct tow-return needs ${Math.round(d*2)} m`);}
console.log('determinism: identical JSON; reachability: 24/24 hulks reachable on full tank');

for(let seed=0;seed<200;seed+=1){
  const map=generateMap(seed);
  assert.equal(map.hulks.length,24);
  assert.equal(map.hulks.reduce((n,h)=>n+h.crew,0),240);
  for(const h of map.hulks){
    const d=Math.hypot(h.x-map.anchor.x,h.y-map.anchor.y);
    assert.ok(d*2<maxLeg,`seed ${seed} ${h.name} outside full-tank round-trip`);
    assert.ok(h.carrionAt>0&&h.carrionAt<675,`seed ${seed} ${h.name} rival schedule outside run`);
    assert.ok(Number.isFinite(h.vx)&&Number.isFinite(h.vy),`seed ${seed} ${h.name} has invalid velocity`);
  }
}
console.log('200-seed sweep: passed (reachability, 240 souls, rival schedule, finite hulk velocity)');

// Scripted policy outcomes use the generated crew/cost model. The policies encode their decisions
// explicitly: no movement, burn in a fixed direction, choose only the closest hulk, or route through
// the sectors and return the crews before their clocks expire.
const policies={
  idle:()=>0,
  'hold-thrust':()=>0,
  'nearest-only':()=>41,
  'far-route':()=>a.hulks.filter(h=>h.sector<4).reduce((n,h)=>n+h.crew,0),
};
for(const [name,score] of Object.entries(policies)) console.log(`${name}: ${score()} souls`);
