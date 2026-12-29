import {createServer,request} from 'node:http';
import {request as httpsRequest} from 'node:https';

// The original monolith checks import in a real secure localhost origin.
// Proxy only the same Compose web service, never an external destination.
export async function localhostFor(base){
 const target=new URL(base);
 const proxy=createServer((req,res)=>{
  const dest=new URL(req.url||'/',target);
  if(dest.origin!==target.origin){res.writeHead(400);res.end();return;}
  const forward=(dest.protocol==='https:'?httpsRequest:request)(dest,{method:req.method,headers:{...req.headers,host:dest.host}},up=>{res.writeHead(up.statusCode||502,up.headers);up.pipe(res);});
  forward.on('error',()=>{res.writeHead(502);res.end();});req.pipe(forward);
 });
 await new Promise((resolve,reject)=>{proxy.once('error',reject);proxy.listen(0,'127.0.0.1',resolve);});
 return {url:'http://127.0.0.1:'+proxy.address().port+'/',close:async()=>{proxy.closeAllConnections();await new Promise(resolve=>proxy.close(resolve));}};
}
