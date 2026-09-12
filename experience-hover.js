/* ============================================================
   WORK EXPERIENCE ROW HOVER
   Dims sibling rows when one is hovered. Driven by mouseenter/
   mouseleave + class toggles instead of the CSS :has() selector,
   since :has() isn't reliably supported across all browser
   versions (older Safari, Firefox before 121).
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const list = document.querySelector('.experience-list');
  if (!list) return;

  const rows = list.querySelectorAll('.experience-row');

  rows.forEach((row) => {
    row.addEventListener('mouseenter', () => {
      list.classList.add('has-hover');
      row.classList.add('is-hovered');
    });

    row.addEventListener('mouseleave', () => {
      list.classList.remove('has-hover');
      row.classList.remove('is-hovered');
    });
  });
});
