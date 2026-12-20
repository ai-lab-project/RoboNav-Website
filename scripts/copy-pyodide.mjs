// Ship the actual Python runtime with the static site instead of relying on a CDN.
// The generated files are ignored in Git and copied automatically before each build.
import { mkdir, copyFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
const source = resolve('node_modules/pyodide');
const target = resolve('public/pyodide');
await mkdir(target, {recursive: true});
for (const name of await readdir(source)) {
  if (/^(pyodide(\.asm)?\.(js|mjs|wasm|data)|python_stdlib\.zip|pyodide-lock\.json)$/.test(name)) {
    await copyFile(resolve(source, name), resolve(target, name));
  }
}
console.log('Pyodide runtime prepared.');
