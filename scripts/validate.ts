/**
 * Checks every test case file against the pinned specs (REQ-VAL-001, REQ-VAL-002).
 *
 *   npm run validate
 */
import { findDuplicateIds } from "../src/lib/specs/parse-spec.ts";
import { summarize } from "../src/lib/test-cases/report.ts";
import { formatIssue, validateTestCaseFiles, type Issue, type TestCaseFileInput } from "../src/lib/test-cases/validate.ts";
import { loadCaseFiles, loadRequirements } from "./load.ts";

function countCases(file: TestCaseFileInput): number {
  const data = file.data as { cases?: unknown } | null;
  return Array.isArray(data?.cases) ? data.cases.length : 0;
}

async function main(): Promise<void> {
  const requirements = await loadRequirements();
  const loaded = await loadCaseFiles();
  const issues: Issue[] = [
    ...findDuplicateIds(requirements).map((message) => ({ file: "specs", message })),
    ...loaded.issues,
    ...validateTestCaseFiles(loaded.files, requirements),
  ];

  for (const issue of issues) console.error(formatIssue(issue));
  const cases = loaded.files.reduce((sum, file) => sum + countCases(file), 0);
  console.log(summarize({ files: loaded.count, cases, problems: issues.length }));
  process.exitCode = issues.length > 0 ? 1 : 0;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
