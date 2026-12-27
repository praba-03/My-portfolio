/* Simplified Hire Me / Contact overlay: open, focus trap, Escape & backdrop close, focus restoration */
(function () {
  'use strict';

  var d = document;
  var overlay = d.getElementById('hire-overlay');
  if (!overlay) return;

  var closeBtn = d.getElementById('hire-close');
  var emailLink = overlay.querySelector('.hire-email-link');
  var opener = null;

  function openHire(btn) {
    opener = btn || d.activeElement;
    if (window.PSCore && window.PSCore.isDrawerOpen && window.PSCore.isDrawerOpen()) {
      window.PSCore.closeDrawer(false);
    }
    overlay.hidden = false;
    if (window.PSCore) window.PSCore.setLocked(true);
    requestAnimationFrame(function () {
      overlay.classList.add('is-open');
      if (emailLink) emailLink.focus({ preventScroll: true });
      else if (closeBtn) closeBtn.focus({ preventScroll: true });
    });
  }

  function closeHire() {
    if (overlay.hidden) return;
    overlay.classList.remove('is-open');
    if (window.PSCore) window.PSCore.setLocked(false);
    setTimeout(function () {
      overlay.hidden = true;
    }, (window.PSCore && window.PSCore.reduced) ? 0 : 280);
    if (opener && opener.focus) opener.focus({ preventScroll: true });
    opener = null;
  }

  d.querySelectorAll('[data-open-hire]').forEach(function (btn) {
    btn.addEventListener('click', function () { openHire(btn); });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeHire);

  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeHire();
  });

  overlay.addEventListener('keydown', function (e) {
    if (overlay.hidden) return;
    if (window.PSCore) window.PSCore.trapFocus(e, overlay);
    if (e.key === 'Escape') {
      e.preventDefault();
      closeHire();
    }
  });
})();
