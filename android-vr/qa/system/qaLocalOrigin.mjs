import {createServer,request} from 'node:http';
import {request as httpsRequest} from 'node:https';

// The original monolith checks import in a real secure localhost origin.
// Proxy only the same Compose web service, never an external destination.
export async function localhostFor(base,prefix='/'){
 const target=new URL(base);
 if(typeof prefix!=='string'||!/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(prefix))throw Error('Invalid QA project prefix');
 const proxy=createServer((req,res)=>{
  // The ordinary secure-save path is unchanged. The Pages partition adds
  // a strict project-prefix proxy and refuses all root-relative requests.
  let route=req.url||'/';
  if(prefix!=='/'){
   const incoming=new URL(route,'http://127.0.0.1');
   if(!incoming.pathname.startsWith(prefix)){res.writeHead(404);res.end('Project path required');return;}
   route=incoming.pathname.slice(prefix.length)+incoming.search;
  }
  const dest=new URL(route,target);
  if(dest.origin!==target.origin){res.writeHead(400);res.end();return;}
  const forward=(dest.protocol==='https:'?httpsRequest:request)(dest,{method:req.method,headers:{...req.headers,host:dest.host}},up=>{res.writeHead(up.statusCode||502,up.headers);up.pipe(res);});
  forward.on('error',()=>{res.writeHead(502);res.end();});req.pipe(forward);
 });
 await new Promise((resolve,reject)=>{proxy.once('error',reject);proxy.listen(0,'127.0.0.1',resolve);});
 return {url:'http://127.0.0.1:'+proxy.address().port+prefix,close:async()=>{proxy.closeAllConnections();await new Promise(resolve=>proxy.close(resolve));}};
}
