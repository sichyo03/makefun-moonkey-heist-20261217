// Moonkey Heist hand-in: stage the museum, its screenshots, and the dossier.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const heistCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function stageFolder(folderName: string): void {
  const from = join(repoRoot, folderName);
  const into = join(outputRoot, folderName);
  cpSync(from, into, { recursive: true });
}

mkdirSync(outputRoot, { recursive: true });
stageFolder('game');
stageFolder('screenshots');

const dossierBytes = buildDossier(outputRoot, heistCaps);
writeFileSync(join(outputRoot, 'dossier.json'), dossierBytes);
const stagedNote = `Moonkey Heist staged into ${outputRoot}: game, screenshots, dossier.json`;
console.log(stagedNote);
