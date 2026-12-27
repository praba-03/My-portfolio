/* Shared runtime: theme persistence, hanging pull-rope toggle, live Asia/Kolkata clock, mobile drawer, scroll-to-top, focus trap, lightbox */
(function () {
  'use strict';

  var d = document;
  var root = d.documentElement;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var THEME_KEY = 'ps_theme';

  /* ===== Theme State & Persistence ===== */
  function getTheme() {
    try { return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; }
    catch (e) { return 'light'; }
  }

  function setTheme(theme, persist) {
    root.setAttribute('data-theme', theme);
    if (persist !== false) {
      try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
    }
    var ropeBtn = d.getElementById('rope-btn');
    if (ropeBtn) {
      ropeBtn.setAttribute('aria-pressed', String(theme === 'dark'));
      ropeBtn.setAttribute('aria-label', 'Pull rope to switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' theme');
    }
    var metaTheme = d.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#1A1818' : '#E8E4E0');
  }

  function toggleTheme() {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    setTheme(next, true);
  }

  setTheme(getTheme(), false);

  /* ===== Shared Focus Trap & Clipboard ===== */
  function getFocusable(container) {
    if (!container) return [];
    var sel = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.prototype.slice.call(container.querySelectorAll(sel)).filter(function (el) {
      return el.offsetParent !== null && !el.hasAttribute('hidden');
    });
  }

  function trapFocus(e, container) {
    if (e.key !== 'Tab') return;
    var items = getFocusable(container);
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function copyText(text, statusEl) {
    function ok() { if (statusEl) statusEl.textContent = 'Copied to clipboard.'; }
    function fallback() {
      try {
        var ta = d.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        d.body.appendChild(ta);
        ta.select();
        var copied = d.execCommand('copy');
        d.body.removeChild(ta);
        if (copied) { ok(); return; }
      } catch (err) {}
      if (statusEl) statusEl.textContent = 'Copy manually: ' + text;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok, fallback);
    } else {
      fallback();
    }
  }

  window.PSCore = {
    email: 'prabasmd03@gmail.com',
    reduced: reduced,
    setTheme: setTheme,
    toggleTheme: toggleTheme,
    trapFocus: trapFocus,
    copyText: copyText,
    setLocked: function (locked) {
      d.body.classList.toggle('is-locked', !!locked);
    }
  };

  /* ===== Live Asia/Kolkata Clock & Date ===== */
  function updateClock() {
    var now = new Date();
    var timeStr = '';
    var dateStr = '';
    try {
      var parts = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }).formatToParts(now);
      var hh = '', mm = '', dp = '';
      parts.forEach(function (p) {
        if (p.type === 'hour') hh = p.value;
        if (p.type === 'minute') mm = p.value;
        if (p.type === 'dayPeriod') dp = p.value.toLowerCase().replace(/\s+/g, '');
      });
      timeStr = hh + ':' + mm + dp;
      var dParts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).formatToParts(now);
      var dd = '', mo = '', yy = '';
      dParts.forEach(function (p) {
        if (p.type === 'day') dd = p.value;
        if (p.type === 'month') mo = p.value;
        if (p.type === 'year') yy = p.value;
      });
      dateStr = dd + ' ' + mo + ', ' + yy;
    } catch (e) {
      timeStr = now.toLocaleTimeString();
      dateStr = now.toLocaleDateString();
    }

    d.querySelectorAll('[data-clock-time]').forEach(function (el) { el.textContent = timeStr; });
    d.querySelectorAll('[data-clock-date]').forEach(function (el) { el.textContent = dateStr; });
  }
  updateClock();
  setInterval(updateClock, 15000);

  /* ===== Destination Page Arrival Veil (after walking through a door) ===== */
  try {
    if (sessionStorage.getItem('ps_door_enter') === '1') {
      sessionStorage.removeItem('ps_door_enter');
      if (!reduced) {
        root.classList.add('is-door-arriving');
        var veil = d.createElement('div');
        veil.className = 'door-arrive-veil';
        veil.setAttribute('aria-hidden', 'true');
        d.body.appendChild(veil);
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            veil.classList.add('is-gone');
          });
        });
        setTimeout(function () {
          if (veil.parentNode) veil.parentNode.removeChild(veil);
          root.classList.remove('is-door-arriving');
        }, 680);
      }
    }
  } catch (e) {}

  /* ===== Hanging Braided Pull-Rope (12-Node Verlet Physics + Whip Rebound + Keyboard) ===== */
  var ropeWrap = d.querySelector('.rope-wrap');
  var ropeBtn = d.getElementById('rope-btn');
  var ropeKnob = ropeBtn ? ropeBtn.querySelector('.rope-knob') : null;

  if (ropeWrap && ropeBtn && ropeKnob) {
    var SVG_NS = 'http://www.w3.org/2000/svg';
    var svg = d.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'rope-svg');
    svg.setAttribute('aria-hidden', 'true');

    var strandBase = d.createElementNS(SVG_NS, 'path');
    strandBase.setAttribute('fill', 'none');
    strandBase.setAttribute('stroke', '#9E8F78');
    strandBase.setAttribute('stroke-linecap', 'round');

    var strandLight = d.createElementNS(SVG_NS, 'path');
    strandLight.setAttribute('fill', 'none');
    strandLight.setAttribute('stroke', '#E3D9C7');
    strandLight.setAttribute('stroke-linecap', 'round');

    var strandTwist = d.createElementNS(SVG_NS, 'path');
    strandTwist.setAttribute('fill', 'none');
    strandTwist.setAttribute('stroke', '#7B6B54');
    strandTwist.setAttribute('stroke-linecap', 'round');
    strandTwist.setAttribute('stroke-dasharray', '4 6');

    svg.appendChild(strandBase);
    svg.appendChild(strandLight);
    svg.appendChild(strandTwist);
    ropeWrap.insertBefore(svg, ropeBtn);

    var SEGMENTS = 12;
    var anchorX = 64;
    var ropeLen = 222;
    var strokeW = 5.5;
    var nodes = [];
    var rafRope = null;
    var dragging = false;
    var dragStartY = 0;
    var dragMoved = false;
    var dragTargetX = 0;
    var dragTargetY = 0;
    var lastFrame = 0;
    var restFrames = 0;

    function measureRope() {
      var ww = ropeWrap.getBoundingClientRect().width || 112;
      var compact = window.innerWidth <= 600;
      var tablet = window.innerWidth <= 900 && !compact;
      anchorX = compact ? ww - 24 : (tablet ? ww - 28 : ww - 44);
      ropeLen = compact ? 104 : (tablet ? 150 : 222);
      strokeW = compact ? 4.2 : 5.5;
      svg.setAttribute('viewBox', '0 0 ' + ww + ' ' + (ropeWrap.getBoundingClientRect().height || 390));
      strandBase.setAttribute('stroke-width', String(strokeW));
      strandLight.setAttribute('stroke-width', String(Math.max(1.8, strokeW * 0.48)));
      strandTwist.setAttribute('stroke-width', String(Math.max(1.6, strokeW * 0.42)));

      nodes = [];
      for (var i = 0; i <= SEGMENTS; i++) {
        var py = (ropeLen / SEGMENTS) * i;
        nodes.push({ x: anchorX, y: py, ox: anchorX, oy: py });
      }
      renderVerlet();
    }

    function buildSmoothPath() {
      var pts = nodes;
      var path = 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
      for (var i = 1; i < pts.length - 1; i++) {
        var mx = (pts[i].x + pts[i + 1].x) * 0.5;
        var my = (pts[i].y + pts[i + 1].y) * 0.5;
        path += ' Q ' + pts[i].x.toFixed(1) + ' ' + pts[i].y.toFixed(1) + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1);
      }
      var last = pts[pts.length - 1];
      path += ' L ' + last.x.toFixed(1) + ' ' + last.y.toFixed(1);
      return path;
    }

    function renderVerlet() {
      var dStr = buildSmoothPath();
      strandBase.setAttribute('d', dStr);
      strandLight.setAttribute('d', dStr);
      strandTwist.setAttribute('d', dStr);

      var tip = nodes[nodes.length - 1];
      var prev = nodes[nodes.length - 2];
      var ang = Math.atan2(tip.x - prev.x, tip.y - prev.y) * (-180 / Math.PI);
      ropeBtn.style.left = tip.x.toFixed(1) + 'px';
      ropeBtn.style.top = tip.y.toFixed(1) + 'px';
      ropeKnob.style.transform = 'rotate(' + Math.max(-45, Math.min(45, ang)).toFixed(1) + 'deg)';
    }

    function stepPhysics(now) {
      if (reduced) {
        for (var r = 0; r <= SEGMENTS; r++) {
          nodes[r].x = anchorX;
          nodes[r].y = (ropeLen / SEGMENTS) * r;
          nodes[r].ox = nodes[r].x;
          nodes[r].oy = nodes[r].y;
        }
        renderVerlet();
        rafRope = null;
        return;
      }

      if (!lastFrame) lastFrame = now;
      lastFrame = now;
      var segLen = ropeLen / SEGMENTS;
      var gravity = 0.72;
      var damping = 0.968;
      var maxSpeed = 0;

      for (var i = 1; i <= SEGMENTS; i++) {
        var n = nodes[i];
        var vx = (n.x - n.ox) * damping;
        var vy = (n.y - n.oy) * damping;
        n.ox = n.x;
        n.oy = n.y;
        n.x += vx;
        n.y += vy + gravity;
        var sp = Math.abs(vx) + Math.abs(vy);
        if (sp > maxSpeed) maxSpeed = sp;
      }

      if (dragging) {
        var tip = nodes[SEGMENTS];
        tip.x = dragTargetX;
        tip.y = dragTargetY;
        tip.ox = dragTargetX;
        tip.oy = dragTargetY;
      }

      // Distance constraints (6 iterations for crisp whip + S-curve ripple)
      for (var iter = 0; iter < 6; iter++) {
        nodes[0].x = anchorX;
        nodes[0].y = 0;
        for (var j = 0; j < SEGMENTS; j++) {
          var a = nodes[j];
          var b = nodes[j + 1];
          var dx = b.x - a.x;
          var dy = b.y - a.y;
          var dist = Math.sqrt(dx * dx + dy * dy) || 0.0001;
          var diff = (dist - segLen) / dist;
          // Allow elastic over-stretch while pulling downward
          if (dragging && j === SEGMENTS - 1 && dist > segLen) diff *= 0.25;
          if (j === 0) {
            b.x -= dx * diff;
            b.y -= dy * diff;
          } else {
            a.x += dx * diff * 0.5;
            a.y += dy * diff * 0.5;
            b.x -= dx * diff * 0.5;
            b.y -= dy * diff * 0.5;
          }
          if (b.y < 12) b.y = 12;
        }
        if (dragging) {
          nodes[SEGMENTS].x = dragTargetX;
          nodes[SEGMENTS].y = dragTargetY;
        }
      }

      renderVerlet();

      if (!dragging && maxSpeed < 0.06) {
        restFrames++;
        if (restFrames > 14) { rafRope = null; return; }
      } else {
        restFrames = 0;
      }
      rafRope = requestAnimationFrame(stepPhysics);
    }

    function wakeRope() {
      restFrames = 0;
      if (!rafRope) rafRope = requestAnimationFrame(stepPhysics);
    }

    function triggerWhipImpulse(pullDistance, toggleNow) {
      if (toggleNow) toggleTheme();
      if (reduced) return;
      // Gentle S-curve ripple + graceful pendulum swing kept comfortably inside top-right viewport
      var dir = -1;
      var strength = Math.min(1.25, Math.max(0.75, pullDistance / 80));
      for (var i = 3; i <= SEGMENTS; i++) {
        var frac = i / SEGMENTS;
        var wave = Math.sin(frac * Math.PI * 1.45);
        nodes[i].ox += dir * (-3.2 * wave - 5.2 * frac * frac) * strength;
        nodes[i].oy += (3.8 * frac) * strength;
      }
      wakeRope();
    }

    measureRope();
    window.addEventListener('resize', measureRope, { passive: true });

    // Gentle ambient breeze sway on first load
    if (!reduced) {
      setTimeout(function () {
        for (var i = 2; i <= SEGMENTS; i++) nodes[i].ox -= (i / SEGMENTS) * 2.2;
        wakeRope();
      }, 280);
    }

    ropeBtn.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      dragging = true;
      window.PSCore.ropeDragging = true;
      dragMoved = false;
      var wr = ropeWrap.getBoundingClientRect();
      dragStartY = e.clientY;
      dragTargetX = e.clientX - wr.left;
      dragTargetY = Math.max(ropeLen * 0.65, Math.min(ropeLen + 115, e.clientY - wr.top));
      try { ropeBtn.setPointerCapture(e.pointerId); } catch (err) {}
      wakeRope();
    });

    ropeBtn.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var wr = ropeWrap.getBoundingClientRect();
      if (Math.abs(e.clientY - dragStartY) > 6) dragMoved = true;
      dragTargetX = Math.max(8, Math.min(wr.width - 8, e.clientX - wr.left));
      dragTargetY = Math.max(ropeLen * 0.55, Math.min(ropeLen + 120, e.clientY - wr.top));
      wakeRope();
    });

    function releaseRope(e) {
      if (!dragging) return;
      dragging = false;
      window.PSCore.ropeDragging = false;
      try { ropeBtn.releasePointerCapture(e.pointerId); } catch (err) {}
      var pulled = nodes[SEGMENTS].y - ropeLen;
      var shouldToggle = pulled >= 26 || !dragMoved;
      triggerWhipImpulse(Math.max(48, pulled), shouldToggle);
    }

    ropeBtn.addEventListener('pointerup', releaseRope);
    ropeBtn.addEventListener('pointercancel', releaseRope);

    ropeBtn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerWhipImpulse(84, true);
      }
    });
  }

  /* ===== Header Scroll State & Floating ↑ Button ===== */
  var header = d.getElementById('site-header');
  var fabTop = d.getElementById('fab-top');
  var scrollTick = false;

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    var nearBottom = (y + window.innerHeight) >= (d.documentElement.scrollHeight - 100);
    if (header) header.classList.toggle('is-scrolled', y > 28);
    if (fabTop) fabTop.classList.toggle('is-visible', y > 380 && !nearBottom);
    scrollTick = false;
  }
  window.addEventListener('scroll', function () {
    if (!scrollTick) { scrollTick = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  function scrollTopSmooth(e) {
    if (e) e.preventDefault();
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  }
  if (fabTop) fabTop.addEventListener('click', scrollTopSmooth);
  d.querySelectorAll('[data-scroll-top]').forEach(function (el) {
    el.addEventListener('click', scrollTopSmooth);
  });

  /* ===== Numbered Mobile Drawer ===== */
  var menuBtn = d.getElementById('menu-trigger');
  var drawer = d.getElementById('mobile-drawer');
  var drawerClose = d.getElementById('drawer-close');

  function openDrawer() {
    if (!drawer) return;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
    window.PSCore.setLocked(true);
    if (drawerClose) drawerClose.focus({ preventScroll: true });
  }

  function closeDrawer(returnFocus) {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    window.PSCore.setLocked(false);
    if (returnFocus && menuBtn) menuBtn.focus({ preventScroll: true });
  }

  window.PSCore.isDrawerOpen = function () { return !!(drawer && drawer.classList.contains('is-open')); };
  window.PSCore.closeDrawer = closeDrawer;

  if (menuBtn) menuBtn.addEventListener('click', openDrawer);
  if (drawerClose) drawerClose.addEventListener('click', function () { closeDrawer(true); });
  if (drawer) {
    drawer.addEventListener('click', function (e) {
      if (e.target.closest('a, [data-open-hire], [data-drawer-nav]')) closeDrawer(false);
    });
    drawer.addEventListener('keydown', function (e) {
      if (!window.PSCore.isDrawerOpen()) return;
      trapFocus(e, drawer);
      if (e.key === 'Escape') { e.preventDefault(); closeDrawer(true); }
    });
  }

  /* ===== Fullscreen Lightbox (Shared on Sub-pages) ===== */
  var lb = d.getElementById('lightbox');
  var lbImg = d.getElementById('lb-img');
  var lbCap = d.getElementById('lb-cap');
  var lbCount = d.getElementById('lb-count');
  var lbPrev = d.getElementById('lb-prev');
  var lbNext = d.getElementById('lb-next');
  var lbClose = d.getElementById('lb-close');
  var lbItems = [];
  var lbIdx = 0;
  var lbOpener = null;

  function isLBOpen() { return !!(lb && lb.classList.contains('is-open')); }
  window.PSCore.isLBOpen = isLBOpen;

  function renderLB(idx) {
    if (!lbItems.length) return;
    lbIdx = (idx + lbItems.length) % lbItems.length;
    var item = lbItems[lbIdx];
    if (lbImg) { lbImg.src = item.src; lbImg.alt = item.alt; }
    if (lbCap) lbCap.textContent = item.cap;
    if (lbCount) lbCount.textContent = (lbIdx + 1) + ' / ' + lbItems.length;
    var multi = lbItems.length > 1;
    if (lbPrev) lbPrev.style.display = multi ? 'grid' : 'none';
    if (lbNext) lbNext.style.display = multi ? 'grid' : 'none';
  }

  function closeLB() {
    if (!isLBOpen()) return;
    lb.classList.remove('is-open');
    if (lbImg) lbImg.src = '';
    lbItems = [];
    window.PSCore.setLocked(false);
    if (lbOpener && lbOpener.focus) lbOpener.focus({ preventScroll: true });
    lbOpener = null;
  }

  if (lb) {
    d.addEventListener('click', function (e) {
      var trigger = e.target.closest('[data-lb]');
      if (!trigger) return;
      var group = trigger.getAttribute('data-lb-group') || 'default';
      var list = Array.prototype.slice.call(d.querySelectorAll('[data-lb][data-lb-group="' + group + '"]'));
      if (!list.length) list = [trigger];
      lbItems = [];
      var start = 0;
      list.forEach(function (el) {
        var img = el.querySelector('img');
        var src = el.getAttribute('data-lb-src') || (img && img.getAttribute('src'));
        if (!src) return;
        if (el === trigger) start = lbItems.length;
        lbItems.push({
          src: src,
          alt: (img && img.getAttribute('alt')) || '',
          cap: el.getAttribute('data-caption') || ''
        });
      });
      if (!lbItems.length) return;
      lbOpener = trigger;
      renderLB(start);
      lb.classList.add('is-open');
      window.PSCore.setLocked(true);
      if (lbClose) lbClose.focus({ preventScroll: true });
    });

    if (lbPrev) lbPrev.addEventListener('click', function (e) { e.stopPropagation(); renderLB(lbIdx - 1); });
    if (lbNext) lbNext.addEventListener('click', function (e) { e.stopPropagation(); renderLB(lbIdx + 1); });
    if (lbClose) lbClose.addEventListener('click', closeLB);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLB(); });

    d.addEventListener('keydown', function (e) {
      if (isLBOpen()) {
        trapFocus(e, lb);
        if (e.key === 'ArrowRight') { e.preventDefault(); renderLB(lbIdx + 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); renderLB(lbIdx - 1); }
        else if (e.key === 'Escape') { e.preventDefault(); closeLB(); }
      }
    });
  }

  /* Year stamp */
  var yr = d.getElementById('yr');
  if (yr) yr.textContent = String(new Date().getFullYear());
})();
