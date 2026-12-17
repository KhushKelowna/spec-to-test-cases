---
name: review-tests
description: Challenge the test cases for one spec area with the test-reviewer subagent, fix weak cases and flag the rest for a human.
argument-hint: "<test case file or area, e.g. ingest.yaml or INGEST>"
arguments: [area]
disable-model-invocation: true
---

Review the test cases for `$area`.

1. Resolve `$area` to one file in `test-cases/` by file name, name without extension, or the
   file's `area`. If nothing matches, list the files and stop.
2. Note the case count and flagged count before the review.
3. Delegate the review to the `test-reviewer` subagent with the file and its spec. Do not review
   the cases yourself.
4. Run `npm run validate`. If it fails, send the errors back to the subagent, at most twice.
5. Show the user the findings table, the before and after counts, and the before/after example
   the subagent chose. List every case that is now `flagged` with its question.
6. Save the report as `docs/runs/<spec file name without .md>-review.md`.
