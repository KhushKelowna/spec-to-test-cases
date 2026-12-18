import type { Matrix, MatrixRow, RowStatus } from "../matrix/matrix.ts";
import { confidenceBand } from "../test-cases/rules.ts";
import type { TestCase } from "../test-cases/schema.ts";

export interface SiteInput {
  matrix: Matrix;
  cases: readonly TestCase[];
  source: { repo: string; commit: string };
}

const REPO_URL = "https://github.com/KhushKelowna/spec-to-test-cases";

/** REQ-SITE-005 */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const e = escapeHtml;

const STATUS_SLUG: Record<RowStatus, string> = {
  covered: "covered",
  "needs review": "needs-review",
  uncovered: "uncovered",
  withdrawn: "withdrawn",
};

/** `02-flaky-score.md` → `Flaky score` */
function specTitle(file: string): string {
  const words = file.replace(/\.md$/, "").replace(/^\d+-/, "").replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const slug = (file: string) => file.replace(/\.md$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");

function stat(testid: string, value: number, label: string): string {
  return `<div class="stat"><span class="stat-value" data-testid="${testid}">${value}</span><span class="stat-label">${e(label)}</span></div>`;
}

function caseCard(testCase: TestCase, requirementId: string): string {
  const band = confidenceBand(testCase.confidence.score);
  const quote = testCase.traces.find((t) => t.requirement === requirementId)?.quote ?? "";
  const status = testCase.review.status;
  return `<article class="case" data-testid="case-${e(testCase.id)}" data-review="${status}">
        <header><span class="case-id">${e(testCase.id)}</span><span class="badge review-${status}">${status === "flagged" ? "⚑ " : ""}${status}</span></header>
        <h4>${e(testCase.title)}</h4>
        <blockquote>“${e(quote)}”</blockquote>
        <ul class="meta">
          <li>${e(testCase.technique)}</li><li>${e(testCase.level)}</li>
          <li class="prio-${testCase.priority}">${testCase.priority}</li><li class="risk-${testCase.risk}">${testCase.risk} risk</li>
          <li class="conf conf-${band}" title="${e(testCase.confidence.rationale)}">confidence ${testCase.confidence.score} · ${band}</li>
        </ul>
      </article>`;
}

function requirementRow(row: MatrixRow, casesById: ReadonlyMap<string, TestCase>): string {
  const status = STATUS_SLUG[row.status];
  const cards = row.caseIds
    .map((id) => casesById.get(id))
    .filter((c): c is TestCase => c !== undefined)
    .map((c) => caseCard(c, row.id))
    .join("\n      ");
  const right = cards || `<p class="empty">${row.status === "withdrawn" ? "Withdrawn requirement." : "No test case traces this requirement yet."}</p>`;
  return `<div class="row" id="${e(row.id)}" data-testid="req-${e(row.id)}" data-status="${status}">
    <div class="req">
      <div class="req-head"><a class="req-id" href="#${e(row.id)}">${e(row.id)}</a><span class="badge status-${status}">${row.status}</span></div>
      <p>${e(row.text)}</p>
      <p class="count">${row.caseIds.length} case${row.caseIds.length === 1 ? "" : "s"}${row.flaggedIds.length ? `, ${row.flaggedIds.length} flagged` : ""}</p>
    </div>
    <div class="cases">
      ${right}
    </div>
  </div>`;
}

const STYLE = `
:root{--bg:#f7f7f5;--card:#fff;--text:#1d1d1b;--muted:#5f5f5a;--line:#e2e1dc;--green:#1f7a4d;--amber:#a15c00;--red:#b42318;--grey:#6b6b66;--accent:#2f5fd0}
@media (prefers-color-scheme:dark){:root{--bg:#141413;--card:#1e1e1c;--text:#ecebe6;--muted:#a8a7a0;--line:#33332f;--green:#5cc28f;--amber:#f0a840;--red:#f2776b;--grey:#9a9993;--accent:#8aa9ff}}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;background:var(--bg);color:var(--text)}
main{max-width:1200px;margin:0 auto;padding:32px 20px 64px}a{color:var(--accent)}
h1{font-size:28px;margin:0 0 4px}.sub{color:var(--muted);margin:0 0 24px}
.stats{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin-bottom:24px}
.stat{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px 14px}.stat-value{display:block;font-size:26px;font-weight:650}.stat-label{color:var(--muted);font-size:13px}
.toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px;position:sticky;top:0;background:var(--bg);padding:10px 0;z-index:1}
.toolbar button{font:inherit;border:1px solid var(--line);background:var(--card);color:var(--text);border-radius:999px;padding:6px 14px;cursor:pointer}
.toolbar button[aria-pressed="true"]{background:var(--text);color:var(--bg);border-color:var(--text)}
.toolbar nav{display:flex;gap:12px;margin-left:auto;flex-wrap:wrap}
h2{font-size:20px;margin:32px 0 12px}
.row{display:grid;grid-template-columns:minmax(260px,1fr) 2fr;gap:16px;padding:16px 0;border-top:1px solid var(--line);scroll-margin-top:64px}section{scroll-margin-top:56px}
.req{border-left:4px solid var(--green);padding-left:12px}.row[data-status=needs-review] .req{border-color:var(--amber)}.row[data-status=uncovered] .req{border-color:var(--red)}.row[data-status=withdrawn] .req{border-color:var(--grey)}
.req p{margin:6px 0}.req-head{display:flex;gap:8px;align-items:center}.req-id{font-weight:650;text-decoration:none;font-family:ui-monospace,monospace;font-size:13px}.count{color:var(--muted);font-size:13px}
.badge{font-size:12px;border-radius:999px;padding:1px 8px;border:1px solid currentColor;white-space:nowrap}
.status-covered,.review-approved{color:var(--green)}.status-needs-review,.review-flagged{color:var(--amber)}.status-uncovered,.review-rejected{color:var(--red)}.status-withdrawn,.review-draft{color:var(--grey)}
.cases{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;align-content:start}
.case{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 12px}.case header{display:flex;justify-content:space-between;align-items:center}
.case-id{font-family:ui-monospace,monospace;font-size:12px;color:var(--muted)}.case h4{margin:4px 0;font-size:14px}
blockquote{margin:6px 0;padding-left:8px;border-left:2px solid var(--line);color:var(--muted);font-size:13px}
.meta{list-style:none;padding:0;margin:6px 0 0;display:flex;flex-wrap:wrap;gap:4px}.meta li{font-size:12px;background:var(--bg);border-radius:6px;padding:1px 6px}
.conf-high{color:var(--green)}.conf-medium{color:var(--amber)}.conf-low{color:var(--red)}.prio-P1,.risk-high{font-weight:650}
.empty{color:var(--muted);font-style:italic;margin:0}
body.attention .row[data-status=covered],body.attention .row[data-status=withdrawn]{display:none}
.none{display:none;color:var(--muted)}body.attention.all-clear .none{display:block}
footer{margin-top:48px;color:var(--muted);font-size:13px}
@media (max-width:800px){.stats{grid-template-columns:repeat(2,1fr)}.row{grid-template-columns:1fr}.toolbar nav{margin-left:0}}
`;

const SCRIPT = `
(function(){
  var all=document.querySelector('[data-testid="filter-all"]'),att=document.querySelector('[data-testid="filter-attention"]');
  var open=document.querySelectorAll('.row[data-status=uncovered],.row[data-status=needs-review]').length;
  function set(on){document.body.classList.toggle('attention',on);document.body.classList.toggle('all-clear',open===0);all.setAttribute('aria-pressed',String(!on));att.setAttribute('aria-pressed',String(on));}
  all.addEventListener('click',function(){set(false)});att.addEventListener('click',function(){set(true)});
})();
`;

/** Renders the coverage dashboard as one self-contained page (REQ-SITE-001..006). */
export function renderSite({ matrix, cases, source }: SiteInput): string {
  const casesById = new Map(cases.map((c) => [c.id, c]));
  const { requirements: r, cases: c } = matrix.summary;
  const files = [...new Set(matrix.rows.map((row) => row.file))];
  const attention = r.uncovered + r.needsReview;

  const sections = files
    .map((file) => {
      const rows = matrix.rows.filter((row) => row.file === file);
      return `<section data-testid="spec-${slug(file)}" id="spec-${slug(file)}">
  <h2>${e(specTitle(file))} <small class="count">${e(file)} · ${rows.length} requirements</small></h2>
  ${rows.map((row) => requirementRow(row, casesById)).join("\n  ")}
</section>`;
    })
    .join("\n");

  const nav = files
    .map((file) => `<a href="#spec-${slug(file)}" data-testid="nav-${slug(file)}">${e(specTitle(file))}</a>`)
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Test case coverage · Flaky Test Radar</title>
<style>${STYLE}</style>
</head>
<body>
<main>
<h1>Test case coverage</h1>
<p class="sub">Every requirement of Flaky Test Radar (${e(source.repo)}@${e(source.commit.slice(0, 7))}) and the AI-designed, reviewed test cases that trace it.</p>
<div class="stats">
  ${stat("total-requirements", r.total, "requirements")}
  ${stat("total-covered", r.covered, "covered")}
  ${stat("total-needs-review", r.needsReview, "need review")}
  ${stat("total-uncovered", r.uncovered, "uncovered")}
  ${stat("total-cases", c.total, "test cases")}
  ${stat("total-flagged", c.byStatus.flagged, "flagged for a human")}
  ${stat("total-approved", c.byStatus.approved, "approved by a human")}
  ${stat("total-high", c.byBand.high, "high confidence")}
  ${stat("total-medium", c.byBand.medium, "medium confidence")}
  ${stat("total-low", c.byBand.low, "low confidence")}
</div>
<div class="toolbar">
  <button type="button" data-testid="filter-all" aria-pressed="true">All requirements</button>
  <button type="button" data-testid="filter-attention" aria-pressed="false">Needs attention (${attention})</button>
  <nav>${nav}</nav>
</div>
<p class="none" data-testid="all-clear">Every requirement is covered by at least one case that is not waiting on review.</p>
${sections}
<footer>Generated by <code>npm run site</code> from <a href="${REPO_URL}" data-testid="repo-link">spec-to-test-cases</a>. Cases are designed by a Claude Code test-designer subagent, challenged by a test-reviewer subagent, and only low-confidence cases go to a human.</footer>
</main>
<script>${SCRIPT}</script>
</body>
</html>
`;
}
