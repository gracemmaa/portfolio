/* ============================================================
   CURSOR STAR TRAIL
   A short chain of star icons that follow the pointer, each one
   lagging slightly behind the last and shrinking toward the tail.
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchOnly = window.matchMedia('(hover: none)').matches;
  if (prefersReducedMotion || isTouchOnly) return;

  const STAR_COUNT = 8;
  const MIN_SIZE = 8;
  const MAX_SIZE = 22;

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
  // visual center — nudge the tracked point so the trail centers on the
  // pointer graphic itself rather than that tip coordinate.
  const POINTER_OFFSET_X = 6;
  const POINTER_OFFSET_Y = 6;

  const container = document.createElement('div');
  container.className = 'cursor-trail';
  document.body.appendChild(container);

  const stars = [];
  const positions = [];
  let mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  let hasMoved = false;

  for (let i = 0; i < STAR_COUNT; i++) {
    const t = i / (STAR_COUNT - 1);
    const size = MAX_SIZE - (MAX_SIZE - MIN_SIZE) * t;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    svg.classList.add('cursor-trail-star');
    const OPACITY_START = 0.55;
    const OPACITY_END = 0.22;
    svg.style.opacity = String(OPACITY_START - (OPACITY_START - OPACITY_END) * t);

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', STAR_PATH);
    // Bias toward the pink end of the gradient earlier in the trail, since
    // the tail stars are small/faint and would otherwise barely show it.
    path.setAttribute('fill', colorAt(Math.pow(t, 0.55)));
    svg.appendChild(path);

    container.appendChild(svg);
    stars.push(svg);
    positions.push({ x: mouse.x, y: mouse.y });
  }

  document.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX + POINTER_OFFSET_X;
    mouse.y = e.clientY + POINTER_OFFSET_Y;
    if (!hasMoved) {
      hasMoved = true;
      positions.forEach((pos) => {
        pos.x = mouse.x;
        pos.y = mouse.y;
      });
    }
  });

  function animate() {
    let target = mouse;

    positions.forEach((pos, i) => {
      const ease = 0.16 - i * 0.02;
      pos.x += (target.x - pos.x) * ease;
      pos.y += (target.y - pos.y) * ease;

      stars[i].style.transform = `translate(${pos.x}px, ${pos.y}px) translate(-50%, -50%) rotate(${i * 6}deg)`;

      target = pos;
    });

    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
});
