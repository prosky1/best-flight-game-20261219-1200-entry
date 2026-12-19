// EMBERLINE — hand-in program for the best-flight-game bounty.
//
// Copies the playable game/ tree and the screenshots/ renders from this
// repository into the output directory, then writes dossier.json there with
// the kit library. Node 22 standard library only, no network, and fully
// deterministic: sorted traversal, no timestamps, no randomness, so two
// runs over the same repository write byte-identical output.

import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const GAME_TITLE = 'EMBERLINE';

// Dossier caps for this bounty: 160 KiB of source text, at most four
// screenshots of 256 KiB each, and the game tree bounds the gate applies.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

interface CopyTally {
  files: number;
  bytes: number;
}

// The grader hands the program /output; MAKEFUN_OUTPUT_DIR stands in for it
// when the entry is run by hand outside the grader.
function resolveOutputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  return fromEnv && fromEnv.length > 0 ? fromEnv : '/output';
}

// The repository root is the directory holding this file. When main.ts is
// run from a scratch copy elsewhere, fall back to the working directory if
// that is where game/ actually lives.
function resolveRepoRoot(): string {
  const besideThisFile = dirname(fileURLToPath(import.meta.url));
  if (existsSync(join(besideThisFile, 'game'))) return besideThisFile;
  if (existsSync(join(process.cwd(), 'game'))) return process.cwd();
  return besideThisFile;
}

// Fail loudly and early: a missing tree must never produce a half hand-in.
function requireDirectory(path: string, label: string): void {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    throw new Error(`${GAME_TITLE}: ${label} directory is missing: ${path}`);
  }
}

// Pre-flight checks mirroring the gate's shape rules, so a malformed entry
// is refused here with a readable reason instead of at grading time.
function validateEntryShape(repoRoot: string): number {
  requireDirectory(join(repoRoot, 'game'), 'game/');
  requireDirectory(join(repoRoot, 'screenshots'), 'screenshots/');

  const indexPage = join(repoRoot, 'game', 'index.html');
  if (!existsSync(indexPage) || !statSync(indexPage).isFile()) {
    throw new Error(`${GAME_TITLE}: game/index.html is missing: ${indexPage}`);
  }

  const shots = readdirSync(join(repoRoot, 'screenshots'))
    .filter((name) => !name.startsWith('.'))
    .filter((name) => /\.(png|jpe?g)$/i.test(name))
    .sort();
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(
      `${GAME_TITLE}: screenshots/ must hold 3 or 4 images, found ${shots.length}`,
    );
  }
  return shots.length;
}

// Recursive copy with entries visited in sorted name order. Symlinks are
// refused outright: the gate wants plain files and directories only.
function copyTreeSorted(sourceDir: string, targetDir: string): CopyTally {
  const tally: CopyTally = { files: 0, bytes: 0 };
  mkdirSync(targetDir, { recursive: true });

  const entries = readdirSync(sourceDir).sort();
  for (const name of entries) {
    const sourcePath = join(sourceDir, name);
    const targetPath = join(targetDir, name);
    const info = lstatSync(sourcePath);

    if (info.isSymbolicLink()) {
      throw new Error(`${GAME_TITLE}: refusing to copy a symlink: ${sourcePath}`);
    }
    if (info.isDirectory()) {
      const nested = copyTreeSorted(sourcePath, targetPath);
      tally.files += nested.files;
      tally.bytes += nested.bytes;
    } else if (info.isFile()) {
      copyFileSync(sourcePath, targetPath);
      tally.files += 1;
      tally.bytes += info.size;
    } else {
      throw new Error(`${GAME_TITLE}: unsupported file type: ${sourcePath}`);
    }
  }
  return tally;
}

// The dossier is built from what now sits in the output directory, exactly
// as the scorer rebuilds it, so the two agree byte for byte.
function writeDossier(outputDir: string): number {
  const dossier = buildDossier(outputDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  return dossier.length;
}

function main(): void {
  const repoRoot = resolveRepoRoot();
  const outputDir = resolveOutputDir();

  const shotCount = validateEntryShape(repoRoot);

  mkdirSync(outputDir, { recursive: true });
  const gameTally = copyTreeSorted(join(repoRoot, 'game'), join(outputDir, 'game'));
  const shotTally = copyTreeSorted(
    join(repoRoot, 'screenshots'),
    join(outputDir, 'screenshots'),
  );
  const dossierBytes = writeDossier(outputDir);

  console.log(
    `${GAME_TITLE}: copied ${gameTally.files} game files (${gameTally.bytes} bytes) ` +
      `and ${shotCount} screenshots (${shotTally.bytes} bytes); ` +
      `dossier.json ${dossierBytes} bytes -> ${outputDir}`,
  );
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
