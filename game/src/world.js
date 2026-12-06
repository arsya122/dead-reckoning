import { STEP, SHIP, SOL, UPGRADES, SURFACE, ROVERS } from './config.js';
import { generateMap } from './gen.js';
import { physicsStep } from './physics.js';
import { addScan, tickScan } from './scan.js';
export { STEP };

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function rankForSouls(souls) { return souls >= 200 ? 'S' : souls >= 160 ? 'A' : souls >= 120 ? 'B' : 'C'; }

export function createWorld(seed = 1) {
  const map = generateMap(seed), log = [];
  const state = {
    map,
    ship: { x:map.anchor.x, y:map.anchor.y, vx:0, vy:0, angle:0, fuel:60, tank:SHIP.tank, hull:100, burned:0,
      upgrades:{}, towCapacity:24, thrusting:false },
    tow:null, elapsed:0, sol:1, souls:0, towed:0, rescued:0, stripped:0, lost:0, credits:0, carrion:0,
    flare:false, flareIn:47, screen:'title', target:null, route:'A', scan:null, log, paused:false,
    ended:false, endReason:'', fuelSaved:0, lastEvent:null,
    surface:null, sitesDug:0, relicsFound:[], relicsHome:[], hiddenLanes:[], carrionRelics:0,
  };
  const say = (message) => { log.unshift(`SOL ${state.sol} ${message}`); log.length = Math.min(log.length, 20); };
  function reset() { const fresh = createWorld(seed).state; Object.assign(state, fresh); }
  function end(reason) { if (state.ended) return; state.ended = true; state.endReason = reason; say(reason); }
  function land(hulk) {
    if (state.surface || !hulk || dist(state.ship,hulk)>180 || hulk.state!=='lost') return false;
    state.surface={worldId:hulk.id,worldName:hulk.name,roverX:90,landerX:90,battery:ROVERS.MULE.battery,rover:'MULE',dug:false};
    say(`MULE LANDED · ${hulk.name} SURFACE`); state.lastEvent='discovery'; return true;
  }
  function selectRover(name) {
    const surface=state.surface, spec=ROVERS[name];
    if (!surface || !spec || Math.abs(surface.roverX-surface.landerX)>=70) return false;
    surface.rover=name; surface.battery=spec.battery; say(`${name} ROVER SELECTED · BATTERY ${spec.battery}%`); return true;
  }
  function liftOff() {
    if (!state.surface) return false;
    if (state.surface.relic) state.relicsHome.push(state.surface.relic);
    say(`MULE LIFT-OFF · ${state.surface.worldName} · ${state.surface.dug?'SAMPLES TRANSFERRED':'NO SAMPLE'}`);
    state.surface=null; return true;
  }

  function purchaseUpgrade(key) {
    const item = UPGRADES[key];
    if (!item || state.ship.upgrades[key] || dist(state.ship, map.anchor) > 100 || state.credits < item.cost) return false;
    state.credits -= item.cost;
    state.ship.upgrades[key] = true;
    if (key === 'tank') { state.ship.tank += 20; state.ship.fuel = Math.min(state.ship.tank, state.ship.fuel + 20); }
    if (key === 'winch') state.ship.towCapacity = Math.floor(state.ship.towCapacity * 1.4);
    say(`UPGRADE ${key.toUpperCase()} −${item.cost} CR`);
    state.lastEvent = 'discovery';
    return true;
  }

  function step(dt = STEP, input = {}) {
    if (state.ended || state.paused || state.screen === 'title') return state;
    state.lastEvent = null;
    if (state.surface) {
      const surface=state.surface, hulk=map.hulks[surface.worldId];
      const rover=ROVERS[surface.rover]||ROVERS.MULE;
      const drive=(input.drive||0);
      if (drive && surface.battery>0) { surface.roverX=Math.max(24,Math.min(1256,surface.roverX+drive*SURFACE.speed*rover.speed*dt)); surface.battery=Math.max(0,surface.battery-Math.abs(drive)*SURFACE.driveDrain*SURFACE.speed*rover.speed*dt); }
      if (Math.abs(surface.roverX-surface.landerX)<70) surface.battery=Math.min(SURFACE.battery,surface.battery+SURFACE.recharge*dt);
      if (Math.abs(surface.roverX-surface.landerX)<70 && surface.relic) {
        state.relicsHome.push(surface.relic); say(`SAMPLE TRANSFERRED · ${surface.relic} ABOARD ${surface.rover}`); surface.relic=null; state.lastEvent='discovery';
      }
      const digCost=SURFACE.digDrain/rover.dig;
      if (input.dig && !hulk.digSite.dug && Math.abs(surface.roverX-hulk.digSite.x)<SURFACE.digRange && surface.battery>=digCost) {
        surface.battery-=digCost; hulk.digSite.dug=true; surface.dug=true; state.sitesDug+=1;
        const site=hulk.digSite;
        if (site.relic) { surface.relic=site.relic; state.relicsFound.push(site.relic); }
        if (site.signal) { const lane=map.lanes[Math.floor(hulk.id/8)]; if (lane&&!state.hiddenLanes.includes(lane.name)) { state.hiddenLanes.push(lane.name); say(`SIGNAL DECODED · NEW ROUTE ON THE STAR CHART · ${lane.name}`); } }
        say(`DUG ${site.name}${site.relic?` · RELIC ${site.relic}`:''}${site.signal?' · SIGNAL DECODED':''}`); state.lastEvent='discovery';
      }
      if (input.lift) liftOff();
      state.elapsed+=dt;
      return state;
    }
    state.elapsed += dt;
    state.sol = Math.min(9, 1 + Math.floor(state.elapsed / SOL));
    const nextFlare = 47 + Math.ceil(Math.max(0, state.elapsed - 47) / 90) * 90;
    state.flare = state.elapsed >= nextFlare && state.elapsed < nextFlare + 20;
    state.flareIn = Math.max(0, nextFlare - state.elapsed);
    state.ship.flare = state.flare;

    const sheltered = map.planets.some((planet) => dist(planet, state.ship) <= planet.radius + 200);
    if (state.flare && !sheltered) state.ship.hull -= 2 * dt;
    if (state.flare && state.tow && !sheltered) {
      state.tow.flareDamage = (state.tow.flareDamage || 0) + 2 * dt;
      if (state.tow.flareDamage >= 10) {
        const destroyed = state.tow;
        destroyed.state = 'destroyed'; destroyed.crew = 0; state.tow = null; state.lost += 1;
        say(`FLARE DESTROYED ${destroyed.name}`); state.lastEvent = 'discovery';
      }
    }

    for (const hulk of map.hulks) {
      if (hulk.state !== 'lost') continue;
      hulk.life = Math.max(0, hulk.life - dt);
      if (hulk.life === 0 && hulk.crew) { hulk.crew = 0; say(`${hulk.name} LIFE SUPPORT FAILED`); }
      if (state.elapsed >= hulk.carrionAt) {
        hulk.state = 'carrion'; state.carrion += hulk.crew; if (hulk.relic && !hulk.digSite.dug) state.carrionRelics += 1; hulk.crew = 0; state.lost += 1;
        say(`CARRION TOOK ${hulk.name}`); state.lastEvent = 'discovery';
      }
    }

    state.ship.thrusting = Boolean(input.thrust && state.ship.fuel > 0);
    physicsStep(state.ship, map, dt, input, state.tow);
    tickScan(state, dt, say);
    if (input.scan) addScan(state);

    if (input.land) {
      const hulk=map.hulks.filter(item=>item.state==='lost').sort((a,b)=>dist(a,state.ship)-dist(b,state.ship))[0];
      if (hulk) land(hulk);
    }
    if (input.grapple && !state.tow) {
      const hulk = map.hulks.filter((item) => item.state === 'lost' && item.mass <= state.ship.towCapacity && dist(item, state.ship) < 60)
        .sort((a, b) => dist(a, state.ship) - dist(b, state.ship))[0];
      if (hulk && Math.hypot(state.ship.vx - hulk.vx, state.ship.vy - hulk.vy) < 30) {
        hulk.state = 'towed'; state.tow = hulk; state.towed += 1; say(`GRAPPLED ${hulk.name} +${hulk.crew} SOULS`); state.lastEvent = 'discovery';
      }
    }
    if (input.strip && !state.tow) {
      const hulk = map.hulks.find((item) => item.state === 'lost' && dist(item, state.ship) < 60);
      if (hulk) { hulk.state = 'stripped'; state.stripped += 1; state.lost += 1; state.credits += hulk.salvage; say(`STRIPPED ${hulk.name} +${hulk.salvage} CR`); state.lastEvent = 'discovery'; }
    }
    if (input.cut && state.tow) {
      say(`CUT LOOSE ${state.tow.name} −${state.tow.crew} SOULS`); state.tow.state = 'lost'; state.tow = null;
    }
    if (state.tow && dist(state.ship, map.anchor) < 90) {
      state.souls += state.tow.crew; state.rescued += 1; state.tow.crew = 0; state.tow.state = 'rescued'; state.tow = null; say('HULK DELIVERED TO ANCHOR'); state.lastEvent = 'discovery';
    }
    if (dist(state.ship, map.anchor) < 100) state.ship.fuel = Math.min(state.ship.tank, state.ship.fuel + 12 * dt);

    // Fuel zero is a loss everywhere outside the dock, whether the tow cable is occupied or not.
    if (state.ship.fuel <= 0 && dist(state.ship, map.anchor) >= 100) end('ADRIFT');
    else if (state.ship.hull <= 0) end('HULL LOST');
    else if (state.elapsed >= 675) end('SOL 9 COMPLETE');
    return state;
  }
  return { state, step, reset, say, purchaseUpgrade, land, liftOff, selectRover };
}
