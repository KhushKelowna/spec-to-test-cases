import { z } from "zod";

/** Where the specs of the app under test come from (REQ-SPEC-006). */
export const SpecSourceSchema = z.strictObject({
  repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/, "repo must be owner/name"),
  commit: z.string().regex(/^[0-9a-f]{40}$/, "commit must be a full 40-character lower-case SHA"),
  path: z
    .string()
    .regex(/^[\w-]+(\/[\w-]+)*$/, "path must be a folder inside the repo, without .. or a leading /"),
});

export type SpecSource = z.infer<typeof SpecSourceSchema>;

export function parseSpecSource(input: unknown): SpecSource {
  const result = SpecSourceSchema.safeParse(input);
  if (!result.success) {
    throw new Error(`Invalid spec source: ${result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
  }
  return result.data;
}

export function rawFileUrl(source: SpecSource, file: string): string {
  return `https://raw.githubusercontent.com/${source.repo}/${source.commit}/${source.path}/${file}`;
}
