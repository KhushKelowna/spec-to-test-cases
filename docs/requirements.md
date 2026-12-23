# Requirements for this repo

What the tooling in this repo must do. The requirements of the app under test live in
[`specs/flaky-test-radar/`](../specs/flaky-test-radar/) and are not edited here.

Every requirement has an ID such as `REQ-FMT-003`. Tests reference these IDs in their names.

## Reading specs (`REQ-SPEC`)

- **REQ-SPEC-001:** A requirement is a Markdown list item that starts with a bold ID and a colon,
  for example `- **REQ-INGEST-001:** A CI job can upload...`. The text runs until the next list
  item, heading or blank line, so a requirement can wrap over several lines.
- **REQ-SPEC-002:** Each parsed requirement keeps its ID, area (the part between `REQ-` and the
  number), text, spec file, line number and the heading it sits under.
- **REQ-SPEC-003:** A requirement whose text starts with `**Withdrawn**` is parsed and marked
  withdrawn. Its ID stays reserved.
- **REQ-SPEC-004:** The same ID appearing twice across the specs is an error that names both
  places.
- **REQ-SPEC-005:** The specs index (`specs/<app>/README.md`) lists the spec files as relative
  Markdown links. The sync script reads it to know which files to fetch.
- **REQ-SPEC-006:** `npm run specs:sync -- <commit>` downloads the specs of the app under test at
  that exact commit and records the repo and commit in `specs/<app>/SOURCE.json`. Test cases are
  always designed against a pinned commit, never a moving branch.

## Test case format (`REQ-FMT`)

The format itself is described in [test-case-format.md](test-case-format.md).

- **REQ-FMT-001:** Test cases live in `test-cases/*.yaml`, one file per spec area. Every file is
  checked against the schema, and each problem is reported with the file and the path inside it.
- **REQ-FMT-002:** A case ID has the form `TC-<AREA>-<NNN>`, where `<AREA>` is the file's `area`
  and `<NNN>` is three or more digits. Case IDs are unique across all files.
- **REQ-FMT-003:** Every case traces to at least one requirement, and every traced requirement ID
  exists in the pinned specs.
- **REQ-FMT-004:** Every trace quotes the requirement it covers. The quote must appear in that
  requirement's text, ignoring Markdown emphasis, code marks, case and runs of whitespace, and it
  must be at least three words long. This is what ties a case to a specific line instead of a
  whole requirement.
- **REQ-FMT-005:** Tracing a withdrawn requirement is an error.
- **REQ-FMT-006:** Confidence is a whole number from 0 to 100 with a written rationale.
- **REQ-FMT-007:** A case can only trace requirements from its own file's area, unless the trace
  is to a `REQ-GEN` requirement, which applies to the whole app.
- **REQ-FMT-008:** The example in [test-case-format.md](test-case-format.md) is a valid case file
  with every text value in double quotes, because Claude copies its style. Unquoted text with a
  colon in it does not parse as text.

## Validator (`REQ-VAL`)

- **REQ-VAL-001:** `npm run validate` checks every test case file against the pinned specs and
  prints one line per problem as `file: case-id: message`.
- **REQ-VAL-002:** The validator exits with code 1 if there is any problem, and 0 otherwise. It
  ends with a one-line summary of files, cases and problems.
- **REQ-VAL-003:** CI runs the validator on every pull request, so a broken trace cannot merge.

## Rule checks (`REQ-RULE`)

The rule files in [`.claude/rules/`](../.claude/rules/) guide Claude when it designs cases. The
parts that can be checked mechanically are enforced by the validator, so a rule cannot be
quietly ignored.

- **REQ-RULE-001:** A case with a confidence score below 70 must not have review status
  `draft`. The designer sets it to `flagged`; a human later sets `approved` or `rejected`.
- **REQ-RULE-002:** A case with one or more `assumptions` cannot have a confidence score above 85.
- **REQ-RULE-003:** A case with risk `high` cannot have priority `P3`.
- **REQ-RULE-004:** A title is at most 100 characters, does not start with `Verify`, `Check`,
  `Ensure`, `Validate` or `Test that`, and does not contain the word `should`. Case is ignored.
  A title may start with "Test" as a noun, such as "Test with 4 results has no score", because in
  this app a test is often the subject.
- **REQ-RULE-005:** The confidence band is `high` for 90 to 100, `medium` for 70 to 89 and `low`
  for 0 to 69.

## Traceability matrix (`REQ-MTX`)

- **REQ-MTX-001:** The matrix has one row per requirement in the pinned specs, in spec order. Each
  row shows the requirement ID, its spec file, the IDs of the cases that trace it, and how many of
  those are flagged.
- **REQ-MTX-002:** Each row has a status: `withdrawn` for a withdrawn requirement, `uncovered`
  when no case traces it, `needs review` when every case that traces it is flagged, and
  `covered` otherwise. Rejected cases do not count, so a requirement traced only by rejected cases
  is `uncovered`.
- **REQ-MTX-003:** A summary counts requirements by status, and cases by review status and by
  confidence band (REQ-RULE-005). Rejected cases are counted but excluded from the bands.
- **REQ-MTX-004:** `npm run matrix` writes the matrix as Markdown to `docs/traceability.md`: the
  summary, then one table per spec file. Uncovered and needs-review rows are easy to spot.
- **REQ-MTX-005:** `npm run matrix -- --check` exits with code 1 if `docs/traceability.md` is not
  what the current specs and cases produce. CI runs it, so the committed matrix is never stale.

## Coverage dashboard (`REQ-SITE`)

- **REQ-SITE-001:** `npm run site` writes a single self-contained page to `site/index.html`, with
  its CSS and script inline and no requests to other hosts. The `site/` folder is not committed.
- **REQ-SITE-002:** The page header shows the pinned source and the totals from the matrix
  summary (REQ-MTX-003): requirements by status, cases, flagged and approved cases, and cases per
  confidence band.
- **REQ-SITE-003:** The page has one section per spec file. Each requirement is a row with the
  requirement on the left (ID, status and text) and the cases that trace it on the right. Each
  case shows its ID, title, technique, level, priority, risk, confidence score and band, review
  status, and the quote it traces.
- **REQ-SITE-004:** Requirements that are uncovered or need review are visually distinct, and a
  filter shows only those. Without JavaScript the page still shows every row.
- **REQ-SITE-005:** All text that comes from specs or test cases is HTML-escaped.
- **REQ-SITE-006:** Every interactive element has a stable `data-testid`, and every requirement
  row and case card has one built from its ID, such as `req-REQ-INGEST-001` and
  `case-TC-INGEST-001`.
- **REQ-SITE-007:** A workflow builds the page on every push to `main` and publishes it to GitHub
  Pages. It runs the validator first, so a broken case is never published.
