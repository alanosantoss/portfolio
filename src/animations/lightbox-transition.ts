import { hasValidRect } from "../utils/dom";

export interface LightboxAnimationTargets {
  lightbox: HTMLElement;
  backdrop: HTMLElement | null;
  stage: HTMLElement | null;
  content: HTMLElement;
  caption: HTMLElement | null;
}

let activeTransitionSurface: HTMLElement | null = null;
let activeAnimations: Animation[] = [];

export function killLightboxAnimations(
  _targets: Partial<LightboxAnimationTargets>,
  _originEl?: HTMLElement | null
): void {
  activeAnimations.forEach((anim) => {
    try {
      anim.cancel();
    } catch {
      // Ignora erro se já finalizado
    }
  });
  activeAnimations = [];

  if (activeTransitionSurface) {
    activeTransitionSurface.remove();
    activeTransitionSurface = null;
  }
}

export function cancelLightboxMotionRaf(): void {
  // Mantido para compatibilidade com a interface existente
}

export function clearLightboxStageMotion(stage: HTMLElement | null): void {
  if (!stage) return;
  stage.style.transition = "";
  stage.style.transform = "";
  stage.style.opacity = "";
  stage.style.filter = "";
}

export function animateLightboxOpen(
  targets: LightboxAnimationTargets,
  originEl: HTMLElement | null,
  options?: {
    posterUrl?: string;
    onReadyToCrossfade?: () => void;
    onComplete?: () => void;
  }
): void {
  const backdropEl = targets.backdrop || targets.lightbox;
  targets.lightbox.classList.remove("controls-visible");

  if (!hasValidRect(originEl) || !hasValidRect(targets.content)) {
    if (originEl) originEl.style.opacity = "1";
    targets.content.style.opacity = "1";
    targets.lightbox.classList.add("controls-visible");
    backdropEl.style.opacity = "1";
    if (targets.caption) {
      targets.caption.style.opacity = "1";
      targets.caption.style.transform = "none";
    }
    options?.onReadyToCrossfade?.();
    options?.onComplete?.();
    return;
  }

  const cardRect = originEl.getBoundingClientRect();
  const destRect = targets.content.getBoundingClientRect();

  const cardComputed = window.getComputedStyle(originEl);
  const initialRadius = parseFloat(cardComputed.borderRadius) || 2;

  const destComputed = window.getComputedStyle(targets.content);
  const destRadius = parseFloat(destComputed.borderRadius) || 2;

  const surface = document.createElement("div");
  surface.id = "lightbox-shared-surface";
  Object.assign(surface.style, {
    position: "fixed",
    left: `${cardRect.left}px`,
    top: `${cardRect.top}px`,
    width: `${cardRect.width}px`,
    height: `${cardRect.height}px`,
    borderRadius: `${initialRadius}px`,
    zIndex: "102",
    overflow: "hidden",
    boxShadow: "0 10px 30px rgba(0, 0, 0, 0.4)",
    pointerEvents: "none",
    willChange: "transform, width, height, border-radius, opacity"
  });

  const img = document.createElement("img");
  img.src = options?.posterUrl || "";
  img.alt = "";
  img.setAttribute("aria-hidden", "true");
  Object.assign(img.style, {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block"
  });
  surface.appendChild(img);

  document.body.appendChild(surface);
  activeTransitionSurface = surface;

  originEl.style.opacity = "0";
  targets.content.style.opacity = "0";

  killLightboxAnimations(targets, originEl);

  const geomEasing = "cubic-bezier(0.76, 0, 0.24, 1)";
  const opacEasing = "cubic-bezier(0.76, 0, 0.24, 1)";

  // 1. Backdrop fade in
  const backdropAnim = backdropEl.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: 450,
    fill: "forwards",
    easing: opacEasing
  });
  activeAnimations.push(backdropAnim);

  // 2. Surface geometry transform
  const surfaceAnim = surface.animate(
    [
      {
        left: `${cardRect.left}px`,
        top: `${cardRect.top}px`,
        width: `${cardRect.width}px`,
        height: `${cardRect.height}px`,
        borderRadius: `${initialRadius}px`,
        boxShadow: "0 10px 30px rgba(0, 0, 0, 0.4)"
      },
      {
        left: `${destRect.left}px`,
        top: `${destRect.top}px`,
        width: `${destRect.width}px`,
        height: `${destRect.height}px`,
        borderRadius: `${destRadius}px`,
        boxShadow: "0 28px 70px rgba(0, 0, 0, 0.75)"
      }
    ],
    {
      duration: 450,
      fill: "forwards",
      easing: geomEasing
    }
  );
  activeAnimations.push(surfaceAnim);

  // 3. Caption fade in
  if (targets.caption) {
    const captionAnim = targets.caption.animate(
      [
        { opacity: 0, transform: "translateY(12px)" },
        { opacity: 1, transform: "translateY(0)" }
      ],
      {
        delay: 280,
        duration: 280,
        fill: "forwards",
        easing: opacEasing
      }
    );
    activeAnimations.push(captionAnim);
  }

  surfaceAnim.onfinish = () => {
    targets.content.style.opacity = "1";
    targets.lightbox.classList.add("controls-visible");
    options?.onReadyToCrossfade?.();
    options?.onComplete?.();
  };
}

