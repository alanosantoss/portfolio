export const INTRO_EDITOR_PHASES = [
  { id: "line", label: "Linha inicial", start: 0, end: 0.3, x: 50, y: 50, width: 31, height: 0.15 },
  { id: "timeline", label: "Régua e marcadores", start: 0.3, end: 0.7, x: 50, y: 28, width: 88, height: 2 },
  { id: "editor", label: "Interface de edição", start: 0.7, end: 1.2, x: 50, y: 50, width: 76, height: 62 },
  { id: "playback", label: "Playhead e curva", start: 1.2, end: 1.7, x: 78, y: 62, width: 1, height: 42 },
  { id: "retract", label: "Recolher elementos", start: 1.7, end: 2.1, x: 50, y: 50, width: 18, height: 30 },
  { id: "vertical", label: "Janela vertical 9:16", start: 2.1, end: 2.7, x: 50, y: 50, width: 16, height: 46 },
  { id: "gate", label: "Expansão para o Gate", start: 2.7, end: 3.4, x: 50, y: 50, width: 54, height: 58 }
] as const;

export type IntroPhaseId = (typeof INTRO_EDITOR_PHASES)[number]["id"];
export type IntroPhaseSettings = { start: number; end: number; x: number; y: number; width: number; height: number };
export type IntroAnimationSettings = Record<IntroPhaseId, IntroPhaseSettings> & { ease: [number, number, number, number]; charBlurRadiusPx: number; gridRevealDurationMs: number };

const STORAGE_KEY = "portfolio_cinematic_intro_settings_v1";
const PHASE_IDS = INTRO_EDITOR_PHASES.map((phase) => phase.id);
const DEFAULT_SETTINGS = Object.fromEntries(INTRO_EDITOR_PHASES.map(({ id, start, end, x, y, width, height }) => [id, { start, end, x, y, width, height }])) as Record<IntroPhaseId, IntroPhaseSettings>;
const CONTROL_RANGES = { time: { min: 0, max: 3.4, step: 0.05 }, position: { min: 0, max: 100, step: 1 }, size: { min: 0.1, max: 100, step: 0.5 } } as const;
let settings: IntroAnimationSettings = { ...DEFAULT_SETTINGS, ease: [0.22, 0.82, 0.25, 1], charBlurRadiusPx: 8, gridRevealDurationMs: 300 };
let initialized = false;

function validSettings(value: unknown): value is IntroAnimationSettings {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<IntroAnimationSettings>;
  return PHASE_IDS.every((id) => {
    const phase = candidate[id];
    return Boolean(phase && [phase.start, phase.end, phase.x, phase.y, phase.width, phase.height].every((n) => typeof n === "number" && Number.isFinite(n)) && phase.start! >= 0 && phase.end! > phase.start! && phase.end! <= 3.4 && phase.x! >= 0 && phase.x! <= 100 && phase.y! >= 0 && phase.y! <= 100 && phase.width! > 0 && phase.width! <= 100 && phase.height! > 0 && phase.height! <= 100);
  }) && Array.isArray(candidate.ease) && candidate.ease.length === 4 && candidate.ease.every((n) => typeof n === "number" && Number.isFinite(n)) && typeof candidate.charBlurRadiusPx === "number" && typeof candidate.gridRevealDurationMs === "number";
}

function readSettings(): IntroAnimationSettings {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed: unknown = JSON.parse(stored);
      if (validSettings(parsed)) return parsed;
    }
  } catch { /* Use defaults if local storage is unavailable. */ }
  return { ...DEFAULT_SETTINGS, ease: [0.22, 0.82, 0.25, 1], charBlurRadiusPx: 8, gridRevealDurationMs: 300 };
}

function saveSettings(): void {
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch { /* Settings still apply for this page view. */ }
  window.dispatchEvent(new CustomEvent("intro-settings-change", { detail: settings }));
}

