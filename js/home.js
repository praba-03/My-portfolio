/* Homepage interactions: spiral flip calendar, 4 arched doors spotlight/unlatch/walk-through, rolling 4-digit odometer timeline */
(function () {
  'use strict';

  var d = document;
  var root = d.documentElement;
  var reduced = window.PSCore && window.PSCore.reduced;

  /* ===== 0. Stacked-Pill Curtain Entrance (matches reference first-entry sequence) ===== */
  var intro = d.getElementById('site-intro');
  if (intro && root.classList.contains('is-intro-active') && !reduced) {
    var counterEl = d.getElementById('si-counter');
    var fillEl = d.getElementById('si-fill');
    var pills = Array.prototype.slice.call(intro.querySelectorAll('.si-pill'));
    var pillThresholds = [8, 28, 48, 68, 86];
    var shown = pills.map(function () { return false; });
    var duration = 2050;
    var startTs = 0;

    if (window.PSCore && window.PSCore.setLocked) window.PSCore.setLocked(true);

    function finishIntro() {
      try { sessionStorage.setItem('ps_intro_seen', '1'); } catch (e) {}
      if (counterEl) counterEl.textContent = '100';
      if (fillEl) fillEl.style.width = '100%';
      pills.forEach(function (p) { p.classList.add('is-shown'); });

      setTimeout(function () {
        intro.classList.add('is-exiting');
        root.classList.add('is-intro-revealing');
        if (window.PSCore && window.PSCore.setLocked) window.PSCore.setLocked(false);
        setTimeout(function () {
          root.classList.remove('is-intro-active', 'is-intro-revealing');
          if (intro.parentNode) intro.parentNode.removeChild(intro);
        }, 1020);
      }, 220);
    }

    function stepIntro(ts) {
      if (!startTs) startTs = ts;
      var t = Math.min(1, (ts - startTs) / duration);
      // Smooth ease-in-out curve matching crisp 000 -> 100 roll
      var eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      var val = Math.min(100, Math.round(eased * 100));

      if (counterEl) counterEl.textContent = String(val).padStart(3, '0');
      if (fillEl) fillEl.style.width = (eased * 100).toFixed(1) + '%';

      for (var i = 0; i < pills.length; i++) {
        if (!shown[i] && val >= pillThresholds[i]) {
          shown[i] = true;
          pills[i].classList.add('is-shown');
        }
      }

      if (t < 1) {
        requestAnimationFrame(stepIntro);
      } else {
        finishIntro();
      }
    }

    requestAnimationFrame(stepIntro);
  } else {
    root.classList.remove('is-intro-active', 'is-intro-revealing');
    if (intro && intro.parentNode) intro.parentNode.removeChild(intro);
  }

  /* ===== 1. Spiral-Bound Flip Calendar (01 / 05 -> 05 / 05) ===== */
  var calSheet = d.getElementById('flip-cal-sheet');
  var calRole = d.getElementById('flip-cal-role');
  var calIdx = d.getElementById('flip-cal-idx');
  var roles = [
    'Web Developer',
    'Full Stack Dev',
    'UI/UX Designer',
    'Visual Designer',
    'Problem Solver'
  ];
  var rIdx = 0;

  if (calSheet && calRole && calIdx && !reduced) {
    setInterval(function () {
      if (d.hidden) return;
      calSheet.classList.add('is-flipping');
      setTimeout(function () {
        rIdx = (rIdx + 1) % roles.length;
        calRole.textContent = roles[rIdx];
        calIdx.textContent = '0' + (rIdx + 1) + ' / 0' + roles.length;
        calSheet.classList.remove('is-flipping');
        calSheet.classList.add('is-entering');
        void calSheet.offsetWidth;
        calSheet.classList.remove('is-entering');
      }, 360);
    }, 2900);
  }

  /* ===== 2. Four Arched Fluted Skill Doors Hallway (Spotlight Preview + Unlatch + Walk-Through Zoom) ===== */
  var scroller = d.getElementById('doors-scroller');
  var doorsSection = d.getElementById('doors');
  var dPrev = d.getElementById('doors-prev');
  var dNext = d.getElementById('doors-next');

  var doorMeta = {
    'web-development/': {
      title: 'Web Development',
      sub: 'Responsive front-end interfaces & real apps',
      items: ['React.js, TypeScript, HTML, CSS & Tailwind', 'ResolveX ITSM dashboard & workflow screens', 'Tripzo multi-service travel booking frontend', 'Mobile-first layouts & accessible navigation']
    },
    'full-stack-projects/': {
      title: 'Full Stack Projects',
      sub: 'Verified engineering systems & prototypes',
      items: ['ResolveX — Spring Boot, JWT & MySQL (local)', 'Tripzo — React UI (backend in progress)', 'Cardiovascular Age Estimation (ESP32 + ML)', 'REST APIs, role-based access & schema design']
    },
    'ui-ux-design/': {
      title: 'UI/UX Design',
      sub: 'From wireframes to clear component systems',
      items: ['NextSkill UI/UX internship (Dec 2025 – Jan 2026)', 'Figma, Auto Layout & clickable prototypes', 'Adobe XD familiarity & responsive grids', 'Interfaces applied directly in web projects']
    },
    'visual-design/': {
      title: 'Visual Design',
      sub: 'Real certificates & interface screen prints',
      items: ['Clothesline gallery with wooden clothespins', 'All 6 verified internship & course certificates', 'ResolveX & Tripzo interface print frames', 'Honest presentation with no fake client work']
    }
  };

  if (scroller && doorsSection) {
    var down = false, sx = 0, sl = 0, dragged = false, navigating = false;
    var doors = Array.prototype.slice.call(scroller.querySelectorAll('.doorway'));

    /* Build desktop hover preview panel & "Click to enter" pills dynamically */
    var preview = d.createElement('div');
    preview.className = 'door-preview';
    preview.setAttribute('aria-hidden', 'true');
    var stage = d.createElement('div');
    stage.className = 'doors-stage';
    scroller.parentNode.insertBefore(stage, scroller);
    stage.appendChild(scroller);
    stage.appendChild(preview);

    doors.forEach(function (door) {
      var pill = d.createElement('span');
      pill.className = 'door-enter-pill';
      pill.textContent = 'Click to enter';
      var leaf = door.querySelector('.door-leaf');
      if (leaf) leaf.appendChild(pill);
    });

    function showPreview(door) {
      if (window.innerWidth < 960 || navigating || (window.PSCore && window.PSCore.ropeDragging)) return;
      var href = door.getAttribute('href');
      var info = doorMeta[href];
      if (!info) return;
      scroller.classList.add('has-focus');
      doors.forEach(function (x) { x.classList.toggle('is-focused', x === door); });
      preview.innerHTML =
        '<h3>' + info.title + '</h3>' +
        '<p class="door-preview-sub">' + info.sub + '</p>' +
        '<ul>' + info.items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>';

      var sr = stage.getBoundingClientRect();
      var dr = door.getBoundingClientRect();
      var spaceRight = sr.right - dr.right;
      if (spaceRight >= 380) {
        preview.style.left = Math.round(dr.right - sr.left + 44) + 'px';
        preview.style.right = 'auto';
      } else {
        preview.style.left = 'auto';
        preview.style.right = Math.round(sr.right - dr.left + 44) + 'px';
      }
      preview.classList.add('is-visible');
    }

    function clearPreview() {
      if (navigating) return;
      scroller.classList.remove('has-focus');
      doors.forEach(function (x) { x.classList.remove('is-focused'); });
      preview.classList.remove('is-visible');
    }

    /* Fullscreen Portal Clone Walkthrough Transition */
    function launchDoorWalkthrough(door, href) {
      navigating = true;
      preview.classList.remove('is-visible');
      scroller.classList.remove('has-focus');
      doors.forEach(function (x) { x.classList.remove('is-focused'); });

      var rect = door.getBoundingClientRect();
      var portal = d.createElement('div');
      portal.className = 'door-portal';
      portal.setAttribute('aria-hidden', 'true');

      var wall = d.createElement('div');
      wall.className = 'door-portal-wall';
      var rig = d.createElement('div');
      rig.className = 'door-portal-rig';
      var light = d.createElement('div');
      light.className = 'door-portal-light';

      // Center zoom origin right inside the open doorway
      var ox = rect.left + rect.width * 0.56;
      var oy = rect.top + rect.height * 0.48;
      rig.style.setProperty('--ox', ox.toFixed(1) + 'px');
      rig.style.setProperty('--oy', oy.toFixed(1) + 'px');

      var clone = door.cloneNode(true);
      clone.className = 'doorway door-portal-clone';
      clone.removeAttribute('href');
      clone.style.left = rect.left.toFixed(1) + 'px';
      clone.style.top = rect.top.toFixed(1) + 'px';
      clone.style.width = rect.width.toFixed(1) + 'px';
      clone.style.height = rect.height.toFixed(1) + 'px';
      clone.style.margin = '0';

      rig.appendChild(clone);
      portal.appendChild(wall);
      portal.appendChild(rig);
      portal.appendChild(light);
      d.body.appendChild(portal);

      // Step 1: Unlatch brass handle & begin portal fade (0ms)
      requestAnimationFrame(function () {
        portal.classList.add('is-active');
        clone.classList.add('is-opening');
        door.classList.add('is-opening');
      });

      // Step 2: Walk forward through the sunlit open door (180ms)
      setTimeout(function () {
        portal.classList.add('is-zooming');
      }, 180);

      // Step 3: Warm room whiteout flood & navigate (520ms -> 680ms)
      setTimeout(function () {
        portal.classList.add('is-flooding');
      }, 500);

      setTimeout(function () {
        try { sessionStorage.setItem('ps_door_enter', '1'); } catch (err) {}
        window.location.href = href;
      }, 690);
    }

    /* Reset doors cleanly when returning via browser Back button (bfcache) */
    window.addEventListener('pageshow', function () {
      navigating = false;
      d.querySelectorAll('.door-portal').forEach(function (p) { if (p.parentNode) p.parentNode.removeChild(p); });
      doors.forEach(function (x) { x.classList.remove('is-opening', 'is-focused'); });
      scroller.classList.remove('has-focus');
      preview.classList.remove('is-visible');
    });

    scroller.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      down = true;
      dragged = false;
      sx = e.clientX;
      sl = scroller.scrollLeft;
      scroller.classList.add('is-dragging');
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      if (Math.abs(dx) > 6) { dragged = true; clearPreview(); }
      scroller.scrollLeft = sl - dx * 1.15;
    });
    window.addEventListener('pointerup', function () {
      down = false;
      scroller.classList.remove('is-dragging');
    });

    doors.forEach(function (door) {
      door.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'mouse' && !down) showPreview(door);
      });
      door.addEventListener('focus', function () { showPreview(door); });
      door.addEventListener('blur', clearPreview);
      door.addEventListener('click', function (e) {
        if (dragged) { e.preventDefault(); dragged = false; return; }
        var href = door.getAttribute('href');
        if (!href) return;
        if (reduced) { return; }
        e.preventDefault();
        if (navigating) return;
        launchDoorWalkthrough(door, href);
      });
    });

    stage.addEventListener('pointerleave', clearPreview);

    if (dPrev) dPrev.addEventListener('click', function () {
      clearPreview();
      scroller.scrollBy({ left: -300, behavior: reduced ? 'auto' : 'smooth' });
    });
    if (dNext) dNext.addEventListener('click', function () {
      clearPreview();
      scroller.scrollBy({ left: 300, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  /* ===== 4. Rolling 4-Digit Year Odometer & Shifting Pastel Wash ===== */
  var storySection = d.getElementById('my-story');
  var railFill = d.getElementById('story-rail-fill');
  var milestones = Array.prototype.slice.call(d.querySelectorAll('.milestone'));
  var rangeEl = d.getElementById('story-active-range');
  var stepEl = d.getElementById('story-step-num');
  var progFill = d.getElementById('story-progress-fill');
  var odoCols = Array.prototype.slice.call(d.querySelectorAll('.odo-col'));

  /* Pastel ambient palettes matching each story stage */
  var stageWashes = [
    ['rgba(244, 179, 134, 0.42)', 'rgba(182, 206, 240, 0.35)'],
    ['rgba(232, 175, 210, 0.38)', 'rgba(244, 196, 152, 0.34)'],
    ['rgba(176, 208, 178, 0.38)', 'rgba(186, 206, 240, 0.34)'],
    ['rgba(242, 212, 148, 0.38)', 'rgba(218, 186, 224, 0.34)'],
    ['rgba(202, 216, 232, 0.38)', 'rgba(240, 198, 162, 0.36)']
  ];
  var darkWashes = [
    ['rgba(164, 102, 68, 0.24)', 'rgba(74, 98, 138, 0.22)'],
    ['rgba(138, 86, 118, 0.22)', 'rgba(156, 112, 74, 0.2)'],
    ['rgba(82, 116, 86, 0.22)', 'rgba(78, 100, 136, 0.2)'],
    ['rgba(148, 120, 68, 0.22)', 'rgba(116, 84, 128, 0.2)'],
    ['rgba(78, 102, 132, 0.24)', 'rgba(142, 98, 72, 0.22)']
  ];

  function setOdometer(yearStr) {
    var digits = String(yearStr).padStart(4, '0').slice(0, 4);
    odoCols.forEach(function (col, i) {
      var n = parseInt(digits[i], 10);
      if (isNaN(n)) n = 0;
      col.style.transform = 'translateY(' + (-n) + 'em)';
    });
  }

  function activateStage(index) {
    milestones.forEach(function (m, i) { m.classList.toggle('is-active', i === index); });
    var active = milestones[index];
    if (!active) return;
    setOdometer(active.getAttribute('data-year') || '2026');
    if (rangeEl) rangeEl.textContent = active.getAttribute('data-range') || '';
    if (stepEl) stepEl.textContent = '0' + (index + 1);
    if (progFill) progFill.style.width = ((index + 1) / milestones.length) * 100 + '%';

    if (storySection) {
      var isDark = d.documentElement.getAttribute('data-theme') === 'dark';
      var palette = (isDark ? darkWashes : stageWashes)[index % stageWashes.length];
      storySection.style.setProperty('--story-a', palette[0]);
      storySection.style.setProperty('--story-b', palette[1]);
    }
  }

  if (milestones.length) {
    activateStage(0);
    var stTick = false;
    function syncStoryScroll() {
      var vh = window.innerHeight;
      var targetY = vh * 0.42;
      var bestIdx = 0;
      var bestDist = Infinity;
      milestones.forEach(function (m, i) {
        var r = m.getBoundingClientRect();
        var dist = Math.abs(r.top + r.height * 0.25 - targetY);
        if (dist < bestDist) { bestDist = dist; bestIdx = i; }
      });
      activateStage(bestIdx);

      if (railFill && storySection) {
        var rail = storySection.querySelector('.story-rail');
        if (rail) {
          var rr = rail.getBoundingClientRect();
          var p = Math.max(0.15, Math.min(1, (vh * 0.65 - rr.top) / Math.max(1, rr.height)));
          railFill.style.setProperty('--rail-p', p.toFixed(3));
        }
      }
      stTick = false;
    }
    window.addEventListener('scroll', function () {
      if (!stTick) { stTick = true; requestAnimationFrame(syncStoryScroll); }
    }, { passive: true });
    syncStoryScroll();
  }
})();
