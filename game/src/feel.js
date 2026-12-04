export function createFeel() {
  let trauma = 0, freeze = 0, clock = 0;
  return {
    trigger(kind) {
      if (kind === 'scan') { freeze = Math.max(freeze, 0.05); trauma = Math.min(1, trauma + 0.08); }
      if (kind === 'discovery') { freeze = Math.max(freeze, 0.12); trauma = Math.min(1, trauma + 0.42); }
    },
    update(dt) { clock += dt; freeze = Math.max(0, freeze - dt); trauma = Math.max(0, trauma - dt * 1.5); },
    get stopped() { return freeze > 0; },
    shake() { const amplitude = trauma * trauma * 9; return { x:Math.sin(clock * 79) * amplitude, y:Math.cos(clock * 67) * amplitude }; },
  };
}
