export const STEP = 1 / 60;
export const FIELD = { width: 1280, height: 720, world: 6000 };
export const SHIP = { dryMass: 12, tank: 60, thrust: 260, maxSpeed: 420, rotate: 240 * Math.PI / 180, burn: 0.9 };
export const SOL = 75;
export const SURFACE = { battery:100, driveDrain:0.012, digDrain:8, recharge:24, speed:120, digRange:34 };
export const ROVERS = {
  MULE: { battery:100, speed:1.0, dig:1.0 },
  SKIFF: { battery:70, speed:1.5, dig:1.0 },
  DART: { battery:50, speed:1.0, dig:2.0 },
};
export const PALETTE = { space: '#071526', tug: '#cf673e', flare: '#f2b94b', text: '#f4eddc', salvage: '#73bd8c' };
export const TYPE = { Heading: '700 38px system-ui', Info: '28px system-ui', Numeric: '700 28px monospace', Emphasis: '700 28px system-ui' };
export const UPGRADES = {
  tank: { cost: 300, label: 'TANK +20 t' },
  scanner: { cost: 200, label: 'SCANNER +50% RANGE' },
  thrusters: { cost: 350, label: 'THRUSTERS +25%' },
  winch: { cost: 250, label: 'WINCH +40% CAPACITY' },
};
