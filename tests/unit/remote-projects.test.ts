import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchRemoteProjects } from "../../src/services/remote-projects";
import { SAMPLE_PROJECTS } from "../fixtures/projects";

describe("remote projects source", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("loads and validates the latest list from the public repository", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => `window.DEFAULT_PROJECTS = ${JSON.stringify(SAMPLE_PROJECTS)};`
    });
    vi.stubGlobal("fetch", fetchMock);

    const projects = await fetchRemoteProjects();

    expect(projects?.map((project) => project.title)).toEqual(
      SAMPLE_PROJECTS.map((project) => project.title)
    );
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/^https:\/\/raw\.githubusercontent\.com\/.*\?t=/),
      expect.objectContaining({ cache: "no-store" })
    );
  });

  it("falls back when the online project file is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));

    await expect(fetchRemoteProjects()).resolves.toBeNull();
  });
});
