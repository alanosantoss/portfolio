import type { ProjectItem } from "../types/project";
import { isValidProjectItem, normalizeProjectItem } from "./projects";

const PROJECTS_URL =
  "https://raw.githubusercontent.com/alansimpliciobr/portfolio/main/public/projects.js";

/** Loads the public project list independently of the last GitHub Pages build. */
export async function fetchRemoteProjects(timeoutMs = 1000): Promise<ProjectItem[] | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${PROJECTS_URL}?t=${Date.now()}`, {
      cache: "no-store",
      signal: controller.signal
    });
    if (!response.ok) return null;

    const source = await response.text();
    const match = source.match(/^\s*window\.DEFAULT_PROJECTS\s*=\s*(\[[\s\S]*\])\s*;\s*$/);
    if (!match?.[1]) return null;

    const parsed: unknown = JSON.parse(match[1]);
    if (!Array.isArray(parsed)) return null;

    const projects = parsed.filter(isValidProjectItem).map(normalizeProjectItem);
    return projects.length ? projects : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
