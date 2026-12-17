/**
 * Downloads the specs of the app under test at a pinned commit (REQ-SPEC-006).
 *
 *   npm run specs:sync               re-fetch at the commit in SOURCE.json
 *   npm run specs:sync -- <sha>      move the pin to another commit
 */
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { findDuplicateIds, parseSpec, parseSpecIndex } from "../src/lib/specs/parse-spec.ts";
import { parseSpecSource, rawFileUrl, type SpecSource } from "../src/lib/specs/source.ts";

const SPECS_DIR = join(import.meta.dirname, "..", "specs", "flaky-test-radar");
const SOURCE_FILE = join(SPECS_DIR, "SOURCE.json");
const INDEX_FILE = "README.md";

async function fetchText(source: SpecSource, file: string): Promise<string> {
  const url = rawFileUrl(source, file);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`GET ${url} returned ${response.status}`);
  return response.text();
}

async function main(): Promise<void> {
  const current = parseSpecSource(JSON.parse(await readFile(SOURCE_FILE, "utf8")));
  const commit = process.argv[2] ?? current.commit;
  const source = parseSpecSource({ ...current, commit });

  const index = await fetchText(source, INDEX_FILE);
  const files = parseSpecIndex(index);
  if (files.length === 0) throw new Error(`${INDEX_FILE} links no spec files`);

  const contents = new Map<string, string>([[INDEX_FILE, index]]);
  for (const file of files) contents.set(file, await fetchText(source, file));

  const requirements = files.flatMap((file) => parseSpec(contents.get(file) ?? "", file));
  const duplicates = findDuplicateIds(requirements);
  if (duplicates.length > 0) throw new Error(duplicates.join("\n"));

  for (const name of await readdir(SPECS_DIR)) {
    if (name.endsWith(".md")) await rm(join(SPECS_DIR, name));
  }
  await mkdir(SPECS_DIR, { recursive: true });
  for (const [file, text] of contents) await writeFile(join(SPECS_DIR, file), text);
  await writeFile(SOURCE_FILE, `${JSON.stringify(source, null, 2)}\n`);

  console.log(`Synced ${files.length} spec files with ${requirements.length} requirements from ${source.repo}@${source.commit.slice(0, 7)}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
