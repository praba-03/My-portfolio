/* Warm-amber 3D Ability Card overlay: loader (0 -> 100%), floating embers canvas, tilt, drag inertia & flip */
(function () {
  'use strict';

  var d = document;
  var overlay = d.getElementById('ability-overlay');
  if (!overlay) return;

  var loader = d.getElementById('ac-loader');
  var loaderFill = d.getElementById('ac-loader-fill');
  var loaderPct = d.getElementById('ac-loader-pct');
  var stage = d.getElementById('ac-stage');
  var card = d.getElementById('ac-card');
  var flipBtn = d.getElementById('ac-flip-btn');
  var resetBtn = d.getElementById('ac-reset-btn');
  var closeBtn = d.getElementById('ability-close');
  var canvas = d.getElementById('ability-embers');
  var sheens = card ? card.querySelectorAll('.ac-sheen') : [];
  var reduced = window.PSCore && window.PSCore.reduced;

  var opener = null;
  var isOpen = false;
  var rafCard = null;
  var rafEmbers = null;

  var state = {
    flipped: false,
    tiltX: 0, tiltY: 0, tTiltX: 0, tTiltY: 0,
    dragY: 0, dragVel: 0,
    dragging: false, moved: false, startX: 0, lastX: 0
  };

  /* Amber particle canvas */
  var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  var embers = [];

  function initEmbers() {
    if (!ctx || !canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    embers = [];
    var count = reduced ? 0 : Math.min(48, Math.floor(window.innerWidth / 28));
    for (var i = 0; i < count; i++) {
      embers.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 2.6 + 0.8,
        vy: -(Math.random() * 0.45 + 0.14),
        vx: (Math.random() - 0.5) * 0.25,
        a: Math.random() * 0.55 + 0.18
      });
    }
  }

  function tickEmbers() {
    if (!isOpen || !ctx || reduced) { rafEmbers = null; return; }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (var i = 0; i < embers.length; i++) {
      var p = embers[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -12) { p.y = canvas.height + 12; p.x = Math.random() * canvas.width; }
      if (p.x < -12) p.x = canvas.width + 12;
      if (p.x > canvas.width + 12) p.x = -12;
      ctx.fillStyle = 'rgba(242, 190, 108, ' + p.a.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    rafEmbers = requestAnimationFrame(tickEmbers);
  }

  function applyTransform() {
    if (!card) return;
    var base = state.flipped ? 180 : 0;
    var rx = reduced ? 0 : state.tiltX;
    var ry = reduced ? base : (base + state.tiltY + state.dragY);
    card.style.transform = 'rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
  }

  function updateSheen(nx, ny, on) {
    if (reduced) return;
    sheens.forEach(function (s) {
      s.style.setProperty('--gx', (nx * 100).toFixed(1) + '%');
      s.style.setProperty('--gy', (ny * 100).toFixed(1) + '%');
      s.style.setProperty('--go', on ? '1' : '0');
    });
  }

  function setFlipped(next) {
    state.flipped = next;
    state.dragY = 0;
    state.dragVel = 0;
    if (card) card.setAttribute('aria-pressed', String(next));
    if (flipBtn) flipBtn.textContent = next ? 'Show Front' : 'Flip Card';
    if (card) {
      card.style.transition = reduced ? '' : 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1)';
      applyTransform();
      if (!reduced) setTimeout(function () { if (!state.dragging) card.style.transition = ''; }, 640);
    }
  }

  function resetCard() {
    state.tiltX = 0; state.tiltY = 0; state.tTiltX = 0; state.tTiltY = 0; state.dragY = 0; state.dragVel = 0;
    updateSheen(0.5, 0.28, false);
    if (card) {
      card.style.transition = reduced ? '' : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)';
      applyTransform();
      if (!reduced) setTimeout(function () { card.style.transition = ''; }, 480);
    }
  }

  function tickCard() {
    if (!isOpen || reduced) { rafCard = null; return; }
    if (!state.dragging) {
      state.tiltX += (state.tTiltX - state.tiltX) * 0.12;
      state.tiltY += (state.tTiltY - state.tiltY) * 0.12;
      if (Math.abs(state.dragVel) > 0.05) {
        state.dragY += state.dragVel;
        state.dragVel *= 0.92;
      }
      applyTransform();
    }
    rafCard = requestAnimationFrame(tickCard);
  }

  function openOverlay(btn) {
    opener = btn || d.activeElement;
    isOpen = true;
    state.flipped = false;
    state.dragY = 0;
    state.dragVel = 0;
    if (card) card.setAttribute('aria-pressed', 'false');
    if (flipBtn) flipBtn.textContent = 'Flip Card';

    overlay.hidden = false;
    if (window.PSCore) window.PSCore.setLocked(true);
    initEmbers();
    if (!reduced && !rafEmbers) tickEmbers();
    requestAnimationFrame(function () { overlay.classList.add('is-open'); });

    if (reduced) {
      if (loader) loader.hidden = true;
      if (stage) stage.hidden = false;
      applyTransform();
      if (closeBtn) closeBtn.focus({ preventScroll: true });
      return;
    }

    if (loader) loader.hidden = false;
    if (stage) stage.hidden = true;
    var start = performance.now();
    var dur = 950;
    function loadTick(now) {
      if (!isOpen) return;
      var p = Math.min(1, (now - start) / dur);
      var pct = Math.round((1 - Math.pow(1 - p, 2)) * 100);
      if (loaderFill) loaderFill.style.width = pct + '%';
      if (loaderPct) loaderPct.textContent = pct + '%';
      if (p < 1) {
        requestAnimationFrame(loadTick);
      } else {
        if (loader) loader.hidden = true;
        if (stage) stage.hidden = false;
        state.dragY = -120;
        state.dragVel = 9;
        if (!rafCard) tickCard();
        if (card) card.focus({ preventScroll: true });
      }
    }
    requestAnimationFrame(loadTick);
  }

  function closeOverlay() {
    if (!isOpen) return;
    isOpen = false;
    overlay.classList.remove('is-open');
    if (window.PSCore) window.PSCore.setLocked(false);
    setTimeout(function () {
      if (!isOpen) overlay.hidden = true;
    }, reduced ? 0 : 420);
    if (opener && opener.focus) opener.focus({ preventScroll: true });
    opener = null;
  }

  d.querySelectorAll('[data-open-ability]').forEach(function (btn) {
    btn.addEventListener('click', function () { openOverlay(btn); });
  });
  if (closeBtn) closeBtn.addEventListener('click', closeOverlay);
  if (flipBtn) flipBtn.addEventListener('click', function () { setFlipped(!state.flipped); });
  if (resetBtn) resetBtn.addEventListener('click', resetCard);

  overlay.addEventListener('click', function (e) { if (e.target === overlay) closeOverlay(); });
  overlay.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (window.PSCore) window.PSCore.trapFocus(e, overlay);
    if (e.key === 'Escape') { e.preventDefault(); closeOverlay(); }
  });

  if (card) {
    card.addEventListener('pointermove', function (e) {
      if (state.dragging || reduced) return;
      var r = card.getBoundingClientRect();
      var nx = (e.clientX - r.left) / r.width;
      var ny = (e.clientY - r.top) / r.height;
      state.tTiltY = (nx - 0.5) * 26;
      state.tTiltX = -(ny - 0.5) * 22;
      updateSheen(nx, ny, true);
    });
    card.addEventListener('pointerleave', function () {
      state.tTiltX = 0; state.tTiltY = 0; updateSheen(0.5, 0.28, false);
    });
    card.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      state.dragging = true; state.moved = false; state.startX = e.clientX; state.lastX = e.clientX; state.dragVel = 0;
      card.classList.add('is-dragging');
      card.style.transition = '';
      try { card.setPointerCapture(e.pointerId); } catch (err) {}
    });
    card.addEventListener('pointermove', function (e) {
      if (!state.dragging || reduced) return;
      var dx = e.clientX - state.lastX;
      if (Math.abs(e.clientX - state.startX) > 6) state.moved = true;
      state.lastX = e.clientX;
      state.dragY += dx * 0.55;
      state.dragVel = dx * 0.35;
      applyTransform();
    });
    function endDrag(e) {
      if (!state.dragging) return;
      state.dragging = false;
      card.classList.remove('is-dragging');
      try { card.releasePointerCapture(e.pointerId); } catch (err) {}
      if (!state.moved) setFlipped(!state.flipped);
    }
    card.addEventListener('pointerup', endDrag);
    card.addEventListener('pointercancel', endDrag);
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setFlipped(!state.flipped);
      }
    });
  }

  window.addEventListener('resize', function () {
    if (isOpen && canvas) { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  }, { passive: true });
})();
