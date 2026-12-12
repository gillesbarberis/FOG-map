// Static preview server with byte-range support, matching production audio hosting.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd();
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg'};
http.createServer((request,response)=>{
  const requested=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname);
  let file=path.resolve(root,'.'+requested);
  if(file!==root&&!file.startsWith(root+path.sep)){response.writeHead(403).end();return;}
  try{
    if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    const stat=fs.statSync(file);
    const headers={'Content-Type':types[path.extname(file)]||'application/octet-stream','Accept-Ranges':'bytes','Cache-Control':'no-store'};
    let start=0,end=stat.size-1,code=200;
    if(request.headers.range){
      const match=/^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
      if(!match){response.writeHead(416,{'Content-Range':`bytes */${stat.size}`}).end();return;}
      if(!match[1])start=Math.max(0,stat.size-Number(match[2]));
      else {start=Number(match[1]);if(match[2])end=Math.min(end,Number(match[2]));}
      if(start>end||start>=stat.size){response.writeHead(416,{'Content-Range':`bytes */${stat.size}`}).end();return;}
      headers['Content-Range']=`bytes ${start}-${end}/${stat.size}`;code=206;
    }
    headers['Content-Length']=end-start+1;
    response.writeHead(code,headers);
    if(request.method==='HEAD'){response.end();return;}
    const stream=fs.createReadStream(file,{start,end});
    response.on('close',()=>stream.destroy());stream.on('error',()=>response.destroy());stream.pipe(response);
  }catch{response.writeHead(404).end('Not found');}
}).listen(8088,'127.0.0.1',()=>console.log('FOG preview: http://127.0.0.1:8088/norway/'));
