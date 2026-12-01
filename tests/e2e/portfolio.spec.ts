import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { SAMPLE_PROJECTS } from "../fixtures/projects";

test.describe("Portfolio E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("https://raw.githubusercontent.com/**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "text/javascript",
        body: `window.DEFAULT_PROJECTS = ${JSON.stringify(SAMPLE_PROJECTS)};`
      })
    );
  });

  test("temporarily disabled design and technology routes only expose Audiovisual", async ({ page }) => {
    await page.goto("/index.html#design", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/#video$/);
    await expect(page.locator('#category-nav [data-category="design"]')).toHaveCount(0);
    await expect(page.locator('#category-nav [data-category="ia"]')).toHaveCount(0);
    await expect(page.locator('#category-nav [data-category="home"]')).toHaveCount(0);
    await expect(page.locator("#gallery-grid .masonry-item")).not.toHaveCount(0);
    await expect(page.locator("#gallery-grid .masonry-item").first()).toContainText(
      "Social Media — Edição Dinâmica"
    );

    await page.goto("/index.html#project/cenario-editorial-ia-generativa", {
      waitUntil: "domcontentloaded"
    });
    await expect(page).toHaveURL(/#video$/);
    await expect(page.locator(".case-study-overlay")).toHaveCount(0);
    await expect(page.getByText("Cenário Editorial — IA Generativa")).toHaveCount(0);
  });

  test("site opens directly on the welcome gate with a slow fade", async ({
    page
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/index.html", { waitUntil: "domcontentloaded" });

    await expect(page.locator("#welcome-gate")).toHaveClass(/is-open/);
    await expect(page.locator("#welcome-gate")).toHaveAttribute("data-entrance-state", "running");
    await expect(page.locator("#intro-overlay")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveClass(/intro-pending|intro-running/);
    const entranceAnimationCount = await page.locator("#welcome-gate").evaluate((gate) =>
      gate.getAnimations({ subtree: true }).filter((animation) => animation.id.startsWith("welcome-gate-")).length
    );
    expect(entranceAnimationCount).toBeGreaterThan(10);
    await expect(page.locator("#welcome-gate")).toHaveAttribute("data-entry-phase", "complete", {
      timeout: 4000
    });
    await expect(page.locator("#gate-brand")).toHaveText("ALAN SIMPLICIO");
    await expect(page.locator("#welcome-gate .welcome-option.is-selected")).toHaveCount(0);
    await expect(page.locator("#welcome-gate")).toBeFocused();

    const audiovisualCard = page.locator('.welcome-option[data-welcome-cat="video"]');
    await audiovisualCard.hover();
    await expect(audiovisualCard.locator(".welcome-clapper-hinge")).toHaveCSS("animation-name", "clapper-action");
    await page.waitForTimeout(250);
    mkdirSync(resolve(process.cwd(), "output", "welcome-gate"), { recursive: true });
    await page.screenshot({
      path: resolve(process.cwd(), "output", "welcome-gate", "clapper-hover.png"),
      animations: "allow"
    });
    await page.mouse.move(0, 0);
    await expect(audiovisualCard.locator(".welcome-clapper-hinge")).toHaveCSS("animation-name", "none");

    await page.click('[data-welcome-cat="video"]');
    await expect(page.locator("#welcome-gate")).not.toHaveClass(/is-open/, { timeout: 3000 });
    await expect(page).toHaveURL(/#video$/);
    await expect(page.locator("#switch-area-btn")).toHaveClass(/is-visible/);
    await expect(page.locator("#sub-nav .sub-btn")).toHaveCount(0);

    await page.reload();
    await expect(page.locator("#welcome-gate")).toHaveClass(/is-open/);
    expect(errors).toEqual([]);
  });

  test("Welcome Gate entrance records each sequential phase", async ({ page }) => {
    await page.goto("/index.html", { waitUntil: "domcontentloaded" });
    const phases = await page.evaluate(() => new Promise<string[]>((resolve, reject) => {
      const gate = document.getElementById("welcome-gate");
      if (!gate) {
        reject(new Error("Welcome Gate not found"));
        return;
      }

      const observed: string[] = [];
      const recordPhase = () => {
        const phase = gate.dataset.entryPhase;
        if (phase && observed[observed.length - 1] !== phase) observed.push(phase);
        if (phase === "complete") {
          observer.disconnect();
          window.clearTimeout(timeout);
          resolve(observed);
        }
      };
      const observer = new MutationObserver(recordPhase);
      const timeout = window.setTimeout(() => {
        observer.disconnect();
        reject(new Error("Welcome Gate entrance did not complete"));
      }, 5000);

      observer.observe(gate, { attributes: true, attributeFilter: ["data-entry-phase"] });
      recordPhase();
    }));
    expect(phases).toEqual(["container", "header", "cards", "content", "icons", "complete"]);
  });

  test("opens the welcome gate immediately when reducedMotion is 'reduce'", async ({
    browser
  }) => {
    const errors: string[] = [];
    const context = await browser.newContext({
      reducedMotion: "reduce"
    });
    const page = await context.newPage();
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/index.html", { waitUntil: "domcontentloaded" });

    await expect(page.locator("#welcome-gate")).toHaveClass(/is-open/);
    await expect(page.locator("#intro-overlay")).toHaveCount(0);

    expect(errors).toEqual([]);
    await context.close();
  });

  test("direct hash navigation, hidden subfilters, history, lightbox and quote modal work without errors", async ({
    page
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/index.html#video");
    await expect(page.locator("#welcome-gate")).toHaveClass(/is-open/);
    await page.click("#welcome-close");
    await expect(page.locator(".masonry-item").first()).toBeVisible();

    await expect(page.locator("#sub-nav .sub-btn")).toHaveCount(0);
    await expect(page.locator(".masonry-item")).not.toHaveCount(0);

    await page.click('.nav-btn[data-category="sobre"]');
    await expect(page).toHaveURL(/#sobre$/);
    await expect(page.locator("#about-section")).toHaveClass(/is-visible/);
    await expect(page.getByRole("heading", { name: "Da ideia ao último corte." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Informações do projeto" })).toBeVisible();
    await expect(page.locator(".about-process-step")).toHaveCount(3);
    await expect(page.getByText("1–2 dias úteis")).toBeVisible();
    await expect(page.getByText("3–6 dias úteis")).toBeVisible();
    await expect(page.locator("#about-quote-context")).toHaveText(/Solicitar orçamento/);

    await page.goBack();
    await expect(page).toHaveURL(/#video$/);
    await expect(page.locator("#about-section")).not.toHaveClass(/is-visible/);

    // Lightbox open, step, close
    await page.locator(".masonry-item").first().click();
    await expect(page.locator("#lightbox")).toHaveClass(/is-open/);
    await expect(page.locator("#lightbox-content iframe")).toHaveAttribute(
      "src",
      /youtube-nocookie\.com\/embed/
    );
    await page.keyboard.press("Escape");
    await expect(page.locator("#lightbox")).not.toHaveClass(/is-open/, { timeout: 3000 });

    // Quote modal
    await page.click("#header-whatsapp");
    await expect(page.locator("#quote-modal")).toHaveClass(/is-open/);
    await page.click('[data-quote-value="VSL / Institucional"]');
    await expect(page.locator("#quote-submit-btn")).toHaveAttribute("href", /VSL/);
    await page.keyboard.press("Escape");
    await expect(page.locator("#quote-modal")).not.toHaveClass(/is-open/);

    expect(errors).toEqual([]);
  });

  test("admin page loads projects, filters, searches and opens add modal", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/admin.html");
    await expect(page.locator(".admin-card").first()).toBeVisible();
    await expect(page.locator("#save-status")).toHaveText("● Dados online carregados");

    await page.fill("#search-input", "Aesthetic Gym");
    await expect(page.locator(".admin-card")).toHaveCount(1);

    await page.click("#btn-add");
    await expect(page.locator("#item-modal")).toHaveClass(/is-open/);
    await page.keyboard.press("Escape");
    await expect(page.locator("#item-modal")).not.toHaveClass(/is-open/);

    expect(errors).toEqual([]);
  });

  test("online admin saves the reordered list without a Pages deployment", async ({ page }) => {
    let savedSource = "";
    await page.addInitScript(() => localStorage.setItem("portfolio_gh_token", "test-token"));
    await page.route("**/api/save-git", (route) => route.fulfill({ status: 404, body: "" }));
    await page.route(
      "https://api.github.com/repos/alansimpliciobr/portfolio/contents/public/projects.js",
      async (route) => {
        const request = route.request();
        const corsHeaders = {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "authorization, accept, content-type",
          "access-control-allow-methods": "GET, PUT, OPTIONS"
        };

        if (request.method() === "OPTIONS") {
          await route.fulfill({ status: 204, headers: corsHeaders });
          return;
        }
        if (request.method() === "GET") {
          await route.fulfill({
            status: 200,
            headers: corsHeaders,
            contentType: "application/json",
            body: JSON.stringify({ sha: "test-sha" })
          });
          return;
        }

        const body = request.postDataJSON() as { content: string };
        savedSource = Buffer.from(body.content, "base64").toString("utf8");
        await route.fulfill({ status: 200, headers: corsHeaders, contentType: "application/json", body: "{}" });
      }
    );

    await page.goto("/admin.html");
    const firstCard = page.locator(".admin-card").first();
    const originalFirstTitle = await firstCard.locator(".card-title").textContent();
    await firstCard.locator(".btn-move-down").click();
    await page.click("#btn-save");

    await expect(page.locator("#save-status")).toHaveText("● Salvo online");
    expect(savedSource.indexOf("Social Media — Cortes")).toBeLessThan(
      savedSource.indexOf(originalFirstTitle || "")
    );
  });

  test("responsive 2-column mobile layout displays correctly", async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 375, height: 812 }
    });
    const page = await context.newPage();

    await page.goto("/index.html#video");
    await page.click("#welcome-close");
    await expect(page.locator(".masonry-col")).toHaveCount(2);
    await page.click('.nav-btn[data-category="sobre"]');
    await expect(page.getByRole("heading", { name: "Da ideia ao último corte." })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBe(true);

    await context.close();
  });

  test("second cinematic transition: circular morph from click coordinates to radial gallery reveal", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.addInitScript(() => {
      localStorage.setItem("portfolio_intro_animation_settings_v3", JSON.stringify({
        charFadeDurationMs: 300,
        charIntervalMs: 0,
        charBlurRadiusPx: 0,
        charBlurDurationMs: 100,
        gridRevealDurationMs: 300
      }));
    });
    await page.goto("/index.html", { waitUntil: "domcontentloaded" });

    // Espera gate abrir
    await expect(page.locator("#welcome-gate")).toHaveClass(/is-open/, { timeout: 6000 });

    // Verifica que o backdrop está 100% opaco e cobrindo a galeria
    const backdropColor = await page.locator("#backdrop").evaluate((el) => {
      return window.getComputedStyle(el).backgroundColor;
    });
    expect(backdropColor).toMatch(/(rgb\(0,\s*0,\s*0\)|rgba\(0,\s*0,\s*0,\s*1\))/);

    // Clica no card "Editor de vídeo" com coordenadas de mouse específicas
    const videoBtn = page.locator(".welcome-option[data-welcome-cat='video']");
    await videoBtn.click({ position: { x: 40, y: 30 } });

    // Durante a transição, a classe gate-transitioning é aplicada e o morphSurface ou aperture é criado
    await expect(page.locator("html")).toHaveClass(/gate-transitioning/);

    // Espera a criação do gallery-aperture circular
    await expect(page.locator("#gallery-aperture")).toBeVisible({ timeout: 4000 });

    // Verifica que a abertura é circular (border-radius: 50%)
    const borderRadius = await page.locator("#gallery-aperture").evaluate((el) => {
      return window.getComputedStyle(el).borderRadius;
    });
    expect(borderRadius).toMatch(/50%/);

    // Ao concluir, a galeria está pronta, URL atualizada e aperture removido
    await expect(page.locator("html")).not.toHaveClass(/gate-transitioning/, { timeout: 3000 });
    await expect(page.locator("#gallery-aperture")).toHaveCount(0);
    await expect(page.locator("#welcome-gate")).not.toHaveClass(/is-open/);
    await expect(page).toHaveURL(/#video$/);
    await expect(page.locator(".masonry-col").first()).toBeVisible();
    await expect(page.locator(".portfolio-transition-intro")).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test("second cinematic transition: keyboard activation uses center of selected card", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.addInitScript(() => {
      window.localStorage.setItem(
        "portfolio_intro_animation_settings_v3",
        JSON.stringify({
          charFadeDurationMs: 300,
          charIntervalMs: 0,
          charBlurRadiusPx: 0,
          charBlurDurationMs: 100,
          gridRevealDurationMs: 300
        })
      );
    });
    await page.goto("/index.html", { waitUntil: "domcontentloaded" });

    await expect(page.locator("#welcome-gate")).toHaveClass(/is-open/, { timeout: 3000 });
    await expect(page.locator("html")).toHaveClass(/gate-open/, { timeout: 3000 });

    // Foca o botão "Audiovisual" e aciona com Enter (teclado)
    const videoBtn = page.locator(".welcome-option[data-welcome-cat='video']");
    await videoBtn.focus();
    await page.keyboard.press("Enter");

    // Durante a transição, a classe gate-transitioning é aplicada
    await expect(page.locator("html")).toHaveClass(/gate-transitioning/);
    await expect(page.locator("#gallery-aperture")).toBeVisible({ timeout: 4000 });

    // Ao concluir, navega para #video
    await expect(page.locator("html")).not.toHaveClass(/gate-transitioning/, { timeout: 3000 });
    await expect(page).toHaveURL(/#video$/);
    await expect(page.locator(".masonry-col").first()).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("Portfolio 2.0: direct project link opens case study and contextual quote preselects project", async ({
    page
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/index.html#project/social-media-edicao-dinamica");
    await expect(page.locator(".case-study-overlay")).toBeVisible();
    await expect(page.locator(".case-study-title")).toContainText("Social Media — Edição Dinâmica");

    // Contextual quote click preselects project and service
    await page.click(".btn-quote-action");
    await expect(page.locator("#quote-modal")).toHaveClass(/is-open/);
    await expect(page.locator("#quote-submit-btn")).toHaveAttribute("href", /Social%20Media/);

    await page.keyboard.press("Escape");
    await expect(page.locator("#quote-modal")).not.toHaveClass(/is-open/);
    expect(errors).toEqual([]);
  });
});
