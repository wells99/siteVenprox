import {readFile,readdir} from 'node:fs/promises';
import {parse} from 'acorn';
import PhpParser from 'php-parser';
import {fileURLToPath} from 'node:url';
import {dirname,resolve,join,extname} from 'node:path';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
function cssCommentCount(text){let quote='',comments=0;for(let i=0;i<text.length;i++){const c=text[i];if(quote){if(c==='\\')i++;else if(c===quote)quote='';}else if(c==='"'||c==="'")quote=c;else if(c==='/'&&text[i+1]==='*'){comments++;const end=text.indexOf('*/',i+2);if(end<0)throw Error('Comentário CSS sem fechamento');i=end+1;}}return comments;}
export async function validateSource(){
  const files=[];
  async function walk(directory){for(const entry of await readdir(directory,{withFileTypes:true})){const file=join(directory,entry.name);if(entry.isDirectory())await walk(file);else files.push(file);}}
  for(const directory of ['src','scripts','tests'])await walk(join(root,directory));
  files.push(join(root,'public/assets/site.js'),join(root,'public/assets/site.css'));
  const parser=new PhpParser({parser:{extractDoc:true,version:'8.2'},ast:{withPositions:true}});
  let js=0,php=0,css=0;
  for(const file of files){const extension=extname(file);if(!['.js','.mjs','.php','.css'].includes(extension))continue;const code=await readFile(file,'utf8');let comments=0;
    if(extension==='.php'){const tree=parser.parseCode(code,file);comments=tree.comments?.length||0;php++;}
    else if(extension==='.css'){comments=cssCommentCount(code);css++;}
    else{const found=[];parse(code,{ecmaVersion:'latest',sourceType:'module',onComment:found});comments=found.length;js++;}
    if(comments)throw Error(`Comentário encontrado no código próprio: ${file}`);
  }
  return{js,php,css};
}
