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

## Validator (`REQ-VAL`)

- **REQ-VAL-001:** `npm run validate` checks every test case file against the pinned specs and
  prints one line per problem as `file: case-id: message`.
- **REQ-VAL-002:** The validator exits with code 1 if there is any problem, and 0 otherwise. It
  ends with a one-line summary of files, cases and problems.
- **REQ-VAL-003:** CI runs the validator on every pull request, so a broken trace cannot merge.
