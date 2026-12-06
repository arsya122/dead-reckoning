import { createRandom } from './random.js';

const names = ['ASHLIGHT','MERIDIAN','NIGHTJAR','SOLACE','WAYFARER','ORISON','BLUE HOUR','PILGRIM','HALCYON','MORROW','LANTERN','QUIETUS','EMBERWAKE','GLASS TERN','WINTER HOME','LAST SIGNAL','CLOUD ATLAS','RED LITANY','STARLING','DUST CHOIR','MOON VESSEL','OLD PROMISE','SILVER WAKE','FAR WITNESS'];
const sectors = ['THE SHALLOWS','THE GREY REACH','THE FAR DARK','THE EMBER WAKE'];
const relicNames = ['THE PALE COMPASS','SOLACE BELL','CINDER KEY','QUIET MIRROR','ASHEN CROWN','TIDE LANTERN','VESPER SEAL','LAST ORRERY','EMBER GLASS','BLUE HOUR COIN','HOLLOW STAR','MOURNING CHIME'];

// Pure generation: positions form a set of short spokes from ANCHOR, keeping every hulk reachable
// on a full tank while still giving the deeper regions a real route choice.
export function generateMap(seed = 1) {
  const rand = createRandom(seed);
  const planets = [
    { name:'CINDER', x:2940, y:2690, radius:170, mass:90000, color:'#bd7657' },
    { name:'MOURNING', x:3380, y:3420, radius:230, mass:140000, color:'#66869a' },
    { name:'VESPER', x:2570, y:3500, radius:130, mass:65000, color:'#c4a66a' },
  ];
  const hulks = names.map((name, i) => {
    const sector = Math.floor(i / 6), lane = i % 6;
    const distance = 520 + sector * 360 + lane * 60 + Math.floor(rand() * 80);
    const angleIndex = (lane + sector) % 4;
    const jitter = Math.floor(rand() * 80) - 40;
    const xOffset = angleIndex === 0 ? distance : angleIndex === 2 ? -distance : jitter;
    const yOffset = angleIndex === 1 ? distance : angleIndex === 3 ? -distance : jitter;
    const crew = i === 23 ? 48 : 1;
    return { id:i, name, sector, region:sectors[sector], x:3000 + xOffset, y:3000 + yOffset, vx:0, vy:0,
      crew, initialCrew:crew, life: (3 + Math.floor(rand()*7))*75, mass: i===0 ? 18.4 : 8 + Math.floor(rand()*25), salvage:80+Math.floor(rand()*321), state:'lost', carrionAt:150 + Math.floor(i*524/23),
      digSite:{ name:`${name} SURFACE`, x:120 + ((i * 173 + 91) % 980), dug:false, signal:i===2||i===9||i===18, relic:null } };
  });
  // Fixed crew roster totals 240 while preserving a 48-soul rare find at the far rim.
  const crewRoster = [41,16,8,8,8,8,8,8,8,8,8,8,5,5,5,5,5,5,5,5,5,5,5,48];
  hulks.forEach((h,i) => { h.crew=crewRoster[i]; h.initialCrew=h.crew; });
  relicNames.forEach((name, i) => { const hulk=hulks[(i * 2 + 1) % hulks.length]; hulk.relic = name; hulk.digSite.relic=name; });
  return { seed:String(seed), title:'THE PALE REACH', anchor:{x:3000,y:3000}, sectors, planets,
    lanes:[{name:'TIDE LANE',from:0,to:5},{name:'EMBER LANE',from:7,to:14},{name:'HOLLOW LANE',from:17,to:23}],
    depots:[{x:3440,y:2860,fuel:60},{x:2130,y:3170,fuel:60}], hulks, carrion:{x:3240,y:3040,nextAt:150}, flare:{first:47, interval:90, duration:20} };
}
