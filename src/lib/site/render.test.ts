import { describe, expect, it } from "vitest";
import { buildMatrix } from "../matrix/matrix.ts";
import { parseSpec } from "../specs/parse-spec.ts";
import { TestCaseSchema, type TestCase } from "../test-cases/schema.ts";
import { escapeHtml, renderSite } from "./render.ts";

const REQUIREMENTS = [
  ...parseSpec(
    `- **REQ-A-001:** Uploads over 10 MB return HTTP 413.
- **REQ-A-002:** Nobody traces this one yet.
- **REQ-A-003:** Names like <script>alert("x")</script> & co are shown as text.`,
    "01-a.md",
  ),
  ...parseSpec(`- **REQ-B-001:** Only flagged cases trace this rule.`, "02-b.md"),
];

function tc(id: string, requirement: string, quote: string, score: number, status = "draft", title = `Case ${id}`): TestCase {
  return TestCaseSchema.parse({
    id,
    title,
    traces: [{ requirement, quote }],
    technique: "boundary-value",
    level: "api",
    priority: "P1",
    risk: "high",
    steps: ["Do it"],
    expected: ["It works"],
    confidence: { score, rationale: "r" },
    review: { status },
  });
}

const CASES = [
  tc("TC-A-001", "REQ-A-001", "over 10 MB return HTTP 413", 92),
  tc("TC-A-002", "REQ-A-003", "are shown as text", 75, "approved", 'Title with <b>tags</b> & "quotes"'),
  tc("TC-B-001", "REQ-B-001", "Only flagged cases trace", 40, "flagged"),
];
const SOURCE = { repo: "demo/app", commit: "0123456789abcdef0123456789abcdef01234567" };
const html = renderSite({ matrix: buildMatrix(REQUIREMENTS, CASES), cases: CASES, source: SOURCE });

describe("escapeHtml", () => {
  it("REQ-SITE-005: escapes the five HTML-sensitive characters", () => {
    expect(escapeHtml(`<a href="x" title='y'>&</a>`)).toBe("&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;");
  });
});

describe("renderSite", () => {
  it("REQ-SITE-001: is a complete HTML document with inline styles and no external requests", () => {
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain("<style>");
    expect(html).not.toMatch(/<(link|script)[^>]+(href|src)=/);
    expect(html).not.toMatch(/https?:\/\/(?!github\.com\/)/);
  });

  it("REQ-SITE-002: shows the pinned source and the totals", () => {
    expect(html).toContain("demo/app@0123456");
    expect(html).toMatch(/data-testid="total-requirements"[^>]*>4</);
    expect(html).toMatch(/data-testid="total-cases"[^>]*>3</);
    expect(html).toMatch(/data-testid="total-flagged"[^>]*>1</);
    expect(html).toMatch(/data-testid="total-approved"[^>]*>1</);
    expect(html).toMatch(/data-testid="total-uncovered"[^>]*>1</);
  });

  it("REQ-SITE-003: has a section per spec file", () => {
    expect(html).toContain('data-testid="spec-01-a"');
    expect(html).toContain('data-testid="spec-02-b"');
  });

  it("REQ-SITE-003: puts each requirement's cases in its row with their details", () => {
    const row = html.slice(html.indexOf('data-testid="req-REQ-A-001"'), html.indexOf('data-testid="req-REQ-A-002"'));
    expect(row).toContain("Uploads over 10 MB return HTTP 413.");
    expect(row).toContain('data-testid="case-TC-A-001"');
    for (const text of ["boundary-value", "api", "P1", "high", "92", "draft", "over 10 MB return HTTP 413"]) {
      expect(row).toContain(text);
    }
  });

  it("REQ-SITE-004: marks uncovered and needs-review rows so they stand out and can be filtered", () => {
    expect(html).toMatch(/data-testid="req-REQ-A-002"[^>]*data-status="uncovered"/);
    expect(html).toMatch(/data-testid="req-REQ-B-001"[^>]*data-status="needs-review"/);
    expect(html).toMatch(/data-testid="req-REQ-A-001"[^>]*data-status="covered"/);
    expect(html).toContain('data-testid="filter-attention"');
  });

  it("REQ-SITE-005: escapes requirement text and case titles", () => {
    expect(html).not.toContain('<script>alert("x")</script>');
    expect(html).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
    expect(html).toContain("Title with &lt;b&gt;tags&lt;/b&gt; &amp; &quot;quotes&quot;");
  });

  it("REQ-SITE-006: gives every button a data-testid", () => {
    const buttons = html.match(/<button[^>]*>/g) ?? [];
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of buttons) expect(button).toMatch(/data-testid="[a-z0-9-]+"/);
  });

  it("REQ-SITE-001: is deterministic for the same input", () => {
    expect(renderSite({ matrix: buildMatrix(REQUIREMENTS, CASES), cases: CASES, source: SOURCE })).toBe(html);
  });
});
