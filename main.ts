// Golden Hour Angler — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ to /output (or
// $MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json
// with buildDossier from the kit's vendored library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier bytes; the
// rest refuse an entry the scorer would refuse, so a local run fails loudly
// here instead of silently at grading time.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`wrote ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${explainRefusals(out, caps)}`);
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
}

// Every refusal buildDossier would make of the output directory, one line
// each. Reads only directory listings and each screenshot's first 8 bytes.
function explainRefusals(dir: string, caps: DossierCaps): string {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');

  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (path: string, rel: string): void => {
    let listing;
    try {
      listing = readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: game/${rel} cannot be read`);
      return;
    }
    for (const e of listing) {
      const childRel = rel === '' ? e.name : `${rel}/${e.name}`;
      entries += 1;
      if (Buffer.byteLength(childRel) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
        found.push(`dossier cap: game/${childRel} is a path of ${n(Buffer.byteLength(childRel))} bytes`);
      }
      const st = lstatSync(join(path, e.name));
      if (st.isDirectory()) walk(join(path, e.name), childRel);
      else if (st.isFile()) bytes += st.size;
      else found.push(`dossier: game/${childRel} is a symbolic link or special file`);
    }
  };
  if (!existsSync(gameDir)) {
    found.push('dossier: game/ is missing or not a directory');
  } else {
    walk(gameDir, '');
    if (entries > (caps.game_max_files ?? 993)) {
      found.push(`dossier cap: game/ has ${n(entries)} files and directories (max ${n(caps.game_max_files ?? 993)})`);
    }
    if (bytes > (caps.game_max_bytes ?? 50331648)) {
      found.push(`dossier cap: game/'s files come to ${n(bytes)} bytes (max ${n(caps.game_max_bytes ?? 50331648)})`);
    }
    const indexPath = join(gameDir, 'index.html');
    if (!existsSync(indexPath)) found.push('dossier: game/index.html is missing');
    else if (lstatSync(indexPath).size > INDEX_HTML_MAX_BYTES) {
      found.push(`dossier cap: game/index.html is ${n(lstatSync(indexPath).size)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)})`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      if (lstatSync(path).size > maxShotBytes) {
        found.push(`dossier cap: screenshots/${name} is ${n(lstatSync(path).size)} bytes (max ${n(maxShotBytes)})`);
      }
      const head = readFileSync(path).subarray(0, 8);
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }

  return found.length > 0
    ? `buildDossier refuses this entry (${found.length} ${found.length === 1 ? 'reason' : 'reasons'}):\n${found.map((line) => `  ${line}`).join('\n')}`
    : 'buildDossier refused this entry for an unknown reason';
}
