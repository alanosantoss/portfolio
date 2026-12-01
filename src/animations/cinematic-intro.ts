import { INTRO_STATES, type IntroState } from "../types/app";
import type { ProjectItem } from "../types/project";
import { getIntroAnimationSettings, initIntroControls, type IntroAnimationSettings } from "../components/intro-controls";

export interface CinematicIntroOptions {
  projects: ProjectItem[];
  onStateChange: (state: IntroState) => void;
  onComplete: () => void;
}

const DURATION = 3.4;
const clamp = (value: number): number => Math.max(0, Math.min(1, value));
const mix = (a: number, b: number, progress: number): number => a + (b - a) * progress;
const segment = (time: number, start: number, end: number): number => clamp((time - start) / (end - start));

function cubic(x1: number, y1: number, x2: number, y2: number): (value: number) => number {
  return (value) => {
    const x = clamp(value);
    let low = 0;
    let high = 1;
    const curve = (t: number, a: number, b: number) =>
      3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;
    for (let i = 0; i < 14; i++) {
      const midpoint = (low + high) / 2;
      if (curve(midpoint, x1, x2) < x) low = midpoint;
      else high = midpoint;
    }
    return curve((low + high) / 2, y1, y2);
  };
}

let activeRafId = 0;
let activeCleanup: (() => void) | null = null;
let introEpoch = 0;

export function killCinematicIntro(): void {
  introEpoch++;
  if (activeRafId) cancelAnimationFrame(activeRafId);
  activeRafId = 0;
  activeCleanup?.();
  activeCleanup = null;
}

export function createCinematicIntroMarkup(): string {
  const trackSegments = Array.from({ length: 4 }, (_, index) =>
    `<svg class="intro-clip" data-intro-clip="${index}" viewBox="0 0 160 80" aria-hidden="true"><rect width="160" height="80" fill="#101010"/><path d="M0 71 39 26l27 25 36-38 58 58v9H0Z" fill="#4a4a4a"/><path d="m13 80 45-43 29 27 24-19 43 35Z" fill="#8a8a8a"/><circle cx="128" cy="18" r="9" fill="#bbb"/></svg>`
  ).join("");
  const waveform = Array.from({ length: 112 }, (_, index) => {
    const seed = Math.abs(Math.sin(index * 12.9898) * Math.cos(index * 0.731) * 43758.5453) % 1;
    const height = 3 + seed * (index % 19 === 0 ? 28 : 17);
    return `<path d="M${index * 4 + 1} ${17 - height / 2}v${height.toFixed(1)}" />`;
  }).join("");
  const ticks = Array.from({ length: 25 }, (_, index) =>
    `<path d="M${index * 100} 0v${index % 4 === 0 ? 10 : 5}" />`
  ).join("");

  return `
    <div class="intro-editor" aria-hidden="true">
      <span class="intro-corner intro-corner--tl"></span><span class="intro-corner intro-corner--tr"></span>
      <span class="intro-corner intro-corner--bl"></span><span class="intro-corner intro-corner--br"></span>
      <div class="intro-ruler">
        <svg viewBox="0 0 2400 14" preserveAspectRatio="none"><path d="M0 9.5H2400" />${ticks}</svg>
      </div>
      <div class="intro-preview-strip">
        ${[0, 1].map((index) => `<svg class="intro-preview intro-preview--${index}" viewBox="0 0 160 90" aria-hidden="true"><rect width="160" height="90" fill="#111"/><path d="M0 78 44 31l30 28 34-42 52 50v23H0Z" fill="#444"/><path d="m20 90 48-42 33 28 21-16 38 30Z" fill="#8a8a8a"/></svg>`).join("")}
        <div class="intro-preview-frame"><svg class="intro-main-still" viewBox="0 0 320 180" aria-hidden="true"><rect width="320" height="180" fill="#0d0d0d"/><path d="M0 145 78 72l56 49 69-86 117 88v57H0Z" fill="#333"/><path d="m30 180 91-92 63 63 52-43 84 72Z" fill="#666"/><circle cx="252" cy="47" r="20" fill="#aaa"/><path d="M20 18h280v144H20z" fill="none" stroke="#fff" stroke-opacity=".7"/></svg><span class="intro-frame-handle intro-frame-handle--tl"></span><span class="intro-frame-handle intro-frame-handle--tr"></span><span class="intro-frame-handle intro-frame-handle--bl"></span><span class="intro-frame-handle intro-frame-handle--br"></span></div>
        <svg class="intro-bezier" viewBox="0 0 180 120" aria-hidden="true"><path class="intro-bezier-path" d="M10 104 C54 104 66 24 108 24 H166"/><path class="intro-bezier-handles" d="M10 104L52 104M108 24h38"/><circle cx="10" cy="104" r="4"/><circle cx="52" cy="104" r="4"/><circle cx="108" cy="24" r="4"/><circle cx="146" cy="24" r="4"/></svg>
      </div>
      <div class="intro-playback"><span class="intro-play-icon">◀</span><span class="intro-play-icon intro-play-icon--main">▶</span><span class="intro-play-icon">▶</span></div>
      <div class="intro-tools" aria-hidden="true"><span>▤</span><span>≋</span><span>▱</span></div>
      <div class="intro-tracks"><div class="intro-video-track">${trackSegments}</div><svg class="intro-audio-track" viewBox="0 0 450 34" preserveAspectRatio="none"><path d="M0 17H450"/>${waveform}</svg><div class="intro-track-footer"><i></i><i></i><i></i></div></div>
      <span class="intro-playhead"><i></i></span>
    </div>`;
}

