/* LabSiber — interaction layer.
   Phosphor console: draggable window, reveal on scroll, logo glitch, and a
   hidden matrix easter egg. Vanilla JS, no dependencies. */

(function () {
  'use strict';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const view = document.getElementById('view');

  document.documentElement.classList.add('js-motion');

  /* --------------------------------------------------------------- reveal */

  let observer = null;

  function observeReveals() {
    const nodes = document.querySelectorAll('[data-reveal]:not(.is-in)');
    if (reduce.matches || !('IntersectionObserver' in window)) {
      nodes.forEach((el) => el.classList.add('is-in'));
      return;
    }
    if (!observer) {
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    }
    nodes.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------ draggable */

  const wired = new WeakSet();

  function setupDraggable(win) {
    if (wired.has(win)) return;
    wired.add(win);

    const stage = win.closest('[data-drag-stage]');
    const handle = (win.dataset.dragHandle && win.querySelector(win.dataset.dragHandle)) || win;

    if (stage) {
      const sw = stage.clientWidth;
      const sh = stage.clientHeight;
      const ww = win.offsetWidth || 320;
      const wh = win.offsetHeight || 260;
      win.style.left = Math.max(4, Math.round((sw - ww) / 2)) + 'px';
      win.style.top = Math.max(4, Math.round((sh - wh) / 2)) + 'px';
    }

    let drag = null;

    function bounds() {
      if (stage) {
        const rect = stage.getBoundingClientRect();
        return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
      }
      return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    }

    function onDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (event.target.closest('button, a, input, textarea, select')) return;
      const rect = win.getBoundingClientRect();
      drag = { id: event.pointerId, dx: event.clientX - rect.left, dy: event.clientY - rect.top };
      win.classList.add('is-dragging');
      try { handle.setPointerCapture(event.pointerId); } catch { /* ignore */ }
      event.preventDefault();
    }

    function onMove(event) {
      if (!drag || event.pointerId !== drag.id) return;
      const box = bounds();
      const w = win.offsetWidth;
      const h = win.offsetHeight;
      let left = event.clientX - drag.dx - box.left;
      let top = event.clientY - drag.dy - box.top;
      left = Math.max(0, Math.min(left, Math.max(0, box.width - w)));
      top = Math.max(0, Math.min(top, Math.max(0, box.height - h)));
      win.style.left = Math.round(left) + 'px';
      win.style.top = Math.round(top) + 'px';
    }

    function onUp(event) {
      if (!drag) return;
      if (event && event.pointerId !== undefined && event.pointerId !== drag.id) return;
      drag = null;
      win.classList.remove('is-dragging');
    }

    handle.addEventListener('pointerdown', onDown);
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onUp);
    handle.addEventListener('pointercancel', onUp);
  }

  function setupDraggables() {
    document.querySelectorAll('[data-drag-window]').forEach(setupDraggable);
  }

  /* --------------------------------------------------------------- glitch */

  document.addEventListener('click', (event) => {
    const brand = event.target.closest('.brand');
    if (!brand || reduce.matches) return;
    brand.classList.remove('is-glitch');
    void brand.offsetWidth;
    brand.classList.add('is-glitch');
  });

  document.addEventListener('animationend', (event) => {
    const brand = event.target && event.target.closest ? event.target.closest('.brand') : null;
    if (brand) brand.classList.remove('is-glitch');
  });

  /* --------------------------------------------------------------- matrix */

  let matrixRunning = false;

  function runMatrix() {
    if (matrixRunning || reduce.matches) return;
    matrixRunning = true;

    const canvas = document.createElement('canvas');
    canvas.className = 'matrix-rain';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    const glyphs = '01ABCDEF#$%&*<>/\\|{}[]+=~';
    const size = 16;
    let columns = Math.floor(canvas.width / size);
    let drops = Array.from({ length: columns }, () => Math.floor(Math.random() * -40));
    let frame = 0;
    let timer = 0;

    function draw() {
      ctx.fillStyle = 'rgba(4, 6, 4, 0.09)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = size + 'px ui-monospace, monospace';
      for (let i = 0; i < drops.length; i += 1) {
        const glyph = glyphs[Math.floor(Math.random() * glyphs.length)];
        const x = i * size;
        const y = drops[i] * size;
        ctx.fillStyle = Math.random() > 0.975 ? '#e8ffd0' : '#b8ff4a';
        ctx.fillText(glyph, x, y);
        if (y > canvas.height && Math.random() > 0.972) drops[i] = 0;
        drops[i] += 1;
      }
      frame = requestAnimationFrame(draw);
    }

    function stop() {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.removeEventListener('resize', resize);
      document.removeEventListener('keydown', onKey);
      canvas.classList.add('is-fading');
      window.setTimeout(() => {
        canvas.remove();
        matrixRunning = false;
      }, 700);
    }

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      columns = Math.floor(canvas.width / size);
      drops = Array.from({ length: columns }, () => Math.floor(Math.random() * -40));
    }

    function onKey(event) {
      if (event.key === 'Escape') stop();
    }

    window.addEventListener('resize', resize);
    document.addEventListener('keydown', onKey);
    timer = window.setTimeout(stop, 6000);
    draw();
  }

  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let sequence = [];

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented) return;
    const target = event.target;
    if (target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    sequence.push(key);
    if (sequence.length > KONAMI.length) sequence.shift();
    if (sequence.join('|') === KONAMI.join('|')) {
      sequence = [];
      runMatrix();
    }
  });

  /* ------------------------------------------------------------ lifecycle */

  function refresh() {
    setupDraggables();
    observeReveals();
  }

  if (view) {
    const mutation = new MutationObserver(() => refresh());
    mutation.observe(view, { childList: true, subtree: false });
  }
  window.addEventListener('hashchange', () => window.setTimeout(refresh, 0));

  reduce.addEventListener?.('change', () => observeReveals());

  refresh();
})();