function mountPanel(): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "intro-controls";
  wrapper.innerHTML = `<button class="intro-controls__trigger" type="button" aria-expanded="false" aria-controls="intro-controls-panel"><span aria-hidden="true">◷</span><span>Ajustar intro</span></button>
    <section class="intro-controls__panel" id="intro-controls-panel" aria-labelledby="intro-controls-title" hidden>
      <div class="intro-controls__heading"><div><h2 id="intro-controls-title">Editor da intro</h2><p class="intro-controls__hint">Ajuste cada fase e acompanhe o preview em SVG.</p></div><div class="intro-controls__heading-actions"><a class="intro-controls__fullscreen-link" href="./intro-editor.html">Abrir em tela cheia</a><button class="intro-controls__close" type="button" aria-label="Fechar ajustes">×</button></div></div>
      <div class="intro-controls__transport"><button type="button" data-action="play">Reproduzir</button><button type="button" data-action="pause">Pausar</button><button type="button" data-action="restart">Reiniciar</button><label>Tempo <output data-time-label>0.00 s</output><input type="range" data-time min="0" max="3.4" step="0.01" value="0"></label></div>
      <div class="intro-controls__preview" aria-label="Prévia SVG da intro"><div class="intro-controls__preview-mount"></div></div>
      <div class="intro-controls__timeline-head"><h3>Timeline</h3><div role="tablist" aria-label="Modo da timeline"><button type="button" role="tab" aria-selected="true" data-timeline-mode="frames">Quadro a quadro</button><button type="button" role="tab" aria-selected="false" data-timeline-mode="thumbnails">Miniaturas</button></div></div>
      <div class="intro-controls__frame-timeline" data-frame-timeline role="group" aria-label="Quadros da animação"></div>
      <div class="intro-controls__thumbnail-timeline" data-thumbnail-timeline role="group" aria-label="Miniaturas das fases" hidden></div>
      <div class="intro-controls__phase-list"></div>
      <details class="intro-controls__ease"><summary>Curva Bézier</summary><div class="intro-controls__ease-fields"></div></details>
      <div class="intro-controls__actions"><button type="button" data-action="defaults">Restaurar padrão</button><button type="button" data-action="copy">Copiar configuração</button></div><p class="intro-controls__status" role="status" aria-live="polite"></p>
    </section>`;

  const trigger = wrapper.querySelector<HTMLButtonElement>(".intro-controls__trigger");
  const panel = wrapper.querySelector<HTMLElement>(".intro-controls__panel");
  const phaseList = wrapper.querySelector<HTMLElement>(".intro-controls__phase-list");
  const easeFields = wrapper.querySelector<HTMLElement>(".intro-controls__ease-fields");
  const previewMount = wrapper.querySelector<HTMLElement>(".intro-controls__preview-mount");
  const playhead = wrapper.querySelector<HTMLInputElement>("[data-time]");
  const timeLabel = wrapper.querySelector<HTMLOutputElement>("[data-time-label]");
  const status = wrapper.querySelector<HTMLElement>(".intro-controls__status");
  if (!trigger || !panel || !phaseList || !easeFields || !previewMount || !playhead || !timeLabel || !status) return wrapper;
  const frameTimeline = wrapper.querySelector<HTMLElement>("[data-frame-timeline]");
  const thumbnailTimeline = wrapper.querySelector<HTMLElement>("[data-thumbnail-timeline]");

  const setOpen = (open: boolean) => {
    panel.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
    if (open) trigger.blur(); else trigger.focus();
  };
  const renderPreview = (time: number) => {
    timeLabel.value = `${time.toFixed(2)} s`;
    const frameIndex = Math.min(81, Math.round(time * 24));
    wrapper.querySelectorAll<HTMLButtonElement>("[data-frame-index]").forEach((button) => button.classList.toggle("is-current", Number(button.dataset.frameIndex) === frameIndex));
    wrapper.querySelectorAll<HTMLButtonElement>("[data-phase-frame]").forEach((button) => button.classList.toggle("is-current", time >= Number(button.dataset.start) && time < Number(button.dataset.end)));
    const introLine = previewMount.querySelector<HTMLElement>(".intro-timeline-line");
    if (introLine) {
      introLine.style.width = `${(1 + Math.min(1, time / settings.line.end) * settings.line.width) * 0.5}%`;
      introLine.style.opacity = String(time < settings.editor.start ? 1 : 0);
    }
    const editor = previewMount.querySelector<HTMLElement>(".intro-editor");
    const timelineProgress = Math.max(0, Math.min(1, (time - settings.timeline.start) / Math.max(0.001, settings.timeline.end - settings.timeline.start)));
    const editorProgress = Math.max(0, Math.min(1, (time - settings.editor.start) / Math.max(0.001, settings.editor.end - settings.editor.start)));
    const retractProgress = Math.max(0, Math.min(1, (time - settings.retract.start) / Math.max(0.001, settings.retract.end - settings.retract.start)));
    const verticalProgress = Math.max(0, Math.min(1, (time - settings.vertical.start) / Math.max(0.001, settings.vertical.end - settings.vertical.start)));
    const gateProgress = Math.max(0, Math.min(1, (time - settings.gate.start) / Math.max(0.001, settings.gate.end - settings.gate.start)));
    if (editor) {
      editor.style.opacity = String(editorProgress * (1 - retractProgress));
      editor.style.transform = `translate(-50%, -50%) scale(${0.58 + editorProgress * 0.42})`;
    }
    previewMount.querySelector<HTMLElement>(".intro-ruler")?.style.setProperty("opacity", String(timelineProgress * (1 - retractProgress)));
    previewMount.querySelector<HTMLElement>(".intro-playhead")?.style.setProperty("left", `${6 + Math.min(1, Math.max(0, (time - settings.playback.start) / (settings.playback.end - settings.playback.start))) * 88}%`);
    const frame = previewMount.querySelector<HTMLElement>(".intro-preview-frame");
    if (frame) {
      frame.style.opacity = String(editorProgress * (1 - retractProgress));
      frame.style.width = `${settings.retract.width + (settings.vertical.width - settings.retract.width) * verticalProgress}%`;
      frame.style.height = `${settings.retract.height + (settings.vertical.height - settings.retract.height) * verticalProgress}%`;
    }
    const gate = previewMount.querySelector<HTMLElement>(".intro-controls__gate");
    if (gate) gate.style.opacity = String(gateProgress);
  };

  for (let frame = 0; frame <= 81; frame++) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `intro-controls__frame${frame % 6 === 0 ? " is-major" : ""}`;
    button.dataset.frameIndex = String(frame);
    button.setAttribute("aria-label", `Quadro ${frame + 1}, ${(frame / 24).toFixed(2)} segundos`);
    button.title = `Q${String(frame + 1).padStart(2, "0")} · ${(frame / 24).toFixed(2)} s`;
    button.addEventListener("click", () => { playhead.value = String(frame / 24); playhead.dispatchEvent(new Event("input", { bubbles: true })); });
    frameTimeline?.appendChild(button);
  }
  INTRO_EDITOR_PHASES.forEach((phase, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "intro-controls__thumbnail";
    button.dataset.phaseFrame = phase.id;
    button.dataset.start = String(settings[phase.id].start);
    button.dataset.end = String(settings[phase.id].end);
    button.innerHTML = `<svg viewBox="0 0 120 68" aria-hidden="true"><rect width="120" height="68" fill="#080808"/><path d="M0 55 24 33l19 14 25-31 52 37v15H0Z" fill="#444"/><path d="m10 68 30-31 18 19 20-14 42 26Z" fill="#888"/><circle cx="94" cy="17" r="8" fill="#bbb"/>${index === 0 ? `<path d="M28 34h64" stroke="#fff"/>` : ""}${index === 1 ? `<path d="M8 20h104M16 16v8m16-8v8m16-8v8m16-8v8" stroke="#ddd"/>` : ""}${index >= 5 ? `<rect x="44" y="5" width="32" height="58" rx="4" fill="none" stroke="#fff"/>` : ""}</svg><span>${phase.label}</span><small>${settings[phase.id].start.toFixed(2)}–${settings[phase.id].end.toFixed(2)} s</small>`;
    button.setAttribute("aria-label", `${phase.label}, ${settings[phase.id].start.toFixed(2)} segundos`);
    button.addEventListener("click", () => { playhead.value = String(settings[phase.id].start); playhead.dispatchEvent(new Event("input", { bubbles: true })); });
    thumbnailTimeline?.appendChild(button);
  });
  wrapper.querySelectorAll<HTMLButtonElement>("[data-timeline-mode]").forEach((button) => button.addEventListener("click", () => {
    const thumbnails = button.dataset.timelineMode === "thumbnails";
    if (frameTimeline) frameTimeline.hidden = thumbnails;
    if (thumbnailTimeline) thumbnailTimeline.hidden = !thumbnails;
    wrapper.querySelectorAll<HTMLButtonElement>("[data-timeline-mode]").forEach((tab) => tab.setAttribute("aria-selected", String(tab === button)));
  }));

  const refreshPhaseControls = () => {
    phaseList.querySelectorAll<HTMLInputElement>("input[data-phase]").forEach((input) => {
      const phaseId = input.dataset.phase as IntroPhaseId;
      const fieldName = input.dataset.field as keyof IntroPhaseSettings;
      input.value = String(settings[phaseId][fieldName]);
      const output = input.parentElement?.querySelector("output");
      const unit = fieldName === "start" || fieldName === "end" ? " s" : "%";
      if (output) output.textContent = `${Number(input.value).toFixed(unit === " s" ? 2 : 0)}${unit}`;
    });
  };
  INTRO_EDITOR_PHASES.forEach(({ id, label }) => {
    const section = document.createElement("fieldset");
    section.className = "intro-controls__phase";
    section.innerHTML = `<legend>${label}</legend><div class="intro-controls__phase-fields"></div>`;
    const fields = section.querySelector<HTMLElement>(".intro-controls__phase-fields");
    if (!fields) return;
    const descriptors = [
      ["start", "Início", "time"], ["end", "Fim", "time"], ["x", "X", "position"], ["y", "Y", "position"], ["width", "Largura", "size"], ["height", "Altura", "size"]
    ] as const;
    descriptors.forEach(([key, labelText, rangeType]) => {
      const field = document.createElement("label");
      field.className = "intro-controls__control";
      const input = document.createElement("input");
      const range = CONTROL_RANGES[rangeType];
      input.type = "range";
      input.min = String(range.min); input.max = String(range.max); input.step = String(range.step);
      input.value = String(settings[id][key]); input.dataset.phase = id; input.dataset.field = key;
      const output = document.createElement("output"); output.textContent = `${Number(input.value).toFixed(rangeType === "time" ? 2 : 0)}${rangeType === "time" ? " s" : "%"}`;
      const title = document.createElement("span"); title.textContent = labelText;
      input.addEventListener("input", () => {
        settings = { ...settings, [id]: { ...settings[id], [key]: Number(input.value) } };
        const current = settings[id];
        if (key === "start" || key === "end") if (current.end <= current.start) {
          settings = { ...settings, [id]: key === "start" ? { ...current, start: Math.max(0, current.end - 0.05) } : { ...current, end: Math.min(3.4, current.start + 0.05) } };
        }
        output.textContent = `${Number(input.value).toFixed(rangeType === "time" ? 2 : 0)}${rangeType === "time" ? " s" : "%"}`;
        const thumbnail = wrapper.querySelector<HTMLButtonElement>(`[data-phase-frame="${id}"]`);
        if (thumbnail) {
          thumbnail.dataset.start = String(settings[id].start);
          thumbnail.dataset.end = String(settings[id].end);
          const timing = thumbnail.querySelector("small");
          if (timing) timing.textContent = `${settings[id].start.toFixed(2)}–${settings[id].end.toFixed(2)} s`;
        }
        refreshPhaseControls(); saveSettings(); renderPreview(Number(playhead.value));
      });
      field.append(title, output, input); fields.appendChild(field);
    });
    phaseList.appendChild(section);
  });
  settings.ease.forEach((value, index) => {
    const label = document.createElement("label"); label.textContent = `P${index + 1}`;
    const input = document.createElement("input"); input.type = "range"; input.min = "0"; input.max = "1"; input.step = "0.01"; input.value = String(value);
    input.addEventListener("input", () => { const next = [...settings.ease] as [number, number, number, number]; next[index] = Number(input.value); settings = { ...settings, ease: next }; saveSettings(); });
    label.appendChild(input); easeFields.appendChild(label);
  });
  const blurField = document.createElement("label"); blurField.textContent = "Blur do texto do Gate";
  const blurInput = document.createElement("input"); blurInput.type = "range"; blurInput.min = "0"; blurInput.max = "18"; blurInput.step = "1"; blurInput.value = String(settings.charBlurRadiusPx);
  blurInput.addEventListener("input", () => { settings = { ...settings, charBlurRadiusPx: Number(blurInput.value) }; saveSettings(); }); blurField.appendChild(blurInput); easeFields.appendChild(blurField);
  const gridField = document.createElement("label"); gridField.textContent = "Duração do reveal da galeria (ms)";
  const gridInput = document.createElement("input"); gridInput.type = "range"; gridInput.min = "150"; gridInput.max = "1000"; gridInput.step = "50"; gridInput.value = String(settings.gridRevealDurationMs);
  gridInput.addEventListener("input", () => { settings = { ...settings, gridRevealDurationMs: Number(gridInput.value) }; saveSettings(); }); gridField.appendChild(gridInput); easeFields.appendChild(gridField);

  trigger.addEventListener("click", () => setOpen(trigger.getAttribute("aria-expanded") !== "true"));
  wrapper.querySelector(".intro-controls__close")?.addEventListener("click", () => setOpen(false));
  playhead.addEventListener("input", () => { window.introDemo?.pause(); const time = Number(playhead.value); renderPreview(time); window.introDemo?.seek(time); });
  let previewRaf = 0;
  let previewElapsed = 0;
  let previewLastFrame = 0;
  const tickPreview = (now: number) => {
    if (!previewRaf) return;
    if (previewLastFrame) previewElapsed += Math.min(50, now - previewLastFrame) / 1000;
    previewLastFrame = now;
    if (previewElapsed >= 3.4) { previewElapsed = 0; previewLastFrame = now; }
    playhead.value = String(previewElapsed);
    renderPreview(previewElapsed);
    previewRaf = requestAnimationFrame(tickPreview);
  };
  wrapper.addEventListener("click", async (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-action]");
    const action = button?.dataset.action;
    if (action === "play") {
      window.introDemo?.play();
      if (!previewRaf) { previewElapsed = Number(playhead.value); previewLastFrame = 0; previewRaf = requestAnimationFrame(tickPreview); }
    }
    if (action === "pause") { window.introDemo?.pause(); if (previewRaf) cancelAnimationFrame(previewRaf); previewRaf = 0; previewLastFrame = 0; }
    if (action === "restart") { playhead.value = "0"; previewElapsed = 0; window.introDemo?.restart(); renderPreview(0); }
    if (action === "defaults") { settings = { ...DEFAULT_SETTINGS, ease: [0.22, 0.82, 0.25, 1], charBlurRadiusPx: 8, gridRevealDurationMs: 300 }; saveSettings(); window.location.reload(); }
    if (action === "copy") {
      try { await navigator.clipboard.writeText(JSON.stringify(settings, null, 2)); status.textContent = "Configuração copiada."; }
      catch { status.textContent = JSON.stringify(settings); }
    }
  });
  wrapper.addEventListener("keydown", (event) => { if (event.key === "Escape" && !panel.hidden) setOpen(false); });
  renderPreview(Number(playhead.value));
  return wrapper;
}

