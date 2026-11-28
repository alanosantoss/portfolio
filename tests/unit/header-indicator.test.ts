import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyHeaderCategoryLock, updateHeaderActiveCategory } from "../../src/components/header";

function mountNav(metrics: Record<string, { left: number; top: number; width: number; height: number }>): void {
  document.body.innerHTML = `
    <nav class="nav-links" id="category-nav">
      <button type="button" class="nav-btn is-active" data-category="home">portfólio completo</button>
      <button type="button" class="nav-btn" data-category="video">audiovisual</button>
      <button type="button" class="nav-btn" data-category="sobre">sobre</button>
    </nav>
  `;

  const nav = document.getElementById("category-nav")!;
  nav.getBoundingClientRect = () =>
    ({
      left: 0,
      top: 0,
      right: 500,
      bottom: 40,
      width: 500,
      height: 40,
      x: 0,
      y: 0,
      toJSON: () => {}
    }) as DOMRect;

  document.querySelectorAll<HTMLElement>("#category-nav .nav-btn[data-category]").forEach((btn) => {
    const m = metrics[btn.dataset.category ?? ""];
    if (!m) return;
    Object.defineProperty(btn, "offsetLeft", { configurable: true, value: m.left });
    Object.defineProperty(btn, "offsetTop", { configurable: true, value: m.top });
    Object.defineProperty(btn, "offsetWidth", { configurable: true, value: m.width });
    Object.defineProperty(btn, "offsetHeight", { configurable: true, value: m.height });
    btn.getBoundingClientRect = () =>
      ({
        left: m.left,
        top: m.top,
        right: m.left + m.width,
        bottom: m.top + m.height,
        width: m.width,
        height: m.height,
        x: m.left,
        y: m.top,
        toJSON: () => {}
      }) as DOMRect;
  });
}

describe("Header sliding tab indicator", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mountNav({
      home: { left: 0, top: 0, width: 120, height: 24 },
      video: { left: 146, top: 0, width: 84, height: 24 },
      sobre: { left: 256, top: 0, width: 42, height: 24 }
    });
  });

  it("snaps indicator on initial placement and sets destination transform and width", () => {
    updateHeaderActiveCategory("home");

    const nav = document.getElementById("category-nav")!;
    const indicator = nav.querySelector(".nav-indicator") as HTMLElement | null;
    expect(indicator).not.toBeNull();
    expect(indicator?.style.transform).toBe("translate3d(0px, 26.5px, 0)");
    expect(indicator?.style.width).toBe("120px");
    expect(indicator?.style.opacity).toBe("1");
    expect(indicator?.dataset.positioned).toBe("1");

    updateHeaderActiveCategory("video");

    expect(indicator?.style.transform).toBe("translate3d(146px, 26.5px, 0)");
    expect(indicator?.style.width).toBe("84px");
  });

  it("hides indicator when active tab is hidden by category lock", () => {
    updateHeaderActiveCategory("home");

    applyHeaderCategoryLock("video");

    const indicator = document.querySelector(".nav-indicator") as HTMLElement;
    expect(indicator.style.opacity).toBe("0");
    expect(indicator.dataset.positioned).toBeUndefined();
  });
});
