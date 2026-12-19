/* ============================================================
   CURSOR STAR TRAIL (paint style)
   Stars are stamped along the pointer's path as it moves, like a
   brush. Each star stays where it was painted, then shrinks and
   fades out. Nothing chases the cursor, so there is no lag.
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchOnly = window.matchMedia('(hover: none)').matches;
  if (prefersReducedMotion || isTouchOnly) return;

  // ---- Tuning ------------------------------------------------
  const SPACING = 32;          // px of pointer travel between stamps
  const MAX_PER_MOVE = 12;     // cap stamps per event so fast flicks stay light
  const LIFETIME = 600;        // ms a star stays before it's gone
  const MIN_SIZE = 12;
  const MAX_SIZE = 20;
  const OPACITY = 0.65;         // starting opacity of a fresh star
  const POOL_SIZE = 12;        // max stars on screen at once
  const COLOR_CYCLE = 650;     // px of travel for one full trip through the gradient
  const ROTATION = 90;         // max random tilt per star, degrees
  const END_SCALE = 0.4;       // size a star shrinks to as it dies
  const FADE_CURVE = 2;        // 1 fades evenly; higher holds brightness longer

  const STAR_PATH = 'M12 2 L13.8 9.2 L21 11 L13.8 12.8 L12 20 L10.2 12.8 L3 11 L10.2 9.2 Z';

  // Same gradient stops used by the floating blob, so the trail reads as
  // part of the same color system.
  const GRADIENT_STOPS = ['#5252FF', '#529AFF', '#E15CFF'];

  const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)]
      : [0, 0, 0];
  };
  const GRADIENT_RGB = GRADIENT_STOPS.map(hexToRgb);

  function colorAt(t) {
    const segments = GRADIENT_RGB.length - 1;
    const scaled = t * segments;
    const i = Math.min(Math.floor(scaled), segments - 1);
    const localT = scaled - i;
    const [r1, g1, b1] = GRADIENT_RGB[i];
    const [r2, g2, b2] = GRADIENT_RGB[i + 1];
    const r = Math.round(r1 + (r2 - r1) * localT);
    const g = Math.round(g1 + (g2 - g1) * localT);
    const b = Math.round(b1 + (b2 - b1) * localT);
    return `rgb(${r}, ${g}, ${b})`;
  }

  // The default arrow cursor's hotspot sits at its top-left tip, not its
  // visual center, so nudge stamps to sit on the pointer graphic itself.
  const POINTER_OFFSET_X = 6;
  const POINTER_OFFSET_Y = 6;

  const container = document.createElement('div');
  container.className = 'cursor-trail';
  document.body.appendChild(container);

  // Reuse a fixed pool of star elements instead of creating new ones.
  const pool = [];
  for (let i = 0; i < POOL_SIZE; i++) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.classList.add('cursor-trail-star');
    svg.style.opacity = '0';
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', STAR_PATH);
    svg.appendChild(path);
    container.appendChild(svg);
    pool.push({ el: svg, path, x: 0, y: 0, size: 0, rot: 0, born: 0, alive: false });
  }
  let nextSlot = 0;

  let last = null;        // last stamp position
  let travelled = 0;      // total distance, drives the color cycle
  let running = false;

  function stamp(x, y, now) {
    const s = pool[nextSlot];
    nextSlot = (nextSlot + 1) % POOL_SIZE;
    s.x = x;
    s.y = y;
    s.size = MIN_SIZE + Math.random() * (MAX_SIZE - MIN_SIZE);
    s.rot = Math.random() * ROTATION;
    s.born = now;
    s.alive = true;
    s.el.setAttribute('width', s.size);
    s.el.setAttribute('height', s.size);
    // Ping-pong through the gradient so colors flow smoothly along the stroke.
    const phase = (travelled % (COLOR_CYCLE * 2)) / COLOR_CYCLE;
    s.path.setAttribute('fill', colorAt(phase <= 1 ? phase : 2 - phase));
  }

  document.addEventListener('mousemove', (e) => {
    const x = e.clientX + POINTER_OFFSET_X;
    const y = e.clientY + POINTER_OFFSET_Y;
    const now = performance.now();

    if (!last) {
      last = { x, y };
      stamp(x, y, now);
    } else {
      const dx = x - last.x;
      const dy = y - last.y;
      const dist = Math.hypot(dx, dy);
      if (dist >= SPACING) {
        // Fill the gap between events with evenly spaced stamps. On very
        // fast moves, widen the spacing rather than flooding the screen.
        const count = Math.min(Math.floor(dist / SPACING), MAX_PER_MOVE);
        for (let i = 1; i <= count; i++) {
          const t = i / count;
          travelled += dist / count;
          stamp(last.x + dx * t, last.y + dy * t, now);
        }
        last = { x, y };
      }
    }

    if (!running) {
      running = true;
      requestAnimationFrame(animate);
    }
  });

  // Start a fresh stroke when the pointer re-enters the window.
  document.addEventListener('mouseleave', () => { last = null; });

  function animate(now) {
    let anyAlive = false;

    for (const s of pool) {
      if (!s.alive) continue;
      const age = (now - s.born) / LIFETIME;
      if (age >= 1) {
        s.alive = false;
        s.el.style.opacity = '0';
        continue;
      }
      anyAlive = true;
      const ease = 1 - Math.pow(age, FADE_CURVE); // stays bright, then drops off
      const scale = END_SCALE + (1 - END_SCALE) * (1 - age); // shrinks as it fades
      s.el.style.opacity = String(OPACITY * ease);
      s.el.style.transform =
        `translate(${s.x}px, ${s.y}px) translate(-50%, -50%) rotate(${s.rot}deg) scale(${scale})`;
    }

    // Only keep the loop running while there's something on screen.
    if (anyAlive) {
      requestAnimationFrame(animate);
    } else {
      running = false;
    }
  }
});
