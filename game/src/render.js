import { PALETTE, TYPE, UPGRADES } from './config.js';
import { rankForSouls } from './world.js';

const starSeed = Array.from({ length:180 }, (_, i) => ({ x:i * 7919 % 6000, y:i * 104729 % 6000, r:i % 7 === 0 ? 2 : 1 }));
const textLines = (ctx, text, maxWidth) => {
  const words = String(text).split(' '), lines = []; let line = '';
  for (const word of words) { const next = line ? `${line} ${word}` : word; if (line && ctx.measureText(next).width > maxWidth) { lines.push(line); line = word; } else line = next; }
  if (line) lines.push(line); return lines;
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d'); canvas.width = 1280; canvas.height = 720;
  function label(text, x, y, font = TYPE.Info, color = PALETTE.text, maxWidth = 1160) {
    ctx.font = font; ctx.lineWidth = 5; ctx.strokeStyle = '#03101de8'; ctx.fillStyle = color;
    const lines = textLines(ctx, text, maxWidth);
    for (let i = 0; i < lines.length; i += 1) { const yy = y + i * 34; ctx.strokeText(lines[i], x, yy, maxWidth); ctx.fillText(lines[i], x, yy, maxWidth); }
    return lines.length;
  }
  function playHud(st) {
    if (st.coverShot) { coverPlayHud(st); return; }
    const { ship } = st;
    ctx.fillStyle = '#071526e8'; ctx.fillRect(18, 16, 1244, 155);
    label('SV WINCH', 38, 52, TYPE.Heading, PALETTE.tug, 240);
    label(`FUEL ${ship.fuel.toFixed(1)} t · SOL ${st.sol}/9`, 38, 91, TYPE.Numeric, PALETTE.text, 430);
    label(`SOULS ${st.souls}/240`, 480, 91, TYPE.Numeric, PALETTE.salvage, 330);
    if (st.target?.name) label(`BEACON · ${st.target.name}`, 830, 91, TYPE.Numeric, PALETTE.flare, 400);
    const mass = st.tow ? st.tow.mass : 0;
    label(`TOW ${mass.toFixed(1)} t · BURN +${Math.round(mass / 48 * 100)}%`, 38, 130, TYPE.Numeric, PALETTE.salvage, 580);
    label(st.flare ? 'PALE FLARE ACTIVE · TOW BURN ×2' : `FLARE IN ${Math.ceil(st.flareIn)} s · TOW BURN ×2`, 620, 130, TYPE.Numeric, PALETTE.flare, 620);
    label('A/D TURN · W THRUST · S REVERSE · E GRAPPLE · Q STRIP · SPACE SCAN · X CUT', 38, 164, TYPE.Info, PALETTE.text, 1190);
    ctx.fillStyle = '#101d2bf0'; ctx.fillRect(18, 516, 920, 190);
    label('SALVAGE LOG', 38, 551, TYPE.Emphasis, PALETTE.salvage, 870);
    let y = 590;
    for (const entry of st.log.slice(0, 2)) { const lines = label(entry, 38, y, TYPE.Info, PALETTE.text, 870); y += lines * 34 + 6; }
    if (st.scan) { ctx.strokeStyle = PALETTE.salvage; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(640, 360, st.scan.radius, 0, Math.PI * 2); ctx.stroke(); }
  }
  function coverPlayHud(st) {
    const { ship } = st;
    ctx.fillStyle = '#071526ed'; ctx.fillRect(18, 16, 1244, 226);
    label('SV WINCH · TOW IN PROGRESS', 38, 54, TYPE.Heading, PALETTE.tug, 850);
    label(`FUEL ${ship.fuel.toFixed(1)} t · SOL ${st.sol}/9`, 38, 95, TYPE.Numeric, PALETTE.text, 410);
    label(`SOULS ${st.tow?.crew ?? st.souls}/240`, 470, 95, TYPE.Numeric, PALETTE.salvage, 330);
    label('NAV · ANCHOR', 830, 95, TYPE.Numeric, PALETTE.text, 390);
    label(`TOW ${st.tow?.mass.toFixed(1) ?? '0.0'} t · BURN +${st.tow ? Math.round(st.tow.mass / 48 * 100) : 0}%`, 38, 136, TYPE.Numeric, PALETTE.salvage, 570);
    label(`FLARE IN ${Math.ceil(st.flareIn)} s — TOWED HULLS BURN 2× FASTER`, 38, 176, TYPE.Numeric, PALETTE.flare, 1190);
    label('A/D TURN · W THRUST · S REVERSE · E GRAPPLE · Q STRIP · SPACE SCAN · X CUT', 38, 216, TYPE.Info, PALETTE.text, 1190);

    ctx.fillStyle = '#101d2bf2'; ctx.fillRect(18, 548, 742, 125);
    label('SALVAGE LOG', 38, 580, TYPE.Emphasis, PALETTE.salvage, 700);
    let logY = 617;
    for (const entry of st.log.slice(0, 2)) { const lines = label(entry, 38, logY, TYPE.Info, PALETTE.text, 700); logY += lines * 34 + 4; }

    ctx.fillStyle = '#101d2bf2'; ctx.fillRect(778, 548, 484, 125);
    label('ROUTE HOME · ANCHOR', 800, 580, TYPE.Emphasis, PALETTE.flare, 440);
    label('A - DIRECT 5.0 t / 2.2 SOL', 800, 614, TYPE.Info, PALETTE.text, 440);
    label('B - SLINGSHOT 1.9 t / 4.9 SOL', 800, 648, TYPE.Info, PALETTE.salvage, 440);
    ctx.fillStyle = '#071526'; ctx.fillRect(0, 680, 1280, 40);
    label('24 HULKS · 4 SECTORS · 240 SOULS · 12 RELICS · 3 HIDDEN LANES · 24 DIG SITES · 3 ROVER CLASSES · SURFACE 3/24 DUG', 30, 711, '700 19px system-ui', PALETTE.text, 1220);
    ctx.fillStyle='#101d2bf2';ctx.fillRect(30,310,440,104);label('RELIC RACE',50,344,TYPE.Emphasis,PALETTE.flare,400);label('CARRION 3/8 · YOU 8/8 · FIRST TO 8 WINS',50,383,'20px system-ui',PALETTE.text,400);
  }
  function drawWorld(st) {
    const { ship, map } = st;
    const cover = Boolean(st.coverShot), zoom = cover ? 1.1 : 1;
    const biasX = cover ? 100 : 0, biasY = cover ? 80 : 0;
    const project = (x, y) => ({ x:640 + (x - ship.x) * zoom + biasX, y:360 + (y - ship.y) * zoom + biasY });
    ctx.fillStyle = PALETTE.space; ctx.fillRect(0, 0, 1280, 720);
    if (cover) {
      const nebula = ctx.createRadialGradient(1040, 300, 30, 1040, 300, 720);
      nebula.addColorStop(0, '#c75c3e88'); nebula.addColorStop(.48, '#694b8b66'); nebula.addColorStop(1, '#07152600');
      ctx.fillStyle = nebula; ctx.fillRect(0, 0, 1280, 720);
    }
    for (const star of (cover ? [...starSeed, ...starSeed.map(s => ({...s, x:(s.x+2711)%6000, y:(s.y+1943)%6000, r:2}))] : starSeed)) {
      ctx.fillStyle = star.r === 2 ? '#a7b6c6' : '#536b86';
      if (cover) {
        const point = project(star.x, star.y), x = (point.x % 1280 + 1280) % 1280, y = (point.y % 720 + 720) % 720;
        ctx.fillRect(x, y, star.r, star.r);
      } else ctx.fillRect((star.x - (ship.x - 640) + 6000) % 6000 % 1280, (star.y - (ship.y - 360) + 6000) % 6000 % 720, star.r, star.r);
    }
    if (cover) {
      const p = {x:930,y:350,r:285};
      const grad = ctx.createRadialGradient(p.x-90,p.y-110,20,p.x,p.y,p.r);
      grad.addColorStop(0,'#f6d49a'); grad.addColorStop(.36,'#ca805e'); grad.addColorStop(1,'#40314b');
      ctx.fillStyle=grad; ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill();
      ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(-.17); ctx.strokeStyle='#e2aa7999'; ctx.lineWidth=34; ctx.beginPath(); ctx.ellipse(0,0,420,90,0,Math.PI,Math.PI*2); ctx.stroke(); ctx.strokeStyle='#edc89a77'; ctx.lineWidth=20; ctx.beginPath(); ctx.ellipse(0,0,420,90,0,0,Math.PI); ctx.stroke(); ctx.restore();
    }
    for (const planet of map.planets) {
      const point = project(planet.x, planet.y), radius = planet.radius * zoom;
      const x = point.x, y = point.y, glow = ctx.createRadialGradient(x - 30 * zoom, y - 30 * zoom, 5, x, y, radius);
      glow.addColorStop(0, '#d3c8a9'); glow.addColorStop(.4, planet.color); glow.addColorStop(1, '#182537');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
    }
    if (st.target) {
      const shipPoint = project(ship.x, ship.y), targetPoint = project(st.target.x, st.target.y);
      ctx.strokeStyle = '#f2b94bcc'; ctx.lineWidth = cover ? 3 : 2;
      if (cover) ctx.setLineDash([12, 10]);
      ctx.beginPath(); ctx.moveTo(shipPoint.x, shipPoint.y); ctx.lineTo(targetPoint.x, targetPoint.y); ctx.stroke();
      if (cover) ctx.setLineDash([]);
    }
    for (const hulk of map.hulks) {
      if (!['lost', 'towed'].includes(hulk.state)) continue;
      const point = project(hulk.x, hulk.y), x = point.x, y = point.y;
      if (cover && hulk === st.tow) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(-0.18);
        ctx.fillStyle = '#874532'; ctx.beginPath(); ctx.moveTo(-92, -34); ctx.lineTo(-66, -62); ctx.lineTo(38, -58); ctx.lineTo(88, -28); ctx.lineTo(82, 37); ctx.lineTo(41, 59); ctx.lineTo(-66, 52); ctx.lineTo(-94, 20); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ad6042'; ctx.beginPath(); ctx.moveTo(-72, -43); ctx.lineTo(30, -48); ctx.lineTo(70, -20); ctx.lineTo(63, 22); ctx.lineTo(30, 45); ctx.lineTo(-65, 39); ctx.lineTo(-79, 13); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#543b35'; ctx.fillRect(-53, -28, 37, 24); ctx.fillRect(2, -35, 43, 23); ctx.fillRect(-25, 12, 57, 23);
        ctx.fillStyle = '#e39b5e'; ctx.fillRect(-68, 7, 10, 9); ctx.fillRect(50, -12, 11, 10);
        ctx.strokeStyle = '#d58a5a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-88, 0); ctx.lineTo(-104, -14); ctx.moveTo(80, 5); ctx.lineTo(101, 16); ctx.stroke();
        ctx.restore();
        label('ASHLIGHT · 41 SOULS', x - 140, y - 72, TYPE.Info, PALETTE.text, 330);
      } else {
        ctx.fillStyle = hulk.scanned ? PALETTE.salvage : '#a96b50'; ctx.beginPath(); ctx.arc(x, y, hulk === st.tow ? 24 * zoom : 14, 0, Math.PI * 2); ctx.fill();
        if (hulk.scanned || st.target?.name === hulk.name) label(hulk.name, x + 20, y, TYPE.Info, PALETTE.text, 240);
      }
    }
    const shipPoint = project(ship.x, ship.y);
    const shipScale = cover ? 1.6 : 1;
    if (cover && st.tow) {
      const tail = { x:shipPoint.x - Math.cos(ship.angle) * 54 * shipScale, y:shipPoint.y - Math.sin(ship.angle) * 54 * shipScale };
      const hulkPoint = project(st.tow.x, st.tow.y);
      ctx.strokeStyle = '#f4eddc'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(tail.x, tail.y); ctx.lineTo(hulkPoint.x - 82, hulkPoint.y + 5); ctx.stroke();
    }
    ctx.save(); ctx.translate(shipPoint.x, shipPoint.y); ctx.rotate(ship.angle); ctx.scale(shipScale, shipScale);
    if (ship.thrusting) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#f2b94b'; ctx.beginPath(); ctx.moveTo(-15, -7); ctx.lineTo(-66, 0); ctx.lineTo(-15, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
    ctx.fillStyle = PALETTE.tug; ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-17, -14); ctx.lineTo(-11, 0); ctx.lineTo(-17, 14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e2c28a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(-48, 0); ctx.stroke();
    if (st.tow && !cover) { ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(st.tow.x - ship.x, st.tow.y - ship.y); ctx.stroke(); }
    ctx.restore();
    const dock = project(map.anchor.x, map.anchor.y);
    if (cover) {
      ctx.strokeStyle = PALETTE.salvage; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(dock.x, dock.y, 25, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = PALETTE.salvage; ctx.fillRect(dock.x - 10, dock.y - 10, 20, 20);
      label('ANCHOR', dock.x + 32, dock.y + 10, TYPE.Info, PALETTE.salvage, 190);
      const fx=1192, fy=370;
      const fg=ctx.createRadialGradient(fx,fy,4,fx,fy,110); fg.addColorStop(0,'#ffb094'); fg.addColorStop(.18,'#ef4638'); fg.addColorStop(1,'#ef463800');
      ctx.fillStyle=fg; ctx.beginPath(); ctx.arc(fx,fy,110,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='#ff7865'; ctx.lineWidth=4; ctx.beginPath(); ctx.arc(fx,fy,78,0,Math.PI*1.45); ctx.stroke();
      label('FLARE · 47 s', 1000, 500, TYPE.Info, PALETTE.flare, 220);
      ctx.fillStyle='#dc5347'; ctx.beginPath(); ctx.moveTo(1060,255); ctx.lineTo(1028,270); ctx.lineTo(1060,285); ctx.closePath(); ctx.fill();
      label('CARRION · MERIDIAN IN 12 h', 60, 500, TYPE.Info, '#f28b72', 320);
    } else { ctx.fillStyle = PALETTE.salvage; ctx.fillRect(dock.x - 9, dock.y - 9, 18, 18); }
    if (st.flare) { ctx.fillStyle = '#f2b94b12'; ctx.fillRect(0, 0, 1280, 720); }
  }
  function titleScreen(st) {
    ctx.fillStyle = '#061323e8'; ctx.fillRect(64, 170, 1152, 400);
    label('DEAD RECKONING', 100, 225, '700 58px system-ui', PALETTE.text, 1080);
    label('TOW THE LOST HOME', 104, 274, TYPE.Heading, PALETTE.flare, 1060);
    label('24 HULKS · 4 SECTORS · 240 SOULS · 12 RELICS', 104, 323, TYPE.Numeric, PALETTE.text, 1060);
    label('PRESS ENTER / CLICK TO FLY', 104, 383, TYPE.Heading, PALETTE.salvage, 1060);
    label('A/D TURN · W THRUST · S REVERSE · E GRAPPLE · Q STRIP · SPACE SCAN · X CUT', 104, 442, TYPE.Info, PALETTE.text, 1060);
    label(`SEED ${st.map.seed} · SV WINCH`, 104, 496, TYPE.Info, PALETTE.text, 1060);
  }
  function board(st) {
    ctx.fillStyle = '#061323f2'; ctx.fillRect(0, 0, 1280, 720);
    label('THE PALE REACH · SECTOR BOARD', 48, 58, TYPE.Heading, PALETTE.text, 1180);
    const mapX=48,mapY=82,mapW=1184,mapH=386,halfW=mapW/2,halfH=mapH/2;
    const quadrants=[
      {sector:0,x:mapX,y:mapY}, {sector:1,x:mapX+halfW,y:mapY},
      {sector:2,x:mapX,y:mapY+halfH}, {sector:3,x:mapX+halfW,y:mapY+halfH}
    ];
    const regionColors=['#29485a','#4b3e52','#293746','#624638'];
    quadrants.forEach((q,i)=>{ctx.fillStyle=regionColors[i];ctx.fillRect(q.x,q.y,halfW,halfH);});
    ctx.strokeStyle='#90a7bd';ctx.lineWidth=2;ctx.strokeRect(mapX,mapY,mapW,mapH);ctx.beginPath();ctx.moveTo(640,mapY);ctx.lineTo(640,mapY+mapH);ctx.moveTo(mapX,275);ctx.lineTo(mapX+mapW,275);ctx.stroke();
    const sectors=st.map.sectors;
    quadrants.forEach(q=>label(sectors[q.sector],q.x+18,q.y+34,'700 28px system-ui',PALETTE.text,halfW-36));
    const sectorOf=h=>h.sector??st.map.sectors.indexOf(h.region);
    const slotPoints=new Map();
    quadrants.forEach(q=>{
      const hulks=st.map.hulks.filter(h=>sectorOf(h)===q.sector);
      const xs=[q.x+118,q.x+296,q.x+474],ys=[q.y+86,q.y+150];
      hulks.forEach((h,i)=>{const p={x:xs[i%3],y:ys[Math.floor(i/3)]};slotPoints.set(h,p);});
    });
    const hulkColor=h=>h.state==='rescued'?PALETTE.salvage:h.state==='carrion'?'#df554e':PALETTE.text;
    const nameBounds=[];
    st.map.hulks.forEach(h=>{const p=slotPoints.get(h);if(!p)return;const txt=`${h.name} ${h.crew}`;ctx.font='20px system-ui';const width=Math.min(180,ctx.measureText(txt).width);nameBounds.push({x:p.x-width/2,y:p.y+12,w:width,h:23});});
    const center={x:640,y:275};
    const targetH=st.target?.name?st.map.hulks.find(h=>h.name===st.target.name):null;
    const routeH=targetH||st.map.hulks[0], routePoint=slotPoints.get(routeH)||{x:740,y:158};
    const tugQ=quadrants[sectorOf(routeH)]||quadrants[0], tug={x:tugQ.x+halfW-42,y:tugQ.y+halfH-30};
    ctx.strokeStyle='#f4eddc';ctx.lineWidth=3;ctx.setLineDash([10,8]);ctx.beginPath();ctx.moveTo(tug.x,tug.y);ctx.lineTo(routePoint.x,routePoint.y);ctx.lineTo(center.x,center.y);ctx.stroke();ctx.setLineDash([]);
    for(const lane of st.map.lanes||[]){
      const h1=st.map.hulks[lane.from],h2=st.map.hulks[lane.to],p1=slotPoints.get(h1),p2=slotPoints.get(h2);if(!p1||!p2)continue;
      const mx=(p1.x+p2.x)/2,my=(p1.y+p2.y)/2,dx=p2.x-p1.x,dy=p2.y-p1.y,len=Math.hypot(dx,dy)||1,offset=24;
      const control={x:mx-dy/len*offset,y:my+dx/len*offset};
      const open=st.hiddenLanes?.includes(lane.name);ctx.strokeStyle=open?'#8de2a5':'#f2c35b';ctx.lineWidth=open?4:3;ctx.setLineDash(open?[]:[9,8]);ctx.beginPath();ctx.moveTo(p1.x,p1.y);ctx.quadraticCurveTo(control.x,control.y,p2.x,p2.y);ctx.stroke();ctx.setLineDash([]);
      const laneText=open?`OPEN · ${lane.name}`:'HIDDEN LANE - 0 FUEL';const lx=(p1.x+2*control.x+p2.x)/4,ly=(p1.y+2*control.y+p2.y)/4+3;ctx.font='16px system-ui';const labelW=Math.min(178,ctx.measureText(laneText).width);
      const candidate={x:lx-labelW/2,y:ly-16,w:labelW,h:20};
      const collides=nameBounds.some(b=>candidate.x<b.x+b.w+4&&candidate.x+candidate.w+4>b.x&&candidate.y<b.y+b.h+4&&candidate.y+candidate.h+4>b.y);
      if(!collides)label(laneText,candidate.x,ly,'16px system-ui',open?'#8de2a5':'#f2c35b',178);
    }
    st.map.hulks.forEach(h=>{const p=slotPoints.get(h);if(!p)return;const c=hulkColor(h);ctx.fillStyle=c;ctx.beginPath();ctx.arc(p.x,p.y,7,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#f2c35b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x+12,p.y-4);ctx.lineTo(p.x+18,p.y-12);ctx.lineTo(p.x+23,p.y-7);ctx.stroke();ctx.fillStyle='#f2c35b';ctx.fillRect(p.x+17,p.y-17,8,5);label(`${h.name} ${h.crew}`,p.x-90,p.y+32,'20px system-ui',c,180);});
    ctx.fillStyle=PALETTE.salvage;ctx.fillRect(center.x-9,center.y-9,18,18);label('ANCHOR',center.x-140,center.y+33,TYPE.Info,PALETTE.salvage,150);
    ctx.save();ctx.translate(tug.x,tug.y);ctx.rotate(st.ship.angle);ctx.fillStyle='#ed8a48';ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(-10,-8);ctx.lineTo(-7,0);ctx.lineTo(-10,8);ctx.closePath();ctx.fill();ctx.restore();
    const carrTarget=st.map.hulks.filter(h=>h.state!=='rescued'&&h.state!=='stripped').sort((a,b)=>Math.hypot(a.x-st.map.carrion.x,a.y-st.map.carrion.y)-Math.hypot(b.x-st.map.carrion.x,b.y-st.map.carrion.y))[0]||routeH;
    const carrQ=quadrants[sectorOf(carrTarget)]||quadrants[0],carr={x:carrQ.x+38,y:carrQ.y+61};
    ctx.fillStyle='#e05048';ctx.beginPath();ctx.moveTo(carr.x+12,carr.y);ctx.lineTo(carr.x-8,carr.y-8);ctx.lineTo(carr.x-8,carr.y+8);ctx.closePath();ctx.fill();label('CARRION',carrQ.x+3,carr.y+28,TYPE.Info,'#ef7565',110);
    const fx={x:1192,y:112};ctx.fillStyle='#ef453866';ctx.beginPath();ctx.arc(fx.x,fx.y,20,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ff6555';ctx.lineWidth=4;ctx.beginPath();ctx.arc(fx.x,fx.y,15,0,Math.PI*1.6);ctx.stroke();label(`FLARE IN ${Math.ceil(st.flareIn)} s`,fx.x-105,fx.y+44,TYPE.Info,'#ff8978',180);
    ctx.fillStyle = '#101d2b'; ctx.fillRect(48, 480, 1184, 206);
    label('A - DIRECT 5.0 t / 2.2 SOL', 72, 520, TYPE.Numeric, PALETTE.text, 530);
    label('B - SLINGSHOT 1.9 t / 4.9 SOL', 670, 520, TYPE.Numeric, PALETTE.salvage, 550);
    label(`SV CARRION · ${st.lost} HULKS LOST`, 72, 562, TYPE.Info, PALETTE.tug, 530);
    label(`FLARE FORECAST · IN ${Math.ceil(st.flareIn)} s · 20 s DURATION`, 670, 562, TYPE.Info, PALETTE.flare, 550);
    label('SLINGSHOT +FREE SPEED · DIRECT BURN SAVES SOLS', 72, 628, TYPE.Info, PALETTE.text, 1120);
    label('UPGRADES AT ANCHOR  ·  1 TANK 300 CR  ·  2 SCANNER 200 CR  ·  3 THRUSTERS 350 CR  ·  4 WINCH 250 CR',72,674,'18px system-ui','#f2c35b',1130);
  }
  function manifest(st) {
    ctx.fillStyle = '#061323f2'; ctx.fillRect(0, 0, 1280, 720);
    label('TOW MANIFEST', 48, 62, TYPE.Heading, PALETTE.text, 1180);
    label(`TOW ${st.tow ? st.tow.name : 'EMPTY'} · ${st.tow ? st.tow.mass.toFixed(1) : '0.0'} t · ${st.towed} HULKS TOWED`, 52, 119, TYPE.Numeric, PALETTE.salvage, 1170);
    label(`RESCUED ${st.rescued} HULKS · ${st.souls}/240 SOULS · STRIPPED ${st.stripped} · LOST ${st.lost}`, 52, 159, TYPE.Numeric, PALETTE.text, 1170);
    label(`SALVAGE ${st.credits} CR · BUY ONLY AT ANCHOR · PRESS 1–4`, 52, 199, TYPE.Numeric, PALETTE.flare, 1170);
    const items = [['1','tank','TANK +20 t'],['2','scanner','SCANNER +50% RANGE'],['3','thrusters','THRUSTERS +25%'],['4','winch','WINCH +40% CAPACITY']];
    items.forEach(([key, id, name], i) => {
      const def = UPGRADES[id], active = st.ship.upgrades[id];
      label(`${key} · ${name} · ${def.cost} CR${active ? ' · INSTALLED' : ''}`, 72, 280 + i * 48, TYPE.Info, active ? PALETTE.salvage : PALETTE.text, 1120);
    });
    label('WHAT STOPS THE FLARE', 52, 510, TYPE.Emphasis, PALETTE.flare, 1170);
    label('SHELTER WITHIN 200 m OF A PLANET · CUT LOOSE · KEEP MOVING', 52, 558, TYPE.Info, PALETTE.text, 1170);
    label('E GRAPPLE · Q STRIP FOR SALVAGE · TOWED MASS RAISES BURN COST', 52, 606, TYPE.Info, PALETTE.text, 1170);
  }
  function surfaceScene(st) {
    const s=st.surface, h=st.map.hulks[s?.worldId??0], site=h?.digSite;
    const sky=ctx.createLinearGradient(0,0,0,520);sky.addColorStop(0,'#154b55');sky.addColorStop(.48,'#6d8c69');sky.addColorStop(1,'#e9a45d');ctx.fillStyle=sky;ctx.fillRect(0,0,1280,720);
    ctx.globalAlpha=.65;ctx.strokeStyle='#84e3b1';ctx.lineWidth=18;ctx.beginPath();ctx.moveTo(0,125);ctx.bezierCurveTo(300,5,410,205,700,100);ctx.bezierCurveTo(930,24,1050,130,1280,60);ctx.stroke();ctx.globalAlpha=1;
    for(let i=0;i<3;i++){ctx.fillStyle=['#5c765d','#3d6558','#244b48'][i];ctx.beginPath();ctx.moveTo(0,410+i*55);for(let x=0;x<=1280;x+=80)ctx.lineTo(x,365+i*50+Math.sin(x*.009+i*1.8)*55);ctx.lineTo(1280,720);ctx.lineTo(0,720);ctx.fill();}
    ctx.fillStyle='#bf8151';ctx.fillRect(0,555,1280,165);ctx.strokeStyle='#e6b778';ctx.lineWidth=2;for(let i=0;i<30;i++){const x=(i*157)%1280,y=570+(i*79)%140;ctx.beginPath();ctx.arc(x,y,2+i%3,0,Math.PI*2);ctx.stroke();}
    // MULE lander and its warm landing lamps.
    const lx=s?.landerX??815;const pool=ctx.createRadialGradient(lx,530,5,lx,530,210);pool.addColorStop(0,'#ffd98b88');pool.addColorStop(1,'#ffd98b00');ctx.fillStyle=pool;ctx.fillRect(lx-210,320,420,300);
    ctx.fillStyle='#d8c7a0';ctx.fillRect(lx-58,430,116,70);ctx.fillStyle='#f0b66c';ctx.fillRect(lx-39,443,78,32);ctx.fillStyle='#284e56';ctx.fillRect(lx-26,448,52,22);ctx.fillStyle='#bbb08c';ctx.fillRect(lx-70,500,140,12);ctx.fillRect(lx-50,512,8,35);ctx.fillRect(lx+42,512,8,35);label('MULE · LANDER',lx-92,414,TYPE.Info,'#fff0c8',210);
    // Rover with the headlight cone cast towards the nearby marked site.
    const rx=s?.roverX??622,siteX=site?.x??640;const head=ctx.createRadialGradient(rx+50,558,2,rx+50,558,260);head.addColorStop(0,'#fff0bdba');head.addColorStop(1,'#fff0bd00');ctx.fillStyle=head;ctx.fillRect(rx+20,315,280,320);
    ctx.save();ctx.translate(rx,0);ctx.fillStyle='#ed8d51';ctx.fillRect(-48,512,112,46);ctx.fillStyle='#dbcaa7';ctx.fillRect(-28,480,60,34);ctx.fillStyle='#f8d788';ctx.fillRect(34,497,15,11);ctx.fillStyle='#fff4c7';ctx.beginPath();ctx.moveTo(49,501);ctx.lineTo(250,455);ctx.lineTo(246,535);ctx.closePath();ctx.fill();ctx.strokeStyle='#b8d8cc';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-4,482);ctx.lineTo(2,450);ctx.lineTo(18,442);ctx.stroke();ctx.fillStyle='#9ee4c0';ctx.beginPath();ctx.arc(20,440,5,0,Math.PI*2);ctx.fill();for(const wx of [-28,40]){ctx.fillStyle='#1b3035';ctx.beginPath();ctx.arc(wx,562,18,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#dbb97b';ctx.lineWidth=4;ctx.stroke();ctx.beginPath();ctx.moveTo(wx-9,562);ctx.lineTo(wx+9,562);ctx.stroke();}ctx.restore();
    for(const [i,x] of [145,310,siteX,1000,1140].entries()){ctx.strokeStyle=i===2?'#ffe28a':'#98e4bb';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,500);ctx.lineTo(x,435-(i%2)*20);ctx.stroke();ctx.fillStyle=i===2?'#ffca64':'#79d4b2';ctx.beginPath();ctx.arc(x,428-(i%2)*20,10,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f6f1d9';ctx.font='16px system-ui';ctx.fillText(i===2?'RELIC SITE':'DIG SITE',x-38,410-(i%2)*20);}
    ctx.fillStyle='#09202bdc';ctx.fillRect(18,16,1244,128);label(`SURFACE · ${s?.worldName??'MERIDIAN'} · ${s?.rover??'MULE'} ROVER`,38,54,TYPE.Heading,'#f7e7c5',750);label(`BATTERY ${Math.round(s?.battery??69)}%`,38,105,TYPE.Numeric,'#ffe18b',280);ctx.strokeStyle='#ffe18b';ctx.lineWidth=14;ctx.strokeRect(300,91,190,16);ctx.fillStyle='#8bdc9f';ctx.fillRect(304,95,182*Math.max(0,(s?.battery??69)/100),8);label(`SITES DUG ${st.sitesDug}/24`,520,105,TYPE.Numeric,'#d6f1c5',300);label(`${site?.relic?'RELIC DIG IN PROGRESS':'SIGNAL SITE · DIG TO DECODE'}`,830,105,TYPE.Info,'#ffe18b',400);
    ctx.fillStyle='#09202be8';ctx.fillRect(18,154,1244,72);label('ROVER BAY · SELECT AT LANDER WITH 1 / 2 / 3',38,181,TYPE.Emphasis,'#ffe18b',1190);label(`1 MULE · 100% · 1.0× SPEED · 1.0× DIG${s?.rover==='MULE'?' · ACTIVE':''}`,38,213,'16px system-ui',s?.rover==='MULE'?'#9fe2bc':'#fff0d1',390);label(`2 SKIFF · 70% · 1.5× SPEED · 1.0× DIG${s?.rover==='SKIFF'?' · ACTIVE':''}`,450,213,'16px system-ui',s?.rover==='SKIFF'?'#9fe2bc':'#fff0d1',390);label(`3 DART · 50% · 1.0× SPEED · 2.0× DIG${s?.rover==='DART'?' · ACTIVE':''}`,850,213,'16px system-ui',s?.rover==='DART'?'#9fe2bc':'#fff0d1',390);
    ctx.fillStyle='#0c2630e8';ctx.fillRect(18,590,570,105);label('DISCOVERY LOG',38,623,TYPE.Emphasis,'#9fe2bc',520);label(st.log[0]||'ROVER READY · DRIVE TO A PIN',38,662,TYPE.Info,'#fff0d1',530);
    ctx.fillStyle='#0c2630e8';ctx.fillRect(800,590,462,105);label('A/D DRIVE · E DIG · F LIFT OFF',820,628,'22px system-ui','#fff0d1',420);label('LANDER RECHARGES ROVER',820,666,'22px system-ui','#9fe2bc',420);
    if(st.hiddenLanes.length)label('SIGNAL DECODED · NEW ROUTE ON THE STAR CHART',270,270,'22px system-ui','#d7ffae',760);
  }
  function endScreen(st) {
    ctx.fillStyle = '#061323f2'; ctx.fillRect(0, 0, 1280, 720);
    const rank = rankForSouls(st.souls), success = st.souls >= 120 && st.endReason === 'SOL 9 COMPLETE';
    label(success ? 'THE SECTOR IS CLEAR' : `MISSION ENDED · ${st.endReason}`, 54, 68, TYPE.Heading, success ? PALETTE.salvage : PALETTE.flare, 1170);
    label(`SOULS SAVED ${st.souls}/240`, 54, 126, TYPE.Heading, PALETTE.text, 620);
    ctx.fillStyle=PALETTE.flare;ctx.font='700 120px system-ui';ctx.fillText(rank,1070,180);ctx.strokeStyle=PALETTE.flare;ctx.lineWidth=4;ctx.strokeRect(1010,62,190,148);
    const mapX=54,mapY=250,mapW=420,mapH=300;ctx.fillStyle='#101d2b';ctx.fillRect(mapX,mapY,mapW,mapH);const route=st.map.hulks.filter(h=>h.state==='rescued');const rpos=h=>({x:mapX+12+h.x/6000*(mapW-24),y:mapY+12+h.y/6000*(mapH-24)});ctx.strokeStyle=PALETTE.salvage;ctx.lineWidth=3;ctx.beginPath();route.forEach((h,i)=>{const p=rpos(h);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);});const ap=rpos({x:st.map.anchor.x,y:st.map.anchor.y});ctx.lineTo(ap.x,ap.y);ctx.stroke();route.forEach(h=>{const p=rpos(h);ctx.fillStyle=PALETTE.salvage;ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fill();});ctx.fillStyle=PALETTE.flare;ctx.fillRect(ap.x-6,ap.y-6,12,12);label('ROUTE HOME',mapX,mapY+mapH+34,TYPE.Info,PALETTE.text,420);
    label(`HULKS ${st.rescued} RESCUED · ${st.stripped} STRIPPED · ${st.lost} LOST`,510,258,TYPE.Info,PALETTE.text,700);
    label('MEDALS',510,304,TYPE.Emphasis,PALETTE.flare,700);const medals=[];if(st.rescued>0)medals.push('FIRST TOW');if(st.souls>0&&st.sol>1)medals.push('FLARE DODGER');if(st.rescued>0&&st.carrion<st.souls)medals.push('CARRION BEATER');if(st.sitesDug>=8)medals.push('DEEP DIGGER');label(medals.join(' · ')||'NONE',510,334,'22px system-ui',PALETTE.salvage,700);
    const relics=[...new Set([...st.relicsHome,...st.map.hulks.filter(h=>h.state==='rescued'&&h.relic).map(h=>h.relic)])],shown=relics.slice(0,2);label(`${relics.length} RELICS BROUGHT HOME · ${shown.join(' · ')||'NONE'}${relics.length>2?` · +${relics.length-2} MORE`:''}`,510,380,'18px system-ui',PALETTE.text,700);
    label(`SITES DUG ${st.sitesDug}/24`,510,422,'22px system-ui',PALETTE.salvage,700);
    label(`CARRION ${Math.min(8,st.carrionRelics)}/8 · YOU ${Math.min(8,st.raceRelics??relics.length)}/8 · FIRST TO 8 WINS`,510,456,'22px system-ui',PALETTE.salvage,700);
    label('WIN · BRING 120 SOULS TO ANCHOR BY SOL 9',510,490,'22px system-ui',PALETTE.flare,700);
    const logHeadY=532;label('SALVAGE LOG',510,logHeadY,TYPE.Emphasis,PALETTE.salvage,700);st.log.slice(0,2).forEach((entry,i)=>label(entry,510,logHeadY+40+i*34,TYPE.Info,PALETTE.text,700));
    label(`SOULS ${st.souls}/240 · SOL ${st.sol}/9 · RANK ${rank}`,54,650,TYPE.Numeric,PALETTE.flare,800);label('ENTER · FLY AGAIN',900,680,TYPE.Emphasis,PALETTE.text,330);
  }
  function draw(st, screen, shake = { x:0, y:0 }) {
    ctx.save(); ctx.translate(shake.x, shake.y); drawWorld(st);
    if (screen === 'title') titleScreen(st);
    else if (screen === 'play') playHud(st);
    else if (screen === 'board') board(st);
    else if (screen === 'manifest') manifest(st);
    else if (screen === 'surface') surfaceScene(st);
    else if (screen === 'end') endScreen(st);
    ctx.restore();
  }
  return { draw };
}
