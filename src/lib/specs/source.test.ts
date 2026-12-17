import { describe, expect, it } from "vitest";
import { parseSpecSource, rawFileUrl } from "./source.ts";

const SHA = "62095f2a43aab9243823aed7bd6da004463ba5d9";

describe("parseSpecSource", () => {
  it("REQ-SPEC-006: accepts a repo, a full commit SHA and a path", () => {
    expect(parseSpecSource({ repo: "KhushKelowna/flaky-test-radar", commit: SHA, path: "specs" })).toEqual({
      repo: "KhushKelowna/flaky-test-radar",
      commit: SHA,
      path: "specs",
    });
  });

  it.each([
    ["a branch name", "main"],
    ["a short SHA", "62095f2"],
    ["an upper-case SHA", SHA.toUpperCase()],
  ])("REQ-SPEC-006: rejects %s, because specs must be pinned", (_label, commit) => {
    expect(() => parseSpecSource({ repo: "a/b", commit, path: "specs" })).toThrow(/commit/);
  });

  it("REQ-SPEC-006: rejects a repo that is not owner/name", () => {
    expect(() => parseSpecSource({ repo: "flaky-test-radar", commit: SHA, path: "specs" })).toThrow(/repo/);
  });

  it("REQ-SPEC-006: rejects a path that climbs out of the repo", () => {
    expect(() => parseSpecSource({ repo: "a/b", commit: SHA, path: "../etc" })).toThrow(/path/);
  });
});

describe("rawFileUrl", () => {
  it("REQ-SPEC-006: builds a raw.githubusercontent.com URL at the pinned commit", () => {
    const source = { repo: "KhushKelowna/flaky-test-radar", commit: SHA, path: "specs" };
    expect(rawFileUrl(source, "01-ingest.md")).toBe(
      `https://raw.githubusercontent.com/KhushKelowna/flaky-test-radar/${SHA}/specs/01-ingest.md`,
    );
  });
});
