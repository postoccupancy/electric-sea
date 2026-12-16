const http=require('node:http');
const crypto=require('node:crypto');
const {WebSocketServer,WebSocket}=require('ws');
const {filter}=require('./protocol');
const token=process.env.RELAY_TOKEN;
if(!token || token.length<32) throw Error('RELAY_TOKEN must have at least 32 characters');
const digest=s=>crypto.createHash('sha256').update(s).digest();
let publisher=null, lastSignal=null;
const server=http.createServer((req,res)=>{
 if(req.url!=='/health'){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({ok:true,upstream:!!publisher,lastSignal}));
});
const wss=new WebSocketServer({noServer:true,maxPayload:1024*1024,perMessageDeflate:false});
server.on('upgrade',(req,socket,head)=>{
 const upstream=req.url==='/publish';
 if((!upstream && req.url!=='/') || (upstream && !crypto.timingSafeEqual(digest(req.headers.authorization||''),digest('Bearer '+token))) || (upstream && publisher) || wss.clients.size>=500){socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;}
 wss.handleUpgrade(req,socket,head,ws=>{
 ws.alive=true;ws.on('pong',()=>ws.alive=true);ws.on('error',()=>{});
 if(upstream) publisher=ws;
 ws.on('close',()=>{if(publisher===ws)publisher=null;});
 ws.on('message',(data,binary)=>{
 if(!upstream){ws.close(1008,'Read only');return;}
 if(binary)return;
 let m;try{m=filter(JSON.parse(data.toString()));}catch{return;}
 if(!m)return;lastSignal=new Date().toISOString();const payload=JSON.stringify(m);
 for(const c of wss.clients){if(c===publisher||c.readyState!==WebSocket.OPEN)continue;if(c.bufferedAmount>1024*1024)c.terminate();else c.send(payload);}
 });
 });
});
setInterval(()=>{for(const c of wss.clients){if(!c.alive)c.terminate();else{c.alive=false;c.ping();}}},30000).unref();
server.listen(8081,'0.0.0.0');
