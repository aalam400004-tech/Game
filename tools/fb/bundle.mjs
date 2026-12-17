import { build } from 'esbuild';
await build({ entryPoints: ['entry.js'], bundle: true, minify: true, format: 'iife', globalName: 'FBX', target: 'es2019',
  outfile: '../../src/vendor/fb.min.js', legalComments: 'none' });
console.log('ok');
