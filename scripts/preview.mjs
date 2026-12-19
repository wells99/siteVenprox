import {createServer,request as httpRequest} from 'node:http';
import {spawn} from 'node:child_process';
import {findPhp} from './php-runtime.mjs';
import {stat,realpath} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {resolve,dirname,join,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=await realpath(resolve(dirname(fileURLToPath(import.meta.url)),'../public'));
const port=Number(process.env.PORT||4178);
const phpPort=Number(process.env.PHP_PORT||port+1);
const phpBinary=findPhp();
let phpProcess;
let phpReady=false;
if(phpBinary){
  phpProcess=spawn(phpBinary,['-S',`127.0.0.1:${phpPort}`,'-t',root],{windowsHide:true,stdio:['ignore','ignore','pipe']});
  phpProcess.stderr.on('data',chunk=>{const message=chunk.toString();if(message.includes('Development Server')&&message.includes('started'))phpReady=true;});
  phpProcess.on('error',()=>{phpReady=false;});
  phpProcess.on('exit',()=>{phpReady=false;});
}else console.warn('PHP 8.2+ não encontrado. Páginas disponíveis; download dinâmico retornará indisponível. Configure PHP_BINARY para testar PHP.');
function unavailable(res){res.writeHead(503,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify({error:'download_unavailable',message:'O download está temporariamente indisponível.'}));}
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.json':'application/json; charset=utf-8','.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8','.exe':'application/octet-stream'};
const server=createServer(async(req,res)=>{try{
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return;}
  const url=new URL(req.url,'http://localhost');let pathname=decodeURIComponent(url.pathname);
  if(pathname.split('/').some(segment=>segment.startsWith('.'))||/\.(uploading|part|tmp)$/.test(pathname)){res.writeHead(403,{'Cache-Control':'no-store'});res.end();return;}
  if(pathname.endsWith('.php')){
    if(!['/downloads/latest.php','/downloads/get.php'].includes(pathname)){res.writeHead(404,{'Cache-Control':'no-store'});res.end();return;}
    if(!phpReady){unavailable(res);return;}
    const upstream=httpRequest({hostname:'127.0.0.1',port:phpPort,path:pathname,method:req.method,headers:{Accept:'application/json'}},response=>{res.writeHead(response.statusCode||502,response.headers);response.pipe(res);});
    upstream.on('error',()=>{if(!res.headersSent)unavailable(res);else res.destroy();});
    res.on('close',()=>upstream.destroy());
    upstream.end();return;
  }
  let file=resolve(root,'.'+pathname);if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}
  let info;try{info=await stat(file);}catch{}
  if(info?.isDirectory()){if(!pathname.endsWith('/')){res.writeHead(301,{Location:pathname+'/'+url.search});res.end();return;}file=join(file,'index.html');try{info=await stat(file);}catch{info=undefined;}}
  let status=200;
  if(!info?.isFile()){file=join(root,'404.html');info=await stat(file);status=404;}
  const resolved=await realpath(file);if(!resolved.startsWith(root+sep)){res.writeHead(403);res.end();return;}
  const headers={'Content-Type':types[extname(file)]||'application/octet-stream','Content-Length':info.size,'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Accept-Ranges':'bytes','Cache-Control':'no-cache','Content-Security-Policy':"default-src 'self'; script-src 'self' https://static.cloudflareinsights.com/beacon.min.js; style-src 'self'; img-src 'self'; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"};
  if(extname(file)==='.exe'){headers['Content-Disposition']='attachment; filename="'+file.split(sep).at(-1)+'"';headers['Cache-Control']='public, max-age=31536000, immutable';}
  let start=0,end=info.size-1;
  if(req.headers.range&&status===200){const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);if(!match||Number(match[1])>=info.size||(match[2]&&Number(match[2])<Number(match[1]))){res.writeHead(416,{'Content-Range':'bytes */'+info.size});res.end();return;}start=Number(match[1]);end=Math.min(match[2]?Number(match[2]):end,end);status=206;headers['Content-Range']=`bytes ${start}-${end}/${info.size}`;headers['Content-Length']=end-start+1;}
  res.writeHead(status,headers);if(req.method==='HEAD'){res.end();return;}const stream=createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
}catch{if(!res.headersSent)res.writeHead(400);res.end('Não foi possível abrir este endereço.');}});
server.listen(port,'127.0.0.1',()=>console.log(`Prévia Venprox: http://127.0.0.1:${port}`));
server.on('error',error=>{console.error(error.message);process.exitCode=1;});
function stop(){phpProcess?.kill();server.close(()=>process.exit(0));}
process.on('SIGINT',stop);
process.on('SIGTERM',stop);
process.on('exit',()=>phpProcess?.kill());
