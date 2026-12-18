/**
 * Writes the coverage dashboard to site/index.html (REQ-SITE-001).
 *
 *   npm run site
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { buildMatrix } from "../src/lib/matrix/matrix.ts";
import { renderSite } from "../src/lib/site/render.ts";
import { TestCaseFileSchema } from "../src/lib/test-cases/schema.ts";
import { validateTestCaseFiles } from "../src/lib/test-cases/validate.ts";
import { loadCaseFiles, loadRequirements, loadSource, ROOT } from "./load.ts";

const SITE_DIR = join(ROOT, "site");

async function main(): Promise<void> {
  const [source, requirements, loaded] = await Promise.all([loadSource(), loadRequirements(), loadCaseFiles()]);
  const problems = loaded.issues.length + validateTestCaseFiles(loaded.files, requirements).length;
  if (problems > 0) throw new Error(`${problems} test case problem(s). Run npm run validate first.`);

  const cases = loaded.files.flatMap((file) => TestCaseFileSchema.parse(file.data).cases);
  const html = renderSite({ matrix: buildMatrix(requirements, cases), cases, source });
  await mkdir(SITE_DIR, { recursive: true });
  await writeFile(join(SITE_DIR, "index.html"), html);
  console.log(`Wrote site/index.html (${Math.round(html.length / 1024)} KB): ${requirements.length} requirements, ${cases.length} cases.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