export function initIntroControls(onPreviewMount?: (mount: HTMLElement) => void, options: { fullscreen?: boolean } = {}): IntroAnimationSettings {
  settings = readSettings();
  const isLocalDevelopment = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  if (!initialized && isLocalDevelopment) {
    const panel = mountPanel();
    const preview = panel.querySelector<HTMLElement>(".intro-controls__preview-mount");
    if (preview) preview.innerHTML = createSvgPreviewMarkup();
    if (options.fullscreen) {
      panel.classList.add("intro-controls--fullscreen");
      panel.querySelector<HTMLElement>(".intro-controls__fullscreen-link")?.setAttribute("hidden", "");
      panel.querySelector<HTMLElement>(".intro-controls__panel")?.removeAttribute("hidden");
      panel.querySelector<HTMLElement>(".intro-controls__trigger")?.setAttribute("hidden", "");
      panel.querySelector<HTMLElement>(".intro-controls__close")?.setAttribute("aria-label", "Voltar ao portfólio");
      panel.querySelector<HTMLElement>(".intro-controls__close")?.addEventListener("click", () => { window.location.href = "./"; });
    }
    document.body.appendChild(panel);
    initialized = true;
  }
  const preview = document.querySelector<HTMLElement>(".intro-controls__preview-mount");
  if (preview) onPreviewMount?.(preview);
  return getIntroAnimationSettings();
}

