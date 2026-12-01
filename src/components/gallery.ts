import type { MainCategory, ProjectItem } from "../types/project";
import { getColumnCount, getRatioWeight } from "../utils/media";
import { createProjectCard } from "./project-card";

export interface RenderGalleryOptions {
  category: MainCategory;
  items: ProjectItem[];
  onOpenProject: (index: number, card: HTMLElement) => void;
  onPlayShowreel?: () => void;
  useViewTransition?: boolean;
}

export function renderGallery(options: RenderGalleryOptions): number {
  const galleryGrid = document.getElementById("gallery-grid");
  const aboutSection = document.getElementById("about-section");
  if (!galleryGrid || !aboutSection) return getColumnCount();

  // Remove contêiner editorial anterior se existir
  const existingHero = document.getElementById("editorial-hero-container");
  if (existingHero) {
    existingHero.remove();
  }

  // Remove contêineres legados de Home se existirem
  const legacyHome = document.getElementById("home-curated-sections");
  if (legacyHome) {
    legacyHome.remove();
  }

  const galleryHeader = document.getElementById("gallery-header");
  const galleryEyebrow = document.getElementById("gallery-eyebrow");
  const galleryHeading = document.getElementById("gallery-heading");

  if (options.category === "sobre") {
    if (galleryHeader) galleryHeader.style.display = "none";
    galleryGrid.style.display = "none";
    aboutSection.classList.add("is-visible");
    aboutSection.classList.remove("is-entering");
    void aboutSection.offsetWidth;
    aboutSection.classList.add("is-entering");
    aboutSection.addEventListener(
      "animationend",
      () => aboutSection.classList.remove("is-entering"),
      { once: true }
    );
    return getColumnCount();
  }

  aboutSection.classList.remove("is-visible");
  if (galleryHeader) galleryHeader.style.display = "";
  galleryGrid.style.display = "";
  galleryGrid.innerHTML = "";

  // Atualiza títulos contextuais da galeria conforme a categoria
  if (galleryEyebrow && galleryHeading) {
    if (options.category === "design") {
      galleryEyebrow.textContent = "PORTFÓLIO CRIATIVO";
      galleryHeading.textContent = "Projetos de design";
    } else if (options.category === "ia") {
      galleryEyebrow.textContent = "TECNOLOGIA CRIATIVA";
      galleryHeading.textContent = "Projetos com IA";
    } else if (options.category === "home") {
      galleryEyebrow.textContent = "PORTFÓLIO EDITORIAL";
      galleryHeading.textContent = "Trabalhos selecionados";
    } else {
      // Padrão: Audiovisual / Video
      galleryEyebrow.textContent = "PORTFÓLIO AUDIOVISUAL";
      galleryHeading.textContent = "Trabalhos em vídeo";
    }
  }

  if (options.items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "masonry-empty";
    empty.textContent = "Nenhum projeto encontrado nesta categoria.";
    galleryGrid.appendChild(empty);
    return getColumnCount();
  }

  const colCount = getColumnCount();
  const cols: HTMLDivElement[] = [];
  const colHeights = new Array<number>(colCount).fill(0);

  for (let i = 0; i < colCount; i++) {
    const col = document.createElement("div");
    col.className = "masonry-col";
    cols.push(col);
    galleryGrid.appendChild(col);
  }

  options.items.forEach((item, index) => {
    const card = createProjectCard(item, index, options.onOpenProject);
    let shortestCol = 0;
    for (let c = 1; c < colCount; c++) {
      if ((colHeights[c] ?? 0) < (colHeights[shortestCol] ?? 0)) {
        shortestCol = c;
      }
    }
    cols[shortestCol]?.appendChild(card);
    colHeights[shortestCol] = (colHeights[shortestCol] ?? 0) + getRatioWeight(item) + 0.08;
  });

  const editorialReveal = galleryGrid.classList.contains("is-editorial-revealing");
  if (!editorialReveal) {
    const newCards = galleryGrid.querySelectorAll<HTMLElement>(".masonry-item");
    newCards.forEach((card, i) => {
      if (typeof card.animate === "function") {
        card.animate(
          [
            { opacity: 0, transform: "translateY(12px)" },
            { opacity: 1, transform: "translateY(0)" }
          ],
          {
            delay: Math.min(i, 8) * 20,
            duration: 280,
            fill: "forwards",
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)"
          }
        );
      }
    });
  }

  return colCount;
}
