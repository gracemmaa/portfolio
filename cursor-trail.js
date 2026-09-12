/* ============================================================
   CURSOR STAR TRAIL
   A short chain of star icons that follow the pointer, each one
   lagging slightly behind the last and shrinking toward the tail.
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchOnly = window.matchMedia('(hover: none)').matches;
  if (prefersReducedMotion || isTouchOnly) return;

  const STAR_COUNT = 4;
  const MIN_SIZE = 10;
  const MAX_SIZE = 22;

  const STAR_PATH = 'M12 2 L13.8 9.2 L21 11 L13.8 12.8 L12 20 L10.2 12.8 L3 11 L10.2 9.2 Z';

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
    const OPACITY_END = 0.08;
    svg.style.opacity = String(OPACITY_START - (OPACITY_START - OPACITY_END) * t);

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', STAR_PATH);
    path.setAttribute('fill', 'currentColor');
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
