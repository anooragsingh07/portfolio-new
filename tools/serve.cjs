const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'../dist');
const port = Number(process.env.PORT || 4173);
const prefix = '/portfolio-test';
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.pdf':'application/pdf','.xml':'application/xml','.txt':'text/plain; charset=utf-8','.woff2':'font/woff2'};
http.createServer((request,response)=>{
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url,'http://localhost').pathname); } catch { response.writeHead(400);response.end('Bad request');return; }
  if (pathname === prefix) { response.writeHead(302,{Location:prefix+'/'});response.end();return; }
  if (pathname.startsWith(prefix+'/')) pathname=pathname.slice(prefix.length);
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file=path.resolve(root,'.'+pathname);
  if(!file.startsWith(root+path.sep)){response.writeHead(403);response.end('Forbidden');return;}
  fs.stat(file,(error,stat)=>{
    if(error||!stat.isFile()){response.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});fs.createReadStream(path.join(root,'404.html')).pipe(response);return;}
    response.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    fs.createReadStream(file).pipe(response);
  });
}).listen(port,'127.0.0.1',()=>console.log(`Local: http://127.0.0.1:${port}/\nProject-path test: http://127.0.0.1:${port}${prefix}/`));
