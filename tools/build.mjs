import { cp, mkdir, copyFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const resolve = createRequire(import.meta.url).resolve;
await mkdir('dist/assets', { recursive: true });
await cp('web', 'dist', { recursive: true });
for (const [file, source] of Object.entries({
  'fonte.woff2': '@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2',
  'corpo.woff2': '@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2',
  'leitor.js': 'jsqr/dist/jsQR.js'
})) await copyFile(resolve(source), 'dist/assets/' + file);
