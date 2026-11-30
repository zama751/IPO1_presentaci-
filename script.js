/* =========================================================
   Guia d'emergències · navegació, quiz i cronòmetre
   ========================================================= */
(() => {
  'use strict';
  if (/[?&]export\b/.test(location.search)) document.body.classList.add('is-export');
  if (/[?&]bgonly\b/.test(location.search)) document.body.classList.add('is-bgonly');
  { const m = location.search.match(/[?&]cap=([a-z0-9,]+)/); if (m) m[1].split(',').forEach(c => document.body.classList.add('cap-' + c)); }

  const W = 1600, H = 900;
  const deck = document.getElementById('deck');
  const slides = Array.from(deck.querySelectorAll('.slide'));
  const total = slides.length;
  const bar = document.getElementById('progressBar');
  const counter = document.getElementById('counter');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const fsBtn = document.getElementById('fsBtn');
  const dotsNav = document.getElementById('dots');
  let current = -1;

  /* ---------- Escalat de l'escenari ---------- */
  function fit() {
    const s = Math.min(window.innerWidth / W, window.innerHeight / H);
    deck.style.setProperty('--scale', s.toFixed(4));
  }
  window.addEventListener('resize', fit);
  fit();

  // Si el navegador desplaça un contenidor per mostrar un element amb focus, el tornem a lloc
  const viewport = document.getElementById('viewport');
  [viewport, deck, ...slides].forEach((el) => {
    el.addEventListener('scroll', () => { el.scrollTop = 0; el.scrollLeft = 0; });
  });

  /* ---------- Punts de navegació ---------- */
  const dots = slides.map((slide, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Diapositiva ${i + 1}: ${slide.dataset.title || ''}`);
    b.addEventListener('click', () => go(i));
    dotsNav.appendChild(b);
    return b;
  });

  /* ---------- Canvi de diapositiva ---------- */
  function go(index) {
    const i = Math.max(0, Math.min(total - 1, index));
    if (i === current) return;
    current = i;

    slides.forEach((s, k) => {
      const active = k === i;
      s.classList.toggle('is-active', active);
      s.classList.toggle('is-past', k < i);
      s.setAttribute('aria-hidden', String(!active));
      s.inert = !active;
    });

    const slide = slides[i];
    deck.classList.toggle('is-dark', slide.classList.contains('theme-dark'));
    deck.classList.toggle('is-cover', i === 0);

    bar.style.width = `${((i + 1) / total) * 100}%`;
    counter.textContent = `${i + 1} / ${total}`;
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === total - 1;
    dots.forEach((d, k) => d.setAttribute('aria-current', String(k === i)));
    document.title = `${i + 1}. ${slide.dataset.title} · Traumatismes, esquinços i fractures`;

    if (history.replaceState) history.replaceState(null, '', `#${i + 1}`);
  }

  const next = () => go(current + 1);
  const prev = () => go(current - 1);

  prevBtn.addEventListener('click', prev);
  nextBtn.addEventListener('click', next);

  /* ---------- Teclat (també comandaments de presentació) ---------- */
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const onButton = e.target.closest && e.target.closest('button');

    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
      case 'PageDown':
        e.preventDefault(); next(); break;
      case ' ':
        if (onButton) return; // l'espai activa el botó amb focus
        e.preventDefault(); e.shiftKey ? prev() : next(); break;
      case 'ArrowLeft':
      case 'ArrowUp':
      case 'PageUp':
        e.preventDefault(); prev(); break;
      case 'Home':
        e.preventDefault(); go(0); break;
      case 'End':
        e.preventDefault(); go(total - 1); break;
      case 'f':
      case 'F':
        e.preventDefault(); toggleFullscreen(); break;
      default:
        if (/^[1-9]$/.test(e.key)) go(Number(e.key) - 1);
        else if (e.key === '0') go(9);
    }
  });

  /* ---------- Gestos tàctils ---------- */
  let touchX = null, touchY = null;
  document.addEventListener('touchstart', (e) => {
    touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? next : prev)();
    touchX = touchY = null;
  }, { passive: true });

  /* ---------- Pantalla completa ---------- */
  const fsUse = fsBtn.querySelector('use');
  function isFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function toggleFullscreen() {
    const el = document.documentElement;
    if (!isFullscreen()) {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) Promise.resolve(req.call(el)).catch(() => {});
    } else {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) Promise.resolve(exit.call(document)).catch(() => {});
    }
  }
  function syncFs() {
    const on = isFullscreen();
    fsUse.setAttribute('href', on ? '#i-shrink' : '#i-expand');
    fsBtn.setAttribute('aria-label', on ? 'Sortir de pantalla completa' : 'Pantalla completa');
    setTimeout(fit, 50);
  }
  fsBtn.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', syncFs);
  document.addEventListener('webkitfullscreenchange', syncFs);

  /* ---------- Amagar controls en repòs ---------- */
  let idleTimer;
  function wake() {
    document.body.classList.remove('is-idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => document.body.classList.add('is-idle'), 3000);
  }
  ['mousemove', 'mousedown', 'touchstart'].forEach((ev) => document.addEventListener(ev, wake, { passive: true }));
  wake();

  /* ---------- Preguntes interactives ---------- */
  const quizzes = Array.from(document.querySelectorAll('.quiz'));
  quizzes.forEach((quiz) => {
    const answer = quiz.dataset.answer;
    const fb = quiz.querySelector('.quiz__fb');
    quiz.querySelectorAll('.opt').forEach((opt) => {
      opt.addEventListener('click', () => {
        if (quiz.classList.contains('is-answered')) return;
        quiz.classList.add('is-answered');
        const ok = opt.dataset.option === answer;
        quiz.querySelectorAll('.opt').forEach((o) => {
          o.disabled = true;
          if (o.dataset.option === answer) o.classList.add('is-correct');
        });
        if (!ok) opt.classList.add('is-wrong');
        fb.textContent = ok ? fb.dataset.ok : fb.dataset.ko;
        fb.classList.add('is-shown', ok ? 'is-ok' : 'is-ko');
      });
    });
  });
  document.getElementById('quizReset').addEventListener('click', () => {
    quizzes.forEach((quiz) => {
      quiz.classList.remove('is-answered');
      quiz.querySelectorAll('.opt').forEach((o) => { o.disabled = false; o.classList.remove('is-correct', 'is-wrong'); });
      const fb = quiz.querySelector('.quiz__fb');
      fb.textContent = '';
      fb.classList.remove('is-shown', 'is-ok', 'is-ko');
    });
  });

  /* ---------- Cronòmetre de la demostració ---------- */
  const timer = document.getElementById('timer');
  const timeEl = document.getElementById('timerTime');
  const toggle = document.getElementById('timerToggle');
  const toggleUse = toggle.querySelector('use');
  const LIMIT = 4 * 60; // 4 minuts
  let elapsed = 0, startedAt = 0, tick = null;

  function render() {
    const secs = Math.floor(elapsed / 1000);
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    timeEl.textContent = `${m}:${s}`;
    timer.classList.toggle('is-over', secs >= LIMIT);
  }
  function setRunning(on) {
    timer.classList.toggle('is-running', on);
    toggleUse.setAttribute('href', on ? '#i-pause' : '#i-play');
    toggle.setAttribute('aria-label', on ? 'Aturar cronòmetre' : 'Iniciar cronòmetre');
  }
  toggle.addEventListener('click', () => {
    if (tick) {
      clearInterval(tick); tick = null;
      elapsed += Date.now() - startedAt;
      setRunning(false);
    } else {
      const base = elapsed;
      startedAt = Date.now();
      tick = setInterval(() => { elapsed = base + (Date.now() - startedAt); render(); elapsed = base; }, 250);
      setRunning(true);
    }
  });
  document.getElementById('timerReset').addEventListener('click', () => {
    if (tick) { clearInterval(tick); tick = null; }
    elapsed = 0; render(); setRunning(false);
  });

  /* ---------- Inici (permet obrir directament #5, etc.) ---------- */
  const fromHash = () => {
    const n = parseInt(location.hash.slice(1), 10);
    return Number.isFinite(n) ? n - 1 : 0;
  };
  window.addEventListener('hashchange', () => go(fromHash()));
  go(fromHash());

  // Eina d'exportació a Canva (només amb ?extract)
  if (/[?&]extract\b/.test(location.search)) { const t = document.createElement('script'); t.src = 'tools/extract.js'; document.body.appendChild(t); }
})();
