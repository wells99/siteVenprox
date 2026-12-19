import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,dirname,join} from 'node:path';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const css=join(root,'public/assets/site.css');
await writeFile(css,(await readFile(css,'utf8')).replace(/\/\*[\s\S]*?\*\//g,''));
await mkdir(join(root,'public/licenses'),{recursive:true});
await copyFile(join(root,'node_modules/tailwindcss/LICENSE'),join(root,'public/licenses/tailwind.txt'));
