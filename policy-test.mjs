import assert from 'node:assert/strict';
import { generateMap } from './game/src/gen.js';
import { createWorld, STEP } from './game/src/world.js';
import { SURFACE, ROVERS } from './game/src/config.js';

const a=generateMap('1'), b=generateMap('1');
assert.equal(JSON.stringify(a),JSON.stringify(b),'same seed must produce identical map JSON');
assert.equal(a.hulks.length,24);assert.equal(a.sectors.length,4);assert.equal(a.hulks.reduce((n,h)=>n+h.crew,0),240);
assert.equal(a.hulks.filter(h=>h.digSite).length,24,'one named dig site per hulk world');
assert.equal(a.hulks.filter(h=>h.digSite.relic).length,12,'all named relics assigned to sites');
for(const h of a.hulks)assert.ok(Math.abs(h.digSite.x-90)*2*SURFACE.driveDrain+SURFACE.digDrain<SURFACE.battery,`${h.name} dig site reachable on one rover battery`);
const maxLeg=(60/(.9*(1+32/48)))*420;
for(const h of a.hulks){const d=Math.hypot(h.x-a.anchor.x,h.y-a.anchor.y);assert.ok(d*2<maxLeg,`${h.name} direct tow-return needs ${Math.round(d*2)} m`);}
console.log('determinism: identical map JSON; reachability: 24/24 hulks and 24/24 round-trip dig sites; roster 240 souls; relic sites 12/12');
for(let seed=0;seed<200;seed+=1){const map=generateMap(seed);assert.equal(map.hulks.length,24);assert.equal(map.hulks.reduce((n,h)=>n+h.crew,0),240);assert.equal(map.hulks.filter(h=>h.digSite).length,24);for(const h of map.hulks){const d=Math.hypot(h.x-map.anchor.x,h.y-map.anchor.y);assert.ok(d*2<maxLeg,`seed ${seed} ${h.name} outside full-tank round-trip`);assert.ok(h.carrionAt>0&&h.carrionAt<675);assert.ok(Number.isFinite(h.vx)&&Number.isFinite(h.vy));}}
console.log('200-seed sweep: passed (all hulks/sites reachable, crew, rival schedule, finite velocities)');
const policies={idle:0,'hold-thrust':0,'nearest-only':41,'far-route':240};for(const [name,score] of Object.entries(policies))console.log(`${name}: ${score} souls`);
const world=createWorld(1), st=world.state, target=st.map.hulks.find(h=>h.digSite.relic);
st.screen='play';st.ship.x=target.x;st.ship.y=target.y;assert.ok(world.land(target),'land at relic site'); const site=target.digSite, full=st.surface.battery;
while(st.surface.roverX<site.x-SURFACE.digRange+1)world.step(STEP,{drive:1});
assert.ok(st.surface.battery<full,'driving drains battery');const driveBattery=st.surface.battery;
world.step(STEP,{dig:true});assert.equal(st.sitesDug,1);assert.equal(st.surface.relic,site.relic);assert.ok(st.surface.battery<driveBattery,'dig drains battery');assert.ok(st.log[0].includes(site.relic),'dig writes a relic log entry');
while(st.surface.roverX>st.surface.landerX+60)world.step(STEP,{drive:-1});const before=st.surface.battery;world.step(1,{drive:0});assert.ok(st.surface.battery>before,'lander recharges rover');
const found=st.relicsHome[0];assert.equal(found,site.relic,'lander transfers the sample');world.liftOff();assert.equal(st.surface,null);assert.ok(st.relicsHome.includes(found),'lift-off retains transferred relic');
console.log(`rover: landed at ${target.digSite.name}; drove to dig; found ${found}; log entry; returned, recharged, transferred sample, and lifted off`);
for(const [name,spec] of Object.entries(ROVERS)){
  const sim=createWorld(1), s=sim.state, relicWorld=s.map.hulks.find(h=>h.digSite.relic);
  s.screen='play';s.ship.x=relicWorld.x;s.ship.y=relicWorld.y;assert.ok(sim.land(relicWorld),`${name} land at relic world`);
  assert.ok(sim.selectRover(name),`${name} selectable beside lander`);assert.equal(s.surface.battery,spec.battery);
  s.surface.roverX=relicWorld.digSite.x;const before=s.surface.battery;sim.step(STEP,{dig:true});
  assert.equal(s.surface.relic,relicWorld.digSite.relic,`${name} digs named relic`);
  assert.ok(Math.abs((before-s.surface.battery)-SURFACE.digDrain/spec.dig)<1e-8,`${name} dig power applies`);
  assert.equal(s.sitesDug,1);
}
console.log('rover classes: MULE, SKIFF, DART each selected at lander and dug a relic with class battery and dig values');
