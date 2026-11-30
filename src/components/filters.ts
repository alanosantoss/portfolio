import type { MainCategory, ProjectItem } from "../types/project";

export interface RenderFiltersOptions {
  category: MainCategory;
  activeSubFilter: string;
  projects: ProjectItem[];
  onResetSubFilter: () => void;
}

export function renderFilters(options: RenderFiltersOptions): void {
  const subNav = document.getElementById("sub-nav");
  if (!subNav) return;
  subNav.classList.add("is-hidden");
  subNav.replaceChildren();
  if (options.activeSubFilter !== "all") options.onResetSubFilter();
}
