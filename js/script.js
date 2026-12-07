(function () {
  function initHeader() {
    var header = document.querySelector('[data-pl-header]');
    if (!header) return;

    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    var searchToggle = header.querySelector('[data-pl-search-toggle]');
    var searchPanel = header.querySelector('[data-pl-search-panel]');
    var searchClose = header.querySelector('[data-pl-search-close]');
    if (searchToggle && searchPanel) {
      var toggleSearch = function (open) {
        searchPanel.hidden = !open;
        searchToggle.setAttribute('aria-expanded', String(open));
        if (open) {
          var input = searchPanel.querySelector('input[type="search"]');
          if (input) input.focus();
        }
      };
      searchToggle.addEventListener('click', function () {
        toggleSearch(searchPanel.hidden);
      });
      if (searchClose) {
        searchClose.addEventListener('click', function () {
          toggleSearch(false);
          searchToggle.focus();
        });
      }
    }

    var drawerOpen = header.querySelector('[data-pl-drawer-open]');
    var drawerId = drawerOpen ? drawerOpen.getAttribute('aria-controls') : '';
    var drawer = (drawerId && document.getElementById(drawerId)) || document.querySelector('[data-pl-drawer]');
    if (drawerOpen && drawer) {
      var closeEls = drawer.querySelectorAll('[data-pl-drawer-close], [data-pl-drawer-link]');
      var closeTimer = null;
      var setDrawer = function (open) {
        if (closeTimer) {
          clearTimeout(closeTimer);
          closeTimer = null;
        }
        if (open) {
          drawer.hidden = false;
          void drawer.offsetWidth;
          drawer.classList.add('is-open');
          drawerOpen.setAttribute('aria-expanded', 'true');
          document.documentElement.style.overflow = 'hidden';
          document.body.style.overflow = 'hidden';
        } else {
          drawer.classList.remove('is-open');
          drawerOpen.setAttribute('aria-expanded', 'false');
          document.documentElement.style.overflow = '';
          document.body.style.overflow = '';
          closeTimer = setTimeout(function () {
            if (!drawer.classList.contains('is-open')) {
              drawer.hidden = true;
            }
          }, 340);
          drawerOpen.focus();
        }
      };
      drawerOpen.addEventListener('click', function () { setDrawer(true); });
      closeEls.forEach(function (el) {
        el.addEventListener('click', function () { setDrawer(false); });
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && drawer.classList.contains('is-open')) setDrawer(false);
      });
    }
  }

  function initHero() {
    var hero = document.querySelector('[data-pl-hero]');
    if (!hero) return;

    var slides = Array.prototype.slice.call(hero.querySelectorAll('[data-pl-hero-slide]'));
    var dots = Array.prototype.slice.call(hero.querySelectorAll('[data-pl-hero-dot]'));
    var prevBtn = hero.querySelector('[data-pl-hero-prev]');
    var nextBtn = hero.querySelector('[data-pl-hero-next]');
    var currentIndex = 0;

    function goTo(index) {
      var nextIndex = (index + slides.length) % slides.length;
      slides.forEach(function (slide, idx) {
        var active = idx === nextIndex;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', active ? 'false' : 'true');
      });
      dots.forEach(function (dot, idx) {
        var active = idx === nextIndex;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      currentIndex = nextIndex;
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { goTo(currentIndex - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goTo(currentIndex + 1); });
    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        goTo(parseInt(dot.dataset.plHeroDot || '0', 10));
      });
    });

    hero.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') goTo(currentIndex - 1);
      if (e.key === 'ArrowRight') goTo(currentIndex + 1);
    });
  }

  function initQuoteForm() {
    var section = document.querySelector('[data-pl-quote-form]');
    if (!section) return;

    var dateText = section.querySelector('[data-pl-date-text]');
    var dateNative = section.querySelector('[data-pl-date-native]');
    var dateTrigger = section.querySelector('[data-pl-date-trigger]');
    if (dateText && dateNative && dateTrigger) {
      dateTrigger.addEventListener('click', function () {
        if (typeof dateNative.showPicker === 'function') {
          dateNative.showPicker();
        } else {
          dateNative.click();
        }
      });
      dateNative.addEventListener('change', function () {
        if (!dateNative.value) return;
        var parts = dateNative.value.split('-');
        if (parts.length === 3) {
          dateText.value = parts[2] + ' / ' + parts[1] + ' / ' + parts[0];
        }
      });
    }

    var form = section.querySelector('form');
    var errorBox = section.querySelector('[data-pl-quote-error]');
    var successBox = section.querySelector('[data-pl-preview-success]');
    if (!form) return;

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var requiredFields = form.querySelectorAll('[data-pl-required]');
      var hasError = false;

      requiredFields.forEach(function (field) {
        var val = (field.value || '').trim();
        var invalid = !val;
        field.classList.toggle('has-error', invalid);
        field.setAttribute('aria-invalid', invalid ? 'true' : 'false');
        if (invalid) hasError = true;
      });

      if (hasError) {
        if (successBox) successBox.hidden = true;
        if (errorBox) {
          errorBox.textContent = 'Please complete all required fields marked with *.';
          errorBox.hidden = false;
        }
        var firstInvalid = form.querySelector('.has-error');
        if (firstInvalid) firstInvalid.focus();
      } else {
        if (errorBox) errorBox.hidden = true;
        if (successBox) successBox.hidden = false;
        form.reset();
      }
    });
  }

  function initTestimonials() {
    var section = document.querySelector('[data-pl-testimonials]');
    if (!section) return;

    var track = section.querySelector('.pl-testimonials__track');
    var viewport = section.querySelector('.pl-testimonials__viewport');
    var prevBtn = section.querySelector('[data-pl-test-prev]');
    var nextBtn = section.querySelector('[data-pl-test-next]');
    if (!track || track.children.length === 0) return;

    var isAnimating = false;
    var autoTimer = null;
    var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function getVisibleCount() {
      var w = window.innerWidth;
      if (w < 750) return 1;
      if (w < 990) return 2;
      return 3;
    }

    function getStepPx() {
      var first = track.firstElementChild;
      if (!first) return 0;
      var gap = parseFloat(window.getComputedStyle(track).columnGap || window.getComputedStyle(track).gap || '20') || 20;
      return first.getBoundingClientRect().width + gap;
    }

    function markArriving(card) {
      Array.prototype.forEach.call(track.children, function (c) {
        c.classList.remove('is-arriving');
      });
      if (card) {
        void card.offsetWidth;
        card.classList.add('is-arriving');
      }
    }

    function slideNext() {
      var visible = getVisibleCount();
      if (isAnimating || track.children.length <= visible) return;
      isAnimating = true;

      var step = getStepPx();
      var arrivingCard = track.children[visible];
      markArriving(arrivingCard);

      track.style.transition = 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)';
      track.style.transform = 'translateX(-' + step + 'px)';

      var finished = false;
      var done = function () {
        if (finished) return;
        finished = true;
        track.removeEventListener('transitionend', onEnd);
        track.style.transition = 'none';
        track.appendChild(track.firstElementChild);
        track.style.transform = 'translateX(0)';
        void track.offsetWidth;
        isAnimating = false;
      };
      var onEnd = function (e) {
        if (e.target === track && e.propertyName === 'transform') done();
      };
      track.addEventListener('transitionend', onEnd);
      setTimeout(done, 520);
    }

    function slidePrev() {
      var visible = getVisibleCount();
      if (isAnimating || track.children.length <= visible) return;
      isAnimating = true;

      var step = getStepPx();
      var lastCard = track.lastElementChild;
      track.style.transition = 'none';
      track.insertBefore(lastCard, track.firstElementChild);
      track.style.transform = 'translateX(-' + step + 'px)';
      void track.offsetWidth;

      markArriving(lastCard);
      track.style.transition = 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)';
      track.style.transform = 'translateX(0)';

      var finished = false;
      var done = function () {
        if (finished) return;
        finished = true;
        track.removeEventListener('transitionend', onEnd);
        isAnimating = false;
      };
      var onEnd = function (e) {
        if (e.target === track && e.propertyName === 'transform') done();
      };
      track.addEventListener('transitionend', onEnd);
      setTimeout(done, 520);
    }

    function startAutoLoop() {
      if (prefersReduced || autoTimer) return;
      autoTimer = setInterval(function () {
        if (!document.hidden) slideNext();
      }, 4500);
    }

    function stopAutoLoop() {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        stopAutoLoop();
        slidePrev();
        startAutoLoop();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        stopAutoLoop();
        slideNext();
        startAutoLoop();
      });
    }

    if (viewport) {
      var touchStartX = 0;
      viewport.addEventListener('touchstart', function (e) {
        stopAutoLoop();
        touchStartX = e.changedTouches[0].clientX;
      }, { passive: true });
      viewport.addEventListener('touchend', function (e) {
        var diff = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(diff) > 40) {
          if (diff < 0) slideNext();
          else slidePrev();
        }
        startAutoLoop();
      }, { passive: true });
    }

    section.addEventListener('mouseenter', stopAutoLoop);
    section.addEventListener('mouseleave', startAutoLoop);
    section.addEventListener('focusin', stopAutoLoop);
    section.addEventListener('focusout', startAutoLoop);

    startAutoLoop();
  }

  function initScrollAnimations() {
    var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') return;

    var groups = [
      { selector: '.pl-categories__item', step: 70, scale: false },
      { selector: '.pl-wedding-col__content, .pl-wedding-col__tile', step: 110, scale: true },
      { selector: '.pl-party-col__media, .pl-party-col__panel-inner', step: 120, scale: false },
      { selector: '.pl-section-header', step: 0, scale: false },
      { selector: '.pl-process__step', step: 110, scale: false },
      { selector: '.pl-dual-occ__card', step: 130, scale: true },
      { selector: '.pl-quote__field, .pl-quote__submit-col', step: 65, scale: false },
      { selector: '.pl-testimonials__stage', step: 0, scale: false }
    ];

    var targets = [];
    groups.forEach(function (group) {
      var nodes = document.querySelectorAll(group.selector);
      nodes.forEach(function (el, idx) {
        el.classList.add('pl-reveal');
        if (group.scale) el.classList.add('pl-reveal--scale');
        if (group.step > 0) {
          el.style.setProperty('--pl-delay', (idx * group.step) + 'ms');
        }
        targets.push(el);
      });
    });

    if (!targets.length) return;
    document.documentElement.classList.add('pl-anim-ready');

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: '0px 0px -36px 0px'
    });

    targets.forEach(function (el) {
      observer.observe(el);
    });
  }

  function initFooter() {
    var footer = document.querySelector('[data-pl-footer]');
    if (!footer) return;

    var accordions = footer.querySelectorAll('[data-pl-footer-accordion]');
    if (accordions.length) {
      var lastIsMobile = null;
      var syncAccordions = function () {
        var isMobile = window.innerWidth < 750;
        if (isMobile === lastIsMobile) return;
        lastIsMobile = isMobile;
        accordions.forEach(function (det) {
          if (isMobile) {
            det.removeAttribute('open');
          } else {
            det.setAttribute('open', '');
          }
        });
      };
      syncAccordions();
      window.addEventListener('resize', syncAccordions);
    }

    var nlForm = footer.querySelector('[data-pl-newsletter]');
    var nlInput = footer.querySelector('[data-pl-newsletter-input]');
    var nlStatus = footer.querySelector('[data-pl-newsletter-status]');
    if (nlForm && nlInput && nlStatus) {
      nlForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var val = (nlInput.value || '').trim();
        var valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
        nlStatus.hidden = false;
        if (!valid) {
          nlStatus.classList.add('is-error');
          nlStatus.textContent = 'Please enter a valid email address.';
          nlInput.focus();
        } else {
          nlStatus.classList.remove('is-error');
          nlStatus.textContent = 'Thank you for subscribing to Printlab.au updates.';
          nlForm.reset();
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initHeader();
    initHero();
    initQuoteForm();
    initTestimonials();
    initScrollAnimations();
    initFooter();
  });
})();
