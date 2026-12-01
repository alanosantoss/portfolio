import { ABOUT_TEXT_MOTION } from "../core/about-motion-config";
import { splitTextIntoRevealLetters } from "../utils/text-reveal";

const PHASES = [
  { name: "container", start: 0, end: 900 },
  { name: "header", start: 900, end: 1450 },
  { name: "cards", start: 1450, end: 2180 },
  { name: "content", start: 2180, end: 2640 },
  { name: "icons", start: 2640, end: 3000 }
] as const;

const HEADER_TEXT_DURATION = 360;
const CARD_REVEAL_DURATION = 480;
const CARD_STAGGER = 110;
const CONTENT_TEXT_DURATION = 320;
const ICON_REVEAL_DURATION = 280;

let activeGate: HTMLElement | null = null;
let activeAnimations: Animation[] = [];
let activeFrame = 0;

type TextRevealTarget = {
  target: HTMLElement;
  letters: HTMLElement[];
};

function collectTextTargets(gate: HTMLElement, selectors: string[]): TextRevealTarget[] {
  return selectors.flatMap((selector) => {
    const target = gate.querySelector<HTMLElement>(selector);
    if (!target) return [];

    target.classList.add("welcome-entry-text");
    target.style.setProperty("--about-text-duration", `${ABOUT_TEXT_MOTION.durationMs}ms`);
    target.style.setProperty("--about-text-offset", `${ABOUT_TEXT_MOTION.offsetEm}em`);
    target.style.setProperty("--about-text-easing", ABOUT_TEXT_MOTION.easing);
    target.style.setProperty(`--about-text-fade-from`, String(ABOUT_TEXT_MOTION.fadeFrom));
    target.style.setProperty(`--about-text-fade-to`, "1");

    return [{ target, letters: splitTextIntoRevealLetters(target, 0) }];
  });
}

function animateAt(
  target: Element,
  keyframes: Keyframe[],
  duration: number,
  delay: number,
  id: string,
  pseudoElement?: string
): void {
  const animation = target.animate(keyframes, {
    duration,
    delay,
    easing: ABOUT_TEXT_MOTION.easing,
    fill: "both",
    ...(pseudoElement ? { pseudoElement } : {})
  });
  animation.id = id;
  animation.pause();
  animation.currentTime = 0;
  activeAnimations.push(animation);
}

function scheduleTextReveal(
  targets: TextRevealTarget[],
  phaseStart: number,
  phaseDuration: number,
  duration: number,
  idPrefix: string
): void {
  const letters = targets.flatMap(({ letters: targetLetters }) => targetLetters);
  const stagger = letters.length > 1 ? (phaseDuration - duration) / (letters.length - 1) : 0;
  letters.forEach((letter, index) => {
    letter.style.setProperty("--letter-delay", `${index * stagger}ms`);
    animateAt(
      letter,
      [
        {
          opacity: ABOUT_TEXT_MOTION.fadeFrom,
          transform: `translateY(${ABOUT_TEXT_MOTION.offsetEm}em)`
        },
        { opacity: 1, transform: "translateY(0)" }
      ],
      duration,
      phaseStart + index * stagger,
      `${idPrefix}-letter-${index}`
    );
  });
}

function cancelAnimations(): void {
  if (activeFrame) cancelAnimationFrame(activeFrame);
  activeFrame = 0;
  activeAnimations.forEach((animation) => animation.cancel());
  activeAnimations = [];
}

function markAllEntered(gate: HTMLElement): void {
  gate.querySelectorAll<HTMLElement>(".welcome-entry-text, .welcome-option, .welcome-option-icon, .welcome-option-arrow, .welcome-close").forEach((element) => {
    element.classList.add("is-entered");
  });
}

function finishEntrance(gate: HTMLElement, onComplete?: () => void): void {
  if (activeGate !== gate || gate.dataset.entranceState !== "running") return;

  markAllEntered(gate);
  gate.dataset.entryPhase = "complete";
  gate.dataset.entranceState = "complete";
  gate.classList.remove("is-entering");
  cancelAnimations();
  activeGate = null;
  onComplete?.();
}