export function completeLightboxHandoff(targets: LightboxAnimationTargets): void {
  finishLightboxTransitionToIframe(targets);
}

export function finishLightboxTransitionToIframe(targets: LightboxAnimationTargets): void {
  const posterImg = targets.content.querySelector<HTMLElement>(".lightbox-poster");
  if (posterImg) {
    posterImg.classList.add("is-hidden");
  }

  if (activeTransitionSurface) {
    const s = activeTransitionSurface;
    activeTransitionSurface = null;
    const fadeOut = s.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 180,
      fill: "forwards",
      easing: "ease-out"
    });
    fadeOut.onfinish = () => s.remove();
  }
}

export function animateLightboxClose(
  targets: LightboxAnimationTargets,
  originEl: HTMLElement | null,
  onComplete: () => void,
  options?: {
    posterUrl?: string;
  }
): void {
  const backdropEl = targets.backdrop || targets.lightbox;
  targets.lightbox.classList.remove("controls-visible");

  if (activeTransitionSurface) {
    activeTransitionSurface.remove();
    activeTransitionSurface = null;
  }

  const isOriginVisible =
    hasValidRect(originEl) &&
    (originEl?.getBoundingClientRect().bottom ?? 0) > 0 &&
    (originEl?.getBoundingClientRect().top ?? 0) < window.innerHeight;

  if (!isOriginVisible || !originEl || !hasValidRect(targets.content)) {
    if (originEl) originEl.style.opacity = "1";
    const fade = backdropEl.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 250,
      fill: "forwards",
      easing: "ease-in"
    });
    fade.onfinish = onComplete;
    return;
  }

  const originRect = originEl.getBoundingClientRect();
  const currentMediaRect = targets.content.getBoundingClientRect();

  const originComputed = window.getComputedStyle(originEl);
  const targetRadius = parseFloat(originComputed.borderRadius) || 2;

  const currentComputed = window.getComputedStyle(targets.content);
  const currentRadius = parseFloat(currentComputed.borderRadius) || 2;

  const surface = document.createElement("div");
  surface.id = "lightbox-shared-surface";
  Object.assign(surface.style, {
    position: "fixed",
    left: `${currentMediaRect.left}px`,
    top: `${currentMediaRect.top}px`,
    width: `${currentMediaRect.width}px`,
    height: `${currentMediaRect.height}px`,
    borderRadius: `${currentRadius}px`,
    zIndex: "102",
    overflow: "hidden",
    boxShadow: "0 28px 70px rgba(0, 0, 0, 0.75)",
    pointerEvents: "none",
    willChange: "transform, width, height, border-radius, opacity"
  });

  const posterFromDom = targets.content.querySelector<HTMLImageElement>(".lightbox-poster");
  const posterSrc = options?.posterUrl || posterFromDom?.src || "";

  const img = document.createElement("img");
  img.src = posterSrc;
  img.alt = "";
  img.setAttribute("aria-hidden", "true");
  Object.assign(img.style, {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block"
  });
  surface.appendChild(img);

  document.body.appendChild(surface);
  activeTransitionSurface = surface;

  targets.content.style.opacity = "0";

  killLightboxAnimations(targets, originEl);

  const geomEasing = "cubic-bezier(0.76, 0, 0.24, 1)";
  const opacEasing = "cubic-bezier(0.76, 0, 0.24, 1)";

  if (targets.caption) {
    const capAnim = targets.caption.animate(
      [
        { opacity: 1, transform: "translateY(0)" },
        { opacity: 0, transform: "translateY(8px)" }
      ],
      {
        duration: 160,
        fill: "forwards",
        easing: opacEasing
      }
    );
    activeAnimations.push(capAnim);
  }

  const surfAnim = surface.animate(
    [
      {
        left: `${currentMediaRect.left}px`,
        top: `${currentMediaRect.top}px`,
        width: `${currentMediaRect.width}px`,
        height: `${currentMediaRect.height}px`,
        borderRadius: `${currentRadius}px`,
        boxShadow: "0 28px 70px rgba(0, 0, 0, 0.75)"
      },
      {
        left: `${originRect.left}px`,
        top: `${originRect.top}px`,
        width: `${originRect.width}px`,
        height: `${originRect.height}px`,
        borderRadius: `${targetRadius}px`,
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.3)"
      }
    ],
    {
      duration: 350,
      fill: "forwards",
      easing: geomEasing
    }
  );
  activeAnimations.push(surfAnim);

  const backdropAnim = backdropEl.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 350,
    fill: "forwards",
    easing: opacEasing
  });
  activeAnimations.push(backdropAnim);

  surfAnim.onfinish = () => {
    activeAnimations = [];
    if (activeTransitionSurface) {
      activeTransitionSurface.remove();
      activeTransitionSurface = null;
    }
    originEl.style.opacity = "1";
    onComplete();
  };
}

export function animateLightboxStep(stage: HTMLElement | null, delta: number): void {
  if (!stage) return;
  if (typeof stage.animate === "function") {
    stage.animate(
      [
        { transform: `translateX(${delta >= 0 ? 28 : -28}px)`, opacity: 0.25 },
        { transform: "translateX(0)", opacity: 1 }
      ],
      {
        duration: 320,
        fill: "forwards",
        easing: "cubic-bezier(0.25, 1, 0.5, 1)"
      }
    );
  }
}
