/* ============================================================
   HERO TITLE TYPING EFFECT
   Reveals the hero title character-by-character on load,
   preserving <strong> formatting for bold segments.
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const target = document.querySelector('.hero-title');
  if (!target) return;

  // Flatten the existing markup into a sequence of {char, bold, strongClass} tokens
  const segments = [];
  target.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      for (const char of node.textContent) {
        segments.push({ char, bold: false, strongClass: '' });
      }
    } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'STRONG') {
      for (const char of node.textContent) {
        segments.push({ char, bold: true, strongClass: node.className });
      }
    }
  });

  // Lock in the fully-typed height first so the layout below doesn't
  // jump around as the text fills in.
  const finalHeight = target.getBoundingClientRect().height;
  target.style.minHeight = `${finalHeight}px`;

  // Clear the title and insert a blinking cursor to type against
  target.textContent = '';
  const cursor = document.createElement('span');
  cursor.className = 'typing-cursor';
  target.appendChild(cursor);

  let index = 0;
  let openStrong = null;
  let pausedAfterIntro = false;

  function typeNextChar() {
    if (index >= segments.length) {
      cursor.remove();
      return;
    }

    const { char, bold, strongClass } = segments[index];

    if (bold) {
      if (!openStrong || openStrong.className !== strongClass) {
        openStrong = document.createElement('strong');
        openStrong.className = strongClass;
        target.insertBefore(openStrong, cursor);
      }
      openStrong.append(char);
    } else {
      openStrong = null;
      cursor.before(document.createTextNode(char));
    }

    index++;

    let delay = char === ' ' ? 10 : 10 + Math.random() * 12;

    // Brief pause once "Hi I'm Grace Ma," has been typed out
    if (!pausedAfterIntro && target.textContent.trim().endsWith("Grace Ma,")) {
      pausedAfterIntro = true;
      delay += 450;
    }

    setTimeout(typeNextChar, delay);
  }

  setTimeout(typeNextChar, 300);
});
