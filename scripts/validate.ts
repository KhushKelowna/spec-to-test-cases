/**
 * Checks every test case file against the pinned specs (REQ-VAL-001, REQ-VAL-002).
 *
 *   npm run validate
 */
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { findDuplicateIds, parseSpec, parseSpecIndex } from "../src/lib/specs/parse-spec.ts";
import { parseTestCaseYaml, summarize } from "../src/lib/test-cases/report.ts";
import { formatIssue, validateTestCaseFiles, type Issue, type TestCaseFileInput } from "../src/lib/test-cases/validate.ts";

const ROOT = join(import.meta.dirname, "..");
const SPECS_DIR = join(ROOT, "specs", "flaky-test-radar");
const CASES_DIR = join(ROOT, "test-cases");

async function loadRequirements() {
  const index = await readFile(join(SPECS_DIR, "README.md"), "utf8");
  const files = parseSpecIndex(index);
  const texts = await Promise.all(files.map((file) => readFile(join(SPECS_DIR, file), "utf8")));
  return files.flatMap((file, i) => parseSpec(texts[i] ?? "", file));
}

async function listCaseFiles(): Promise<string[]> {
  try {
    const names = await readdir(CASES_DIR);
    return names.filter((name) => /\.ya?ml$/.test(name)).sort().map((name) => join(CASES_DIR, name));
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

function countCases(file: TestCaseFileInput): number {
  const data = file.data as { cases?: unknown } | null;
  return Array.isArray(data?.cases) ? data.cases.length : 0;
}

async function main(): Promise<void> {
  const requirements = await loadRequirements();
  const issues: Issue[] = findDuplicateIds(requirements).map((message) => ({ file: "specs", message }));

  const parsed: TestCaseFileInput[] = [];
  const paths = await listCaseFiles();
  for (const path of paths) {
    const result = parseTestCaseYaml(await readFile(path, "utf8"), relative(ROOT, path));
    if (result.ok) parsed.push(result.file);
    else issues.push(result.issue);
  }
  issues.push(...validateTestCaseFiles(parsed, requirements));

  for (const issue of issues) console.error(formatIssue(issue));
  const cases = parsed.reduce((sum, file) => sum + countCases(file), 0);
  console.log(summarize({ files: paths.length, cases, problems: issues.length }));
  process.exitCode = issues.length > 0 ? 1 : 0;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
