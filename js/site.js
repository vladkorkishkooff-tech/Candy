(() => {
  "use strict";

  const TELEGRAM_URL = "https://t.me/ThorBakiN";

  // 1. Header scroll elevation (passive, minimal class toggle)
  const header = document.querySelector("[data-header]");
  const updateHeader = () => {
    if (!header) return;
    header.classList.toggle("scrolled", window.scrollY > 12);
  };
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  // 1b. Bulletproof anchor offset so fixed header never overlaps section headings
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      const href = anchor.getAttribute("href");
      if (!href || href === "#" || href === "#top") return;
      const target = document.querySelector(href);
      if (!target) return;
      event.preventDefault();
      const headerHeight = header ? Math.ceil(header.getBoundingClientRect().height) : 68;
      const targetY = target.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
      window.scrollTo({
        top: Math.max(0, targetY),
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
      });
      if (history.replaceState) {
        history.replaceState(null, "", href);
      }
    });
  });

  // 2. One-shot IntersectionObserver reveal (60 FPS GPU transform/opacity, zero scroll math)
  const revealNodes = Array.from(document.querySelectorAll("[data-reveal]"));
  if (revealNodes.length && "IntersectionObserver" in window) {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) {
      document.documentElement.classList.add("js-ready");
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
      );
      revealNodes.forEach((node) => observer.observe(node));
    }
  }

  // 3. Accessible mobile menu behavior
  const mobileNav = document.querySelector("[data-nav-mobile]");
  if (mobileNav) {
    mobileNav.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        mobileNav.open = false;
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && mobileNav.open) {
        mobileNav.open = false;
      }
    });
    document.addEventListener("click", (event) => {
      if (mobileNav.open && !mobileNav.contains(event.target)) {
        mobileNav.open = false;
      }
    });
  }

  // 4. Single-open FAQ accordion
  const faqItems = Array.from(document.querySelectorAll("[data-faq-item]"));
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (!item.open) return;
      faqItems.forEach((other) => {
        if (other !== item && other.open) other.open = false;
      });
    });
  });

  // 5. Interactive Mini-Brief Quiz
  const form = document.querySelector("[data-quiz-form]");
  if (!form) return;

  const steps = Array.from(form.querySelectorAll("[data-quiz-step]"));
  const backBtn = form.querySelector("[data-quiz-back]");
  const nextBtn = form.querySelector("[data-quiz-next]");
  const progressLabel = document.querySelector("[data-quiz-progress-label]");
  const progressBar = document.querySelector("[data-quiz-progress-bar]");
  const summaryNode = form.querySelector("[data-quiz-summary]");
  const copyBtn = form.querySelector("[data-quiz-copy]");
  const copyOpenBtn = form.querySelector("[data-quiz-copy-open]");
  const statusNode = form.querySelector("[data-quiz-status]");

  const state = {
    step: 0,
    type: "Telegram-система и автоматизация",
    timeline: "1–2 недели",
    budget: "15–35 000 ₽",
    name: "",
    notes: ""
  };

  const buildSummaryText = () => {
    const lines = [
      "Заявка с сайта Влад Коркишко:",
      `• Направление: ${state.type}`,
      `• Срок: ${state.timeline}`,
      `• Ориентир бюджета: ${state.budget}`
    ];
    if (state.name.trim()) lines.push(`• Контакт / имя: ${state.name.trim()}`);
    if (state.notes.trim()) lines.push(`• Задача: ${state.notes.trim()}`);
    return lines.join("\n");
  };

  const renderStep = () => {
    steps.forEach((stepEl, index) => {
      stepEl.classList.toggle("is-active", index === state.step);
    });
    const total = steps.length;
    const current = state.step + 1;
    if (progressLabel) progressLabel.textContent = `0${current} / 0${total}`;
    if (progressBar) progressBar.style.width = `${Math.round((current / total) * 100)}%`;
    if (backBtn) backBtn.disabled = state.step === 0;
    if (nextBtn) nextBtn.hidden = state.step === total - 1;
    if (summaryNode) summaryNode.textContent = buildSummaryText();
  };

  form.querySelectorAll("[data-quiz-option]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const field = btn.getAttribute("data-field");
      const value = btn.getAttribute("data-value");
      if (!field || !value) return;
      state[field] = value;

      form
        .querySelectorAll(`[data-quiz-option][data-field="${field}"]`)
        .forEach((peer) => {
          const selected = peer === btn;
          peer.classList.toggle("is-selected", selected);
          peer.setAttribute("aria-pressed", String(selected));
        });

      if (summaryNode) summaryNode.textContent = buildSummaryText();
    });
  });

  const nameInput = form.querySelector("[data-quiz-name]");
  const notesInput = form.querySelector("[data-quiz-notes]");
  if (nameInput) {
    nameInput.addEventListener("input", () => {
      state.name = nameInput.value;
      if (summaryNode) summaryNode.textContent = buildSummaryText();
    });
  }
  if (notesInput) {
    notesInput.addEventListener("input", () => {
      state.notes = notesInput.value;
      if (summaryNode) summaryNode.textContent = buildSummaryText();
    });
  }

  if (backBtn) {
    backBtn.addEventListener("click", () => {
      if (state.step > 0) {
        state.step -= 1;
        renderStep();
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      if (state.step < steps.length - 1) {
        state.step += 1;
        renderStep();
      }
    });
  }

  const copySummary = async (openTelegram) => {
    const text = buildSummaryText();
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch (_) {
      copied = false;
    }
    if (statusNode) {
      statusNode.textContent = openTelegram
        ? "Открываю Telegram с готовой сводкой."
        : copied
          ? "Сводка скопирована. Вставьте её в чат Telegram."
          : "Скопируйте текст сводки вручную и отправьте в Telegram.";
    }
    if (openTelegram) {
      const prefilledUrl = `${TELEGRAM_URL}?text=${encodeURIComponent(text)}`;
      window.open(prefilledUrl, "_blank", "noopener,noreferrer");
    }
  };

  if (copyBtn) copyBtn.addEventListener("click", () => void copySummary(false));
  if (copyOpenBtn) copyOpenBtn.addEventListener("click", () => void copySummary(true));

  renderStep();
})();
