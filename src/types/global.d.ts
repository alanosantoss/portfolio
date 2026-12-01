import type { ProjectItem } from "./project";

declare global {
  interface Window {
    DEFAULT_PROJECTS?: ProjectItem[];
    introDemo?: {
      seek: (time: number) => void;
      duration: number;
      play: () => void;
      pause: () => void;
      restart: () => void;
    };
  }
}

export {};
