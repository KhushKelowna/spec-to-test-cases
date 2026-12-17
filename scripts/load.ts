/** Shared file loading for the CLI scripts. Pure logic lives in src/lib/. */
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { parseSpec, parseSpecIndex, type Requirement } from "../src/lib/specs/parse-spec.ts";
import { parseSpecSource, type SpecSource } from "../src/lib/specs/source.ts";
import { parseTestCaseYaml } from "../src/lib/test-cases/report.ts";
import type { Issue, TestCaseFileInput } from "../src/lib/test-cases/validate.ts";

export const ROOT = join(import.meta.dirname, "..");
export const SPECS_DIR = join(ROOT, "specs", "flaky-test-radar");
export const CASES_DIR = join(ROOT, "test-cases");

export async function loadSource(): Promise<SpecSource> {
  return parseSpecSource(JSON.parse(await readFile(join(SPECS_DIR, "SOURCE.json"), "utf8")));
}

export async function loadRequirements(): Promise<Requirement[]> {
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

export async function loadCaseFiles(): Promise<{ files: TestCaseFileInput[]; issues: Issue[]; count: number }> {
  const files: TestCaseFileInput[] = [];
  const issues: Issue[] = [];
  const paths = await listCaseFiles();
  for (const path of paths) {
    const result = parseTestCaseYaml(await readFile(path, "utf8"), relative(ROOT, path));
    if (result.ok) files.push(result.file);
    else issues.push(result.issue);
  }
  return { files, issues, count: paths.length };
}
