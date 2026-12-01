import { ABOUT_IMAGE_MOTION, ABOUT_TEXT_MOTION } from "../core/about-motion-config";
import { splitTextIntoRevealLetters } from "../utils/text-reveal";

export function initAboutProcessMotion(): () => void {
  const aboutSection = document.getElementById("about-section");
  if (!aboutSection) return () => undefined;

  const scrollCue = aboutSection.querySelector<HTMLButtonElement>(".about-scroll-cue");
  const scrollTarget = aboutSection.querySelector<HTMLElement>("#about-work");
  const intro = aboutSection.querySelector<HTMLElement>(".about-intro");
  let cueRevealTimeout = 0;
  let cueDismissed = false;
  const handleCueClick = () => scrollTarget?.scrollIntoView({ behavior: "smooth", block: "start" });
  const hideCueAfterScroll = () => {
    if (!aboutSection.classList.contains("is-visible") || window.scrollY <= 48 || !scrollCue) return;
    cueDismissed = true;
    scrollCue.classList.add("is-hidden");
    window.removeEventListener("scroll", hideCueAfterScroll);
    if (cueRevealTimeout) window.clearTimeout(cueRevealTimeout);
  };
  const revealCueAfterIntro = () => {
    if (!scrollCue || cueDismissed || cueRevealTimeout) return;
    const letters = intro?.querySelectorAll(".about-letter").length ?? 0;
    const lastLetterDelay = Math.max(0, letters - 1) * ABOUT_TEXT_MOTION.staggerMs;
    const revealDuration = lastLetterDelay + ABOUT_TEXT_MOTION.durationMs;
    cueRevealTimeout = window.setTimeout(() => {
      cueRevealTimeout = 0;
      if (!cueDismissed) scrollCue.classList.add("is-visible");
    }, revealDuration);
  };

  if (scrollCue && scrollTarget) {
    scrollCue.addEventListener("click", handleCueClick);
    window.addEventListener("scroll", hideCueAfterScroll, { passive: true });
    hideCueAfterScroll();
  }
  const cleanupScrollCue = () => {
    scrollCue?.removeEventListener("click", handleCueClick);
    window.removeEventListener("scroll", hideCueAfterScroll);
  };

  const revealTargets = Array.from(aboutSection.querySelectorAll<HTMLElement>("[data-about-reveal]"));
  const scrollTargets = Array.from(
    aboutSection.querySelectorAll<HTMLElement>("[data-about-scroll-reveal]")
  );
  const avatar = aboutSection.querySelector<HTMLElement>(".about-avatar");
  if (avatar) applyAboutImageMotionSettings(avatar);
  if (intro) {
    applyAboutTextMotionSettings(intro);
    prepareAboutIntroWords(intro);
    revealTargets.push(intro);
  }

  if (typeof IntersectionObserver === "undefined") {
    [...revealTargets, ...scrollTargets].forEach((target) => target.classList.add("is-in-view"));
    revealCueAfterIntro();
    return cleanupScrollCue;
  }

  const revealOnce = (targets: HTMLElement[], rootMargin: string) => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in-view");
          if (entry.target === intro) revealCueAfterIntro();
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin }
    );

    targets.forEach((target) => observer.observe(target));
    return observer;
  };

  const viewportObserver = revealOnce(revealTargets, "0px");
  const lowerViewportBand = Math.round(window.innerHeight * 0.18);
  const scrollObserver = revealOnce(scrollTargets, `0px 0px ${lowerViewportBand}px 0px`);
  return () => {
    viewportObserver.disconnect();
    scrollObserver.disconnect();
    cleanupScrollCue();
    if (cueRevealTimeout) window.clearTimeout(cueRevealTimeout);
  };
}

function applyAboutTextMotionSettings(intro: HTMLElement): void {
  intro.style.setProperty("--about-text-duration", `${ABOUT_TEXT_MOTION.durationMs}ms`);
  intro.style.setProperty("--about-text-offset", `${ABOUT_TEXT_MOTION.offsetEm}em`);
  intro.style.setProperty("--about-text-easing", ABOUT_TEXT_MOTION.easing);
  intro.style.setProperty("--about-text-fade-from", `${ABOUT_TEXT_MOTION.fadeFrom}`);
  intro.style.setProperty("--about-text-fade-to", `${ABOUT_TEXT_MOTION.fadeTo}`);
}

function applyAboutImageMotionSettings(image: HTMLElement): void {
  image.style.setProperty("--about-image-duration", `${ABOUT_IMAGE_MOTION.durationMs}ms`);
  image.style.setProperty("--about-image-delay", `${ABOUT_IMAGE_MOTION.delayMs}ms`);
  image.style.setProperty("--about-image-offset", `${ABOUT_IMAGE_MOTION.offsetPx}px`);
  image.style.setProperty("--about-image-fade-from", `${ABOUT_IMAGE_MOTION.fadeFrom}`);
  image.style.setProperty("--about-image-fade-to", `${ABOUT_IMAGE_MOTION.fadeTo}`);
  image.style.setProperty("--about-image-easing", ABOUT_IMAGE_MOTION.easing);
}

function prepareAboutIntroWords(intro: HTMLElement): void {
  const paragraph = intro.querySelector<HTMLParagraphElement>("p");
  if (paragraph) splitTextIntoRevealLetters(paragraph, ABOUT_TEXT_MOTION.staggerMs);
}
