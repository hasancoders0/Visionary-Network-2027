import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import { zipSync } from 'fflate';

const extensionRoot = new URL('../extension/', import.meta.url);
const files = {};
async function collect(directory = '') {
  for (const entry of await readdir(new URL(directory, extensionRoot), { withFileTypes: true })) {
    const name = directory + entry.name;
    if (entry.isDirectory() && name === 'icons') await collect('icons/');
    else if (entry.isFile() && /\.(json|js|html|css|png)$/.test(name) && (directory === 'icons/' || name !== 'package.json')) {
      files[name] = new Uint8Array(await readFile(new URL(name, extensionRoot)));
    }
  }
}
await collect();
if (!files['manifest.json']) throw new Error('Extension manifest missing');
const destination = new URL('../public/downloads/', import.meta.url);
await mkdir(destination, { recursive: true });
await writeFile(new URL('vnet-time-tracker.zip', destination), zipSync(files, { level: 6 }));
console.log(`Packaged ${Object.keys(files).length} extension files.`);
