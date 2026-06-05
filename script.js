(function () {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const header = document.querySelector("[data-header]");
  const menuToggle = document.querySelector("[data-menu-toggle]");
  const navMenu = document.querySelector("[data-nav-menu]");
  const navLinks = Array.from(document.querySelectorAll("[data-nav-link]"));
  const themeToggle = document.querySelector("[data-theme-toggle]");
  const progressBar = document.querySelector("[data-scroll-progress]");
  const backToTop = document.querySelector("[data-back-to-top]");
  const revealItems = Array.from(document.querySelectorAll(".reveal"));
  const counters = Array.from(document.querySelectorAll("[data-counter]"));
  const newsletterForms = Array.from(document.querySelectorAll("[data-newsletter-form]"));
  const filterTabs = Array.from(document.querySelectorAll("[data-filter]"));
  const articleCards = Array.from(document.querySelectorAll(".article-card[data-category]"));
  const categoryLinks = Array.from(document.querySelectorAll("[data-category-link]"));
  const toast = document.querySelector("[data-toast]");
  const toastTitle = document.querySelector("[data-toast-title]");
  const toastMessage = document.querySelector("[data-toast-message]");
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let toastTimer = null;

  function setTheme(theme) {
    root.setAttribute("data-theme", theme);
    localStorage.setItem("signal-story-theme", theme);

    if (themeMeta) {
      themeMeta.setAttribute("content", theme === "dark" ? "#070b16" : "#2457ff");
    }

    if (themeToggle) {
      themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    }
  }

  function initializeTheme() {
    const savedTheme = localStorage.getItem("signal-story-theme");
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    setTheme(savedTheme || systemTheme);
  }

  function toggleTheme() {
    const nextTheme = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    setTheme(nextTheme);
  }

  function setMenuState(isOpen) {
    if (!navMenu || !menuToggle) return;

    navMenu.classList.toggle("is-open", isOpen);
    body.classList.toggle("menu-open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  }

  function updateHeaderState() {
    const scrolled = window.scrollY > 12;

    if (header) {
      header.classList.toggle("is-scrolled", scrolled);
    }

    if (backToTop) {
      backToTop.classList.toggle("is-visible", window.scrollY > 620);
    }
  }

  function updateScrollProgress() {
    if (!progressBar) return;

    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
    progressBar.style.transform = `scaleX(${Math.min(Math.max(progress, 0), 1)})`;
  }

  function onScroll() {
    updateHeaderState();
    updateScrollProgress();
  }

  function animateCounter(counter) {
    if (counter.dataset.counted === "true") return;

    counter.dataset.counted = "true";

    const target = Number(counter.dataset.target || "0");
    const duration = prefersReducedMotion ? 1 : 1400;
    const start = performance.now();
    const formatter = new Intl.NumberFormat("en-US");

    function tick(now) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(target * eased);

      counter.textContent = formatter.format(value);

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        counter.textContent = formatter.format(target);
      }
    }

    requestAnimationFrame(tick);
  }

  function initializeRevealAnimations() {
    if (!revealItems.length) return;

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      revealItems.forEach((item) => item.classList.add("is-visible"));
      counters.forEach(animateCounter);
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      {
        root: null,
        threshold: 0.14,
        rootMargin: "0px 0px -8% 0px"
      }
    );

    revealItems.forEach((item) => revealObserver.observe(item));

    const counterObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          animateCounter(entry.target);
          observer.unobserve(entry.target);
        });
      },
      {
        root: null,
        threshold: 0.5
      }
    );

    counters.forEach((counter) => counterObserver.observe(counter));
  }

  function initializeActiveNavigation() {
    const sectionIds = navLinks
      .map((link) => {
        const hash = new URL(link.href, window.location.href).hash;
        return hash ? hash.slice(1) : "";
      })
      .filter(Boolean);

    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (!sections.length || !("IntersectionObserver" in window)) return;

    const activeObserver = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (!visibleEntries.length) return;

        const activeId = visibleEntries[0].target.id;

        navLinks.forEach((link) => {
          const linkHash = new URL(link.href, window.location.href).hash;
          link.classList.toggle("is-active", linkHash === `#${activeId}`);
        });
      },
      {
        root: null,
        threshold: [0.18, 0.32, 0.48],
        rootMargin: "-18% 0px -62% 0px"
      }
    );

    sections.forEach((section) => activeObserver.observe(section));
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(email.trim());
  }

  function showToast(title, message) {
    if (!toast || !toastTitle || !toastMessage) return;

    clearTimeout(toastTimer);
    toastTitle.textContent = title;
    toastMessage.textContent = message;
    toast.classList.add("is-visible");

    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 4200);
  }

  function handleNewsletterSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const input = form.querySelector("[data-email-input]");
    const message = form.querySelector("[data-form-message]");

    if (!input || !message) return;

    const email = input.value.trim();

    message.classList.remove("is-error", "is-success");

    if (!email) {
      message.textContent = "Enter your email address to join the briefing.";
      message.classList.add("is-error");
      input.focus();
      return;
    }

    if (!isValidEmail(email)) {
      message.textContent = "Use a valid email address, like you@company.com.";
      message.classList.add("is-error");
      input.focus();
      return;
    }

    message.textContent = "You’re in. Check your inbox for the next Friday briefing.";
    message.classList.add("is-success");
    showToast("Subscription confirmed", "Welcome to Signal & Story — your next briefing arrives Friday.");
    form.reset();
  }

  function setActiveFilter(category) {
    const normalizedCategory = category || "all";

    filterTabs.forEach((tab) => {
      tab.classList.toggle("is-active", tab.dataset.filter === normalizedCategory);
    });

    articleCards.forEach((card) => {
      const shouldShow = normalizedCategory === "all" || card.dataset.category === normalizedCategory;
      card.hidden = !shouldShow;

      if (shouldShow && !prefersReducedMotion) {
        card.classList.remove("is-visible");
        window.setTimeout(() => card.classList.add("is-visible"), 30);
      }
    });
  }

  function initializeFilters() {
    filterTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        setActiveFilter(tab.dataset.filter || "all");
      });
    });

    categoryLinks.forEach((link) => {
      link.addEventListener("click", () => {
        const category = link.dataset.categoryLink || "all";

        window.setTimeout(() => {
          setActiveFilter(category);
          document.getElementById("blog")?.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
        }, 0);
      });
    });
  }

  function initializeEventListeners() {
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 992) {
        setMenuState(false);
      }
      updateScrollProgress();
    });

    if (themeToggle) {
      themeToggle.addEventListener("click", toggleTheme);
    }

    if (menuToggle) {
      menuToggle.addEventListener("click", () => {
        const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
        setMenuState(!isOpen);
      });
    }

    navLinks.forEach((link) => {
      link.addEventListener("click", () => setMenuState(false));
    });

    document.addEventListener("click", (event) => {
      if (!navMenu || !menuToggle) return;
      if (!navMenu.classList.contains("is-open")) return;

      const clickedInsideMenu = navMenu.contains(event.target);
      const clickedToggle = menuToggle.contains(event.target);

      if (!clickedInsideMenu && !clickedToggle) {
        setMenuState(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        setMenuState(false);
      }
    });

    if (backToTop) {
      backToTop.addEventListener("click", () => {
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion ? "auto" : "smooth"
        });
      });
    }

    newsletterForms.forEach((form) => {
      form.addEventListener("submit", handleNewsletterSubmit);
    });
  }

  function initialize() {
    initializeTheme();
    initializeEventListeners();
    initializeRevealAnimations();
    initializeActiveNavigation();
    initializeFilters();
    updateHeaderState();
    updateScrollProgress();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }
})();
