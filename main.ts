// LANTERN GP: DRIFT-FORGED — hand-in program (Node 22, standard library).
// V2 visual pass: themed circuit decoration, scarf drivers, clock-detailed
// HUD, trophy podium. Copies the static game/ and the maker's screenshots/
// beside this file into the output directory (MAKEFUN_OUTPUT_DIR, else
// /output) and writes the dossier the judge reads, built with the kit's
// vendored library.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Only ever create the output directory — the grader mounts it, so it must
// never be removed. Dotfiles stay out of the copy.
mkdirSync(out, { recursive: true });
const skipDotfiles = (src: string) => !src.split('/').some((part) => part.startsWith('.') && part.length > 1);
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true, filter: skipDotfiles });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true, filter: skipDotfiles });
}

const dossier = buildDossier(out, {
  text_max_bytes: Math.min(DOSSIER_MAX_BYTES, 163840),
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
const dossierBytes = Buffer.byteLength(dossier, 'utf8');
console.log(`LANTERN GP V2 handed in: game + screenshots + dossier (${dossierBytes} bytes) written to`, out);
