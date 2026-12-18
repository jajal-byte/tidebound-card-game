import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));

const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function byCodeUnit(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function copyTree(srcDir: string, destDir: string): void {
  mkdirSync(destDir, { recursive: true });
  const entries = readdirSync(srcDir, { withFileTypes: true }).sort((a, b) => byCodeUnit(a.name, b.name));
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const srcPath = join(srcDir, entry.name);
    const destPath = join(destDir, entry.name);
    const stat = lstatSync(srcPath);
    if (stat.isDirectory()) {
      copyTree(srcPath, destPath);
    } else if (stat.isFile()) {
      copyFileSync(srcPath, destPath);
    }
  }
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  const gameSrc = join(REPO_ROOT, 'game');
  const shotsSrc = join(REPO_ROOT, 'screenshots');
  const gameDest = join(outDir, 'game');
  const shotsDest = join(outDir, 'screenshots');
  const dossierDest = join(outDir, 'dossier.json');

  mkdirSync(outDir, { recursive: true });
  rmSync(gameDest, { recursive: true, force: true });
  rmSync(shotsDest, { recursive: true, force: true });
  rmSync(dossierDest, { force: true });

  copyTree(gameSrc, gameDest);
  if (existsSync(shotsSrc)) {
    copyTree(shotsSrc, shotsDest);
  } else {
    mkdirSync(shotsDest, { recursive: true });
  }

  const shotFiles = readdirSync(shotsDest).filter((name) => !name.startsWith('.'));
  if (shotFiles.length > 0 || process.env.REQUIRE_DOSSIER === '1') {
    const dossierBytes = buildDossier(outDir, DOSSIER_CAPS);
    writeFileSync(dossierDest, dossierBytes);
    console.log(`Wrote ${gameDest}, ${shotsDest} (${shotFiles.length} shots), and ${dossierDest} (${dossierBytes.length} bytes).`);
  } else {
    console.log(`Wrote ${gameDest} and empty ${shotsDest}; skipped dossier.json until screenshots/ has PNG/JPEG renders.`);
  }
}

main();
