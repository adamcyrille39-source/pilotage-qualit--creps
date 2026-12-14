// Serveur local de test : sert public/ et route /api/* vers la fonction Netlify, avec un stockage en mémoire.
import http from 'node:http';import fs from 'node:fs';
const mem=new Map();
let n=0;const et=new Map();globalThis.__TEST_STORE__={async get(k,o){const v=mem.get(k);return v==null?null:(o&&o.type==='json'?JSON.parse(v):v)},async getWithMetadata(k,o){const v=mem.get(k);return v==null?null:{data:o&&o.type==='json'?JSON.parse(v):v,etag:et.get(k),metadata:{}}},async setJSON(k,v,o={}){if(o.onlyIfNew&&mem.has(k))return{modified:false};if(o.onlyIfMatch&&et.get(k)!==o.onlyIfMatch)return{modified:false};mem.set(k,JSON.stringify(v));const e='"e'+(++n)+'"';et.set(k,e);return{modified:true,etag:e}},async delete(k){mem.delete(k);et.delete(k)}};
process.env.SETUP_CODE=process.env.SETUP_CODE||'creps2026';
const {default:handler}=await import('./netlify/functions/api.mjs');
http.createServer(async(req,res)=>{const url='http://localhost:8888'+req.url;
  if(req.url.startsWith('/api/')){let body='';for await(const c of req)body+=c;const r=await handler(new Request(url,{method:req.method,headers:req.headers,body:['GET','HEAD'].includes(req.method)?undefined:body}));res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text());return}
  res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(fs.readFileSync('public/index.html'))}).listen(8888,()=>console.log('http://localhost:8888'));
