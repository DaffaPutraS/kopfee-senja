/* ==========================================================================
   Kopfee Senja — Shared UI, Navigation, Date Constraints & AJAX Forms
   ========================================================================== */

(() => {
  'use strict';

  // 1. Mobile Navigation Drawer
  const menuBtn = document.getElementById('menu-btn');
  const primaryNav = document.getElementById('primary-nav');

  function setMenuOpen(isOpen) {
    if (!menuBtn || !primaryNav) return;
    primaryNav.classList.toggle('is-open', isOpen);
    menuBtn.setAttribute('aria-expanded', String(isOpen));
    menuBtn.setAttribute('aria-label', isOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi');
    const icon = menuBtn.querySelector('i');
    if (icon) {
      icon.classList.toggle('fa-bars', !isOpen);
      icon.classList.toggle('fa-xmark', isOpen);
    }
  }

  if (menuBtn && primaryNav) {
    menuBtn.addEventListener('click', () => {
      const nextState = !primaryNav.classList.contains('is-open');
      setMenuOpen(nextState);
    });

    primaryNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && primaryNav.classList.contains('is-open')) {
        setMenuOpen(false);
        menuBtn.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (
        primaryNav.classList.contains('is-open') &&
        !primaryNav.contains(event.target) &&
        !menuBtn.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });
  }

  // 2. Prevent Selecting Past Dates on Reservation, Contact & Order Forms
  function formatLocalDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function formatLocalDateTime(date) {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${formatLocalDate(date)}T${hours}:${minutes}`;
  }

  const now = new Date();
  document.querySelectorAll('input[data-min-today]').forEach((input) => {
    if (input.type === 'date') {
      input.min = formatLocalDate(now);
    } else if (input.type === 'datetime-local') {
      input.min = formatLocalDateTime(now);
    }
  });

  // 3. AJAX Formspree Handler (with progressive fallback)
  document.querySelectorAll('form[data-ajax-form]').forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const statusBox = form.querySelector('.form-status');
      const submitBtn = form.querySelector('button[type="submit"], input[type="submit"]');
      const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';

      const setStatus = (type, message) => {
        if (!statusBox) return;
        statusBox.className = `form-status is-visible form-status--${type}`;
        statusBox.textContent = message;
      };

      // Allow custom validation hook (e.g., empty cart check on order page)
      const beforeSubmitEvent = new CustomEvent('kopfee:beforeSubmit', { cancelable: true });
      if (!form.dispatchEvent(beforeSubmitEvent)) {
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Mengirim...';
      }

      try {
        const response = await fetch(form.action, {
          method: form.method || 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json' },
        });

        if (response.ok) {
          setStatus('success', 'Terima kasih. Data kamu sudah berhasil terkirim dan akan segera kami proses.');
          form.reset();
          form.dispatchEvent(new CustomEvent('kopfee:submitSuccess'));
        } else {
          const data = await response.json().catch(() => null);
          const errorMsg =
            data && Array.isArray(data.errors) && data.errors.length
              ? data.errors.map((e) => e.message).join(', ')
              : 'Pengiriman gagal. Silakan periksa kembali isian formulir lalu coba lagi.';
          setStatus('error', errorMsg);
        }
      } catch (_error) {
        setStatus('error', 'Koneksi gagal. Periksa jaringan internetmu lalu coba lagi.');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHTML;
        }
      }
    });
  });

  // 4. Progressive Scroll Reveal
  const revealItems = document.querySelectorAll('.reveal');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
    );

    revealItems.forEach((el) => observer.observe(el));
  }
})();
