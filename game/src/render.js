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
  function drawWorld(st) {
    const { ship, map } = st, ox = ship.x - 640, oy = ship.y - 360;
    ctx.fillStyle = PALETTE.space; ctx.fillRect(0, 0, 1280, 720);
    for (const star of starSeed) { ctx.fillStyle = star.r === 2 ? '#a7b6c6' : '#536b86'; ctx.fillRect((star.x - ox + 6000) % 6000 % 1280, (star.y - oy + 6000) % 6000 % 720, star.r, star.r); }
    for (const planet of map.planets) {
      const x = planet.x - ox, y = planet.y - oy, glow = ctx.createRadialGradient(x - 30, y - 30, 5, x, y, planet.radius);
      glow.addColorStop(0, '#d3c8a9'); glow.addColorStop(.4, planet.color); glow.addColorStop(1, '#182537');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, planet.radius, 0, Math.PI * 2); ctx.fill();
    }
    if (st.target) { ctx.strokeStyle = '#f2b94b99'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(640, 360); ctx.lineTo(st.target.x - ox, st.target.y - oy); ctx.stroke(); }
    for (const hulk of map.hulks) {
      if (!['lost', 'towed'].includes(hulk.state)) continue;
      const x = hulk.x - ox, y = hulk.y - oy; ctx.fillStyle = hulk.scanned ? PALETTE.salvage : '#a96b50';
      ctx.beginPath(); ctx.arc(x, y, hulk === st.tow ? 24 : 14, 0, Math.PI * 2); ctx.fill();
      if (hulk.scanned || st.target?.name === hulk.name) label(hulk.name, x + 20, y, TYPE.Info, PALETTE.text, 240);
    }
    ctx.save(); ctx.translate(640, 360); ctx.rotate(ship.angle);
    if (ship.thrusting) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#f2b94b'; ctx.beginPath(); ctx.moveTo(-15, -7); ctx.lineTo(-54, 0); ctx.lineTo(-15, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
    ctx.fillStyle = PALETTE.tug; ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-17, -14); ctx.lineTo(-11, 0); ctx.lineTo(-17, 14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e2c28a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(-48, 0); ctx.stroke();
    if (st.tow) { ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(st.tow.x - ship.x, st.tow.y - ship.y); ctx.stroke(); }
    ctx.restore();
    const dock = map.anchor; ctx.fillStyle = '#73bd8c'; ctx.fillRect(dock.x - ox - 9, dock.y - oy - 9, 18, 18);
    if (st.flare) { ctx.fillStyle = '#f2b94b12'; ctx.fillRect(0, 0, 1280, 720); }
  }
  function titleScreen(st) {
    ctx.fillStyle = '#061323e8'; ctx.fillRect(64, 170, 1152, 400);
    label('DEAD RECKONING', 100, 225, '700 58px system-ui', PALETTE.text, 1080);
    label('TOW THE LOST HOME', 104, 274, TYPE.Heading, PALETTE.flare, 1060);
    label('12 HULKS · 3 SECTORS · 41 SOULS · 1 FLARE', 104, 323, TYPE.Numeric, PALETTE.text, 1060);
    label('PRESS ENTER / CLICK TO FLY', 104, 383, TYPE.Heading, PALETTE.salvage, 1060);
    label('A/D TURN · W THRUST · S REVERSE · E GRAPPLE · Q STRIP · SPACE SCAN · X CUT', 104, 442, TYPE.Info, PALETTE.text, 1060);
    label(`SEED ${st.map.seed} · SV WINCH`, 104, 496, TYPE.Info, PALETTE.text, 1060);
  }
  function board(st) {
    ctx.fillStyle = '#061323f2'; ctx.fillRect(0, 0, 1280, 720);
    label('THE PALE REACH · SECTOR BOARD', 48, 58, TYPE.Heading, PALETTE.text, 1180);
    const starts = [58, 466, 874], labels = st.map.sectors;
    labels.forEach((name, sector) => {
      label(name, starts[sector], 116, TYPE.Emphasis, PALETTE.flare, 360);
      const hulks = st.map.hulks.filter((hulk) => hulk.sector === sector);
      hulks.forEach((hulk, index) => {
        const rowY = 165 + index * 66, color = hulk.state === 'carrion' ? '#df665a' : hulk.state === 'rescued' ? PALETTE.salvage : PALETTE.text;
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(starts[sector] + 9, rowY - 9, 7, 0, Math.PI * 2); ctx.fill();
        label(`${hulk.name} · ${hulk.crew} SOULS`, starts[sector] + 28, rowY, TYPE.Info, color, 345);
        label(`${Math.ceil(hulk.life / 75)} SOL · CARRION ${Math.ceil(hulk.carrionAt / 75)}`, starts[sector] + 28, rowY + 30, TYPE.Info, PALETTE.text, 345);
      });
    });
    ctx.strokeStyle = '#f2b94b99'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(640, 432); ctx.lineTo(274, 430); ctx.moveTo(640, 432); ctx.lineTo(640, 430); ctx.moveTo(640, 432); ctx.lineTo(1006, 430); ctx.stroke();
    for (const x of [274, 640, 1006]) { ctx.fillStyle = PALETTE.salvage; ctx.beginPath(); ctx.arc(x, 430, 8, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = PALETTE.flare; ctx.fillRect(632, 424, 16, 16);
    ctx.fillStyle = '#101d2b'; ctx.fillRect(48, 468, 1184, 218);
    label('A · DIRECT BURN  5.0 t / 2.2 SOL', 72, 513, TYPE.Numeric, PALETTE.text, 530);
    label('B · SLINGSHOT  1.9 t / 4.9 SOL', 670, 513, TYPE.Numeric, PALETTE.salvage, 550);
    label(`SV CARRION · ${st.lost} HULKS LOST`, 72, 562, TYPE.Info, PALETTE.tug, 530);
    label(`FLARE FORECAST · IN ${Math.ceil(st.flareIn)} s · 20 s DURATION`, 670, 562, TYPE.Info, PALETTE.flare, 550);
    label('ROUTE COST: DIRECT BURN SAVES SOLS · SLINGSHOT SAVES FUEL', 72, 628, TYPE.Info, PALETTE.text, 1120);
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
  function endScreen(st) {
    ctx.fillStyle = '#061323f2'; ctx.fillRect(0, 0, 1280, 720);
    const rank = rankForSouls(st.souls), success = st.souls >= 120 && st.endReason === 'SOL 9 COMPLETE';
    label(success ? 'THE SECTOR IS CLEAR' : `MISSION ENDED · ${st.endReason}`, 54, 68, TYPE.Heading, success ? PALETTE.salvage : PALETTE.flare, 1170);
    label(`SOULS SAVED ${st.souls}/240 · RANK ${rank}`, 54, 132, TYPE.Heading, PALETTE.text, 1170);
    label(`HULKS TOWED ${st.towed} · RESCUED ${st.rescued} · STRIPPED ${st.stripped} · LOST ${st.lost}`, 54, 194, TYPE.Info, PALETTE.text, 1170);
    label(`SALVAGE ${st.credits} CR · CARRION ${st.carrion} SOULS · FUEL SAVED ${st.fuelSaved.toFixed(1)} t`, 54, 238, TYPE.Info, PALETTE.text, 1170);
    label('SALVAGE LOG', 54, 320, TYPE.Emphasis, PALETTE.salvage, 1170);
    st.log.slice(0, 4).forEach((entry, i) => label(entry, 54, 366 + i * 42, TYPE.Info, PALETTE.text, 1160));
    label(`SOULS ${st.souls}/240 · SOL ${st.sol}/9 · RANK ${rank}`, 54, 610, TYPE.Numeric, PALETTE.flare, 1170);
    label('ENTER · FLY AGAIN', 54, 666, TYPE.Emphasis, PALETTE.text, 1170);
  }
  function draw(st, screen, shake = { x:0, y:0 }) {
    ctx.save(); ctx.translate(shake.x, shake.y); drawWorld(st);
    if (screen === 'title') titleScreen(st);
    else if (screen === 'play') playHud(st);
    else if (screen === 'board') board(st);
    else if (screen === 'manifest') manifest(st);
    else if (screen === 'end') endScreen(st);
    ctx.restore();
  }
  return { draw };
}
