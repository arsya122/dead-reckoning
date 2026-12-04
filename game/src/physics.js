import { SHIP } from './config.js';
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function physicsStep(ship, map, dt, control, tow) {
  ship.angle += (control.turn || 0) * SHIP.rotate * dt;
  if (control.thrust && ship.fuel > 0) {
    const massMult = 1 + (tow ? tow.mass / 48 : 0);
    const accel = SHIP.thrust * (ship.upgrades?.thrusters ? 1.25 : 1);
    ship.vx += Math.cos(ship.angle) * accel * dt * (control.reverse ? -1 : 1);
    ship.vy += Math.sin(ship.angle) * accel * dt * (control.reverse ? -1 : 1);
    const burn = SHIP.burn * dt * massMult * (ship.flare ? 2 : 1);
    ship.fuel = Math.max(0, ship.fuel - burn); ship.burned += burn;
  }
  // Star and planet attraction, softened near each body to keep the fixed step stable.
  for (const body of map.planets) {
    const dx=body.x-ship.x, dy=body.y-ship.y, r2=Math.max(180*180,dx*dx+dy*dy), a=body.mass/r2;
    ship.vx += dx/Math.sqrt(r2)*a*dt; ship.vy += dy/Math.sqrt(r2)*a*dt;
  }
  const speed=Math.hypot(ship.vx,ship.vy);
  if(speed>SHIP.maxSpeed){ ship.vx=ship.vx/speed*SHIP.maxSpeed; ship.vy=ship.vy/speed*SHIP.maxSpeed; }
  ship.x=clamp(ship.x+ship.vx*dt,100,5900); ship.y=clamp(ship.y+ship.vy*dt,100,5900);
  if(tow){
    const dx=tow.x-ship.x,dy=tow.y-ship.y,d=Math.hypot(dx,dy)||1, cable=112;
    if(d>cable){ const nx=dx/d,ny=dy/d; tow.x=ship.x+nx*cable; tow.y=ship.y+ny*cable; tow.vx=ship.vx; tow.vy=ship.vy; }
    else { tow.vx += (ship.vx-tow.vx)*dt*1.6; tow.vy += (ship.vy-tow.vy)*dt*1.6; tow.x+=tow.vx*dt; tow.y+=tow.vy*dt; }
  }
}
