# Design run: ingest spec

- **Spec:** `specs/flaky-test-radar/01-ingest.md` at `62095f2` (14 requirements)
- **How:** a Claude Code session working from the `test-designer` subagent's instructions in
  [`.claude/agents/test-designer.md`](../../.claude/agents/test-designer.md). This run was in a
  cloud session where project subagents could not be started, so the session followed the same
  instructions itself. Locally, `/design-tests 01-ingest.md` delegates to the subagent.
- **Output:** [`test-cases/ingest.yaml`](../../test-cases/ingest.yaml)
- **Date:** 2026-12-17

## Result

55 cases: 25 P1, 24 P2, 6 P3. 8 are flagged for human review (confidence below 70).
`npm run validate` passed after two fix rounds (see below).

| Requirement | Cases | | Requirement | Cases |
| --- | --- | --- | --- | --- |
| REQ-INGEST-001 | 7 | | REQ-INGEST-008 | 1 |
| REQ-INGEST-002 | 7 | | REQ-INGEST-010 | 4 |
| REQ-INGEST-003 | 6 | | REQ-INGEST-011 | 5 |
| REQ-INGEST-004 | 4 | | REQ-INGEST-012 | 3 |
| REQ-INGEST-005 | 4 | | REQ-INGEST-013 | 4 |
| REQ-INGEST-006 | 3 | | REQ-INGEST-014 | 3 |
| REQ-INGEST-007 | 2 | | REQ-INGEST-015 | 4 |

Counts include cases that trace more than one requirement. P1 is 45% of cases, above the
"roughly a quarter" guide in `priority.md`, because most of the ingest area is a risk hot spot
(tokens, parsing, re-uploads). It stays under the "more than half" warning.

## Spec gaps found

Each of these is a question for the product owner. The flagged cases depend on the answers.

| Requirement | Question | Cases |
| --- | --- | --- |
| REQ-INGEST-001 | What does a malformed `Authorization` header (wrong scheme, no token) return? 401 like a missing token? | TC-INGEST-005 |
| REQ-INGEST-002 | Are media type parameters such as `; charset=utf-8` ignored when choosing the format? What does a request with no `Content-Type` return? | TC-INGEST-011, 012 |
| REQ-INGEST-003 | What status does a missing `commit`, `branch` or `runUrl` return? The spec says they are required but not how a missing one is answered. | TC-INGEST-014, 015, 016 |
| REQ-INGEST-003 | Is a `startedAt` that is not ISO 8601 rejected, or does it fall back to the upload time? | TC-INGEST-018 |
| REQ-INGEST-005 | Is 10 MB 10,000,000 or 10,485,760 bytes? Is the token checked before the size? | TC-INGEST-023, 024, 026 |
| REQ-INGEST-010 | Is ` › ` also placed between the file path and the first describe title? Is the path relative to the Playwright config? | TC-INGEST-035 |
| REQ-INGEST-011 | A testcase with both `<skipped>` and `<failure>`: which outcome wins? | TC-INGEST-041 |
| REQ-INGEST-012 | What happens to a Playwright attempt with a status not in the list? | TC-INGEST-044 |
| REQ-INGEST-013 | Is a cut message marked (for example with `…`)? Are the 2,000 characters Unicode characters or bytes? | TC-INGEST-046, 048 |
| REQ-INGEST-015 | How is a refused token reported, and by which command? | TC-INGEST-053, 054, 055 |

## What the validator caught during the run

1. Two steps contained JSON such as `{"hello": "world"}` unquoted, which YAML read as a map. The
   validator reported a YAML error with the line number; the steps are now quoted.
2. Four cases used level `integration`, which is not in the format. They are now `e2e`.
3. One trace quoted `otherwise passed`, only two words. The quote was widened, and the first
   widened quote did not match the spec text (`<skipped>` had been dropped), so it was caught a
   second time before it passed.
