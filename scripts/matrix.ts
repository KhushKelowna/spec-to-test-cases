/**
 * Writes the traceability matrix to docs/traceability.md (REQ-MTX-004).
 *
 *   npm run matrix              write the file
 *   npm run matrix -- --check   exit 1 if the file is out of date (REQ-MTX-005)
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { buildMatrix, renderMatrixMarkdown } from "../src/lib/matrix/matrix.ts";
import { TestCaseFileSchema } from "../src/lib/test-cases/schema.ts";
import { validateTestCaseFiles } from "../src/lib/test-cases/validate.ts";
import { loadCaseFiles, loadRequirements, loadSource, ROOT } from "./load.ts";

const OUTPUT = join(ROOT, "docs", "traceability.md");

async function main(): Promise<void> {
  const check = process.argv.includes("--check");
  const [source, requirements, loaded] = await Promise.all([loadSource(), loadRequirements(), loadCaseFiles()]);
  const problems = loaded.issues.length + validateTestCaseFiles(loaded.files, requirements).length;
  if (problems > 0) throw new Error(`${problems} test case problem(s). Run npm run validate first.`);

  const cases = loaded.files.flatMap((file) => TestCaseFileSchema.parse(file.data).cases);
  const markdown = renderMatrixMarkdown(buildMatrix(requirements, cases), source);

  if (check) {
    const current = await readFile(OUTPUT, "utf8").catch(() => "");
    if (current !== markdown) {
      console.error("docs/traceability.md is out of date. Run npm run matrix and commit the result.");
      process.exitCode = 1;
      return;
    }
    console.log("docs/traceability.md is up to date.");
    return;
  }
  await writeFile(OUTPUT, markdown);
  console.log(`Wrote docs/traceability.md: ${requirements.length} requirements, ${cases.length} cases.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
