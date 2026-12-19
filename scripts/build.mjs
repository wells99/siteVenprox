import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,dirname,join} from 'node:path';
import {layout,home,download,contact,privacy,terms,notFound,escape} from '../src/pages.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const c=JSON.parse(await readFile(join(root,'site.config.json'),'utf8'));
if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.supportEmail))throw Error('Configure um e-mail de suporte válido.');
if(!/^55\d{11}$/.test(c.whatsappNumber)||!c.whatsappMessage?.trim()||!c.activationMessage?.trim())throw Error('Configure o WhatsApp com país, DDD, número e mensagens de contato/ativação.');
if(c.origin){const u=new URL(c.origin);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||u.pathname!=='/')throw Error('O domínio deve ser uma origem HTTPS, sem caminho.');}
if(!/^Venprox-\d+\.\d+\.\d+-\d{8}\.exe$/.test(c.release.file)||!/^\d+\.\d+\.\d+$/.test(c.release.version)||!/^[a-f0-9]{64}$/.test(c.release.sha256))throw Error('Metadados do instalador inválidos.');
const out=join(root,'public');
await mkdir(join(out,'assets'),{recursive:true});await mkdir(join(out,'downloads'),{recursive:true});
const routes=[['','Sua loja em ordem','Vendas, estoque, caixa e clientes no mesmo lugar. Conheça o Venprox, programa Windows para pequenos comércios.',home],['download','Download para Windows','Baixe o instalador atual do Venprox para Windows de 64 bits e confira as orientações de instalação.',download],['contato','Contato e suporte','Converse com o Venprox sobre o programa, instalação, suporte e privacidade.',contact],['privacidade','Política de privacidade','Conheça como o Venprox utiliza dados e como funciona a integração opcional de fotos com o Google Drive.',privacy],['termos','Termos de uso','Consulte as informações de instalação, acesso e utilização do Venprox.',terms]];
for(const [route,title,description,render] of routes){const folder=join(out,route);await mkdir(folder,{recursive:true});const body=render(c);await writeFile(join(folder,'index.html'),layout({title,description,body,route,config:c}));}
await writeFile(join(out,'404.html'),layout({title:'Página não encontrada',description:'O endereço solicitado não foi encontrado.',body:notFound(),config:{...c,origin:''},absoluteBase:true}));
await copyFile(join(root,'src/site.js'),join(out,'assets/site.js'));
for(const name of ['venprox.svg','venprox.png'])await copyFile(join(root,'brand',name),join(out,'assets',name));
await copyFile(join(root,'brand/venprox.ico'),join(out,'favicon.ico'));
const robots=c.origin?`User-agent: *\nAllow: /\nSitemap: ${c.origin.replace(/\/$/,'')}/sitemap.xml\n`:'User-agent: *\nDisallow: /\n';
await writeFile(join(out,'robots.txt'),robots);
await writeFile(join(out,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${c.origin?routes.map(([r])=>`<url><loc>${escape(c.origin.replace(/\/$/,'')+'/'+(r?r+'/':''))}</loc></url>`).join(''):''}</urlset>`);
for(const file of ['_release.php','latest.php','get.php'])await copyFile(join(root,'src/php',file),join(out,'downloads',file));
await copyFile(join(root,'src/htaccess'),join(out,'.htaccess'));
console.log('Páginas geradas: início, download, contato, privacidade, termos e 404.');
