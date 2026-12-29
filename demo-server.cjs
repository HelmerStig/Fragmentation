const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const types = {
  html:'text/html; charset=utf-8', js:'text/javascript; charset=utf-8',
  css:'text/css; charset=utf-8', json:'application/json', png:'image/png',
  jpg:'image/jpeg', webp:'image/webp', mp3:'audio/mpeg', wav:'audio/wav', svg:'image/svg+xml'
};
const server = http.createServer((req,res)=>{
  const uri = req.url.split('?')[0];
  if(uri==='/' || /^\/demo-(moves|stages)$/.test(uri)){
    res.writeHead(302,{Location:uri==='/'?'/demo-moves/':uri+'/'}).end();
    return;
  }
  const file=uri.endsWith('/')?uri+'index.html':uri;
  const type=types[path.extname(file).slice(1)];
  if(!/^\/(demo-moves|demo-stages|KKK\/Trimmed|Slave\/Trimmed|Nazy\/Trimmed)\/[\w/-]+\.\w+$/.test(file)||typeof type!=='string'){
    res.writeHead(404).end();return;
  }
  const src=fs.createReadStream(path.join(__dirname,file));
  src.on('error',()=>res.headersSent?res.destroy():res.writeHead(404).end());
  src.on('open',()=>{
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});
    src.pipe(res);
  });
  res.on('close',()=>src.destroy());
});
server.on('error',err=>{
  console.error(err.code==='EADDRINUSE'?'Porta 5511 occupata. Prova http://127.0.0.1:5511/':err.message);
  process.exitCode=1;
});
server.listen(5511,'127.0.0.1',()=>{
  console.log('http://127.0.0.1:5511/demo-moves/\nhttp://127.0.0.1:5511/demo-stages/\nCtrl+C per fermare il server.');
});
