import { build } from 'esbuild';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

await build({
  entryPoints: [resolve(__dirname, 'code.ts')],
  bundle: true,
  outfile: resolve(__dirname, 'code.js'),
  format: 'iife',
  platform: 'neutral',
  target: ['es2017'],
  mainFields: ['module', 'main'],
  logLevel: 'info',
});

console.log('Creaser Figma plugin bundled to figma-plugin/code.js');
