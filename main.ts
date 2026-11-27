// Turkey Run: Escape the Farm — make.fun hand-in entrypoint (v2).
// Copies game/ and screenshots/ from beside this file to /output (or
// $MAKEFUN_OUTPUT_DIR) and writes /output/dossier.json with the vendored
// make.fun library. Validates the scorer's gates before writing the dossier
// (game file count/size, index.html size, screenshot count/size) and prints
// a short summary with the dossier's sha256 so two runs can be compared.
// Node 22+, standard library only.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// --- Gate limits (reference/gate.json) -------------------------------------
const GAME_MAX_FILES = 993;
const GAME_MAX_BYTES = 50331648; // 48 MiB
const INDEX_MAX_BYTES = 1048576; // 1 MiB
const SHOTS_MAX = 4;
const SHOT_MAX_BYTES = 262144; // 256 KiB

function fail(msg) {
  throw new Error(`main.ts: ${msg}`);
}

// Recursively count files and bytes under a directory.
function walk(dir) {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = walk(p);
      files += sub.files;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      files += 1;
      bytes += statSync(p).size;
    }
  }
  return { files, bytes };
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// --- Validate the gates ourselves, before buildDossier runs -----------------
const gameStats = walk(join(here, 'game'));
if (gameStats.files > GAME_MAX_FILES) fail(`game/ has ${gameStats.files} files (max ${GAME_MAX_FILES})`);
if (gameStats.bytes > GAME_MAX_BYTES) fail(`game/ is ${gameStats.bytes} bytes (max ${GAME_MAX_BYTES})`);
const indexBytes = statSync(join(here, 'game', 'index.html')).size;
if (indexBytes > INDEX_MAX_BYTES) fail(`game/index.html is ${indexBytes} bytes (max ${INDEX_MAX_BYTES})`);

const shotDir = join(here, 'screenshots');
const shotNames = existsSync(shotDir)
  ? readdirSync(shotDir).filter((n) => /\.(jpe?g|png)$/i.test(n)).sort()
  : [];
if (shotNames.length === 0) fail('screenshots/ holds no image: the first is the cover');
if (shotNames.length > SHOTS_MAX) fail(`${shotNames.length} screenshots (max ${SHOTS_MAX})`);
for (const name of shotNames) {
  const size = statSync(join(shotDir, name)).size;
  if (size > SHOT_MAX_BYTES) fail(`screenshots/${name} is ${size} bytes (max ${SHOT_MAX_BYTES})`);
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files, in all, or a path under game/ over 1000 bytes).
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);

// --- Summary ----------------------------------------------------------------
const sha = createHash('sha256').update(dossier).digest('hex');
const outStats = walk(out);
console.log(`turkey-run-game-01 -> ${out}`);
console.log(`  game: ${gameStats.files} files, ${gameStats.bytes} bytes (index.html ${indexBytes} bytes)`);
console.log(`  screenshots: ${shotNames.length} (${shotNames.join(', ')})`);
console.log(`  output total: ${outStats.files} files, ${outStats.bytes} bytes`);
console.log(`  dossier.json: ${dossier.length} bytes, sha256 ${sha}`);