function createSvgPreviewMarkup(): string {
  const waveform = Array.from({ length: 64 }, (_, i) => { const h = 3 + ((i * 17) % 16); return `<path d="M${i * 6 + 2} ${16 - h / 2}v${h}"/>`; }).join("");
  return `<div class="intro-editor" aria-hidden="true"><div class="intro-ruler"><svg viewBox="0 0 1000 14" preserveAspectRatio="none"><path d="M0 8H1000"/>${Array.from({ length: 21 }, (_, i) => `<path d="M${i * 50} 1v7"/>`).join("")}</svg></div><div class="intro-preview-strip"><div class="intro-preview-frame"><svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid meet"><rect width="320" height="180" fill="#0d0d0d"/><path d="M0 145 78 72l56 49 69-86 117 88v57H0Z" fill="#333"/><path d="m30 180 91-92 63 63 52-43 84 72Z" fill="#666"/><circle cx="252" cy="47" r="20" fill="#aaa"/><path d="M20 18h280v144H20z" fill="none" stroke="#fff" stroke-opacity=".7"/></svg><span class="intro-frame-handle intro-frame-handle--tl"></span><span class="intro-frame-handle intro-frame-handle--tr"></span><span class="intro-frame-handle intro-frame-handle--bl"></span><span class="intro-frame-handle intro-frame-handle--br"></span></div><svg class="intro-bezier" viewBox="0 0 180 120"><path class="intro-bezier-path" d="M10 104 C54 104 66 24 108 24 H166"/><circle cx="10" cy="104" r="4"/><circle cx="108" cy="24" r="4"/></svg></div><div class="intro-playback">◀ ▶ ▶</div><div class="intro-tracks"><div class="intro-video-track">${[0,1,2,3].map(()=>`<svg class="intro-clip" viewBox="0 0 80 40"><rect width="80" height="40" fill="#181818"/><path d="M0 38 31 8l17 20 14-14 18 24Z" fill="#777"/></svg>`).join("")}</div><svg class="intro-audio-track" viewBox="0 0 390 32" preserveAspectRatio="none"><path d="M0 16H390"/>${waveform}</svg></div><span class="intro-playhead"><i></i></span><div class="intro-controls__gate" aria-hidden="true">Welcome Gate</div></div><div class="intro-timeline-line"></div>`;
}

export function getIntroAnimationSettings(): IntroAnimationSettings { return JSON.parse(JSON.stringify(settings)) as IntroAnimationSettings; }
