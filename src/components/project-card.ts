import { attachThumbFallback } from "../services/thumbnails";
import { attachVideoPreview } from "../services/video-preview";
import type { ProjectItem } from "../types/project";
import { isSafeImageUrl } from "../utils/security";

export function createProjectCard(
  item: ProjectItem,
  index: number,
  onOpen: (index: number, card: HTMLElement) => void
): HTMLElement {
  const isVideo = item.type === "video";
  const safeTitle = String(item.title || "");
  const card = document.createElement("article");
  card.className = `masonry-item${item.caseStudy ? " has-case-study" : ""}`;
  card.style.animationDelay = `${index * 35}ms`;
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", `${isVideo ? "Assistir" : "Ver"}: ${safeTitle}`);

  card.dataset.index = String(index);
  card.dataset.tags = (item.tags || []).join(" ");
  card.dataset.category = item.category || "";
  if (item.slug) card.dataset.slug = item.slug;

  const mediaFrame = document.createElement("div");
  mediaFrame.className = `masonry-media-frame ${item.ratio || "ratio-9-16"}`;

  const img = document.createElement("img");
  img.className = "masonry-media";
  img.alt = safeTitle;
  img.setAttribute("loading", "lazy");

  const thumbUrl = isVideo
    ? `https://i.ytimg.com/vi/${encodeURIComponent(item.id || "")}/maxresdefault.jpg`
    : item.image || "";

  if (isVideo || isSafeImageUrl(thumbUrl)) {
    img.src = thumbUrl;
  } else {
    card.classList.add("has-media-error");
  }

  attachThumbFallback(img, card, item);
  mediaFrame.appendChild(img);

  // Vídeo preview opcional se configurado
  if (item.previewUrl) {
    attachVideoPreview(card, item.previewUrl);
  }

  if (isVideo) {
    const playEl = document.createElement("div");
    playEl.className = "play-indicator";
    playEl.setAttribute("aria-hidden", "true");
    playEl.innerHTML = `
      <svg viewBox="0 0 24 24" fill="currentColor">
        <polygon points="8 5 19 12 8 19 8 5"></polygon>
      </svg>
    `;
    mediaFrame.appendChild(playEl);
  } else {
    const viewEl = document.createElement("div");
    viewEl.className = "play-indicator view-indicator";
    viewEl.setAttribute("aria-hidden", "true");
    viewEl.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"></path>
      </svg>
    `;
    mediaFrame.appendChild(viewEl);
  }

  card.appendChild(mediaFrame);

  // Legenda editorial visível abaixo da mídia (Concept D)
  const caption = document.createElement("div");
  caption.className = "masonry-caption";

  const capRow = document.createElement("div");
  capRow.className = "masonry-caption-row";

  const titleEl = document.createElement("h3");
  titleEl.className = "masonry-caption-title";
  titleEl.textContent = safeTitle;
  capRow.appendChild(titleEl);

  const ratioStr = item.aspect || (item.ratio || "ratio-9-16").replace("ratio-", "").replace("-", ":");
  const rightMeta = item.duration ? `${ratioStr} · ${item.duration}` : ratioStr;
  const ratioEl = document.createElement("span");
  ratioEl.className = "masonry-caption-ratio";
  ratioEl.textContent = rightMeta;
  capRow.appendChild(ratioEl);

  caption.appendChild(capRow);

  const subText =
    item.client ||
    (item.services && item.services.length > 0 ? item.services.slice(0, 2).join(" · ") : "") ||
    (item.tags && item.tags.length > 0 ? item.tags.join(" · ") : item.category || "");

  if (subText) {
    const subEl = document.createElement("p");
    subEl.className = "masonry-caption-sub";
    subEl.textContent = subText;
    caption.appendChild(subEl);
  }

  card.appendChild(caption);

  const handleCardAction = () => onOpen(index, card);

  card.addEventListener("click", handleCardAction);
  card.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleCardAction();
    }
  });

  return card;
}
