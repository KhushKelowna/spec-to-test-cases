# spec-to-test-cases

AI test design with Claude Code. Claude reads the requirements of an app under test, drafts test
cases traced to specific requirement lines with a confidence score, and a reviewer challenges
them. A human reviews only the low-confidence cases. The app under test is
[Flaky Test Radar](https://github.com/KhushKelowna/flaky-test-radar).

## Source of truth

- `specs/flaky-test-radar/` is a copy of the app's specs at the commit in `SOURCE.json`.
  Never edit these files by hand. Change the app's repo, then run `npm run specs:sync -- <sha>`.
- `docs/requirements.md` holds this repo's own requirements (`REQ-SPEC`, `REQ-FMT`, `REQ-VAL`, `REQ-RULE`).
  Update it first when tooling behaviour changes, and reference the IDs in test names, e.g.
  `it("REQ-FMT-004: rejects a quote that is not in the requirement text")`.
- `docs/test-case-format.md` defines the test case YAML. Cases live in `test-cases/`.

## Designing test cases

- Follow the rule files in `.claude/rules/` (test design, naming, priority, risk, confidence).
  They load when you work in `test-cases/`; read them first if they are not in context.
- Every case traces to a requirement with a verbatim quote of the line it covers. Never trace a
  case to a requirement the spec does not support, and never invent behaviour the spec does not
  state. When the spec is unclear, write the case anyway, record the gap under `assumptions`, and
  lower the confidence score.
- New cases start with `review.status: draft`. Only a human sets `approved`.
- Run `npm run validate` after every change to `test-cases/`.

## Stack

- TypeScript (strict, ES modules, run with `tsx`), Vitest, ESLint, `yaml`, `zod`. Node 22+.
- Pure logic goes in `src/lib/` with no file or network access, and every exported function there
  gets unit tests, written first. Scripts in `scripts/` do the I/O and stay thin.
- No `any`. Validate all external input (YAML files, spec files, CLI arguments) at the boundary.

## Commands

- `npm run lint` / `npm run typecheck` / `npm test` / `npm run validate`
- `npm run specs:sync [-- <commit-sha>]` re-downloads the pinned specs.
- Run lint, typecheck, tests and validate before every commit. CI runs all of them.
- Never merge with CI red or still running.

## Git workflow

- One milestone per branch and PR. Small commits with Conventional Commit messages
  (`feat:`, `fix:`, `test:`, `docs:`, `chore:`, `ci:`).
- Keep the `Co-Authored-By: Claude` trailer on commits Claude wrote.
- PR descriptions list the requirement IDs covered and how the change was verified.

## Where Claude should ask instead of guessing

- Changes to the confidence rubric or the priority and risk rules once they exist.
- New dependencies beyond the stack above.
- Anything that would put real company data, tickets or employer test cases in this repo.
  Everything here is public and synthetic.
