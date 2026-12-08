/**
 * Vanilla JS spring physics engine and card tilt binder matching simeydotme/pokemon-cards-css.
 */

export const SPRING_PRESETS = {
  interact: {stiffness: 0.066, damping: 0.25},
  popover: {stiffness: 0.033, damping: 0.45},
  snap: {stiffness: 0.01, damping: 0.06}
};

export function clamp(value, min = 0, max = 100) {
  return Math.min(Math.max(value, min), max);
}

export function round(value, precision = 3) {
  return parseFloat(value.toFixed(precision));
}

export function adjust(value, fromMin, fromMax, toMin, toMax) {
  return round(toMin + ((toMax - toMin) * (value - fromMin)) / (fromMax - fromMin));
}

function cloneValue(val) {
  return typeof val === 'object' && val !== null ? {...val} : val;
}

function stepScalar(last, current, target, stiffness, damping, dt) {
  const delta = target - current;
  const velocity = (current - last) / dt;
  const acceleration = stiffness * delta - damping * velocity;
  const next = current + (velocity + acceleration) * dt;
  const settled = Math.abs(delta) < 0.005 && Math.abs(next - current) < 0.005;
  return settled ? {value: target, last: target, settled: true} : {value: next, last: current, settled: false};
}

function stepSpringState(last, current, target, stiffness, damping, dt) {
  if (typeof target !== 'object' || target === null) {
    return stepScalar(last, current, target, stiffness, damping, dt);
  }
  let allSettled = true;
  const nextVal = {};
  const nextLast = {};
  for (const key of Object.keys(target)) {
    const res = stepScalar(last[key], current[key], target[key], stiffness, damping, dt);
    nextVal[key] = res.value;
    nextLast[key] = res.last;
    if (!res.settled) allSettled = false;
  }
  return {value: nextVal, last: nextLast, settled: allSettled};
}

function createSpringMethods(state, notify, loop) {
  const stop = () => {
    if (state.rafId !== null) cancelAnimationFrame(state.rafId);
    state.rafId = null;
    state.lastTime = 0;
  };
  const set = (nextTarget, opts = {}) => {
    state.target = cloneValue(nextTarget);
    if (opts.hard) {
      stop();
      state.current = cloneValue(nextTarget);
      state.last = cloneValue(nextTarget);
      return notify();
    }
    if (state.rafId === null) {
      state.lastTime = 0;
      state.rafId = requestAnimationFrame(loop);
    }
  };
  return {set, stop};
}

/**
 * Create a reactive spring matching Svelte's spring motion.
 * @param {number|Record<string, number>} initialValue
 * @param {{ stiffness?: number, damping?: number }} [options]
 */
export function createSpring(initialValue, options = {}) {
  const state = {
    stiffness: options.stiffness ?? SPRING_PRESETS.interact.stiffness,
    damping: options.damping ?? SPRING_PRESETS.interact.damping,
    current: cloneValue(initialValue),
    last: cloneValue(initialValue),
    target: cloneValue(initialValue),
    rafId: null,
    lastTime: 0
  };
  const subscribers = new Set();
  const notify = () => {
    const snapshot = cloneValue(state.current);
    for (const fn of subscribers) fn(snapshot);
  };
  const loop = now => {
    const dt = state.lastTime ? Math.min(now - state.lastTime, 32) / 16.6667 : 1;
    state.lastTime = now;
    const step = stepSpringState(state.last, state.current, state.target, state.stiffness, state.damping, dt);
    state.current = step.value;
    state.last = step.last;
    notify();
    state.rafId = step.settled ? (state.lastTime = 0, null) : requestAnimationFrame(loop);
  };
  const {set, stop} = createSpringMethods(state, notify, loop);
  return {
    get stiffness() { return state.stiffness; },
    set stiffness(v) { state.stiffness = v; },
    get damping() { return state.damping; },
    set damping(v) { state.damping = v; },
    get: () => cloneValue(state.current),
    set,
    stop,
    subscribe(fn) {
      subscribers.add(fn);
      fn(cloneValue(state.current));
      return () => subscribers.delete(fn);
    }
  };
}

function applyTiltCssVars(stageEl, rotate, rotateDelta) {
  const rx = rotate.x + (rotateDelta?.x ?? 0);
  const ry = rotate.y + (rotateDelta?.y ?? 0);
  stageEl.style.setProperty('--rotate-x', `${round(rx, 2)}deg`);
  stageEl.style.setProperty('--rotate-y', `${round(ry, 2)}deg`);
}

function computePointerRotate(rect, clientX, clientY) {
  const px = clamp(round((100 / rect.width) * (clientX - rect.left)));
  const py = clamp(round((100 / rect.height) * (clientY - rect.top)));
  return {x: round(-((px - 50) / 3.5)), y: round((py - 50) / 3.5)};
}

function applyPreset(springs, preset) {
  for (const sp of springs) {
    sp.stiffness = preset.stiffness;
    sp.damping = preset.damping;
  }
}

function attachTiltEvents(stageEl, onMove, onLeave) {
  const moveEvents = ['pointermove', 'touchmove'];
  const leaveEvents = ['pointerleave', 'pointercancel', 'touchend'];
  for (const ev of moveEvents) stageEl.addEventListener(ev, onMove, {passive: true});
  for (const ev of leaveEvents) stageEl.addEventListener(ev, onLeave, {passive: true});
  return () => {
    for (const ev of moveEvents) stageEl.removeEventListener(ev, onMove);
    for (const ev of leaveEvents) stageEl.removeEventListener(ev, onLeave);
  };
}

/**
 * Bind pointer/touch spring tilt CSS variables to a .holo-card-stage element.
 * @param {HTMLElement} stageEl
 * @param {{ snapDelay?: number }} [options]
 */
export function bindCardTilt(stageEl, options = {}) {
  if (!stageEl) return {setRotateDelta() {}, destroy() {}, reset() {}};
  const snapDelay = options.snapDelay ?? 160;
  const springRotate = createSpring({x: 0, y: 0}, SPRING_PRESETS.interact);
  const springs = [springRotate];
  let rotateDelta = {x: 0, y: 0};
  let leaveTimer = null;

  const sync = () => applyTiltCssVars(stageEl, springRotate.get(), rotateDelta);
  const unsub = springRotate.subscribe(sync);

  const onMove = event => {
    clearTimeout(leaveTimer);
    const pt = event.type === 'touchmove' ? event.touches[0] : event;
    const rect = pt ? stageEl.getBoundingClientRect() : null;
    if (!rect || !rect.width || !rect.height) return;
    stageEl.classList.add('is-interacting');
    applyPreset(springs, SPRING_PRESETS.interact);
    springRotate.set(computePointerRotate(rect, pt.clientX, pt.clientY));
  };

  const snapBack = (delay = snapDelay) => {
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(() => {
      stageEl.classList.remove('is-interacting');
      applyPreset(springs, SPRING_PRESETS.snap);
      springRotate.set({x: 0, y: 0});
    }, delay);
  };

  const detach = attachTiltEvents(stageEl, onMove, () => snapBack(snapDelay));
  return {
    setRotateDelta(delta) { rotateDelta = delta; sync(); },
    reset() { snapBack(0); },
    destroy() {
      clearTimeout(leaveTimer);
      detach();
      unsub();
      springRotate.stop();
    }
  };
}
