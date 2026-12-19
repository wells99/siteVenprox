import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {createServer} from 'node:net';
import {mkdtemp,writeFile,readFile,copyFile,rename,unlink,rmdir,readdir,realpath} from 'node:fs/promises';
import {join,dirname,basename} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {findPhp} from '../scripts/php-runtime.mjs';
const php=findPhp();
const root=new URL('../',import.meta.url);
function run(...args){const result=spawnSync(php,['tests/releases.php',...args],{encoding:'utf8',windowsHide:true,timeout:30000,cwd:root});assert.equal(result.status,0,result.stderr);return JSON.parse(result.stdout);}
function executable(){const data=Buffer.alloc(128);data.write('MZ');data.writeUInt32LE(64,60);data.write('PE\0\0',64);return data;}
async function fixture(action){const directory=await mkdtemp(join(tmpdir(),'venprox-site-release-'));try{await action(directory);}finally{assert.match(basename(directory),/^venprox-site-release-/);assert.equal(await realpath(dirname(directory)),await realpath(tmpdir()));for(const name of await readdir(directory))await unlink(join(directory,name));await rmdir(directory);}}

test('PHP: nomes, datas, ordem numérica, integridade e publicação por renomeação',{skip:!php&&'PHP 8.2+ não disponível; teste de execução pendente'},async()=>{
  const names=['Venprox-0.2.1-20261218.exe','Venprox-0.2.10-20240229.exe','Venprox-0.2.1-20260230.exe','Venprox-0.02.1-20261218.exe','Venprox-0.2.1-20261218.exe.uploading','Venprox-Setup-0.2.1-20261218.exe','../Venprox-0.2.1-20261218.exe'];
  const parsed=run('parse',JSON.stringify(names));assert.ok(parsed[0]);assert.ok(parsed[1]);for(const item of parsed.slice(2))assert.equal(item,null);
  await fixture(async directory=>{
    assert.equal(run(directory),null);
    const data=executable();
    await writeFile(join(directory,'Venprox-0.2.9-20261219.exe'),data);
    await writeFile(join(directory,'Venprox-0.2.10-20261217.exe'),data);
    await writeFile(join(directory,'Venprox-9.0.0-20261218.exe.uploading'),data);
    await writeFile(join(directory,'Venprox-99.0.0-20261218.exe'),'incomplete');
    await writeFile(join(directory,'Venprox-88.0.0-20260230.exe'),data);
    assert.equal(run(directory).file,'Venprox-0.2.10-20261217.exe');
    await writeFile(join(directory,'Venprox-0.2.10-20261218.exe'),data);
    const metadata=run(directory);assert.equal(metadata.file,'Venprox-0.2.10-20261218.exe');assert.equal(metadata.bytes,data.length);assert.equal(metadata.sha256,createHash('sha256').update(data).digest('hex'));assert.equal(metadata.path,undefined);assert.deepEqual(run(directory),metadata);
    await rename(join(directory,'Venprox-9.0.0-20261218.exe.uploading'),join(directory,'Venprox-9.0.0-20261218.exe'));
    assert.equal(run(directory).version,'9.0.0');
  });
});

test('PHP HTTP: consulta sem cache, redirecionamento, atualização sem build e ausência de instalador',{skip:!php&&'PHP 8.2+ não disponível; teste HTTP pendente'},async()=>{
  await fixture(async directory=>{
    for(const file of ['_release.php','latest.php','get.php'])await copyFile(new URL('../src/php/'+file,import.meta.url),join(directory,file));
    const data=executable();await writeFile(join(directory,'Venprox-0.2.9-20261218.exe'),data);
    const reservation=createServer();await new Promise(resolve=>reservation.listen(0,'127.0.0.1',resolve));const port=reservation.address().port;await new Promise(resolve=>reservation.close(resolve));
    const server=spawn(php,['-S',`127.0.0.1:${port}`,'-t',directory],{windowsHide:true,stdio:'ignore'});
    let failure;server.on('error',error=>{failure=error;});
    const base=`http://127.0.0.1:${port}`;
    try{
      let ready=false;for(let i=0;i<60;i++){if(failure)throw failure;try{await fetch(base+'/latest.php');ready=true;break;}catch{await new Promise(resolve=>setTimeout(resolve,50));}}assert.ok(ready,'Servidor PHP não iniciou');
      const response=await fetch(base+'/latest.php');assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/no-store/);const info=await response.json();assert.equal(info.version,'0.2.9');
      const redirect=await fetch(base+'/get.php',{redirect:'manual'});assert.equal(redirect.status,302);assert.equal(redirect.headers.get('location'),info.file);assert.match(redirect.headers.get('cache-control'),/no-store/);
      await writeFile(join(directory,'Venprox-0.2.10-20261218.exe'),data);assert.equal((await (await fetch(base+'/latest.php')).json()).version,'0.2.10');
      assert.equal((await fetch(base+'/latest.php',{method:'POST'})).status,405);
      const head=await fetch(base+'/latest.php',{method:'HEAD'});assert.equal(head.status,200);assert.equal(await head.text(),'');
      assert.equal((await fetch(base+'/_release.php')).status,404);
      await rename(join(directory,'Venprox-0.2.9-20261218.exe'),join(directory,'older.uploading'));await rename(join(directory,'Venprox-0.2.10-20261218.exe'),join(directory,'latest.uploading'));
      assert.equal((await fetch(base+'/latest.php')).status,503);assert.equal((await fetch(base+'/get.php',{redirect:'manual'})).status,503);
    }finally{server.kill();await new Promise(resolve=>{if(server.exitCode!==null)resolve();else server.once('exit',resolve);});}
  });
});
