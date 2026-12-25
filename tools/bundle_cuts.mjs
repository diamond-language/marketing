// Writes wasm/cuts.json: the sources of the cuts the homepage REPL can `require_cut`, keyed by
// the path the module looks for them at (/cuts/NAME/...). Tests and fixtures are left out.
// Rerun for every release, with a d6 checkout of the release tag:
//
//   node tools/bundle_cuts.mjs ../d6/packages
//
// Cuts named after the directory replace the usual ones. The cuts they depend on come along.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const [packages, ...named] = process.argv.slice(2);
if (!packages) {
  console.error('usage: node tools/bundle_cuts.mjs PACKAGES_DIR [CUT...]');
  process.exit(2);
}
const names = named.length > 0 ? named : ['mjolnir', 'sqlite3'];
const files = {};
// The loop also visits the dependencies it adds.
for (const name of names) {
  const root = join(packages, name);
  const manifest = JSON.parse(await readFile(join(root, 'Cutfile'), 'utf8'));
  for (const dependency of Object.keys(manifest.dependencies ?? {})) {
    if (!names.includes(dependency)) names.push(dependency);
  }
  for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.d6$|^Cutfile$/.test(entry.name)) continue;
    const path = relative(root, join(entry.parentPath, entry.name));
    if (/(^|\/)tests?(\/|_)|_test\.d6$/.test(path)) continue;
    files[`/cuts/${name}/${path}`] = await readFile(join(root, path), 'utf8');
  }
}
await writeFile(new URL('../wasm/cuts.json', import.meta.url), JSON.stringify(files) + '\n');
console.log(`${Object.keys(files).length} files from ${names.join(', ')}`);
