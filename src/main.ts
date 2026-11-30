import { initApp } from "./core/app";
import { setRemoteProjects } from "./services/projects";
import { fetchRemoteProjects } from "./services/remote-projects";

document.addEventListener("DOMContentLoaded", async () => {
  setRemoteProjects(await fetchRemoteProjects());
  initApp();
});
