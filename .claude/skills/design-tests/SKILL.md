---
name: design-tests
description: Design traced test cases with confidence scores for one spec of the app under test, using the test-designer subagent.
argument-hint: "<spec file or area, e.g. 01-ingest.md or INGEST> [design screenshot path]"
arguments: [spec, screenshot]
disable-model-invocation: true
---

Design test cases for the spec `$spec`.

1. Resolve `$spec` to one file in `specs/flaky-test-radar/`. Accept a file name (`01-ingest.md`),
   a name without the number (`ingest`) or an area (`INGEST`, matching the requirement IDs in the
   file). If nothing matches, or more than one file does, list the spec files and stop.
2. Delegate the design to the `test-designer` subagent. Pass it the resolved spec file and, if
   given, the screenshot path `$screenshot`. Do not design the cases yourself.
3. When it returns, run `npm run validate` yourself. If it fails, send the errors back to the
   `test-designer` subagent to fix, at most twice. Then stop and show the remaining errors.
4. Show the user:
   - The file written and the case count, with how many are flagged for human review.
   - The flagged cases as a table: ID, title, confidence and the main reason.
   - The spec gaps the subagent found, as questions for the product owner.
5. Remind the user that every case is `draft` or `flagged` until a human reviews it, and that the
   `test-reviewer` subagent can challenge the cases first.
