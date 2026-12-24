# spec-to-test-cases

[![CI](https://github.com/KhushKelowna/spec-to-test-cases/actions/workflows/ci.yml/badge.svg)](https://github.com/KhushKelowna/spec-to-test-cases/actions/workflows/ci.yml)

AI test design with Claude Code: requirements in, traced test cases with confidence scores out.

Claude Code reads the specs of an app under test, a `test-designer` subagent drafts test cases,
each traced to a quoted requirement line with a confidence score, and a `test-reviewer` subagent
challenges them. Only the low-confidence cases go to a human. A traceability matrix and a coverage
dashboard show which requirements are covered.

**[Live coverage dashboard](https://khushkelowna.github.io/spec-to-test-cases/)**: 52
requirements, 176 traced test cases, 15 flagged by the AI for a human and approved.

[![Coverage dashboard: each requirement on the left, the test cases that trace it on the right](docs/images/dashboard-requirement.png)](https://khushkelowna.github.io/spec-to-test-cases/#REQ-INGEST-005)

The app under test is [Flaky Test Radar](https://github.com/KhushKelowna/flaky-test-radar), a
dashboard that flags flaky tests. Its specs are pinned in
[`specs/flaky-test-radar/`](specs/flaky-test-radar/).

## Status

| Milestone | What | Status |
| --- | --- | --- |
| 1 | Scaffold, test case format, validator, spec sync, CI | Done |
| 2 | Rule files: test design, naming, priority, risk, confidence | Done |
| 3 | `test-designer` subagent and `/design-tests` skill, ingest spec designed | Done |
| 4 | `test-reviewer` subagent and `/review-tests` skill, all specs covered | Done |
| 5 | Traceability matrix | Done |
| 6 | Coverage dashboard on GitHub Pages | In review |

## How a test case looks

```yaml
- id: TC-INGEST-001
  title: Upload with a wrong token is rejected with 401
  traces:
    - requirement: REQ-INGEST-001
      quote: A missing or wrong token returns HTTP 401
  technique: negative
  level: api
  priority: P1
  risk: high
  steps:
    - "Send POST /api/runs with a valid JUnit report and `Authorization: Bearer wrong-token`"
  expected:
    - The response status is 401
    - No run is stored for the project
  confidence:
    score: 90
    rationale: The requirement states the status code exactly.
```

The validator fails if a quote is not in the requirement it claims to cover, so a case cannot
drift away from the spec unnoticed.

## How confidence is scored

Confidence answers: how sure are we that the expected result is what the spec requires? Each
case starts at 100 and loses points for every gap, using the rubric in
[`.claude/rules/confidence.md`](.claude/rules/confidence.md):

| Deduction | When |
| --- | --- |
| −10 | Expected result is stated, but the exact value has to be inferred |
| −15 | Each assumption the case makes because the spec is silent |
| −20 | Expected result comes from good practice, not the spec |
| −10 | Two requirements interact and the spec does not say which wins |
| −10 | Depends on time, time zones or ordering the spec leaves open |
| −5 | The quoted line is vague in itself |

Cases scoring 90 or more need no human review. Cases below 70 must be `flagged`, and the
validator fails if one is left as `draft`. That is how "only low-confidence cases go to a human"
is enforced rather than hoped for. The full format is in
[docs/test-case-format.md](docs/test-case-format.md).

## Design test cases

In Claude Code, in this repo:

```text
/design-tests 01-ingest.md
```

The [`/design-tests`](.claude/skills/design-tests/SKILL.md) skill resolves the spec, hands the
work to the [`test-designer`](.claude/agents/test-designer.md) subagent, re-runs the validator,
and shows you the flagged cases and the spec gaps it found. The subagent works only from the
spec and the rule files, never from the app's source code.

Then challenge them:

```text
/review-tests ingest
```

The [`/review-tests`](.claude/skills/review-tests/SKILL.md) skill hands the file to the
[`test-reviewer`](.claude/agents/test-reviewer.md) subagent, a sceptical reviewer that assumes
every case is wrong until checked. It fixes what the spec makes clear and flags the rest.

### Results so far

All 52 requirements of Flaky Test Radar are covered: **176 cases, 15 of them flagged for human
review**. I accepted all their assumptions, so they are now `approved`.

| Spec | Cases | Were flagged | Run notes |
| --- | --- | --- | --- |
| Ingest | 84 | 9 | [design](docs/runs/01-ingest.md), [review](docs/runs/01-ingest-review.md), [new requirements](docs/runs/new-requirements.md) |
| Overview | 8 | 1 | [design and review](docs/runs/02-04-design-and-review.md), [new requirements](docs/runs/new-requirements.md) |
| Flaky score | 29 | 0 | same |
| Dashboard | 33 | 3 | same, [new requirements](docs/runs/new-requirements.md) |
| Mobile | 22 | 2 | same, [new requirements](docs/runs/new-requirements.md) |

The spec gaps are the most useful output: questions such as "is 10 MB 10,000,000 or 10,485,760
bytes?" that the spec never answered.

### Traceability matrix

[`docs/traceability.md`](docs/traceability.md) maps every requirement to the cases that trace it,
generated by `npm run matrix`. Each requirement is **covered**, **needs review** (only flagged
cases trace it), **uncovered** or **withdrawn**. CI fails if the committed matrix does not match
the specs and cases, so it cannot go stale.

When the app's specs move on, the pin moves with them and new requirements show up as uncovered
until they get cases ([the latest run](docs/runs/new-requirements.md) covered seven).
New wording in an older requirement does not show up that way, so the specs diff is read too.

In the first run, 44 of 45 requirements were covered and 1 needed review: REQ-GEN-002, "all demo
data is synthetic", whose only case was flagged because the spec gives no observable check. After
approval, all 45 were covered.

### Coverage dashboard

`npm run site` builds one self-contained page from the same matrix: each requirement on the left,
the cases that trace it on the right, with technique, level, priority, risk, confidence and review
status. A "Needs attention" filter shows only uncovered or review-pending requirements. Every
push to `main` validates the cases and republishes it to
[GitHub Pages](https://khushkelowna.github.io/spec-to-test-cases/).

### A reviewer catching a weak case

The designer wrote "Upload just under 10 MB is accepted" at 10,000,000 bytes, with a confident 90:
the size is under the limit whichever way "10 MB" is read. The reviewer pointed out that this is
the problem. A case that passes under both readings sits 485,760 bytes from the boundary, so it
cannot catch an off-by-one and it hides the ambiguity. It moved the case to the limit minus one
byte and added a flagged case at 10,000,001 bytes, the one size where the two readings disagree.
[Full before and after](docs/runs/01-ingest-review.md#before-and-after-why-a-reviewer-matters).

## Run it

```bash
npm ci
npm run validate      # check test-cases/ against the pinned specs
npm run matrix        # regenerate docs/traceability.md
npm run site          # build the dashboard into site/index.html
npm test              # unit tests
npm run specs:sync    # re-download the pinned specs
```

## How this was built with Claude Code

**My role:** the test design approach, the format and its rules, review of every PR, and the
final say on what merges. **Claude's role:** drafting code, tests, docs and test cases from
those decisions, working through [Claude Code](https://code.claude.com).

### Setup

- [`CLAUDE.md`](CLAUDE.md) holds the project rules Claude follows. The three that matter most:
  - **Never invent behaviour.** When a spec is unclear, the case records the assumption and its
    confidence drops, instead of Claude filling the gap silently.
  - **Every case quotes its requirement**, and CI checks the quote, so tracing is enforced, not
    hoped for.
  - **Specs are pinned to a commit**, so test cases are always designed against a known version.
- [`.claude/rules/`](.claude/rules/) holds five path-scoped rule files (test design, naming,
  priority, risk, confidence). They load only when Claude works in `test-cases/`, so they cost no
  context elsewhere. Their mechanical parts are checked by the validator (`REQ-RULE`).
- Commits Claude wrote carry a `Co-Authored-By: Claude` trailer.

### Workflow

1. **Spec first.** Each milestone starts by adding its requirements to
   [`docs/requirements.md`](docs/requirements.md) (`REQ-SPEC`, `REQ-FMT`, `REQ-VAL`, `REQ-RULE`,
   `REQ-MTX`, `REQ-SITE`).
2. **Tests first.** A `test:` commit with failing tests comes before each `feat:` commit; test
   names carry the requirement IDs.
3. **Agents do the test design.** `/design-tests` and `/review-tests` hand the work to the two
   subagents, which follow the rule files in `.claude/rules/`. Their runs are written up in
   [`docs/runs/`](docs/runs/). These runs happened in Claude Code cloud sessions that could not
   start project subagents, so the session followed each subagent's instructions itself, and the
   design and review changes are kept in separate commits.
4. **A human decides what the AI cannot.** Low-confidence cases are flagged, and I approve or
   correct them. The spec gaps they expose are questions for the app's spec, ready to become
   clarifications like `REQ-SCORE-009..012`.
5. **One PR per milestone**, CI green before merge: lint, type check, unit tests, the case
   validator, a stale-matrix check and a dashboard build.

### Numbers

- 6 milestone PRs, built in one day
- 104 unit tests on the tooling, written before the code
- 176 test cases for 52 requirements, 32 spec-gap questions raised, 15 cases flagged for a human
- 2 runtime dependencies (`yaml`, `zod`); the dashboard is plain HTML and CSS

### Where Claude got it wrong

A running log, filled in from PR reviews as the project grows.

| Milestone | What Claude got wrong | How it was caught |
| --- | --- | --- |
| 1 | The first spec parser test expected a requirement on line 12 of the fixture. It was on line 11; Claude had miscounted the fixture's blank lines. | The tests, run before the parser was trusted. The test was fixed, not the parser. |
| 1 | A validator test used a one-word quote, which the new "at least three words" rule rejects for a different reason than the test meant to check. | The failing test showed the wrong error message. The fixture now uses a longer quote. |
| 1 | ESLint was pinned to 10.0.1, which pulled in a `minimatch` version with two moderate advisories. | `npm audit` before opening the PR. Updated to ESLint 10.17. |
| 2 | Adding the "below 70 must be flagged" rule broke an older test that accepted a confidence of 0 on a `draft` case. Claude had not checked which existing fixtures the new rule would catch. | The full test run after wiring the rule into the validator. The fixture now marks that case `flagged`. |
| 2 | The example case in the README and format doc, written in milestone 1, was not valid YAML: an unquoted step containing `Authorization: Bearer ...` parses as a map, not a string. | Running the doc example through `npm run validate` before opening this PR. The step is now quoted. |
| 3 | The first ingest run used level `integration` for four cases, a value the format does not have, and left two JSON snippets unquoted so YAML read them as maps. | `npm run validate`, which the subagent must pass before it reports back. Both fixed in the same run; details in the [run notes](docs/runs/01-ingest.md). |
| 3 | P1 came out at 45% of ingest cases, against a guide of about a quarter. | The priority rule's own "look again" check. Kept, because most of ingest is a listed risk hot spot, and recorded in the run notes for review. |
| 4 | The designer marked 79% of flaky score cases P1, and four score cases only asserted that a score "exists", which a wrong formula would also pass. | The test-reviewer pass. P1 is now 48%, and the cases assert exact values. |
| 4 | The first draft of the "fixed test drops from Flaky to Watch" case aged every commit equally, so the score could not change. | Recomputing every expected value by hand. The validator cannot check arithmetic, which is why the reviewer step exists. |
| 4 | The title rule rejected five good titles starting with "Test", because in this app "test" is the subject, not filler. | The validator itself. The titles were reworded, and in milestone 5 the rule was narrowed to reject only "Test that". |
| 6 | `.gitignore` had `site/` to ignore the built dashboard, which also ignored the new `src/lib/site/` source folder, so the first test commit silently contained nothing. | `git commit` reporting "nothing to commit". The ignore rules are now anchored to the repo root (`/site/`). |
| 6 | Linking to a requirement scrolled it under the sticky filter bar, hiding its ID. | Looking at a screenshot of `#REQ-INGEST-005` before opening the PR. Fixed with `scroll-margin-top`. |

## License

[MIT](LICENSE)
