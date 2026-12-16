const {WebSocket}=require('ws');
const {filter}=require('./protocol');
const fs=require('node:fs');
const token=process.env.RELAY_TOKEN;
const url=process.env.RELAY_URL;
if(!token||!url||!url.startsWith('wss://'))throw Error('RELAY_TOKEN and secure RELAY_URL required');
function connect(){
 const upstream=new WebSocket(url,{headers:{Authorization:'Bearer '+token},handshakeTimeout:10000});
 let local;
 upstream.on('open',()=>{
 local=new WebSocket(process.env.ROUTER_URL||'wss://localhost:3000',{ca:fs.readFileSync(process.env.ROUTER_CA_FILE||'cert.pem'),handshakeTimeout:10000});
 local.on('message',(data,binary)=>{if(binary||upstream.readyState!==WebSocket.OPEN||upstream.bufferedAmount>1024*1024)return;try{const m=filter(JSON.parse(data.toString()));if(m)upstream.send(JSON.stringify(m));}catch{}});
 local.on('error',e=>console.error('Router:',e.message));local.on('close',()=>upstream.terminate());
 });
 upstream.on('error',e=>console.error('Relay:',e.message));
 upstream.on('close',()=>{if(local)local.terminate();setTimeout(connect,5000);});
}
connect();
