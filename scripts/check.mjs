import {readFile,readdir,stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,dirname,join,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateSource} from './validate-source.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),out=join(root,'public');
const config=JSON.parse(await readFile(join(root,'site.config.json'),'utf8'));
const pages=[];async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())await walk(p);else if(e.name.endsWith('.html'))pages.push(p);}}await walk(out);
let links=0;const cache=new Map();
for(const page of pages){const html=await readFile(page,'utf8');cache.set(page,html);if(!html.includes('lang="pt-BR"')||!html.includes('<h1')||!html.includes('name="viewport"'))throw Error('Metadados básicos ausentes: '+page);
for(const m of html.matchAll(/(?:href|src)="([^"]+)"/g)){const href=m[1];if(/^(https?:|mailto:|tel:)/.test(href))continue;const [pathname,fragment]=href.split('#');let target=pathname.startsWith('/')?join(out,pathname):resolve(dirname(page),pathname||'.');if(!pathname)target=page;if(target!==out&&!target.startsWith(out+sep))throw Error('Link fora do site: '+href);let info=await stat(target).catch(()=>undefined);if(info?.isDirectory()){target=join(target,'index.html');info=await stat(target).catch(()=>undefined);}if(!info?.isFile())throw Error('Link não encontrado: '+page+' → '+href);if(fragment&&target.endsWith('.html')){const other=cache.get(target)||await readFile(target,'utf8');if(!other.includes(`id="${fragment}"`))throw Error('Âncora não encontrada: '+href);}links++;}}
const css=await readFile(join(out,'assets/site.css'),'utf8');if(css.length<5000||css.includes('@import "tailwindcss"'))throw Error('Tailwind não foi compilado.');
const exe=join(out,'downloads',config.release.file);const installer=await stat(exe).catch(()=>undefined);if(installer){if(installer.size!==config.release.bytes)throw Error('Tamanho incorreto do instalador.');const hash=createHash('sha256');for await(const chunk of createReadStream(exe))hash.update(chunk);if(hash.digest('hex')!==config.release.sha256)throw Error('Instalador não corresponde ao SHA-256 da entrega.');}else console.log('Instalador fora do repositório: envie o arquivo separadamente para a hospedagem.');
const source=await validateSource();
console.log(`${pages.length} páginas, ${links} links/arquivos/âncoras verificados. Tailwind compilado; fontes sem comentários: ${source.js} JS, ${source.php} PHP e ${source.css} CSS.`);
if(process.argv.includes('--publication')){const missing=[];if(!config.responsibleName.trim()||config.responsibleName.trim()==='Responsável')missing.push('substituir o nome provisório Responsável');if(!config.origin)missing.push('domínio HTTPS');if(missing.length){console.error('Publicação pendente: '+missing.join(', '));process.exitCode=1;}else console.log('Configuração pública preenchida. Revise os textos e valide o servidor HTTPS antes de concluir.');}
