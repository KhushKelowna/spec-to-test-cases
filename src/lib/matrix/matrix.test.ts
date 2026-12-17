import { describe, expect, it } from "vitest";
import { parseSpec } from "../specs/parse-spec.ts";
import { TestCaseSchema, type TestCase } from "../test-cases/schema.ts";
import { buildMatrix, renderMatrixMarkdown } from "./matrix.ts";

const REQUIREMENTS = [
  ...parseSpec(
    `- **REQ-A-001:** First rule of area A.
- **REQ-A-002:** Second rule of area A.
- **REQ-A-003:** **Withdrawn** Old rule.
- **REQ-A-004:** Fourth rule of area A.
- **REQ-A-005:** Fifth rule of area A.`,
    "01-a.md",
  ),
  ...parseSpec(`- **REQ-B-001:** Only rule of area B.`, "02-b.md"),
];

function tc(id: string, requirements: string[], score: number, status = "draft"): TestCase {
  return TestCaseSchema.parse({
    id,
    title: `Case ${id}`,
    traces: requirements.map((requirement) => ({ requirement, quote: "rule of area" })),
    technique: "happy-path",
    level: "unit",
    priority: "P2",
    risk: "medium",
    steps: ["Do it"],
    expected: ["It works"],
    confidence: { score, rationale: "r" },
    review: { status },
  });
}

const CASES = [
  tc("TC-A-001", ["REQ-A-001"], 95),
  tc("TC-A-002", ["REQ-A-001", "REQ-A-002"], 80),
  tc("TC-A-003", ["REQ-A-002"], 60, "flagged"),
  tc("TC-A-004", ["REQ-A-004"], 50, "flagged"),
  tc("TC-A-005", ["REQ-A-005"], 90, "rejected"),
  tc("TC-B-001", ["REQ-B-001"], 100, "approved"),
];

describe("buildMatrix", () => {
  const matrix = buildMatrix(REQUIREMENTS, CASES);
  const row = (id: string) => matrix.rows.find((r) => r.id === id);

  it("REQ-MTX-001: has one row per requirement, in spec order", () => {
    expect(matrix.rows.map((r) => r.id)).toEqual([
      "REQ-A-001",
      "REQ-A-002",
      "REQ-A-003",
      "REQ-A-004",
      "REQ-A-005",
      "REQ-B-001",
    ]);
  });

  it("REQ-MTX-001: lists the tracing cases and the flagged ones", () => {
    expect(row("REQ-A-002")).toMatchObject({
      file: "01-a.md",
      caseIds: ["TC-A-002", "TC-A-003"],
      flaggedIds: ["TC-A-003"],
    });
  });

  it("REQ-MTX-002: a requirement with an unflagged case is covered", () => {
    expect(row("REQ-A-001")?.status).toBe("covered");
    expect(row("REQ-A-002")?.status).toBe("covered");
  });

  it("REQ-MTX-002: a requirement traced only by flagged cases needs review", () => {
    expect(row("REQ-A-004")?.status).toBe("needs review");
  });

  it("REQ-MTX-002: a requirement traced only by rejected cases is uncovered", () => {
    expect(row("REQ-A-005")).toMatchObject({ status: "uncovered", caseIds: [] });
  });

  it("REQ-MTX-002: a withdrawn requirement is withdrawn, whatever traces it", () => {
    expect(row("REQ-A-003")?.status).toBe("withdrawn");
  });

  it("REQ-MTX-002: an approved case covers its requirement", () => {
    expect(row("REQ-B-001")?.status).toBe("covered");
  });

  it("REQ-MTX-002: a requirement no case traces is uncovered", () => {
    const only = buildMatrix(parseSpec("- **REQ-C-001:** Lonely rule here.", "c.md"), []);
    expect(only.rows[0]?.status).toBe("uncovered");
  });

  it("REQ-MTX-003: counts requirements by status", () => {
    expect(matrix.summary.requirements).toEqual({
      total: 6,
      covered: 3,
      needsReview: 1,
      uncovered: 1,
      withdrawn: 1,
    });
  });

  it("REQ-MTX-003: counts cases by review status and confidence band, leaving rejected out of the bands", () => {
    expect(matrix.summary.cases).toEqual({
      total: 6,
      byStatus: { draft: 2, flagged: 2, approved: 1, rejected: 1 },
      byBand: { high: 2, medium: 1, low: 2 },
    });
  });
});

describe("renderMatrixMarkdown", () => {
  const source = { repo: "demo/app", commit: "0123456789abcdef0123456789abcdef01234567" };
  const markdown = renderMatrixMarkdown(buildMatrix(REQUIREMENTS, CASES), source);

  it("REQ-MTX-004: states the pinned source", () => {
    expect(markdown).toContain("demo/app@0123456");
  });

  it("REQ-MTX-004: has a table per spec file", () => {
    expect(markdown).toContain("## 01-a.md");
    expect(markdown).toContain("## 02-b.md");
  });

  it("REQ-MTX-004: marks flagged cases and makes problem rows stand out", () => {
    expect(markdown).toContain("| REQ-A-002 | ✅ covered | TC-A-002, TC-A-003 ⚑ | 1 |");
    expect(markdown).toContain("| REQ-A-004 | ⚠️ needs review | TC-A-004 ⚑ | 1 |");
    expect(markdown).toContain("| REQ-A-005 | ❌ uncovered | — | 0 |");
    expect(markdown).toContain("| REQ-A-003 | withdrawn | — | 0 |");
  });

  it("REQ-MTX-004: includes the summary counts", () => {
    expect(markdown).toContain("| Requirements | 6 |");
    expect(markdown).toContain("| Covered | 3 |");
  });

  it("REQ-MTX-005: is deterministic, so a check can compare it byte for byte", () => {
    expect(renderMatrixMarkdown(buildMatrix(REQUIREMENTS, CASES), source)).toBe(markdown);
  });
});
