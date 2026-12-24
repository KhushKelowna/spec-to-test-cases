# Design and review run: seven requirements added after the first runs

- **Specs:** pinned at `12a717a` (was `62095f2`). Seven requirements had no test case: REQ-INGEST-016,
  REQ-INGEST-017, REQ-DASH-009, REQ-DASH-010, REQ-DASH-011, REQ-DASH-012 and REQ-MOB-009.
- **How:** a Claude Code session working from the `test-designer` instructions, then the
  `test-reviewer` instructions, one after the other, as in the earlier runs.
- **Date:** 2026-12-23

## Result

| File | New requirements | New cases after design | After review | Flagged |
| --- | --- | --- | --- | --- |
| [ingest.yaml](../../test-cases/ingest.yaml) | REQ-INGEST-016, 017 | 15 | 17 | 0 |
| [dashboard.yaml](../../test-cases/dashboard.yaml) | REQ-DASH-009 to 012 | 12 | 12 | 0 |
| [mobile.yaml](../../test-cases/mobile.yaml) | REQ-MOB-009 | 2 | 2 | 0 |

Two existing cases changed. TC-MOB-009 assumed that sorting ignores case; REQ-MOB-009 now says so,
so the assumption is gone and the score went from 75 to 100. TC-MOB-010 quoted a sentence of
REQ-MOB-006 that was reworded; its quote is shorter and its expected results did not change.

## Spec gaps found

| Requirement | Question | Cases |
| --- | --- | --- |
| REQ-INGEST-016 | Is a JUnit report with `&#0;` accepted with the NUL removed, or invalid XML and rejected? | TC-INGEST-074 |
| REQ-INGEST-016 | Are hexadecimal references (`&#xE9;`) decoded like the decimal examples? | TC-INGEST-060 |
| REQ-INGEST-017 | Is a time finer than a millisecond rounded or cut off? | TC-INGEST-066 |
| REQ-DASH-010 | Which areas scroll sideways, and at what window width must they be usable? | TC-DASH-027, 028 |
| REQ-DASH-011 | Does a problem that is already on the page count against a pull request? | TC-DASH-031 |
| REQ-DASH-012 | Does "first by name" ignore case, as REQ-MOB-009 says for sorting? | TC-DASH-025, 026 |

## Review findings

| Case | What was wrong | Action |
| --- | --- | --- |
| TC-INGEST-063 | Asserts a 201, which only REQ-INGEST-008 states | Fixed: added the trace |
| TC-INGEST-069 | Asserts the outcome is still passed, which only REQ-INGEST-011 states | Fixed: added the trace |
| TC-INGEST-066 | The title was longer than it needed to be | Fixed: retitled |
| TC-DASH-027, 028 | Asked for the focus on the scrolling area itself. The spec says "reached", and an area with a link inside is reached through the link | Fixed: the focus may be on the area or inside it |
| Coverage | NUL was checked in a message only, but a test's name is also its identity | Added TC-INGEST-073 |
| Coverage | Nothing where decoding and NUL removal meet | Added TC-INGEST-074 |

## New wording in older requirements

Eight older requirements gained new wording between the two pins. Their existing cases still held, so
the matrix showed them as covered, but no case checked the new part. A second pass on the same day
added 15 cases for it, none flagged:

| Requirement | New wording | Cases |
| --- | --- | --- |
| REQ-GEN-001 | Refreshing the demo data keeps each demo test's address | TC-GEN-008 |
| REQ-INGEST-003 | `runUrl` must be an `http` or `https` address | TC-INGEST-075, 076 |
| REQ-INGEST-005 | A report within the limit is stored however many tests it holds | TC-INGEST-077 |
| REQ-INGEST-006 | Uploads of the same run that arrive at the same time | TC-INGEST-078 |
| REQ-INGEST-010 | The Playwright project is added to the name when a report has several | TC-INGEST-079 to 081 |
| REQ-INGEST-013 | Terminal colour codes are removed | TC-INGEST-082 to 084 |
| REQ-MOB-006 | All tests that ran in the scoring window are returned, however many | TC-MOB-021, 022 |
| REQ-DASH-007 | Contrast in dark mode and inside charts | TC-DASH-032, 033 |

Spec questions from this pass:

| Requirement | Question | Cases |
| --- | --- | --- |
| REQ-INGEST-003 | Which status does a run URL that is not `http` or `https` return? | TC-INGEST-075 |
| REQ-INGEST-006 | Does every upload of a simultaneous group return 201? | TC-INGEST-078 |
| REQ-INGEST-013 | Are old messages cleaned in the database, or when they are read? | TC-INGEST-084 |

The review changed one case: TC-DASH-033 checked a chart with two days only, which leaves out the
labelled value that a chart with one day has. It now checks both.
