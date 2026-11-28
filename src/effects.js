// Browser-only visual + audio effects. Never reads the PageModel (design §1).
// Every effect is skipped while prefers-reduced-motion is active (Req 6.4, 13.1).

const reduced = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Starfield + drifting fog on a canvas behind the preview (Req 5.11). */
export function startStarfield(canvas) {
  if (!canvas || reduced()) return () => {};
  const ctx = canvas.getContext('2d');
  let stars = [];
  let raf = 0;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(r.width));
    canvas.height = Math.max(1, Math.floor(r.height));
    const density = parseFloat(getComputedStyle(canvas).getPropertyValue('--gc-star-density')) || 1;
    const n = Math.floor((canvas.width * canvas.height) / 6000 * density);
    stars = Array.from({ length: n }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      z: Math.random() * 1.5 + 0.3,
      t: Math.random() * Math.PI * 2,
    }));
  };
  const tick = () => {
    const color = getComputedStyle(canvas).getPropertyValue('--gc-star').trim() || '#fff';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color;
    for (const s of stars) {
      s.t += 0.03;
      s.x -= s.z * 0.25;
      if (s.x < 0) s.x = canvas.width;
      ctx.globalAlpha = 0.45 + Math.sin(s.t) * 0.35;
      ctx.fillRect(s.x, s.y, s.z, s.z);
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(tick);
  };
  resize();
  addEventListener('resize', resize);
  raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); };
}

/** Cursor trail of bats and sparks inside the preview (Req 6.1). */
export function startCursorTrail(area) {
  if (!area || reduced()) return () => {};
  const glyphs = ['\u{1F987}', '✦', '✧', '\u{1F47B}', '✦'];
  let last = 0;
  let i = 0;
  const onMove = (e) => {
    const now = performance.now();
    if (now - last < 45) return;
    last = now;
    const r = area.getBoundingClientRect();
    const s = document.createElement('span');
    s.className = 'gc-trail';
    s.textContent = glyphs[i++ % glyphs.length];
    s.style.left = `${e.clientX - r.left + area.scrollLeft}px`;
    s.style.top = `${e.clientY - r.top + area.scrollTop}px`;
    s.setAttribute('aria-hidden', 'true');
    area.appendChild(s);
    setTimeout(() => s.remove(), 900);
  };
  area.addEventListener('pointermove', onMove);
  return () => area.removeEventListener('pointermove', onMove);
}

/**
 * Spooky square-wave chiptune. Starts muted (gain 0); only unmute() after an
 * explicit user gesture makes sound (Req 6.2, 6.3).
 */
export function createChiptune() {
  let ac = null;
  let gain = null;
  let timer = 0;
  let step = 0;
  // A-minor "haunted house" loop, MIDI note numbers (0 = rest).
  const melody = [69, 72, 76, 75, 76, 72, 69, 0, 68, 71, 74, 73, 74, 71, 68, 0,
    69, 72, 76, 81, 80, 76, 77, 74, 72, 71, 69, 0, 64, 0, 69, 0];
  const bass = [45, 45, 44, 44, 45, 45, 40, 40];
  const hz = (n) => 440 * 2 ** ((n - 69) / 12);
  const blip = (freq, t, dur, type, vol) => {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(gain);
    o.start(t);
    o.stop(t + dur + 0.02);
  };
  const schedule = () => {
    const t = ac.currentTime + 0.05;
    const n = melody[step % melody.length];
    if (n) blip(hz(n), t, 0.16, 'square', 0.18);
    if (step % 4 === 0) blip(hz(bass[(step / 4) % bass.length]), t, 0.5, 'triangle', 0.3);
    step++;
  };
  return {
    get playing() { return !!gain && gain.gain.value > 0; },
    unmute() {
      if (!ac) {
        const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AC) return false;
        ac = new AC();
        gain = ac.createGain();
        gain.gain.value = 0;
        gain.connect(ac.destination);
      }
      ac.resume();
      gain.gain.value = 0.35;
      if (!timer) timer = setInterval(schedule, 180);
      return true;
    },
    mute() {
      if (gain) gain.gain.value = 0;
      clearInterval(timer);
      timer = 0;
    },
  };
}
