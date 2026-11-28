export interface GateTransitionElements {
  gate: HTMLElement;
  card: HTMLElement | null;
  contentItems: HTMLElement[];
}

export function clearGateMotionProps(elements: GateTransitionElements): void {
  const targets = [elements.gate, elements.card, ...elements.contentItems].filter(
    (el): el is HTMLElement => Boolean(el)
  );
  targets.forEach((el) => {
    el.style.opacity = "";
    el.style.transform = "";
    el.style.backdropFilter = "";
  });
}

export function animateGateExit(
  elements: GateTransitionElements,
  onComplete: () => void
): Animation | null {
  if (!elements.card) {
    onComplete();
    return null;
  }

  // Fade out card content
  elements.contentItems.forEach((item) => {
    item.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 220,
      fill: "forwards",
      easing: "cubic-bezier(0.4, 0, 0.2, 1)"
    });
  });

  // Scale and fade card
  elements.card.animate(
    [
      { opacity: 1, transform: "scale(1)" },
      { opacity: 0, transform: "scale(0.97)" }
    ],
    {
      duration: 420,
      fill: "forwards",
      easing: "cubic-bezier(0.4, 0, 0.2, 1)"
    }
  );

  // Fade gate background
  const gateAnim = elements.gate.animate(
    [
      { opacity: 1, backdropFilter: "blur(8px)" },
      { opacity: 0, backdropFilter: "blur(0px)" }
    ],
    {
      duration: 450,
      fill: "forwards",
      easing: "cubic-bezier(0.4, 0, 0.2, 1)"
    }
  );

  gateAnim.onfinish = () => {
    onComplete();
  };

  return gateAnim;
}
