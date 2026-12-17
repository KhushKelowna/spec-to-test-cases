# Review run: ingest test cases

- **Cases:** [`test-cases/ingest.yaml`](../../test-cases/ingest.yaml), designed in the
  [ingest design run](01-ingest.md)
- **How:** a Claude Code session working from the `test-reviewer` subagent's instructions in
  [`.claude/agents/test-reviewer.md`](../../.claude/agents/test-reviewer.md). As in the design run,
  project subagents could not be started in this cloud session, so the session followed the same
  instructions itself. Locally, `/review-tests ingest` delegates to the subagent.
- **Date:** 2026-12-17

## Result

| | Before | After |
| --- | --- | --- |
| Cases | 55 | 57 |
| Flagged for a human | 8 | 9 |
| Findings | | 9 |

`npm run validate` passed after the changes.

## Findings

| Case | What was wrong | Action |
| --- | --- | --- |
| TC-INGEST-001 | Asserts a 201, which only REQ-INGEST-008 states, but traced only REQ-INGEST-001 | Fixed: added the trace |
| TC-INGEST-004 | Title did not say which project the run belongs to | Fixed: retitled |
| TC-INGEST-013 | One expected item held four facts, so a failure would not say which field was wrong | Fixed: split into four items |
| TC-INGEST-017 | "Within a few seconds" cannot be asserted | Fixed: exact bounds (not before the request, not after the response); score 80 → 90 |
| TC-INGEST-025 | "Just under 10 MB" used 10,000,000 bytes, 485,760 bytes from the assumed limit | Fixed: now limit − 1, priority P3 → P2, risk medium → high |
| TC-INGEST-042 | Five statuses in one case with a table in `testData`, labelled `equivalence-partitioning` | Fixed: technique is `decision-table`, as `test-design.md` says for tables |
| TC-INGEST-043 | Asserts response counts (REQ-INGEST-008) without tracing it | Fixed: added the trace |
| Coverage | No case for 10,000,001 bytes, the one size that tells the two meanings of "10 MB" apart | Added TC-INGEST-056, flagged |
| Coverage | No case for `Authorization: Bearer ` with an empty token | Added TC-INGEST-057 |

## Before and after: why a reviewer matters

The designer's "just under the limit" case looked fine and passed validation. It even had a
reasoned score: 10,000,000 bytes is under the limit whichever way "10 MB" is read. That is
exactly the problem. A case that passes under both readings cannot catch an off-by-one at the
real boundary, and it hides the ambiguity instead of exposing it.

**Before** (designer)

```yaml
- id: TC-INGEST-025
  title: Upload just under 10 MB is accepted
  priority: P3
  risk: medium
  steps:
    - Upload a valid JUnit report of 10,000,000 bytes
  expected:
    - The response status is 201
  confidence:
    score: 90
    rationale: -10 whichever definition of MB applies, 10,000,000 bytes is not over the limit, but the exact limit is inferred.
```

**After** (reviewer)

```yaml
- id: TC-INGEST-025
  title: Upload one byte under 10 MB is accepted
  priority: P2
  risk: high
  steps:
    - Upload a valid JUnit report padded to `testData.limitBytes` - 1 bytes
  expected:
    - The response status is 201
  testData:
    limitBytes: 10485760
  assumptions:
    - 10 MB means 10,485,760 bytes.
  confidence:
    score: 85
    rationale: -15 assumes binary megabytes.

# and a new case at the size that separates the two readings
- id: TC-INGEST-056
  title: Upload of 10,000,001 bytes is accepted only if 10 MB means 10,485,760 bytes
  confidence:
    score: 65
  review:
    status: flagged
    notes: "test-reviewer: ... Is 10 MB 10,000,000 or 10,485,760 bytes?"
```

The boundary is now tested one byte from the limit, and the open question is a flagged case a
human must answer, rather than a comfortable 90 that nobody would look at.

## Waiting on a human

The 9 flagged cases: TC-INGEST-005, 011, 014, 018, 026, 041, 044, 048 (from the design run) and
TC-INGEST-056. Their questions are in the [design run notes](01-ingest.md#spec-gaps-found) and in
each case's `review.notes`.
