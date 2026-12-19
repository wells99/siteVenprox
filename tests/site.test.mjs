import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {validateSource} from '../scripts/validate-source.mjs';

test('fontes próprias têm sintaxe válida e não contêm comentários',async()=>{
  const result=await validateSource();
  assert.ok(result.js>5);
  assert.ok(result.php>=4);
  assert.ok(result.css>=2);
});

test('documentos locais, instaladores e dados privados ficam fora do Git',context=>{
  const repository=spawnSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8',windowsHide:true});
  if(repository.status!==0){context.skip('Pasta ainda sem repositório Git');return;}
  for(const file of ['CHECKLIST.md','RETOMADA.md','GUIA-LOCAL.md','verification.json','public/downloads/Venprox-0.2.1-20261218.exe','.env','.vscode/settings.json']){
    assert.equal(spawnSync('git',['check-ignore','--quiet','--no-index',file],{windowsHide:true}).status,0,file);
  }
  for(const file of ['README.md','package-lock.json','src/php/latest.php','public/downloads/latest.php']){
    assert.equal(spawnSync('git',['check-ignore','--quiet','--no-index',file],{windowsHide:true}).status,1,file);
  }
});

test('página consulta o instalador atual sem incorporar versão ou hash antigos',async()=>{
  const html=await readFile(new URL('../public/download/index.html',import.meta.url),'utf8');
  assert.ok(html.includes('data-release-endpoint="../downloads/latest.php"'));
  assert.ok(html.includes('href="../downloads/get.php"'));
  assert.ok(!html.includes('Venprox-Setup-0.2.1.exe'));
  assert.ok(!html.includes('1e8ba21c637dc0a9cfc15b7f75e0a6e20bb7b1b213b84cfbafc15ff3ab330b30'));
  assert.ok(!html.includes('Versão 0.2.1'));
});

test('Cloudflare aparece uma vez em cada página e está permitido pela CSP',async()=>{
  const scriptUrl='https://static.cloudflareinsights.com/beacon.min.js';
  const directory=new URL('../public/',import.meta.url);
  let expectedToken;
  for(const page of ['index.html','404.html','contato/index.html','download/index.html','privacidade/index.html','termos/index.html']){
    const html=await readFile(new URL(page,directory),'utf8');
    const scripts=[...html.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/g)].filter(match=>match[0].includes(scriptUrl));
    assert.equal(scripts.length,1,page);
    const script=scripts[0][0];
    assert.match(script,/type=["']module["']/);
    const configuration=script.match(/data-cf-beacon=(['"])(.*?)\1/);
    assert.ok(configuration,page);
    const beacon=JSON.parse(configuration[2]);
    assert.equal(typeof beacon.token,'string');
    assert.ok(beacon.token.length>0);
    expectedToken??=beacon.token;
    assert.equal(beacon.token,expectedToken,page);
    assert.ok(html.indexOf(script)<html.lastIndexOf('</body>'),page);
    assert.ok(!html.includes('<!-- Cloudflare Web Analytics -->'),page);
  }
  const htaccess=await readFile(new URL('../public/.htaccess',import.meta.url),'utf8');
  const preview=await readFile(new URL('../scripts/preview.mjs',import.meta.url),'utf8');
  const policy=htaccess.match(/Content-Security-Policy "([^"]+)"/)[1];
  const previewPolicy=preview.match(/'Content-Security-Policy':"([^"]+)"/)[1];
  assert.equal(previewPolicy,policy);
  assert.ok(policy.includes(`script-src 'self' ${scriptUrl};`));
  assert.ok(policy.includes("connect-src 'self' https://cloudflareinsights.com;"));
  assert.ok(!policy.includes('unsafe-inline'));
  assert.ok(!policy.includes('unsafe-eval'));
  const privacy=await readFile(new URL('privacidade/index.html',directory),'utf8');
  assert.ok(privacy.includes('Este site utiliza o Cloudflare Web Analytics'));
  assert.ok(!privacy.includes('analytics de terceiros ou cookies próprios'));
});
