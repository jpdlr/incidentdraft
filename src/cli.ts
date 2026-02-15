#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { createIncidentDraft, toMarkdown } from "./draft.js";
import { IncidentInput } from "./types.js";

function usage(): string {
  return "incidentdraft generate --input incident.json --out incident.md";
}

function parseArg(args: string[], name: string): string | undefined {
  const idx = args.indexOf(name);
  return idx >= 0 ? args[idx + 1] : undefined;
}

function main(): void {
  const args = process.argv.slice(2);
  if (args[0] !== "generate") {
    console.error(usage());
    process.exitCode = 1;
    return;
  }

  const inputPath = parseArg(args, "--input");
  const outPath = parseArg(args, "--out");

  if (!inputPath || !outPath) {
    console.error(usage());
    process.exitCode = 1;
    return;
  }

  const raw = readFileSync(inputPath, "utf8");
  const input = JSON.parse(raw) as IncidentInput;
  const draft = createIncidentDraft(input);
  const markdown = toMarkdown(draft);
  writeFileSync(outPath, markdown, "utf8");
  console.log(`Wrote incident draft: ${outPath}`);
}

main();
