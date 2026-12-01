import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { buildDossier, DossierError, INDEX_HTML_MAX_BYTES } from './vendor/makefun-game.ts';

const limits = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
const pngMarker = Buffer.from('89504e470d0a1a0a', 'hex');
const jpegMarker = Buffer.from('ffd8ff', 'hex');

function diagnose(output: string): string[] {
  const problems: string[] = [];
  function inspect(relative: string) {
    try {
      return lstatSync(join(output, relative));
    } catch {
      problems.push(`${relative} is missing or cannot be inspected.`);
    }
  }
  function names(relative: string) {
    try {
      return readdirSync(join(output, relative), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    } catch {
      problems.push(`${relative}/ cannot be listed.`);
      return [];
    }
  }

  let entries = 0;
  let bytes = 0;
  let indexFound = false;
  function inspectGame(folder: string) {
    const base = folder ? `game/${folder}` : 'game';
    for (const item of names(base)) {
      const relative = folder ? `${folder}/${item.name}` : item.name;
      const label = `game/${relative}`;
      const length = Buffer.byteLength(relative);
      entries++;
      if (length > limits.game_path_max_bytes) problems.push(`${label} has a ${length}-byte path. The limit is ${limits.game_path_max_bytes}.`);
      const info = inspect(label);
      if (relative === 'index.html') {
        indexFound = true;
        if (!info?.isFile()) problems.push(`${label} must be a plain file.`);
        else if (info.size > INDEX_HTML_MAX_BYTES) problems.push(`${label} is ${info.size} bytes. The limit is ${INDEX_HTML_MAX_BYTES}.`);
      }
      if (info?.isDirectory()) inspectGame(relative);
      else if (info?.isFile()) bytes += info.size;
      else if (info) problems.push(`${label} is a link or special file.`);
    }
  }

  const game = inspect('game');
  if (game?.isDirectory()) {
    inspectGame('');
    if (!indexFound) problems.push('game/index.html is missing.');
    if (entries > limits.game_max_files) problems.push(`game/ has ${entries} entries. The limit is ${limits.game_max_files}.`);
    if (bytes > limits.game_max_bytes) problems.push(`game/ uses ${bytes} bytes. The limit is ${limits.game_max_bytes}.`);
  } else if (game) problems.push('game/ must be a directory.');

  const screenshots = inspect('screenshots');
  if (screenshots?.isDirectory()) {
    const files = names('screenshots').filter(item => item.isFile() && !item.name.startsWith('.'));
    if (files.length === 0) problems.push('screenshots/ has no images.');
    if (files.length > limits.screenshots.max) problems.push(`screenshots/ has ${files.length} images. The limit is ${limits.screenshots.max}.`);
    for (const { name } of files) {
      const label = `screenshots/${name}`;
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`${label} has an invalid image name.`);
      const info = inspect(label);
      if (!info) continue;
      if (info.size > limits.screenshots.max_bytes) problems.push(`${label} is ${info.size} bytes. The limit is ${limits.screenshots.max_bytes}.`);
      const prefix = Buffer.alloc(pngMarker.length);
      try {
        const file = openSync(join(output, label), 'r');
        try {
          readSync(file, prefix);
        } finally {
          closeSync(file);
        }
        if (!prefix.equals(pngMarker) && !prefix.subarray(0, jpegMarker.length).equals(jpegMarker)) {
          problems.push(`${label} has no PNG or JPEG signature.`);
        }
      } catch {
        problems.push(`${label} cannot be read.`);
      }
    }
  } else if (screenshots) problems.push('screenshots/ must be a directory.');
  return problems;
}

const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
mkdirSync(destination, { recursive: true });
for (const folder of ['game', 'screenshots']) {
  const source = join(import.meta.dirname, folder);
  if (existsSync(source)) cpSync(source, join(destination, folder), { recursive: true, verbatimSymlinks: true });
}
try {
  const dossier = buildDossier(destination, limits);
  writeFileSync(join(destination, 'dossier.json'), dossier);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  const problems = diagnose(destination);
  for (const problem of problems.length ? problems : [error.message]) console.error(problem);
  process.exitCode = 1;
}
