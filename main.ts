// Terrace of Four Seasons — the hand-in program (Node 22, standard
// library only). It copies this repository's game/ and screenshots/
// beside it into /output (or $MAKEFUN_OUTPUT_DIR outside the grader)
// and writes /output/dossier.json with buildDossier from the vendored
// make.fun library, so the judge can read the game. It writes nothing
// else, reads nothing from the network, and the two runs the grader
// performs produce the same bytes, because every file it copies is
// already fixed in the repository.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, as the kit's reference/gate.json states them: the
// dossier text is capped at 160 KiB, at most 4 screenshots of 256 KiB
// each, and game/ holds at most 993 entries and 48 MiB, with no path
// over 1000 bytes. buildDossier enforces them; this program reports
// them plainly when it refuses.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written — buildDossier refused this entry.`);
  console.error(`  ${err.message}`);
  console.error(explainRefusal(outDir));
  process.exitCode = 1;
}

/**
 * A plain-language account of what the entry breaks, gathered by walking
 * game/ and screenshots/ the same way buildDossier walks them. It only
 * reads directory listings and file sizes, and it runs after the refusal,
 * so it never changes what buildDossier decided.
 */
function explainRefusal(outDir: string): string {
  const lines: string[] = [];
  const gameDir = join(outDir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (dir: string, rel: string) => {
    let listing;
    try {
      listing = readdirSync(dir, { withFileTypes: true });
    } catch {
      lines.push(`  game/${rel} cannot be read`);
      return;
    }
    for (const entry of listing) {
      entries += 1;
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (entry.isDirectory()) walk(join(dir, entry.name), path);
      else if (entry.isFile()) bytes += lstatSync(join(dir, entry.name)).size;
      else lines.push(`  game/${path} is not a plain file`);
      if (Buffer.byteLength(path) > 1000) lines.push(`  game/${path} is a path over 1000 bytes`);
    }
  };
  walk(gameDir, '');
  if (entries > 993) lines.push(`  game/ holds ${entries} entries (max 993)`);
  if (bytes > 50331648) lines.push(`  game/ comes to ${bytes} bytes (max 50331648)`);
  if (!existsSync(join(gameDir, 'index.html'))) lines.push('  game/index.html is missing');
  const shotsDir = join(outDir, 'screenshots');
  if (!existsSync(shotsDir)) {
    lines.push('  screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) lines.push('  screenshots/ holds no image');
    if (shots.length > 4) lines.push(`  screenshots/ holds ${shots.length} files (max 4)`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) lines.push(`  screenshots/${name} is ${size} bytes (max 262144)`);
    }
  }
  return lines.length > 0 ? lines.join('\n') : '  (no further detail — see buildDossier’s message above)';
}
