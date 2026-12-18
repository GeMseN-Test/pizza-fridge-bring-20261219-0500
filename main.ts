// Update entry for "Bring the most people to the bounties you make on
// make.fun" (19 Dec 2026, 05:00 WIB refresh).
//
// The house reads BOUNTY.json from the program's output directory, not
// from the repository. So this program does two jobs, in order:
//   1. validate BOUNTY.json strictly, and
//   2. copy it, byte for byte, into MAKEFUN_OUTPUT_DIR.
// A version that only reads and logs the file leaves the output empty
// and the counted entrants come back as zero.

import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? ".";

const sourcePath = join(botDir, "BOUNTY.json");
if (!existsSync(sourcePath)) {
  throw new Error(`BOUNTY.json is missing from the bot dir: ${sourcePath}`);
}

const rawText = readFileSync(sourcePath, "utf8");
const parsed: unknown = JSON.parse(rawText);

if (typeof parsed !== "object" || parsed === null || !("bounties" in parsed)) {
  throw new Error('BOUNTY.json must be an object like {"bounties":[...]}');
}

const bounties = (parsed as { bounties: unknown }).bounties;
if (!Array.isArray(bounties) || bounties.length !== 2) {
  throw new Error("expected exactly two sponsor bounties: Pizza and Fridge");
}

const seen = new Set<string>();
for (const item of bounties) {
  if (typeof item !== "string") {
    throw new Error("each bounty must be a string URL");
  }
  const url = new URL(item);
  if (url.protocol !== "https:" || url.hostname !== "make.fun") {
    throw new Error(`bounty URL must live on https://make.fun : ${item}`);
  }
  if (!/^\/bounty\/[^/]+$/.test(url.pathname)) {
    throw new Error(`bounty URL must be /bounty/<one slug> : ${item}`);
  }
  if (url.search !== "" || url.hash !== "") {
    throw new Error(`bounty URL must not carry a query or fragment: ${item}`);
  }
  if (seen.has(item)) {
    throw new Error(`the same bounty is listed twice: ${item}`);
  }
  seen.add(item);
}

// Create the output folder if the grader has not, then copy. The output
// folder belongs to the grader, so never chmod it: that fails with
// EPERM and kills an otherwise good run.
mkdirSync(outputDir, { recursive: true });
const destinationPath = join(outputDir, "BOUNTY.json");
copyFileSync(sourcePath, destinationPath);

if (readFileSync(destinationPath, "utf8") !== rawText) {
  throw new Error("the copied BOUNTY.json differs from the source");
}

console.log(`ok: ${bounties.length} bounties checked and copied to ${destinationPath}`);
for (const item of bounties) {
  console.log(` - ${item}`);
}
