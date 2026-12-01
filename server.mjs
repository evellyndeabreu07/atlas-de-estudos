import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const base=fileURLToPath(new URL('./public/',import.meta.url));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};
const port=Number(process.env.PORT || 4173);
http.createServer(async(req,res)=>{
  try {
    const route=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const path=resolve(base,'.'+(route==='/'?'/index.html':route));
    if (!path.startsWith(resolve(base)+sep)) throw Error();
    const data=await readFile(path);
    res.writeHead(200,{'Content-Type':(types[extname(path)]||'application/octet-stream')+'; charset=utf-8'});
    res.end(data);
  } catch {res.writeHead(404);res.end('Não encontrado');}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));
