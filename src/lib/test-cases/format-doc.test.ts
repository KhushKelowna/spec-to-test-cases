import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { parseSpec } from "../specs/parse-spec.ts";
import { validateTestCaseFiles } from "./validate.ts";

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");
const example = /```yaml\n([\s\S]*?)```/.exec(read("docs/test-case-format.md"))?.[1] ?? "";

describe("the example in docs/test-case-format.md", () => {
  it("REQ-FMT-008: is a valid case file for the pinned specs", () => {
    const requirements = parseSpec(read("specs/flaky-test-radar/01-ingest.md"), "01-ingest.md");
    expect(validateTestCaseFiles([{ path: "example.yaml", data: parse(example) }], requirements)).toEqual([]);
  });

  it("REQ-FMT-008: has every text value in double quotes", () => {
    const text = example.split("\n").filter((line) => /^\s*(?:- (?!id:|requirement:)|(?:title|quote|rationale|notes): )/.test(line));
    expect(text.length).toBeGreaterThan(5);
    expect(text.filter((line) => !/^\s*(?:- |\w+: )"(?:[^"\\]|\\.)*"$/.test(line))).toEqual([]);
  });
});
