import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { receiveRequest } from './request-inbox.mjs';

const output = path.resolve(fileURLToPath(new URL('./dist/', import.meta.url)));
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp',
  '.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8','.ttf':'font/ttf'};
const port = Number(process.env.NEMAN_PREVIEW_PORT || 4177);
createServer(async (req,res)=>{
  try {
    const route = decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
    if (route==='/api/photo-estimates') return await receiveRequest(req,res,'photos');
    if (route==='/api/callback-requests') return await receiveRequest(req,res,'callback');
    const target = path.resolve(output,'.'+route);
    if (target !== output && !target.startsWith(output+path.sep)) {
      res.writeHead(400).end();
      return;
    }
    let file = target;
    let status = 200;
    try {
      if ((await stat(file)).isDirectory()) file = path.join(file,'index.html');
      await stat(file);
    } catch {
      status = 404;
      file = path.join(output,'404.html');
    }
    res.writeHead(status,{'Content-Type':types[path.extname(file)]||'application/octet-stream',
      'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    if (req.method==='HEAD') res.end();
    else createReadStream(file).on('error',()=>res.end()).pipe(res);
  } catch {
    res.writeHead(400).end();
  }
}).listen(port,'127.0.0.1',()=>console.log('Preview: http://127.0.0.1:'+port+'/'));
