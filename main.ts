// The Clockwork Savanna — entry program for best-open-world-game-20261224-0000.
//
// The game itself is the static site in game/ (index.html plus ES modules under
// game/js/, canvas-drawn, no assets, no network). This program hands it in:
// it copies game/ and screenshots/ beside this file into the output directory
// (MAKEFUN_OUTPUT_DIR locally, /output in the grader) and writes dossier.json
// with the vendored make.fun library, under the scorer's caps. Running it
// twice produces byte-identical output: nothing here reads a clock or a
// random source, and the copy is a plain recursive file copy.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// QC pass (separate session from the builder): giraffe redraw, beast/town screenshot staging.
// Submit pass (kim approved 24 Dec): verified dossier caps, screenshots, and offline game tree before bundling.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps from the bounty brief: dossier text 160 KiB, at most 4 screenshots of
// 256 KiB each, game tree at most 993 files / 48 MiB, paths at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`clockwork-savanna: game + screenshots copied to ${out}, dossier.json ${dossier.length} bytes`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`clockwork-savanna: dossier refused: ${err.message}`);
  process.exitCode = 1;
}