export function startWelcomeGateEntrance(
  gate: HTMLElement,
  onComplete?: () => void
): boolean {
  if (gate.dataset.entranceState === "running" || gate.dataset.entranceState === "complete") return false;

  if (activeGate && activeGate !== gate) resetWelcomeGateEntrance(activeGate);
  cancelAnimations();
  activeGate = gate;
  gate.dataset.entranceState = "preparing";

  const headerTargets = collectTextTargets(gate, ["#gate-brand", "#welcome-title", ".welcome-subtitle"]);
  const contentTargets = collectTextTargets(gate, [
    '[data-welcome-cat="video"] .welcome-option-title',
    '[data-welcome-cat="video"] .welcome-option-desc',
    "#welcome-design-status",
    "#welcome-technology-status"
  ]);
  const cards = Array.from(gate.querySelectorAll<HTMLElement>(".welcome-option"));
  const audiovisualIcon = gate.querySelector<HTMLElement>('[data-welcome-cat="video"] .welcome-option-icon');
  const audiovisualArrow = gate.querySelector<HTMLElement>('[data-welcome-cat="video"] .welcome-option-arrow');
  const closeButton = gate.querySelector<HTMLElement>(".welcome-close");

  // Read the final layout once, then clip the surface instead of changing its dimensions.
  const card = gate.querySelector<HTMLElement>(".welcome-card");
  if (card) void card.offsetWidth;
  gate.dataset.entranceState = "running";
  gate.dataset.entryPhase = "container";
  gate.classList.add("is-entering");

  const phaseStart = performance.now();
  animateAt(
    gate,
    [{ opacity: 1 }, { opacity: 0 }],
    PHASES[0].end,
    PHASES[0].start,
    "welcome-gate-screen-fade",
    "::before"
  );
  if (card) {
    animateAt(
      card,
      [
        { clipPath: "inset(50% 50% round 16px)" },
        { clipPath: "inset(0% 0% round 16px)" }
      ],
      PHASES[0].end,
      PHASES[0].start,
      "welcome-gate-container"
    );
  }

  scheduleTextReveal(headerTargets, PHASES[1].start, PHASES[1].end - PHASES[1].start, HEADER_TEXT_DURATION, "welcome-gate-header");

  cards.forEach((entry, index) => {
    animateAt(
      entry,
      [
        { opacity: 0, transform: "translateY(10px)" },
        { opacity: 1, transform: "translateY(0)" }
      ],
      CARD_REVEAL_DURATION,
      PHASES[2].start + index * CARD_STAGGER,
      `welcome-gate-card-${index}`
    );
  });

  scheduleTextReveal(contentTargets, PHASES[3].start, PHASES[3].end - PHASES[3].start, CONTENT_TEXT_DURATION, "welcome-gate-content");

  [audiovisualIcon, audiovisualArrow, closeButton].forEach((element, index) => {
    if (!element) return;
    animateAt(
      element,
      [
        { opacity: 0, transform: "scale(0.9)" },
        { opacity: 1, transform: "scale(1)" }
      ],
      ICON_REVEAL_DURATION,
      PHASES[4].start,
      `welcome-gate-icon-${index}`
    );
  });

  const tick = (now: number) => {
    if (activeGate !== gate || gate.dataset.entranceState !== "running") return;
    const elapsed = Math.max(0, now - phaseStart);
    activeAnimations.forEach((animation) => {
      animation.currentTime = elapsed;
    });
    const phase = PHASES.find(({ start, end }) => elapsed >= start && elapsed < end);
    gate.dataset.entryPhase = phase?.name ?? "complete";

    if (elapsed >= PHASES[2].start) {
      cards.forEach((entry, index) => {
        if (elapsed >= PHASES[2].start + index * CARD_STAGGER) entry.classList.add("is-entered");
      });
    }
    if (elapsed >= PHASES[1].start) headerTargets.forEach(({ target }) => target.classList.add("is-entered"));
    if (elapsed >= PHASES[3].start) contentTargets.forEach(({ target }) => target.classList.add("is-entered"));
    if (elapsed >= PHASES[4].start) {
      [audiovisualIcon, audiovisualArrow, closeButton].forEach((element) => element?.classList.add("is-entered"));
    }

    if (elapsed >= PHASES[4].end) {
      finishEntrance(gate, onComplete);
      return;
    }
    activeFrame = requestAnimationFrame(tick);
  };

  activeFrame = requestAnimationFrame(tick);
  return true;
}

export function finishWelcomeGateEntrance(gate: HTMLElement): void {
  if (gate.dataset.entranceState === "running") finishEntrance(gate);
}

export function resetWelcomeGateEntrance(gate: HTMLElement): void {
  if (activeGate === gate) activeGate = null;
  cancelAnimations();
  gate.classList.remove("is-entering");
  delete gate.dataset.entranceState;
  delete gate.dataset.entryPhase;
  gate.querySelectorAll<HTMLElement>(".is-entered").forEach((element) => element.classList.remove("is-entered"));
}
