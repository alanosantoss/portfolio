import { CONFIG } from "../core/config";
import { buildWhatsAppUrl } from "../services/whatsapp";
import type { MainCategory, ProjectCategory } from "../types/project";

export function initHeaderContacts(onOpenQuote: (trigger: HTMLElement) => void): void {
  const waUrl = buildWhatsAppUrl();

  const headerWa = document.getElementById("header-whatsapp") as HTMLAnchorElement | null;
  const aboutWa = document.getElementById("about-whatsapp") as HTMLAnchorElement | null;
  const aboutLi = document.getElementById("about-linkedin") as HTMLAnchorElement | null;
  const aboutQuote = document.getElementById("about-quote-context");
  const quoteSkip = document.getElementById("quote-skip-link") as HTMLAnchorElement | null;

  [headerWa, aboutWa, aboutQuote].forEach((trigger) => {
    if (!trigger) return;
    const isLink = trigger instanceof HTMLAnchorElement;
    if (isLink) trigger.href = waUrl;
    if (trigger.dataset.quoteBound === "1") return;
    trigger.dataset.quoteBound = "1";
    trigger.addEventListener("click", (e: MouseEvent) => {
      if (isLink && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return;
      e.preventDefault();
      onOpenQuote(trigger);
    });
  });

  if (quoteSkip) quoteSkip.href = waUrl;
  if (aboutLi) aboutLi.href = CONFIG.LINKEDIN_URL;

  const emailBtn = document.getElementById("about-email-btn");
  const copyToast = document.getElementById("copy-toast");
  let toastTimer: ReturnType<typeof setTimeout> | null = null;

  if (emailBtn && emailBtn.dataset.bound !== "1") {
    emailBtn.dataset.bound = "1";
    emailBtn.addEventListener("click", async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(CONFIG.EMAIL);
        } else {
          const ta = document.createElement("textarea");
          ta.value = CONFIG.EMAIL;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
        }

        if (copyToast) {
          copyToast.classList.add("is-visible");
          if (toastTimer) clearTimeout(toastTimer);
          toastTimer = setTimeout(() => {
            copyToast.classList.remove("is-visible");
          }, 2200);
        }
      } catch (err) {
        console.warn("Erro ao copiar e-mail:", err);
      }
    });
  }
}

export function bindHeaderNavigation(
  onSelectCategory: (category: MainCategory) => void,
  onBrandHome: () => void
): void {
  const nav = document.getElementById("category-nav");
  if (nav && nav.dataset.indicatorBound !== "1") {
    nav.dataset.indicatorBound = "1";
    const resync = () => syncHeaderIndicator(true);
    window.addEventListener("resize", resync);
    document.fonts?.ready?.then(resync).catch(() => {});
  }

  document.querySelectorAll<HTMLButtonElement>("#category-nav .nav-btn[data-category]").forEach((btn) => {
    if (btn.dataset.navBound === "1") return;
    btn.dataset.navBound = "1";
    btn.addEventListener("click", () => {
      const cat = btn.dataset.category as MainCategory | undefined;
      if (cat) onSelectCategory(cat);
    });
  });

  const brandHome = document.getElementById("brand-home");
  if (brandHome && brandHome.dataset.navBound !== "1") {
    brandHome.dataset.navBound = "1";
    brandHome.addEventListener("click", (e: MouseEvent) => {
      e.preventDefault();
      onBrandHome();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
}

// Exact piecewise-linear easing exported from https://easingwizard.com/#0a1h3v145044
export const WIZARD_LINEAR_EASING =
  "linear(0, 0.013 1%, 0.051 2.2%, 0.404 9.8%, 0.51 12.6%, 0.602 15.5%, 0.683 18.7%, 0.754 22.2%, 0.813 26%, 0.861 30.2%, 0.9 34.8%, 0.931 40%, 0.972 52.7%, 0.992 70.2%, 1)";

function getOrCreateNavIndicator(nav: HTMLElement): HTMLSpanElement {
  let indicator = nav.querySelector<HTMLSpanElement>(":scope > .nav-indicator");
  if (!indicator) {
    indicator = document.createElement("span");
    indicator.className = "nav-indicator";
    indicator.setAttribute("aria-hidden", "true");
    nav.appendChild(indicator);
  }
  return indicator;
}

function syncHeaderIndicator(immediate: boolean): void {
  const nav = document.getElementById("category-nav");
  if (!nav) return;

  const activeBtn = nav.querySelector<HTMLElement>(".nav-btn[data-category].is-active");
  const indicator = getOrCreateNavIndicator(nav);

  if (!activeBtn || activeBtn.classList.contains("is-hidden-by-gate")) {
    indicator.style.opacity = "0";
    delete indicator.dataset.positioned;
    return;
  }

  // Calculate coordinates relative to parent nav using getBoundingClientRect()
  const navRect = nav.getBoundingClientRect();
  const btnRect = activeBtn.getBoundingClientRect();

  const targetWidth = btnRect.width;
  if (targetWidth === 0) return;

  const targetX = btnRect.left - navRect.left;
  const targetY = btnRect.bottom - navRect.top + 2.5;

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const shouldSnap = immediate || reducedMotion || indicator.dataset.positioned !== "1";

  if (shouldSnap) {
    indicator.style.transition = "none";
    indicator.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
    indicator.style.width = `${targetWidth}px`;
    indicator.style.opacity = "1";
    indicator.dataset.positioned = "1";
    // Force reflow to flush snapshot immediately
    void indicator.offsetWidth;
    indicator.style.transition = "";
    return;
  }

  // Normal transition: browser smoothly slides transform and width using custom Easing Wizard transition
  indicator.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
  indicator.style.width = `${targetWidth}px`;
  indicator.style.opacity = "1";
  indicator.dataset.positioned = "1";
}

export function updateHeaderActiveCategory(category: MainCategory): void {
  document.querySelectorAll<HTMLElement>("#category-nav .nav-btn[data-category]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.category === category);
  });
  syncHeaderIndicator(false);
}

export function applyHeaderCategoryLock(lockedCategory: ProjectCategory | null): void {
  document.querySelectorAll<HTMLElement>("#category-nav .nav-btn[data-category]").forEach((btn) => {
    const cat = btn.dataset.category;
    const hide = Boolean(lockedCategory) && cat !== lockedCategory && cat !== "sobre";
    btn.classList.toggle("is-hidden-by-gate", hide);
  });

  document.getElementById("switch-area-btn")?.classList.toggle("is-visible", Boolean(lockedCategory));
  syncHeaderIndicator(true);
}
