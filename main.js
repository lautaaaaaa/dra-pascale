/**
 * Dra. Pascale Klinger — main.js
 * IIFE pattern — no ES modules, no import/export
 * v20260602
 */
(function () {
  "use strict";

  /* ─── SAFE BOOT WRAPPER ──────────────────────────────────────────────── */
  function safe(fn, name) {
    try { fn(); }
    catch (e) { console.warn("[" + name + "]", e); }
  }

  /* ─── NAV ────────────────────────────────────────────────────────────── */
  function initNav() {
    var nav       = document.getElementById("main-nav");
    var hamburger = document.getElementById("nav-hamburger");
    if (!nav) return;

    // Solidify nav on scroll
    function updateNav() {
      if (window.scrollY > 60) {
        nav.classList.add("is-solid");
      } else {
        nav.classList.remove("is-solid");
      }
    }
    window.addEventListener("scroll", updateNav, { passive: true });
    updateNav();

    // Mobile hamburger
    if (hamburger) {
      hamburger.addEventListener("click", function () {
        var open = nav.classList.toggle("is-mobile-open");
        hamburger.setAttribute("aria-expanded", String(open));
      });
      // Close on link click
      nav.querySelectorAll(".nav__links a").forEach(function (a) {
        a.addEventListener("click", function () {
          nav.classList.remove("is-mobile-open");
          hamburger.setAttribute("aria-expanded", "false");
        });
      });
    }
  }

  /* ─── SMOOTH SCROLL (native — no Lenis) ─────────────────────────────── */
  function initSmoothScroll() {
    document.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute("href");
      if (!id || id === "#") return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      var navOffset = 80;
      var top = el.getBoundingClientRect().top + window.scrollY - navOffset;
      window.scrollTo({ top: top, behavior: "smooth" });
    });

    // Register GSAP ScrollTrigger if available
    if (window.gsap && window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
    }
  }

  /* ─── HERO REVEAL ─────────────────────────────────────────────────────── */
  function initHero() {
    var hero = document.querySelector(".hero");
    if (!hero) return;
    // Trigger hero animations
    requestAnimationFrame(function () {
      setTimeout(function () { hero.classList.add("is-ready"); }, 120);
    });
  }

  /* ─── SCROLL REVEALS (IntersectionObserver) ─────────────────────────── */
  function initReveals() {
    var els = document.querySelectorAll(".reveal");
    if (!els.length) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("is-visible");
          io.unobserve(e.target);
        }
      });
    }, {
      threshold: 0.01,            // GOTCHA A.8 — almost any intersection
      rootMargin: "0px 0px -2% 0px"
    });

    els.forEach(function (el) { io.observe(el); });

    // GOTCHA A.8 — 6s safety net: force-reveal anything still hidden
    setTimeout(function () {
      document.querySelectorAll(".reveal:not(.is-visible)").forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight + 200) {
          el.classList.add("is-visible");
        }
      });
    }, 6000);
  }

  /* ─── COUNTER ANIMATIONS ─────────────────────────────────────────────── */
  function initCounters() {
    var counters = document.querySelectorAll("[data-count-to]");
    if (!counters.length) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el      = e.target;
        var target  = parseInt(el.getAttribute("data-count-to"), 10);
        var suffix  = el.getAttribute("data-suffix") || "";
        var dur     = 1800;
        var start   = performance.now();
        io.unobserve(el);

        function tick(now) {
          var p = Math.min((now - start) / dur, 1);
          // Ease out cubic
          var eased = 1 - Math.pow(1 - p, 3);
          var val = Math.floor(eased * target);
          // Format with dots for thousands
          el.textContent = val.toLocaleString("es-CL") + suffix;
          if (p < 1) requestAnimationFrame(tick);
          else el.textContent = target.toLocaleString("es-CL") + suffix;
        }
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.2 });

    counters.forEach(function (el) { io.observe(el); });
  }

  /* ─── BEFORE / AFTER SLIDER ──────────────────────────────────────────── */
  function initBeforeAfter() {
    document.querySelectorAll(".ba-slider").forEach(function (slider) {
      var idx    = slider.getAttribute("data-slider");
      var after  = document.getElementById("ba-after-" + idx);
      var handle = document.getElementById("ba-handle-" + idx);
      if (!after || !handle) return;

      var pct      = 50;
      var dragging = false;
      var raf      = null;
      var cachedRect = null;

      // GPU hint — suaviza clip-path y transform
      after.style.willChange  = "clip-path";
      handle.style.willChange = "transform";

      function getRect() { cachedRect = slider.getBoundingClientRect(); }

      function applyPos() {
        raf = null;
        /* inset(top right bottom left) — clip desde la izquierda: después queda a la derecha */
        after.style.clipPath = "inset(0 0 0 " + pct.toFixed(2) + "%)";
        handle.style.left    = pct.toFixed(2) + "%";
      }

      function updatePos(clientX) {
        var r = cachedRect || (getRect(), cachedRect);
        var next = Math.max(2, Math.min(98, ((clientX - r.left) / r.width) * 100));
        if (Math.abs(next - pct) < 0.05) return; // sin cambio, no repainta
        pct = next;
        if (!raf) raf = requestAnimationFrame(applyPos);
      }

      // Pointer Events (unifica mouse + touch, sin lag)
      slider.addEventListener("pointerdown", function (e) {
        dragging = true;
        getRect();
        slider.setPointerCapture(e.pointerId); // sigue el cursor aunque salga del slider
        updatePos(e.clientX);
        e.preventDefault();
      });

      slider.addEventListener("pointermove", function (e) {
        if (dragging) updatePos(e.clientX);
      });

      slider.addEventListener("pointerup",     function () { dragging = false; });
      slider.addEventListener("pointercancel", function () { dragging = false; });

      // Invalida rect en resize para que recalcule
      window.addEventListener("resize", function () { cachedRect = null; }, { passive: true });

      // Estado inicial — antes izquierda, después derecha
      after.style.clipPath = "inset(0 0 0 50%)";
      handle.style.left    = "50%";
    });
  }

  /* ─── BOOKING CALENDAR SIMULATION ───────────────────────────────────── */
  function initBookingCalendar() {
    var daysGrid = document.getElementById("booking-days");
    var slotsEl  = document.getElementById("booking-slots");
    var formWrap = document.getElementById("booking-form-wrap");
    var successEl= document.getElementById("booking-success");
    var monthLbl = document.getElementById("booking-month-label");
    if (!daysGrid) return;

    var now    = new Date();
    var year   = now.getFullYear();
    var month  = now.getMonth();
    var today  = now.getDate();
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var firstDay    = (new Date(year, month, 1).getDay() + 6) % 7; // Mon=0

    var monthNames = [
      "Enero","Febrero","Marzo","Abril","Mayo","Junio",
      "Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"
    ];
    if (monthLbl) monthLbl.textContent = monthNames[month] + " " + year;

    // Simulate weekends as blocked
    var blocked = [];
    for (var d = 1; d <= daysInMonth; d++) {
      var dow = new Date(year, month, d).getDay();
      if (dow === 0 || dow === 6) blocked.push(d);
    }

    // Build calendar HTML
    var html = "";
    for (var i = 0; i < firstDay; i++) {
      html += '<span class="booking-day booking-day--empty"></span>';
    }
    for (var d2 = 1; d2 <= daysInMonth; d2++) {
      var isPast    = d2 < today;
      var isBlocked = blocked.indexOf(d2) !== -1;
      var isToday   = d2 === today;
      var cls = "booking-day";
      if (isPast || isBlocked) cls += " booking-day--off";
      else cls += " booking-day--avail";
      if (isToday) cls += " booking-day--today";
      var disabled = (isPast || isBlocked) ? " disabled" : "";
      var label = (isPast || isBlocked)
        ? d2 + " (no disponible)"
        : d2 + " de " + monthNames[month];
      html += '<button class="' + cls + '"' + disabled +
              ' aria-label="' + label + '" data-day="' + d2 + '">' + d2 + "</button>";
    }
    daysGrid.innerHTML = html;

    // Click on available day → show slots
    daysGrid.addEventListener("click", function (e) {
      var btn = e.target.closest(".booking-day--avail:not([disabled])");
      if (!btn) return;
      daysGrid.querySelectorAll(".booking-day--selected").forEach(function (el) {
        el.classList.remove("booking-day--selected");
      });
      btn.classList.add("booking-day--selected");
      if (slotsEl) { slotsEl.hidden = false; }
      if (formWrap) { formWrap.hidden = false; }
      if (slotsEl) {
        setTimeout(function () {
          slotsEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }, 100);
      }
    });

    // Click on slot → highlight
    if (slotsEl) {
      slotsEl.addEventListener("click", function (e) {
        var slot = e.target.closest(".slot:not([disabled])");
        if (!slot) return;
        slotsEl.querySelectorAll(".slot--selected").forEach(function (el) {
          el.classList.remove("slot--selected");
        });
        slot.classList.add("slot--selected");
      });
      slotsEl.hidden = true;
    }
    if (formWrap) formWrap.hidden = true;

    // Form submit → simulated success
    var form = document.getElementById("booking-form");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var btn = form.querySelector("button[type=submit]");
        if (btn) { btn.textContent = "Enviando..."; btn.disabled = true; }
        setTimeout(function () {
          if (formWrap) formWrap.hidden = true;
          if (slotsEl)  slotsEl.hidden  = true;
          if (successEl) successEl.hidden = false;
        }, 900);
      });
    }
  }

  /* ─── WHATSAPP FLOAT ─────────────────────────────────────────────────── */
  function initWaFloat() {
    var btn = document.getElementById("wa-float");
    if (!btn) return;

    // Show after 2s
    setTimeout(function () {
      btn.classList.add("is-visible");
    }, 2000);

    // Pulse after 5s (only once)
    setTimeout(function () {
      btn.classList.add("is-pulse");
      setTimeout(function () { btn.classList.remove("is-pulse"); }, 6000);
    }, 5000);
  }

  /* ─── GSAP REVEAL ANIMATIONS (with ScrollTrigger) ───────────────────── */
  function initGsapAnimations() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);

    // Stagger service cards
    gsap.utils.toArray(".services-grid .service-card").forEach(function (card, i) {
      gsap.fromTo(card,
        { opacity: 0, y: 40 },
        {
          opacity: 1, y: 0,
          duration: 0.7,
          delay: i * 0.08,
          ease: "power2.out",
          scrollTrigger: {
            trigger: card,
            start: "top 88%",
            once: true
          }
        }
      );
    });

    // Stagger mito cards
    gsap.utils.toArray(".mito-card").forEach(function (card, i) {
      gsap.fromTo(card,
        { opacity: 0, y: 30 },
        {
          opacity: 1, y: 0,
          duration: 0.65,
          delay: i * 0.1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: card,
            start: "top 88%",
            once: true
          }
        }
      );
    });
  }

  /* ─── HERO PARALLAX (subtle scroll) ─────────────────────────────────── */
  function initHeroParallax() {
    var heroBg = document.querySelector(".hero__bg img");
    if (!heroBg) return;
    window.addEventListener("scroll", function () {
      var scrolled = window.scrollY;
      var maxShift = 60; // px — keep below gotcha C.11.5
      if (scrolled < window.innerHeight) {
        var shift = (scrolled / window.innerHeight) * maxShift;
        heroBg.style.transform = "scale(1) translateY(" + shift + "px)";
      }
    }, { passive: true });
  }

  /* ─── SERVICE CARD HOVER LIFT (accessibility-aware) ─────────────────── */
  function initCardHovers() {
    // Cards already handled by CSS :hover — nothing additional needed
    // This function is a placeholder for future enhancements
  }

  /* ─── BOOT ───────────────────────────────────────────────────────────── */
  function boot() {
    safe(initNav,             "nav");
    safe(initSmoothScroll,    "smoothScroll");
    safe(initHero,            "hero");
    safe(initReveals,         "reveals");
    safe(initCounters,        "counters");
    safe(initBeforeAfter,     "beforeAfter");
    safe(initBookingCalendar, "booking");
    safe(initWaFloat,         "waFloat");
    safe(initGsapAnimations,  "gsap");
    safe(initHeroParallax,    "parallax");
    safe(initCardHovers,      "cardHovers");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

})();
