// Executable architecture rules: the dependency direction is part of the design, so it's tested.
// Dependencies point inward: infrastructure/graphql -> application -> domain -> types.
import fs from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";

const SRC = path.resolve(import.meta.dirname, "../src");

// layer -> layers it may import from (besides itself)
const ALLOWED: Record<string, string[]> = {
  types: [],
  errors: ["types"],
  utils: [],
  ports: ["types"],
  domain: ["types", "errors", "utils"],
  application: ["types", "errors", "utils", "ports", "domain"],
  infrastructure: ["types", "utils", "ports"],
  graphql: ["types", "errors", "domain", "application"],
  jobs: ["application"],
  // wiring/entry points may import anything
  config: ["types"],
};

function* tsFiles(dir: string): Generator<string> {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* tsFiles(full);
    else if (entry.name.endsWith(".ts")) yield full;
  }
}
const layerOf = (file: string) => path.relative(SRC, file).split(path.sep)[0]!;

it("every layer only imports from the layers it is allowed to depend on", () => {
  const violations: string[] = [];
  for (const file of tsFiles(SRC)) {
    const layer = layerOf(file);
    if (!(layer in ALLOWED)) continue; // compositionRoot.ts, server.ts
    for (const m of fs
      .readFileSync(file, "utf8")
      .matchAll(/(?:from|import)\s+'(\.[^']+)'/g)) {
      const target = layerOf(path.resolve(path.dirname(file), m[1]!));
      if (target !== layer && !ALLOWED[layer]!.includes(target)) {
        violations.push(
          `${path.relative(SRC, file)} (${layer}) imports ${target}: ${m[1]}`,
        );
      }
    }
  }
  expect(violations).toEqual([]);
});

it("every src folder is covered by a rule (a new layer must be classified)", () => {
  const folders = fs
    .readdirSync(SRC, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name);
  expect(folders.filter((f) => !(f in ALLOWED))).toEqual([]);
});
