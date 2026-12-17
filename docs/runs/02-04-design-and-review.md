# Design and review run: overview, flaky score, dashboard and mobile specs

- **Specs:** `00-overview.md`, `02-flaky-score.md`, `03-dashboard.md`, `04-mobile.md` at `62095f2`
  (31 requirements)
- **How:** a Claude Code session working from the `test-designer` instructions, then the
  `test-reviewer` instructions, one after the other. As in the ingest runs, project subagents
  could not be started in this cloud session, so the session followed both sets of instructions
  itself. Locally, `/design-tests <spec>` and `/review-tests <area>` delegate to the subagents.
- **Date:** 2026-12-17

## Result

| File | Requirements | Cases after design | Cases after review | P1 | Flagged |
| --- | --- | --- | --- | --- | --- |
| [general.yaml](../../test-cases/general.yaml) | REQ-GEN-001..003 | 7 | 7 | 3 | 1 |
| [score.yaml](../../test-cases/score.yaml) | REQ-SCORE-001..012 | 28 | 29 | 14 | 0 |
| [dashboard.yaml](../../test-cases/dashboard.yaml) | REQ-DASH-001..008 | 19 | 19 | 2 | 3 |
| [mobile.yaml](../../test-cases/mobile.yaml) | REQ-MOB-001..008 | 17 | 18 | 6 | 2 |

The flaky score area has no flagged cases. Its gaps were closed before this project started, by
the `REQ-SCORE-009` to `012` clarifications, and it shows: almost every expected value could be
computed straight from the spec. Rounding (TC-SCORE-019) and the window and weight boundaries
(TC-SCORE-008, 017) still carry assumptions, at 75 to 85.

## Spec gaps found

| Requirement | Question | Cases |
| --- | --- | --- |
| REQ-GEN-001 | Does read-only mean the UI offers no write controls at all? | TC-GEN-002 |
| REQ-GEN-002 | How can a tester check that demo data is synthetic? | TC-GEN-004 (flagged) |
| REQ-GEN-003 | What makes a `data-testid` "stable"? | TC-GEN-007 |
| REQ-SCORE-003, 009 | Are the 30-day and 7-day boundaries inclusive? | TC-SCORE-008, 017 |
| REQ-SCORE-007 | Do halves round up (12.5 → 13) or to even? | TC-SCORE-019 |
| REQ-SCORE-007, 008 | Is the label applied to the rounded score? A raw 9.52% would show "10" but be labelled Watch otherwise. | TC-SCORE-024 |
| REQ-DASH-001 | Does the pass rate leave out skipped results? Are days in UTC? | TC-DASH-002, 003 (flagged) |
| REQ-DASH-002 | Are tests with "Not enough data" left out of the top 10? | TC-DASH-010 (flagged) |
| REQ-DASH-004 | What does the detail page show for a test that never failed? | TC-DASH-015 (flagged) |
| REQ-MOB-003 | What does the app show offline when nothing was ever loaded? Does saved data survive a restart? | TC-MOB-007 (flagged), 018 |
| REQ-MOB-005 | Is the sort by name case-insensitive? | TC-MOB-009 |
| REQ-MOB-007 | Are the 50 results kept the newest 50? | TC-MOB-014 |
| REQ-MOB-008 | Do 404 responses carry the CORS header too? | TC-MOB-017 (flagged) |

## Review findings

| Case | What was wrong | Action |
| --- | --- | --- |
| TC-SCORE-004, 006, 008, 009 | Expected "gets a score" or "a number, not null", which a wrong formula would also pass | Fixed: exact scores asserted, with dates pinned where needed |
| Score area | 22 of 28 cases (79%) were P1, against "more than half, look again" in `priority.md` | Fixed: 8 moved to P2 (other-branch, all-pass, all-fail, 31 days, weight by latest run, 100%, score 1, future runs); now 48% |
| Coverage | No case for a commit whose runs straddle the 30-day edge | Added TC-SCORE-029 |
| TC-DASH-016 | "Only results from the branch are used" cannot be seen on screen | Fixed: two seeded tests, one per branch, so the filter has a visible effect |
| TC-MOB-006 | Restarted the app while offline, silently assuming saved data survives a restart | Fixed: no restart; the restart moved to new TC-MOB-018 with the assumption recorded |

## What the validator caught during design

- Five titles were rejected for starting with "Test": `Test with 4 counted results has no score`
  and `Test endpoint returns ...`. In this app "test" is the subject, not filler, so this is a
  false positive of REQ-RULE-004. The titles were reworded. Whether the rule should only reject
  "Test that ..." is a question for the rule's owner; it was not changed here. (Milestone 5 narrowed the rule to
  reject only "Test that".)
- One quote, `Access-Control-Allow-Origin: *`, was only two words. It was widened.

## Caught before the validator

The first draft of TC-SCORE-028 ("a fixed test drops from Flaky to Watch") aged every commit by the
same amount, so the ratio, and the score, did not change at all. The validator cannot check
arithmetic. It was caught by recomputing the expected values by hand while writing the case, and
now the old flipped commit leaves the 7-day window while the stable ones stay inside it
(2 / 20 = 10% → 1 / 19 = 5%).
