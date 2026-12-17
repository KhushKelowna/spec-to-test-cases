# spec-to-test-cases

[![CI](https://github.com/KhushKelowna/spec-to-test-cases/actions/workflows/ci.yml/badge.svg)](https://github.com/KhushKelowna/spec-to-test-cases/actions/workflows/ci.yml)

AI test design with Claude Code: requirements in, traced test cases with confidence scores out.

Claude Code reads the specs of an app under test, a `test-designer` subagent drafts test cases,
each traced to a quoted requirement line with a confidence score, and a `test-reviewer` subagent
challenges them. Only the low-confidence cases go to a human. A traceability matrix and a coverage
dashboard show which requirements are covered.

The app under test is [Flaky Test Radar](https://github.com/KhushKelowna/flaky-test-radar), a
dashboard that flags flaky tests. Its specs are pinned in
[`specs/flaky-test-radar/`](specs/flaky-test-radar/).

## Status

| Milestone | What | Status |
| --- | --- | --- |
| 1 | Scaffold, test case format, validator, spec sync, CI | Done |
| 2 | Rule files: test design, naming, priority, risk, confidence | Done |
| 3 | `test-designer` subagent and `/design-tests` skill, ingest spec designed | In review |
| 4 | `test-reviewer` subagent, all specs covered | Planned |
| 5 | Traceability matrix | Planned |
| 6 | Coverage dashboard on GitHub Pages | Planned |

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

First run, on the ingest spec: **55 cases, 8 flagged for review, 10 spec gaps found**. See
[`test-cases/ingest.yaml`](test-cases/ingest.yaml) and the
[run notes](docs/runs/01-ingest.md). The spec gaps are the most useful output: questions such as
"is 10 MB 10,000,000 or 10,485,760 bytes?" that the spec never answered.

## Run it

```bash
npm ci
npm run validate      # check test-cases/ against the pinned specs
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

## License

[MIT](LICENSE)