export function ensureIntroOverlayDom(): HTMLElement {
  let overlay = document.getElementById("intro-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "intro-overlay";
    overlay.className = "intro-overlay";
    document.body.prepend(overlay);
  }
  return overlay;
}

export function runCinematicIntro(options: CinematicIntroOptions): void {
  const root = document.documentElement;
  const gate = document.getElementById("welcome-gate");
  const card = gate?.querySelector<HTMLElement>(".welcome-card");
  const backdrop = document.getElementById("backdrop");
  let settings: IntroAnimationSettings = getIntroAnimationSettings();
  let ease = cubic(...settings.ease);
  initIntroControls((previewMount) => previewMount.innerHTML = `<div class="intro-timeline-line" aria-hidden="true"></div>${createCinematicIntroMarkup()}`);
  killCinematicIntro();
  const sequenceEpoch = introEpoch;

  let completed = false;
  const complete = () => {
    if (completed) return;
    completed = true;
    options.onComplete();
  };
  const finish = () => {
    killCinematicIntro();
    overlay.remove();
    if (!gate || !card) {
      root.classList.remove("intro-pending", "intro-running");
      complete();
      return;
    }
    gate.style.visibility = "visible";
    gate.classList.add("ready", "is-open");
    gate.removeAttribute("inert");
    gate.setAttribute("aria-hidden", "false");
    root.classList.remove("intro-pending", "intro-running");
    root.classList.add("gate-open");
    if (backdrop) {
      backdrop.style.backgroundColor = "#0B0B0B";
      backdrop.style.backdropFilter = "none";
      backdrop.style.pointerEvents = "auto";
    }
    const firstOption = card.querySelector<HTMLElement>(".welcome-option");
    firstOption?.focus({ preventScroll: true });
    root.dataset.phase = "8-gate-ready";
    options.onStateChange(INTRO_STATES.GATE_READY);
    complete();
  };

  const onSkip = () => finish();
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && root.classList.contains("intro-running")) finish();
  };
  const onVisibility = () => {
    if (document.hidden) previousFrame = null;
  };
  const onSettingsChange = (event: Event) => {
    const detail = (event as CustomEvent<IntroAnimationSettings>).detail;
    if (!detail) return;
    settings = detail;
    ease = cubic(...settings.ease);
    elapsed = Math.min(elapsed, 3.4);
    render(elapsed);
  };

  const overlay = ensureIntroOverlayDom();
  const hasPending = root.classList.contains("intro-pending");
  if (!hasPending || !gate || !card) {
    overlay.remove();
    root.classList.remove("intro-pending", "intro-running");
    complete();
    return;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) {
    finish();
    return;
  }

  overlay.className = "intro-overlay";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `<button type="button" id="intro-skip-btn" class="intro-skip-btn" aria-label="Pular abertura">Pular abertura</button><div class="intro-timeline-line" aria-hidden="true"></div><div class="intro-vertical-frame" aria-hidden="true"><svg class="intro-vertical-inner" viewBox="0 0 100 178" preserveAspectRatio="xMidYMid slice"><rect width="100" height="178" fill="#111"/><path d="M0 148 30 86l17 28 22-79 31 41v102H0Z" fill="#444"/><path d="m8 178 37-77 19 29 17-23 19 27v44Z" fill="#888"/></svg></div>${createCinematicIntroMarkup()}`;
  const skip = overlay.querySelector<HTMLButtonElement>("#intro-skip-btn");
  skip?.addEventListener("click", onSkip);
  document.addEventListener("keydown", onKeydown);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("intro-settings-change", onSettingsChange);
  activeCleanup = () => {
    skip?.removeEventListener("click", onSkip);
    document.removeEventListener("keydown", onKeydown);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("intro-settings-change", onSettingsChange);
  };
  options.onStateChange(INTRO_STATES.INTRO_RUNNING);
  root.classList.add("intro-running");
  root.classList.remove("gate-open");
  root.dataset.phase = "1-line";
  gate.style.visibility = "hidden";
  gate.setAttribute("aria-hidden", "true");
  gate.setAttribute("inert", "");
  card.style.opacity = "1";
  card.style.transform = "none";
  if (backdrop) backdrop.style.pointerEvents = "none";

  const line = overlay.querySelector<HTMLElement>(".intro-timeline-line");
  const editor = overlay.querySelector<HTMLElement>(".intro-editor");
  const previews = Array.from(overlay.querySelectorAll<HTMLElement>(".intro-preview"));
  const previewFrame = overlay.querySelector<HTMLElement>(".intro-preview-frame");
  const verticalFrame = overlay.querySelector<HTMLElement>(".intro-vertical-frame");
  const verticalInner = overlay.querySelector<HTMLElement>(".intro-vertical-inner");
  const playhead = overlay.querySelector<HTMLElement>(".intro-playhead");
  const bezier = overlay.querySelector<SVGPathElement>(".intro-bezier-path");
  const tracks = overlay.querySelector<HTMLElement>(".intro-tracks");
  const ruler = overlay.querySelector<HTMLElement>(".intro-ruler");
  const playback = overlay.querySelector<HTMLElement>(".intro-playback");
  const tools = overlay.querySelector<HTMLElement>(".intro-tools");
  const clips = Array.from(overlay.querySelectorAll<HTMLElement>(".intro-clip"));
  const gateItems = [card.querySelector<HTMLElement>("#welcome-title"), card.querySelector<HTMLElement>(".welcome-subtitle"), ...Array.from(card.querySelectorAll<HTMLElement>(".welcome-option")), card.querySelector<HTMLElement>("#welcome-skip"), card.querySelector<HTMLElement>("#welcome-close")].filter((item): item is HTMLElement => Boolean(item));
  const syncPreview = (time: number) => {
    const previewEditor = document.querySelector<HTMLElement>(".intro-controls__preview .intro-editor");
    const previewLine = document.querySelector<HTMLElement>(".intro-controls__preview .intro-timeline-line");
    const phaseProgress = (id: keyof Omit<IntroAnimationSettings, "ease" | "charBlurRadiusPx" | "gridRevealDurationMs">) => ease(segment(time, settings[id].start, settings[id].end));
    const timelineProgress = phaseProgress("timeline");
    const editorProgress = phaseProgress("editor");
    const retractProgress = phaseProgress("retract");
    const verticalProgress = phaseProgress("vertical");
    if (previewLine) {
      previewLine.style.width = `${mix(1, settings.line.width, phaseProgress("line")) * 0.6}%`;
      previewLine.style.opacity = String(time < settings.editor.start ? 1 : 0);
    }
    if (previewEditor) {
      previewEditor.style.opacity = String(editorProgress * (1 - retractProgress));
      previewEditor.style.left = `${settings.editor.x}%`;
      previewEditor.style.top = `${settings.editor.y}%`;
      previewEditor.style.transform = `translate(-50%, -50%) scale(${mix(0.7, 1, editorProgress)})`;
      previewEditor.querySelector<HTMLElement>(".intro-ruler")!.style.opacity = String(timelineProgress * (1 - retractProgress));
      previewEditor.querySelector<HTMLElement>(".intro-playhead")!.style.left = `${6 + phaseProgress("playback") * 88}%`;
      previewEditor.querySelector<HTMLElement>(".intro-tracks")!.style.opacity = String(editorProgress * (1 - retractProgress));
      const previewFrame = previewEditor.querySelector<HTMLElement>(".intro-preview-frame");
      if (previewFrame) {
        previewFrame.style.width = `${mix(settings.retract.width, settings.vertical.width, verticalProgress)}%`;
        previewFrame.style.height = `${mix(settings.retract.height, settings.vertical.height, verticalProgress)}%`;
      }
    }
  };
  syncPreview(0);

  const render = (time: number) => {
    if (sequenceEpoch !== introEpoch) return;
    const pLine = ease(segment(time, settings.line.start, settings.line.end));
    const pTimeline = ease(segment(time, settings.timeline.start, settings.timeline.end));
    const pEditor = ease(segment(time, settings.editor.start, settings.editor.end));
    const pMotion = ease(segment(time, settings.playback.start, settings.playback.end));
    const pRetract = ease(segment(time, settings.retract.start, settings.retract.end));
    const pVertical = ease(segment(time, settings.vertical.start, settings.vertical.end));
    const pGate = ease(segment(time, settings.gate.start, settings.gate.end));
    const phase = time < settings.line.end ? "1-line" : time < settings.timeline.end ? "2-timeline" : time < settings.editor.end ? "3-editor" : time < settings.playback.end ? "4-playback" : time < settings.retract.end ? "5-retract" : time < settings.vertical.end ? "6-vertical" : time < settings.gate.end ? "7-gate-morph" : "8-gate-ready";
    root.dataset.phase = phase;
    if (line) {
      line.style.left = `${settings.line.x}%`;
      line.style.top = `${settings.line.y}%`;
      line.style.width = `${mix(1, settings.line.width, pLine)}vw`;
      line.style.height = `${Math.max(1, settings.line.height)}px`;
      line.style.transform = `translate(-50%, -50%) scaleX(${pLine})`;
      line.style.opacity = String(1 - pEditor);
    }
    if (editor) {
      const fitScale = Math.min(1, (window.innerWidth - 40) / 1120, (window.innerHeight - 48) / 580);
      const mobileScale = window.innerWidth <= 600 ? Math.min(1.35, (window.innerWidth - 24) / 720, (window.innerHeight - 48) / 430) : fitScale;
      editor.style.setProperty("--editor-progress", String(pEditor));
      editor.style.setProperty("--editor-scale", String(mobileScale));
      editor.style.opacity = String(pEditor * (1 - pRetract));
      editor.style.left = `${mix(50, settings.editor.x, pEditor)}%`;
      editor.style.top = `${mix(50, settings.editor.y, pEditor)}%`;
      editor.style.width = `${Math.max(200, Math.min(1100, window.innerWidth * settings.editor.width / 100))}px`;
      editor.style.height = `${Math.max(160, Math.min(560, window.innerHeight * settings.editor.height / 100))}px`;
      editor.style.transform = `translate(-50%, -50%) scale(${mobileScale * mix(0.96, 1, pEditor)}) translateY(${mix(12, 0, pEditor)}px)`;
    }
    if (ruler) ruler.style.opacity = String(pTimeline * (1 - pRetract));
    if (ruler) {
      ruler.style.left = `${settings.timeline.x - settings.timeline.width / 2}%`;
      ruler.style.top = `${settings.timeline.y}%`;
      ruler.style.width = `${settings.timeline.width}%`;
      ruler.style.right = "auto";
      ruler.style.height = `${Math.max(8, window.innerHeight * settings.timeline.height / 100)}px`;
    }
    if (previews[0]) previews[0].style.opacity = String(pEditor * (1 - pRetract));
    if (previews[1]) previews[1].style.opacity = String(pEditor * (1 - pRetract));
    if (tracks) tracks.style.opacity = String(pEditor * (1 - pRetract));
    if (playback) playback.style.opacity = String(pEditor * (1 - pRetract));
    if (tools) tools.style.opacity = String(pEditor * (1 - pRetract));
    const play = ease(segment(time, settings.playback.start, settings.playback.end));
    if (playhead) {
      playhead.style.left = `${mix(settings.timeline.x, settings.playback.x, play)}%`;
      playhead.style.top = `${settings.playback.y - settings.playback.height / 2}%`;
      playhead.style.height = `${settings.playback.height}%`;
      playhead.style.width = `${Math.max(1, settings.playback.width)}px`;
      playhead.style.opacity = String(pTimeline * (1 - pRetract));
    }
    if (bezier) {
      bezier.style.strokeDashoffset = String(mix(105, 0, pMotion));
      bezier.style.opacity = String(pEditor * (1 - pRetract));
    }
    if (previewFrame) {
      previewFrame.style.opacity = String(pEditor * (1 - pRetract));
      previewFrame.style.left = `${mix(28, settings.retract.x, pRetract)}%`;
      previewFrame.style.top = `${mix(4, settings.retract.y, pRetract)}%`;
      previewFrame.style.width = `${mix(43, settings.retract.width, pRetract)}%`;
      previewFrame.style.height = `${mix(73, settings.retract.height, pRetract)}%`;
    }
    clips.forEach((clip, index) => clip.classList.toggle("is-active", index === Math.min(3, Math.floor(play * 4))));
    if (verticalFrame && verticalInner) {
      const frameOpacity = ease(segment(time, settings.retract.start, settings.vertical.start + 0.07));
      verticalFrame.style.opacity = String(frameOpacity * (1 - pGate));
      const editorRect = editor?.getBoundingClientRect();
      const sourceRect = previewFrame?.getBoundingClientRect();
      const handoffRect = card.getBoundingClientRect();
      const sourceWidth = Math.min(sourceRect?.width ?? 0, (editorRect?.width ?? 0) * 0.43);
      const sourceHeight = Math.min(sourceRect?.height ?? 0, (editorRect?.height ?? 0) * 0.73);
      const sourceX = sourceRect ? sourceRect.left + sourceRect.width / 2 : window.innerWidth / 2;
      const sourceY = sourceRect ? sourceRect.top + sourceRect.height / 2 : window.innerHeight / 2;
      const to = Math.min(window.innerHeight * settings.vertical.height / 100, window.innerHeight - 32);
      const width = Math.min(to * 9 / 16, window.innerWidth - 40, window.innerWidth * settings.vertical.width / 100);
      verticalFrame.style.width = `${mix(sourceWidth, width, pVertical)}px`;
      verticalFrame.style.height = `${mix(sourceHeight, to, pVertical)}px`;
      verticalFrame.style.left = `${mix(sourceX, window.innerWidth / 2, pVertical)}px`;
      verticalFrame.style.top = `${mix(sourceY, window.innerHeight / 2, pVertical)}px`;
      const gatePosition = clamp((pGate - 0.5) / 0.5);
      const configuredGateX = window.innerWidth * settings.gate.x / 100;
      const configuredGateY = window.innerHeight * settings.gate.y / 100;
      const finalLeft = mix(configuredGateX, handoffRect.left + handoffRect.width / 2, gatePosition);
      const finalTop = mix(configuredGateY, handoffRect.top + handoffRect.height / 2, gatePosition);
      const configuredGateWidth = window.innerWidth * settings.gate.width / 100;
      const configuredGateHeight = window.innerHeight * settings.gate.height / 100;
      verticalFrame.style.setProperty("--gate-x", `${settings.gate.x}%`);
      verticalFrame.style.setProperty("--gate-y", `${settings.gate.y}%`);
      verticalFrame.style.left = `${mix(mix(sourceX, window.innerWidth / 2, pVertical), finalLeft, pGate)}px`;
      verticalFrame.style.top = `${mix(mix(sourceY, window.innerHeight / 2, pVertical), finalTop, pGate)}px`;
      verticalFrame.style.width = `${mix(mix(mix(sourceWidth, settings.retract.width * (editorRect?.width ?? 0) / 100, pRetract), width, pVertical), mix(configuredGateWidth, handoffRect.width, gatePosition), pGate)}px`;
      verticalFrame.style.height = `${mix(mix(mix(sourceHeight, settings.retract.height * (editorRect?.height ?? 0) / 100, pRetract), to, pVertical), mix(configuredGateHeight, handoffRect.height, gatePosition), pGate)}px`;
      const retractX = editorRect ? editorRect.left + editorRect.width * settings.retract.x / 100 : sourceX;
      const retractY = editorRect ? editorRect.top + editorRect.height * settings.retract.y / 100 : sourceY;
      const verticalX = mix(sourceX, retractX, pRetract);
      const verticalY = mix(sourceY, retractY, pRetract);
      verticalFrame.style.left = `${mix(verticalX, window.innerWidth * settings.vertical.x / 100, pVertical)}px`;
      verticalFrame.style.top = `${mix(verticalY, window.innerHeight * settings.vertical.y / 100, pVertical)}px`;
      verticalInner.style.opacity = String(frameOpacity);
    }
    const gateOpacity = ease(segment(time, settings.gate.start, settings.gate.end));
    gateItems.forEach((item, index) => {
      const reveal = ease(clamp((gateOpacity - index * 0.09) / 0.6));
      item.style.opacity = String(reveal);
      item.style.translate = `0 ${mix(8, 0, reveal)}px`;
    });
    syncPreview(time);
    if (time >= 3.4) finish();
  };

  let elapsed = 0;
  let previousFrame: number | null = null;
  const resize = () => render(elapsed);
  window.addEventListener("resize", resize, { passive: true });
  activeCleanup = () => {
    window.removeEventListener("resize", resize);
    skip?.removeEventListener("click", onSkip);
    document.removeEventListener("keydown", onKeydown);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("intro-settings-change", onSettingsChange);
  };
  let paused = false;
  (window as unknown as { introDemo: { seek: (time: number) => void; duration: number; play: () => void; pause: () => void; restart: () => void } }).introDemo = {
    seek(time: number) {
      if (activeRafId) cancelAnimationFrame(activeRafId);
      activeRafId = 0;
      elapsed = clamp(time / DURATION) * DURATION;
      render(elapsed);
    },
    duration: DURATION,
    play() { if (paused && sequenceEpoch === introEpoch) { paused = false; previousFrame = null; activeRafId = requestAnimationFrame(tick); } },
    pause() { paused = true; if (activeRafId) cancelAnimationFrame(activeRafId); activeRafId = 0; },
    restart() { if (sequenceEpoch !== introEpoch) return; elapsed = 0; paused = false; previousFrame = null; render(0); if (!activeRafId) activeRafId = requestAnimationFrame(tick); }
  };
  render(0);
  const tick = (now: number) => {
    if (sequenceEpoch !== introEpoch) return;
    if (paused) return;
    if (document.hidden) {
      previousFrame = null;
      activeRafId = requestAnimationFrame(tick);
      return;
    }
    if (previousFrame === null) previousFrame = now;
    else {
      elapsed = Math.min(DURATION, elapsed + Math.min(50, now - previousFrame) / 1000);
      previousFrame = now;
      render(elapsed);
    }
    if (elapsed < DURATION) activeRafId = requestAnimationFrame(tick);
  };
  activeRafId = requestAnimationFrame(tick);
}
