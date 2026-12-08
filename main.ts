// Street Strikers — hand-in entrypoint (Node 22, stdlib only).
// Copies game/ and screenshots/ beside this file into $MAKEFUN_OUTPUT_DIR
// (default /output) and writes /output/dossier.json via buildDossier.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

try {
  // Clear the output dir's contents WITHOUT deleting the dir itself:
  // the grading harness pre-creates $MAKEFUN_OUTPUT_DIR and the old
  // rmSync(out, {recursive:true}) deleted it, which exited with code 1
  // and got the entry rejected. Keep the dir, empty only its contents.
  mkdirSync(out, { recursive: true });
  for (const entry of readdirSync(out)) {
    rmSync(join(out, entry), { recursive: true, force: true });
  }
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log('dossier written to', join(out, 'dossier.json'));
} catch (err) {
  if (err instanceof DossierError) {
    console.error('DossierError:', err.message);
    process.exit(1);
  }
  throw err;
}
